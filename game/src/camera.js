// The broadcast camera: a pinhole camera high in the near stand, side-on to the pitch and tilted
// down, that slides along the touchline to follow the play. Projects pitch metres (x along the
// length, y across, z up) to canvas pixels.
import { PITCH } from './sim/pitch.js';

const CAMERA_HEIGHT = 25;
const CAMERA_BACK = 26; // metres behind the near touchline
const LOOK_AT_Y = 30;
/** Focal length as a share of the canvas height. */
const FOCAL = 1.95;
const FOLLOW_RATE = 3.2;
const MIN_X = 24;
const MAX_X = PITCH.length - 24;

/** A camera looking at pitch point (x, y). */
export function createCamera(x = PITCH.length / 2, y = PITCH.width / 2) {
  return { x, y };
}

/** Ease the camera towards the point it should frame (`target` {x, y}) over `dt` seconds. */
export function followCamera(camera, target, dt) {
  const k = 1 - Math.exp(-FOLLOW_RATE * dt);
  camera.x += (clampX(target.x) - camera.x) * k;
  camera.y += (target.y - camera.y) * k;
}

/** Put the camera straight on `target`. */
export function snapCamera(camera, target) {
  camera.x = clampX(target.x);
  camera.y = target.y;
}

function clampX(x) {
  return Math.max(MIN_X, Math.min(MAX_X, x));
}

/**
 * The view for a canvas of `width` × `height` pixels: project(x, y, z) → { x, y, scale, depth },
 * where scale is pixels per metre at that point.
 */
export function makeView(camera, width, height) {
  const camY = PITCH.width + CAMERA_BACK + (camera.y - PITCH.width / 2) * 0.25;
  const lookY = LOOK_AT_Y + (camera.y - PITCH.width / 2) * 0.35;
  const tilt = Math.atan2(CAMERA_HEIGHT, camY - lookY);
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const focal = FOCAL * height;
  const cx = width / 2;
  const cy = height * 0.5;
  const camX = camera.x;
  return {
    width,
    height,
    project(x, y, z = 0) {
      const u = camY - y;
      const dz = z - CAMERA_HEIGHT;
      const depth = Math.max(0.1, u * cos - dz * sin);
      const up = u * sin + dz * cos;
      const scale = focal / depth;
      return { x: cx + (x - camX) * scale, y: cy - up * scale, scale, depth };
    },
  };
}
