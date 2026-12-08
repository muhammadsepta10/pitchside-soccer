# 04: Broadcast camera, Local Two Player, Clubs and screens

**What to build:** The game as a player meets it. A side-on, slightly tilted broadcast camera follows the Controlled Player smoothly with the ball kept in view, and a minimap shows all 22 players and the ball. Local Two Player: Player 2 plays with the arrows, `/` sprint, `,` pass, `.` shoot, `;` lofted pass and M switch, and the camera keeps both Controlled Players and the ball in view. Six fictional Clubs (Harbor City FC, Redcliff Athletic, Northvale Rovers, Sunport United, Ironbridge Town, Lakeshore Wanderers), each with a crest drawn in code, home and away kits (the away Team changes kit on a clash), and eleven invented, numbered players; shirt numbers show and the Controlled Player's name appears. Screens: title, mode select (Single Player / Local Two Player), Club select showing crest, name, city and kits, Difficulty and Match Length (5 / 10 default / 20), pause with the controls listed and quit to menu, half-time, and Full Time with the final score, scorers with minutes and statistics (shots, on target, possession, passes), then play again or back to menu. All UI text is English.

**Blocked by:** 01

**Status:** resolved

- [x] Camera follows the Controlled Player smoothly, side-on with a tilt; minimap is accurate
- [x] Local Two Player works end to end with Player 2's keys and a camera framing both humans
- [x] Six original Clubs with code-drawn crests, kits with clash handling, and named, numbered rosters; no real Club, player, name or logo
- [x] Every menu step works from title to kickoff, with the chosen Clubs, Mode, Difficulty and Match Length applied
- [x] Pause, half-time and Full Time screens work; Full Time shows scorers and statistics and leads to play again or menu

## Comments

- 2026-12-08: Resolved on `integration/pitchside-soccer` (merge of 40ffc16). Notes for later: the computer almost always shoots on target (ticket 03 may add misses); the zoomed-out Local Two Player view shows a blank band above the stands (ticket 05). New `?shot=` scenes: title, mode, clubs, setup, pause, halftime; `?play` skips the menus.
