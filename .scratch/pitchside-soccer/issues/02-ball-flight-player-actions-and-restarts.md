# 02: Ball flight, player actions and Restarts

**What to build:** Full football play for a human. The ball has height: it flies, falls, bounces and casts a shadow; a ball over the bar or wide of the posts is not a goal. Passing and shooting: J passes along the ground to the best-placed teammate in the facing direction; holding K charges a power meter and a harder shot rises higher and travels faster; L plays a lofted or through pass; in Single Player, left-click passes and right-click shoots towards the cursor. The Controlled Player switches on Q (manual, to the teammate best placed to reach the ball) and automatically to the teammate nearest the ball when the opponent has it; a marker shows whom each human controls. Defending: the pass key tackles and the shoot key presses. Stamina drains while sprinting, refills while walking, and tired players move slower; a Stamina bar shows under the Controlled Player. Restarts: throw-in over a touchline to the side that did not touch it last; over a goal line, a corner if the defending side touched it last, a goal kick if the attacking side did; the human side's taker is its Controlled Player. Half-time at 45' with ends switched, and a kickoff to start each half.

**Blocked by:** 01

**Status:** resolved

- [x] Ball flight with height, shadow and bounces; over the bar / wide is not a goal
- [x] Short pass, charged shot with visible power meter, lofted/through pass, and mouse pass/shoot in Single Player all work in the browser
- [x] Manual and automatic Controlled Player switching, with a marker per human
- [x] Tackle and press win the ball back when timed well
- [x] Stamina drains, recovers, slows tired players, and is shown as a bar
- [x] Throw-in, corner and goal kick are awarded correctly and the human's taker is controllable
- [x] Half-time at 45' switches ends; each half starts with a kickoff
- [x] Seam 1 tests cover: not a goal over the bar or wide; throw-in side; corner vs goal kick by last touch; half-time with ends switched; Stamina drain/recovery and fatigue; switch on input and automatically on defence; a pass goes towards a teammate; a charged shot leaves the ground and outpaces a short pass

## Comments

- 2026-12-08: Resolved on `integration/pitchside-soccer` (head 5542b4e). Left for ticket 03: opponents are not held back from a Restart taker; the placeholder AI steals too easily; computer-v-computer play rarely sends the ball out.
