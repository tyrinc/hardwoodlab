/**
 * Shared pointer state between the camera rig and the board, so a drag on a
 * defect never rotates the camera and a camera drag never places a defect.
 */
export const pointerState = {
  downX: 0,
  downY: 0,
  moved: false,
  /** true while a defect is being dragged */
  locked: false,
}

/**
 * Shared orbit state between the camera rig and the on-screen Rotate ball.
 * The rig publishes its live heading (theta/phi) so the ball can mirror the
 * board's orientation; the ball accumulates drag deltas (same radians-per-event
 * units the canvas drag uses) which the rig applies and clears each frame. This
 * keeps the ball 1:1 with dragging the board directly with the mouse.
 */
export const orbitState = {
  /** live azimuth in radians, published by the camera rig */
  theta: 0.55,
  /** live polar angle in radians, published by the camera rig */
  phi: 1.08,
  /** pending horizontal orbit delta in radians (left/right spin) */
  dTheta: 0,
  /** pending vertical orbit delta in radians (up/down tilt) */
  dPhi: 0,
}
