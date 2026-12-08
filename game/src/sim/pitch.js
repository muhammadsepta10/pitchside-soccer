// Pitch dimensions in metres. x runs along the length (0 = left goal line, 105 = right goal line),
// y across it (0 = far touchline, 68 = near touchline), z is height above the grass.

export const PITCH = Object.freeze({
  length: 105,
  width: 68,
  goalWidth: 7.32,
  goalHeight: 2.44,
  goalDepth: 2.2,
  penaltyAreaDepth: 16.5,
  penaltyAreaWidth: 40.32,
  goalAreaDepth: 5.5,
  goalAreaWidth: 18.32,
  penaltySpot: 11,
  centreCircleRadius: 9.15,
  penaltyArcRadius: 9.15,
  cornerArcRadius: 1,
  ballRadius: 0.11,
});

/** y of the two posts' inner faces: [near-far side post, other post]. */
export const GOAL_POSTS_Y = Object.freeze([PITCH.width / 2 - PITCH.goalWidth / 2, PITCH.width / 2 + PITCH.goalWidth / 2]);
