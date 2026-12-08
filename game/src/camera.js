// The broadcast camera: a pinhole camera high in the near stand, side-on to the pitch and tilted
// down, that slides along the touchline to follow the play and zooms out to frame both humans in
// Local Two Player. Projects pitch metres (x along the length, y across, z up) to canvas pixels.
import { PITCH } from './sim/pitch.js';

const CAMERA_HEIGHT = 25;
const CAMERA_BACK = 26; // metres behind the near touchline
const LOOK_AT_Y = 30;
/** Focal length as a share of the canvas height. */
const FOCAL = 1.95;
const FOLLOW_RATE = 3.2;
const ZOOM_RATE = 1.6;
/** Nearest the camera centre comes to either goal line at full zoom (m). */
const EDGE_X = 24;
/** Pitch metres across the screen at full zoom (about, on a 16:9 canvas). */
const VIEW_WIDTH = 62;
/** Share of the screen width kept clear at each side of the points the camera frames. */
const FRAME_MARGIN = 0.1;
const MIN_ZOOM = 0.4;
const ZOOM_STEP = 0.03;

/** A camera looking at pitch point (x, y) at `zoom` (1 = the usual close broadcast view). */
export function createCamera(x = PITCH.length / 2, y = PITCH.width / 2, zoom = 1) {
  return { x, y, zoom };
}

/**
 * Where the camera should look for `state` (the Match's readable state): { x, y, zoom }.
 * One human: between the ball and his Controlled Player, leaning to the ball, zooming out a little
 * if they are far apart. Two humans: the middle of both Controlled Players and the ball, zoomed
 * out until all three fit. No human: the ball.
 */
export function cameraTarget(state) {
  const ball = state.ball;
  const humans = (state.controlled ?? []).filter((id) => id !== null && id !== undefined).map((id) => state.players[id]);
  if (humans.length === 0) return { x: ball.x, y: ball.y, zoom: 1 };
  const points = [ball, ...humans];
  let target;
  if (humans.length === 1) {
    const p = humans[0];
    target = { x: ball.x * 0.65 + p.x * 0.35, y: ball.y * 0.65 + p.y * 0.35 };
  } else {
    const xs = points.map((q) => q.x);
    const ys = points.map((q) => q.y);
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
    target = { x: midX * 0.7 + ball.x * 0.3, y: midY * 0.7 + ball.y * 0.3 };
  }
  return { ...target, zoom: fitZoom(target, points) };
}

/** The closest zoom (1 at most) at which every point is on a 16:9 screen with a margin each side. */
function fitZoom(target, points) {
  const camera = createCamera();
  for (let zoom = 1; zoom > MIN_ZOOM; zoom -= ZOOM_STEP) {
    snapCamera(camera, { ...target, zoom });
    const view = makeView(camera, 16, 9);
    const fits = points.every((q) => {
      const s = view.project(q.x, q.y, 0).x / 16;
      return s > FRAME_MARGIN && s < 1 - FRAME_MARGIN;
    });
    if (fits) return zoom;
  }
  return MIN_ZOOM;
}

/** Ease the camera towards `target` {x, y, zoom} over `dt` seconds. */
export function followCamera(camera, target, dt) {
  const k = 1 - Math.exp(-FOLLOW_RATE * dt);
  const kz = 1 - Math.exp(-ZOOM_RATE * dt);
  camera.zoom += ((target.zoom ?? 1) - camera.zoom) * kz;
  camera.x += (clampX(target.x, camera.zoom) - camera.x) * k;
  camera.y += (target.y - camera.y) * k;
}

/** Put the camera straight on `target`. */
export function snapCamera(camera, target) {
  camera.zoom = target.zoom ?? 1;
  camera.x = clampX(target.x, camera.zoom);
  camera.y = target.y;
}

/** Keep the view from running far past either goal: the wider the view, the nearer the middle. */
function clampX(x, zoom = 1) {
  const edge = Math.min(PITCH.length / 2, EDGE_X + (VIEW_WIDTH / 2) * (1 / zoom - 1));
  return Math.max(edge, Math.min(PITCH.length - edge, x));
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
  const focal = FOCAL * height * (camera.zoom ?? 1);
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
