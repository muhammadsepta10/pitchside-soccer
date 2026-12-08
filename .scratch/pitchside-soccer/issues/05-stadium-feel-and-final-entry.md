# 05: Stadium, feel and the final entry

**What to build:** The polish the judge looks for, and the final hand-in. A crowd fills the stands around the pitch. Synthesized sound only (no files): a crowd hum that swells as the ball nears either goal, a roar on a goal, whistles for kickoff, half-time and Full Time, a kick sound that follows kick strength, and a mute toggle; audio starts after the first user gesture. A goal shows a "GOAL!" banner with the scorer's name and a short slow-motion; a fast ball leaves a trail. Screenshot scenes `start` (kickoff line-up), `play` (live play, ball in the air near a goal, full HUD), `goal` (celebration banner) and `fulltime` (Full Time with statistics) render deterministically from a seed. A Seam 2 browser run loads each scene with no console error and no network request outside the game, and captures the 4 screenshots, `play` first by name as the cover. The kit's check passes and the final entry is submitted before 16:00 UTC.

**Blocked by:** 02, 03, 04

**Status:** ready-for-agent

- [ ] Crowd in the stands, crowd hum following the ball's nearness to goal, goal roar, whistles, kick sounds, mute
- [ ] "GOAL!" banner with scorer, short slow-motion, ball trail at speed
- [ ] Four deterministic screenshot scenes; Seam 2 run passes with no console error and no outside request
- [ ] 4 screenshots within the kit's limits, cover is live play showing pitch, goal, both Teams, ball in the air, scoreboard and Clock
- [ ] Hand-in program runs locally, kit pre-submit check passes, final entry submitted and passes the gate before 16:00 UTC
