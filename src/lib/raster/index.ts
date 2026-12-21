/**
 * @fileoverview Single entry to sharp for every image conversion in the repo.
 *
 * @module lib/raster
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-25
 */

export {
  DEFAULT_JPEG_QUALITY,
  DEFAULT_WEBP_QUALITY,
  toJpeg,
  toPng,
  toPngDataUri,
  toWebp,
  writeBytes,
  type Encoded,
} from './encode';
export {
  circleMask,
  composite,
  mask,
  overlay,
  solidLayer,
  type Layer,
} from './layers';
export {
  coverBox,
  coverSquare,
  fitInside,
  fitWidth,
  gaussianBlur,
  open,
  openRaw,
  readDimensions,
  type Dimensions,
  type RasterInput,
  type Sharp,
} from './pipeline';
