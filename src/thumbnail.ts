import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';

import type { ImageItem } from './item.ts';

const WIDTH = 128;
const HEIGHT = 72;

// Shrinking a large image takes a moment, so each image is only shrunk once.
// A WeakMap forgets a picture by itself when its item leaves the history.
const finished = new WeakMap<ImageItem, Clutter.Content>();

/** A small preview. It starts out empty and fills in when the picture is ready. */
export function createThumbnail(item: ImageItem): St.Widget {
  const thumbnail = new St.Widget({
    width: WIDTH,
    height: HEIGHT,
    content_gravity: Clutter.ContentGravity.RESIZE_ASPECT,
  });

  const picture = finished.get(item);
  if (picture) {
    thumbnail.set_content(picture);
  } else {
    fillIn(thumbnail, item);
  }
  return thumbnail;
}

function fillIn(thumbnail: St.Widget, item: ImageItem): void {
  // The list may close, and destroy the thumbnail, before the picture is ready.
  const cancellable = new Gio.Cancellable();
  const destroyed = thumbnail.connect('destroy', () => cancellable.cancel());

  shrink(item, cancellable)
    .then((picture) => {
      finished.set(item, picture);
      thumbnail.disconnect(destroyed);
      thumbnail.set_content(picture);
    })
    .catch((error: unknown) => {
      if (!cancellable.is_cancelled()) console.warn('Clipboard History: no preview:', error);
    });
}

function shrink(item: ImageItem, cancellable: Gio.Cancellable): Promise<Clutter.Content> {
  const stream = Gio.MemoryInputStream.new_from_bytes(new GLib.Bytes(item.bytes));

  return new Promise((resolve, reject) => {
    GdkPixbuf.Pixbuf.new_from_stream_at_scale_async(
      stream, WIDTH, HEIGHT, true, cancellable,
      (_source, result) => {
        try {
          resolve(toPicture(GdkPixbuf.Pixbuf.new_from_stream_finish(result)));
        } catch (error) {
          reject(error);
        }
      },
    );
  });
}

function toPicture(pixels: GdkPixbuf.Pixbuf): Clutter.Content {
  const { width, height } = pixels;
  const picture = St.ImageContent.new_with_preferred_size(width, height) as St.ImageContent;

  picture.set_bytes(
    Shell.Global.get().stage.get_context().get_backend().get_cogl_context(),
    pixels.read_pixel_bytes(),
    pixels.has_alpha ? Cogl.PixelFormat.RGBA_8888 : Cogl.PixelFormat.RGB_888,
    width, height, pixels.rowstride,
  );
  return picture;
}
