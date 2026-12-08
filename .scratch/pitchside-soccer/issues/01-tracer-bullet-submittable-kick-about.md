# 01: Tracer bullet: a submittable kick-about

**What to build:** The thinnest complete Pitchside Soccer that the bounty accepts, handed in as our first entry. The repository is set up from the bounty kit (the hand-in program that copies the game and screenshots and writes the dossier, the kit's vendored library unchanged, an MIT LICENSE). A headless, deterministic Match simulation holds two Teams of eleven simple players, a rolling ball, one Controlled Player per human who can move, dribble and shoot, goals that count, a Clock that runs 0' to 90' over the Match Length, and Full Time. The browser draws a pitch with all its markings, two goals with nets, both Teams in contrasting kits, the ball, and a scoreboard with the Clock. A `?shot=play&seed=<n>` scene renders a deterministic frame for a screenshot. The entry is checked with the kit and submitted to make.fun as @muhammad-septa before the 10:00 UTC judging round.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The game opens from the index page in desktop Chrome, served statically, with no network request and no console error
- [x] Pitch (stripes, halfway line, centre circle, penalty and goal areas, spots, corner arcs), two goals, two Teams of 11, the ball, scoreboard and Clock are visible
- [x] Player 1 moves with WASD, sprints with Shift, and shoots with K; the ball rolls with friction and can be dribbled
- [x] A ball wholly over the goal line between the posts adds a goal to the right side and leads to a kickoff by the conceding side
- [x] The Clock runs 0' to 90' over the chosen Match Length (default 10 real minutes) and the Match stops at Full Time with a Full Time message
- [x] Seam 1 tests (Node's built-in test runner, through the Match simulation's public interface) cover: a goal counts, the Clock reaches Full Time at the Match Length's rate, nothing changes after Full Time, same setup + seed + inputs give the same state
- [x] 3 screenshots of the real game meet the kit's limits; the hand-in program runs locally and the kit's pre-submit check passes
- [x] Code is pushed to github.com/muhammadsepta10/pitchside-soccer and the entry is submitted with this session's transcripts; its status is followed until it passes the gate

## Comments

- 2026-12-08: Resolved on `integration/pitchside-soccer` (commit bd3a839). Entry submitted to make.fun as submission 01a2548f-0ef1-76a6-a9a3-3dc697653923, which passed its checks (stage scored). Stand-ins left for later tickets: ball bounces back in instead of Restarts, fixed-lift shot, no half-time, placeholder AI, Clubs without rosters or crests.
