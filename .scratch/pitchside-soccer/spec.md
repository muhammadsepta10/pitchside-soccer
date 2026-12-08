# Spec: Pitchside Soccer

Status: ready-for-agent

## Problem Statement

The player (and, for the make.fun bounty "Make the best soccer game", an AI judge looking at screenshots and a source outline) wants a complete, original soccer game that runs offline in a desktop browser from static files, played with keyboard and mouse. It must clearly show a pitch, two goals, two Teams, a ball, a scoreboard and a Clock, with a Match that ends. Beyond being complete, it must reward shaping a move (passing, pressing, shooting, Stamina) rather than chasing the ball, feel good (passes that travel, shots that rise, a crowd that reacts), look broadcast-quality with readable kits and marked areas, and be entirely original: no real Clubs, players, names, logos, art or sounds. Deadline: 2026-12-08 16:00 UTC, with an earlier judging round at 10:00 UTC.

## Solution

Pitchside Soccer: an 11-a-side soccer game on a horizontal pitch seen from a side-on, slightly tilted broadcast camera that follows the human's Controlled Player, with a minimap. A human plays Single Player against the computer at Easy, Normal or Hard, or two humans play Local Two Player on one keyboard. Six fictional Clubs, each with a code-drawn crest, home and away kits and a named, numbered eleven. A Match lasts 5, 10 (default) or 20 real minutes while the Clock runs 0' to 90'; it ends at Full Time with a result screen and match statistics. Throw-ins, corners and goal kicks restart play; there are no offsides and no fouls. Every sound is synthesized live: crowd hum that swells near the goal, a roar on a goal, the whistle and the kick. A goal brings a "GOAL!" banner and a short slow-motion. All UI text is English.

## User Stories

1. As a player, I want to open the game by loading one page in desktop Chrome with no internet connection, so that it works anywhere.
2. As a player, I want a title screen with the game's name and a clear "Play" action, so that I know how to start.
3. As a player, I want to choose Single Player or Local Two Player from the menu, so that I can play alone or with a friend.
4. As a player, I want to pick my Club and the opponent's Club from six fictional Clubs, so that every Match feels different.
5. As a player, I want each Club shown with its crest, name, city and kit colours on the selection screen, so that I can recognise it.
6. As a player, I want the away Team to wear its away kit when both Clubs' home kits would clash, so that the two Teams are always easy to tell apart.
7. As a Single Player player, I want to choose Easy, Normal or Hard Difficulty, so that the challenge matches my skill.
8. As a player, I want to choose a Match Length of 5, 10 or 20 minutes, with 10 preselected, so that I can fit a Match to my time.
9. As a player, I want to see both Teams line up in formation before kickoff, so that the Match feels like a real broadcast.
10. As a player, I want a whistle and a kickoff from the centre spot at the start of each half and after each goal, so that play starts fairly.
11. As a player, I want a scoreboard that always shows both Clubs' short names, crests, the score and the Clock, so that I always know the state of the Match.
12. As a player, I want the Clock to run from 0' to 90' scaled to my Match Length, with a half-time break at 45', so that the Match paces like real football.
13. As a player, I want the Teams to switch ends at half-time, so that neither side keeps an advantage.
14. As a player, I want the Match to end at Full Time with a final whistle, so that it has a clear finish.
15. As a player, I want a Full Time screen with the final score, scorers with their minute, and statistics (shots, shots on target, possession, passes), so that I can see how the Match went.
16. As a player, I want to play again or return to the menu from the Full Time screen, so that I can keep playing.
17. As a player, I want to pause and resume at any time, and quit to the menu from the pause screen, so that I can step away.
18. As a player, I want to move my Controlled Player with WASD (Player 1) or the arrow keys (Player 2), so that I can run anywhere on the pitch.
19. As a player, I want to sprint while holding Shift (Player 1) or `/` (Player 2), so that I can break away at the cost of Stamina.
20. As a player, I want a short ground pass on J (Player 1) or `,` (Player 2) that goes to the best-placed teammate in the direction I face, so that I can build moves.
21. As a player, I want to hold the shoot key, K (Player 1) or `.` (Player 2), to charge power shown on a meter, then release to shoot, so that a harder shot rises higher and travels faster.
22. As a player, I want a lofted or through pass on L (Player 1) or `;` (Player 2) that the ball travels through the air to reach, so that I can switch play or find a runner behind the defence.
23. As a Single Player player, I want to left-click to pass and right-click to shoot towards the mouse cursor, so that I can aim precisely.
24. As a player, I want to switch my Controlled Player with Q (Player 1) or M (Player 2) to the teammate best placed to reach the ball, so that I can defend where it matters.
25. As a defending player, I want my Controlled Player to switch automatically to the teammate nearest the ball when the opponent has it, so that I am not left controlling someone far away.
26. As a defending player, I want the pass key to tackle and the shoot key to press (close down the ball carrier), so that I can win the ball back with skill.
27. As a player, I want a clear marker above my Controlled Player, coloured per human, so that I always know whom I control.
28. As a player, I want a Stamina bar under my Controlled Player that drains while sprinting and refills while walking, so that I manage my energy.
29. As a player, I want tired players to run and sprint more slowly, so that Stamina shapes how I play.
30. As a player, I want the ball to roll with friction on the ground and to rise, fly and bounce when kicked into the air, with a shadow showing its height, so that passes travel and shots rise believably.
31. As a player, I want the ball to be readable at speed (bright, outlined, with a trail when fast), so that I never lose it.
32. As a player, I want players to dribble the ball at their feet when they control it, so that carrying the ball looks natural.
33. As a player, I want loose balls to be won by whoever reaches them first, so that positioning matters.
34. As a player, I want goalkeepers to stay on their line, come out to narrow angles, dive at shots and catch or parry them, so that scoring takes a good shot.
35. As a player, I want a goalkeeper who holds the ball to throw or kick it out to a teammate, so that play continues.
36. As a player, I want a goal to count when the whole ball crosses the goal line between the posts and under the bar, so that scoring is unambiguous.
37. As a player, I want a "GOAL!" banner with the scorer's name, a short slow-motion and a crowd roar when a goal is scored, so that goals feel rewarding.
38. As a player, I want a throw-in when the ball crosses a touchline, awarded to the side that did not touch it last, so that play restarts correctly.
39. As a player, I want a corner when the defending side last touches the ball over its own goal line, and a goal kick when the attacking side does, so that restarts follow football's rules.
40. As a player, I want the taker of a Restart to be my Controlled Player when it is my side's Restart, so that I choose how play resumes.
41. As a player, I want the computer's outfield players to hold a formation shape, push up in attack, drop back in defence and make supporting runs, so that the Teams look like real Teams.
42. As a Single Player player, I want the computer's Team to pass, dribble, shoot and press with skill that grows from Easy to Hard, so that Difficulty means something.
43. As a player, I want my non-controlled teammates to move into space and offer passing options, so that passing moves are possible.
44. As a player, I want the camera to follow my Controlled Player smoothly, side-on with a slight tilt, keeping the ball in view, so that I see the play around me.
45. As a Local Two Player player, I want the camera to keep both Controlled Players and the ball in view, so that neither of us plays blind.
46. As a player, I want a minimap showing all 22 players and the ball, so that I can see the whole pitch at a glance.
47. As a player, I want a pitch with mown stripes, all its markings (halfway line, centre circle, penalty areas, goal areas, penalty spots, corner arcs) and goals with nets, so that it looks like a real stadium.
48. As a player, I want a crowd in the stands around the pitch, so that the stadium feels alive.
49. As a player, I want a crowd hum that swells as the ball nears either goal and roars on a goal, so that the crowd reacts to the play.
50. As a player, I want a whistle on kickoff, half-time and Full Time, and a kick sound whose strength follows the kick, so that the Match sounds right.
51. As a player, I want to mute and unmute the sound, so that I can play quietly.
52. As a player, I want each player's shirt number visible and the Controlled Player's name shown, so that the eleven feel like real people.
53. As a player, I want the Match to keep running at a steady speed on a normal desktop, so that the game feels smooth.
54. As a player, I want the controls listed on the menu and on the pause screen, so that I can learn them quickly.
55. As a judge looking at screenshots, I want the cover screenshot to show live play with a pitch, both goals or one goal in view, both Teams, the ball in the air, the scoreboard and the Clock, so that I see a complete soccer game at a glance.
56. As a judge looking at screenshots, I want further screenshots of the kickoff line-up, a goal celebration and the Full Time screen with statistics, so that I see the Match start, score and end.
57. As a judge reading the source outline, I want the game's source split into files with one clear job each, named for what they do, so that the structure is evident.
58. As a judge, I want every Club, player name, crest, kit, sound and the game's own name to be original, so that the game is not a copy of any commercial game.

## Implementation Decisions

- The game is plain static files with no build step: vanilla JavaScript ES modules and one index page, no library, no image, sound or font files (everything is drawn or synthesized in code). No network request of any kind.
- The game is split into modules with one clear job each, named for what they do. The intended modules:
  - **Match simulation** (the deep module, and the main seam): owns the whole Match state and rules; knows nothing about the DOM, canvas, audio or wall-clock time. Interface, in outline: create a Match from a setup (home Club, away Club, Mode, Difficulty, Match Length, seed); advance it by a fixed time step given the inputs of each human for that step; read its observable state (score, Clock, phase such as kickoff / in play / Restart / half-time / Full Time, Restart kind and side, ball position and height, players' positions, Controlled Player per human, each player's Stamina, statistics, goal events with scorer and minute). Deterministic: same setup, seed and inputs give the same Match.
  - **Ball physics**: ground roll with friction, flight with gravity and height, bounces, goal-line, post and net handling. Used by the Match simulation.
  - **Player movement and Stamina**: speed, acceleration, sprint and the Stamina drain/recovery and fatigue rules.
  - **Team AI**: formation shape, positioning per phase (attack/defence), support runs, pressing, and the computer's decisions to pass, dribble, shoot and tackle, scaled by Difficulty. Also drives the non-controlled teammates of human Teams.
  - **Goalkeeper AI**: positioning, coming out, diving, catching/parrying and distribution.
  - **Rules / referee**: goals, out of play, Restarts (throw-in, corner, goal kick), kickoffs, half-time, Full Time, end switching.
  - **Clubs**: the data of the six fictional Clubs (name, short name, city, kit colours home/away, crest description, roster of eleven named, numbered players) and kit clash resolution.
  - **Input**: maps keyboard and mouse to per-human input frames (move vector, sprint, pass, shoot charge/release, lofted pass, switch, mouse target). Player 1: WASD, Shift, J, K, L, Q, mouse. Player 2: arrows, `/`, `,`, `.`, `;`, M. Mouse aiming only in Single Player.
  - **Camera**: side-on, slightly tilted projection of pitch coordinates to screen; follows the Controlled Player smoothly with the ball kept in view; in Local Two Player frames both Controlled Players and the ball.
  - **Pitch renderer**, **player renderer**, **ball renderer**, **crowd/stadium renderer**, **HUD renderer** (scoreboard, Clock, Stamina bar, power meter, Controlled Player marker and name, minimap, banners), **crest renderer** (draws each Club's crest from its description).
  - **Screens / menus**: title, mode select, Club select, Difficulty and Match Length, pause, half-time, Full Time with statistics.
  - **Audio**: synthesized crowd bed whose intensity follows ball proximity to goal, goal roar, whistle variants, kick sound scaled by kick strength, mute toggle. Audio starts only after the first user gesture.
  - **Game loop**: fixed-step simulation with rendering each animation frame; slow-motion after a goal is a time-scale applied by the loop, not by the simulation.
  - **Screenshot scenes**: a URL query (`?shot=<scene>&seed=<n>`) that builds a deterministic scene through the Match simulation and freezes it for capture. Scenes: `start` (kickoff line-up), `play` (live play, ball in the air near a goal, full HUD), `goal` (goal celebration banner), `fulltime` (Full Time screen with statistics).
- Pitch coordinates are metres on a standard-size pitch (about 105 × 68), with height as a separate axis for the ball; the renderer projects them. Simulation time step is fixed (e.g. 60 steps per second).
- Clock: 90 football minutes are spread over the Match Length in real seconds; half-time at 45'. No added time.
- Controlled Player: switches automatically to the teammate nearest the ball when the opponent has possession or the ball is loose, unless the human switched manually within the last moment; manual switch picks the teammate best placed to reach the ball.
- A draw at Full Time is a valid result: no extra time, no penalty shootout.
- The six Clubs (names are final unless changed in the glossary): Harbor City FC (navy/yellow), Redcliff Athletic (red/white), Northvale Rovers (green/black), Sunport United (orange/blue), Ironbridge Town (grey/maroon), Lakeshore Wanderers (light blue/white). Player names are invented first-name/surname combinations; none may match a well-known real footballer.
- The game's name is Pitchside Soccer. All UI text is English.
- Hand-in follows the bounty kit: the repository root carries the kit's program that copies the game and screenshots and writes the dossier, the kit's vendored library copied unchanged, an MIT LICENSE, and 4 screenshots (PNG or JPEG, long side ≤ 1280 px, short side ≥ 480 px, ≤ 256 KiB each) taken from the screenshot scenes in Chrome. The cover (first by name) is the `play` scene.
- Repository: github.com/muhammadsepta10/pitchside-soccer (public, created after the bounty opened).

## Testing Decisions

- A good test drives the game through a public seam and asserts on behaviour a player could observe (score, Clock, phase, Restart, who is controlled, Stamina), never on internal fields, private helpers or exact physics numbers that tuning would change.
- **Seam 1 (primary): the Match simulation's public interface**, tested headless with Node's built-in test runner. Tests create a Match from a setup and seed, feed scripted input frames or place the ball in a known situation through the public interface, advance time, and check outcomes. Required behaviours:
  - the ball wholly crossing the goal line between the posts and under the bar adds one goal to the right side, records scorer and minute, and leads to a kickoff by the conceding side;
  - a ball over the bar or wide of the posts is not a goal;
  - the ball crossing a touchline gives a throw-in to the side that did not touch it last;
  - over the goal line: last touch by the defending side gives a corner, by the attacking side a goal kick;
  - the Clock reaches 45' then half-time with ends switched, and 90' then Full Time, at the rate the Match Length sets (5, 10, 20 minutes);
  - after Full Time the state no longer changes and the result (including a draw) is final;
  - sprinting drains Stamina, walking restores it, and a player with low Stamina covers less ground than a fresh one in the same time;
  - the Controlled Player switches on the switch input and automatically to the nearest teammate when the opponent has the ball;
  - a pass input sends the ball towards a teammate; a charged shot leaves the ground and travels faster than a short pass;
  - the same setup, seed and inputs give the same Match state (determinism);
  - a whole computer-versus-computer Match runs to Full Time without errors at each Difficulty.
- **Seam 2 (secondary): the screenshot scenes in a real browser.** Using Playwright or Chrome automation against a local static server: each scene (`start`, `play`, `goal`, `fulltime`) loads with no console error and no network request outside the game's own files, and renders. The same run captures the 4 screenshots.
- Rendering, input mapping and audio are thin adapters over Seam 1 and are not unit tested; they are covered by Seam 2 and by play-testing in Chrome.
- The bounty kit's local check (the kit's pre-submit check and a local run of the hand-in program) must pass before every submission.
- Prior art: none in this repository yet; the bounty kit's starter game shows the screenshot-scene pattern (`?shot=…&seed=…`) that Seam 2 follows.

## Out of Scope

- Offside, fouls, free kicks, penalties, cards and the advantage rule.
- Extra time and penalty shootouts.
- Instant replays (only a short slow-motion after a goal).
- Tournaments, leagues, seasons, saved games and persistent settings.
- Online multiplayer, gamepad support and touch controls.
- Substitutions, tactics or formation editing, player ratings and transfers.
- Real Clubs, players, names, logos, kits, stadiums or anything copied from a commercial game.
- Commentary voice and music tracks.
- Mobile layouts.

## Further Notes

- Bounty: make.fun "Make the best soccer game" (best-soccer-game-20261207-1600). Entries close 2026-12-08 16:00 UTC; blind judging rounds, the next at 10:00 UTC. Only the latest entry counts. Plan: submit a playable version before 10:00 UTC, then polish and resubmit before 16:00 UTC (10 submissions a day at most).
- The judge (an AI model) sees mostly a contact sheet of the screenshots (cover large, others small) and a short source outline. Its criteria, in order: a complete soccer game shown in screenshots; fun and depth (passing, pressing, shooting, Stamina); feel and polish (a pass that travels, a shot that rises, a crowd that reacts); look and originality (marked pitch, readable kits, readable ball, scoreboard); structure of the source. Screenshot quality and readability when shrunk matter most.
- The make.fun account is connected as @muhammad-septa; entries are signed with the keypair beside the kit. The transcripts of the building sessions are uploaded with each entry, so the game must be written in sessions that started after the bounty opened.
- Vocabulary follows the repository glossary: Match, Match Length, Clock, Full Time, Club, Team, Difficulty, Controlled Player, Stamina, Restart, Single Player, Local Two Player.
