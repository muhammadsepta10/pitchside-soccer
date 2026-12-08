// The screens over the pitch: title, mode select, Club select, Match settings (Difficulty and
// Match Length), pause, half-time and Full Time. Plain DOM over the canvas; crests and kits are
// drawn by the crest renderer. Works with the mouse or the keyboard (arrows move, Enter picks,
// Escape goes back).
import { CLUB_IDS, clubById, resolveKits } from './data/clubs.js';
import { CONTROLS } from './input.js';
import { drawCrest, drawShirt } from './render/crest.js';
import { HUMAN_MARKER_COLOURS } from './render/players.js';

const DIFFICULTIES = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']];
const LENGTHS = [5, 10, 20];

/** A DOM element: el('div.class.other', { attr }, ...children). */
function el(spec, attrs = {}, ...children) {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag || 'div');
  if (classes.length) node.className = classes.join(' ');
  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'style') node.style.cssText = value;
    else if (value !== false && value !== undefined) node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child !== null && child !== undefined && child !== false) node.append(child);
  }
  return node;
}

/** A canvas `size` CSS pixels square, drawn by `draw(ctx, size)` at the screen's pixel ratio. */
function art(size, draw, label) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const canvas = el('canvas.art', { width: size * ratio, height: size * ratio, style: `width:${size}px;height:${size}px`, role: 'img', 'aria-label': label });
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  draw(ctx, size);
  return canvas;
}

function crestArt(club, size) {
  return art(size, (ctx, s) => drawCrest(ctx, club, s / 2, s / 2, s * 0.94), `${club.name} crest`);
}

function shirtArt(kit, size, label) {
  return art(size, (ctx, s) => drawShirt(ctx, kit, s / 2, s / 2, s * 0.9), label);
}

function badge(i) {
  return el('span.badge', { style: `--badge:${HUMAN_MARKER_COLOURS[i]}` }, `P${i + 1}`);
}

/** The menu's progress: Mode, Clubs, Match. */
function steps(current) {
  return el('ol.steps', {}, ['Mode', 'Clubs', 'Match'].map((name, i) => el(`li${i === current ? '.on' : i < current ? '.done' : ''}`, {}, el('b', {}, String(i + 1)), name)));
}

/** A row of choices where one is picked: [[value, label]], calling pick(value). */
function segmented(label, options, value, pick) {
  return el('div.field', {},
    el('div.field-label', {}, label),
    el('div.segmented', { role: 'radiogroup', 'aria-label': label }, options.map(([v, text, sub]) => el(`button.seg${v === value ? '.on' : ''}`, {
      role: 'radio', 'aria-checked': v === value ? 'true' : 'false', onclick: () => pick(v),
    }, el('span.seg-main', {}, text), sub ? el('span.seg-sub', {}, sub) : null))));
}

/** The controls table for one or both humans. */
function controlsTable(humans) {
  return el('table.controls', {},
    el('thead', {}, el('tr', {}, el('th', {}, ''), humans >= 1 ? el('th', {}, badge(0), ' Player 1') : null, humans >= 2 ? el('th', {}, badge(1), ' Player 2') : null)),
    el('tbody', {},
      CONTROLS.map((c) => el('tr', {}, el('td', {}, c.action), el('td', {}, el('kbd', {}, c.p1)), humans >= 2 ? el('td', {}, el('kbd', {}, c.p2)) : null)),
      humans === 1 ? el('tr', {}, el('td', {}, 'Pass / shoot at the cursor'), el('td', {}, el('kbd', {}, 'Left click'), ' ', el('kbd', {}, 'Right click'))) : null,
      el('tr', {}, el('td', {}, 'Pause'), el('td', { colspan: humans >= 2 ? 2 : 1 }, el('kbd', {}, 'Esc'), ' or ', el('kbd', {}, 'P')))),
  );
}

/** The two Clubs side by side with the score between them. */
function scoreLine(state, clubs, size) {
  const side = (i) => el('div.score-club', {}, crestArt(clubs[i], size), el('div.score-name', {}, clubs[i].name));
  return el('div.score-line', {}, side(0), el('div.score-big', {}, `${state.score[0]}`, el('span', {}, '–'), `${state.score[1]}`), side(1));
}

/** Goal scorers under each Club: "Name 23'". */
function scorers(state) {
  const cols = [[], []];
  for (const goal of state.events.filter((e) => e.type === 'goal')) {
    const scorer = state.players[goal.scorerId];
    const own = scorer && scorer.side !== goal.side ? ' (og)' : '';
    cols[goal.side].push(el('li', {}, el('span.scorer', {}, `${scorer?.name ?? 'Unknown'}${own}`), el('span.minute', {}, `${goal.minute}'`)));
  }
  return el('div.scorers', {}, cols.map((items) => el('ul', {}, items.length ? items : el('li.none', {}, 'No goals'))));
}

/** Statistics rows with a two-coloured bar each. */
function statistics(state, clubs) {
  const s = state.stats ?? { shots: [0, 0], shotsOnTarget: [0, 0], passes: [0, 0], possession: [50, 50] };
  const rows = [
    ['Possession', s.possession, '%'],
    ['Shots', s.shots, ''],
    ['Shots on target', s.shotsOnTarget, ''],
    ['Passes', s.passes, ''],
  ];
  const colour = (i) => (clubs[i].kit ?? clubs[i].home).shirt;
  return el('div.stats', { style: `--home:${colour(0)};--away:${colour(1)}` }, rows.map(([label, [a, b], unit]) => {
    const share = a + b === 0 ? 50 : (a / (a + b)) * 100;
    return el('div.stat', {},
      el('div.stat-row', {}, el('span.stat-val', {}, `${a}${unit}`), el('span.stat-label', {}, label), el('span.stat-val', {}, `${b}${unit}`)),
      el('div.stat-bar', {}, el('i.home', { style: `width:${share}%` }), el('i.away', { style: `width:${100 - share}%` })));
  }));
}

/**
 * Build the screens in `root`. `handlers`: onKickOff(setup) when the menus are done,
 * onResume(), onQuit() from pause, onPlayAgain() and onMenu() from Full Time.
 */
export function createScreens(root, handlers) {
  const choice = { mode: 'single', homeClub: 'harbor', awayClub: 'redcliff', difficulty: 'normal', matchLengthMinutes: 10 };
  let current = null;
  let back = null;

  function show(name, node, focus = '.primary', onBack = null) {
    current = name;
    back = onBack;
    root.replaceChildren(node);
    root.hidden = false;
    root.dataset.screen = name;
    const target = node.querySelector(focus) ?? node.querySelector('button');
    target?.focus({ preventScroll: true });
  }

  // Keyboard: arrows move between buttons, Enter or Space presses the focused one (or the screen's
  // main button when focus is elsewhere, e.g. on the canvas).
  window.addEventListener('keydown', (e) => {
    if (root.hidden || e.repeat) return;
    const buttons = [...root.querySelectorAll('button:not([disabled])')];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement);
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (move) {
      e.preventDefault();
      buttons[(at + move + buttons.length) % buttons.length].focus();
    } else if (e.key === 'Enter' || (e.key === ' ' && at >= 0)) {
      e.preventDefault();
      (at >= 0 ? buttons[at] : root.querySelector('.actions .primary, .btn.primary'))?.click();
    }
  });

  const screens = {
    /** The name of the screen on show, or null. */
    current: () => (root.hidden ? null : current),

    /** Go back one menu step (Escape). */
    back() {
      back?.();
    },

    hide() {
      root.hidden = true;
      root.replaceChildren();
      delete root.dataset.screen;
      current = null;
      back = null;
    },

    title() {
      show('title', el('section.screen.title', {},
        el('div.brand', {},
          el('div.kicker', {}, 'The eleven-a-side football game'),
          el('h1.wordmark', {}, el('span', {}, 'Pitchside'), el('span.accent', {}, 'Soccer')),
          el('div.crest-row', {}, CLUB_IDS.map((id) => crestArt(clubById(id), 46))),
          el('button.btn.primary.big', { onclick: () => screens.mode() }, 'Play'),
          el('p.hint', {}, 'Press Enter to start')),
        el('div.panel.title-controls', {}, el('h2', {}, 'Controls'), controlsTable(2)),
      ));
    },

    mode() {
      const pick = (mode) => { choice.mode = mode; screens.clubs(); };
      show('mode', el('section.screen.menu', {},
        steps(0),
        el('h2.screen-title', {}, 'Choose a mode'),
        el('div.mode-cards', {},
          el(`button.mode-card${choice.mode === 'single' ? '.primary' : ''}`, { onclick: () => pick('single') },
            el('div.mode-badges', {}, badge(0), el('span.cpu', {}, 'CPU')),
            el('div.mode-name', {}, 'Single Player'),
            el('div.mode-text', {}, 'You against the computer. Pick Easy, Normal or Hard.'),
            el('div.mode-keys', {}, 'W A S D  ·  Shift  ·  J  K  L  ·  Q  ·  Mouse')),
          el(`button.mode-card${choice.mode === 'two' ? '.primary' : ''}`, { onclick: () => pick('two') },
            el('div.mode-badges', {}, badge(0), badge(1)),
            el('div.mode-name', {}, 'Local Two Player'),
            el('div.mode-text', {}, 'Two players, one keyboard. Player 1 on the left, Player 2 on the right.'),
            el('div.mode-keys', {}, 'Arrows  ·  /  ·  ,  .  ;  ·  M'))),
        el('div.actions', {}, el('button.btn.ghost', { onclick: () => screens.title() }, 'Back')),
      ), '.primary', () => screens.title());
    },

    clubs() {
      const two = choice.mode === 'two';
      const picker = (key, side) => {
        const club = clubById(choice[key]);
        const cycle = (step) => {
          const i = CLUB_IDS.indexOf(choice[key]);
          choice[key] = CLUB_IDS[(i + step + CLUB_IDS.length) % CLUB_IDS.length];
          screens.clubs();
          root.querySelector(`[data-picker="${key}"] .${step > 0 ? 'next' : 'prev'}`)?.focus();
        };
        const who = two ? [badge(side), ` Player ${side + 1}`] : side === 0 ? [badge(0), ' You'] : [el('span.cpu', {}, 'CPU'), ' Computer'];
        return el('div.panel.picker', { 'data-picker': key },
          el('div.picker-head', {}, el('span.side-label', {}, side === 0 ? 'Home' : 'Away'), el('span.who', {}, who)),
          el('div.picker-main', {},
            el('button.arrow.prev', { 'aria-label': 'Previous Club', onclick: () => cycle(-1) }, '‹'),
            crestArt(club, 150),
            el('button.arrow.next', { 'aria-label': 'Next Club', onclick: () => cycle(1) }, '›')),
          el('div.club-name', {}, club.name),
          el('div.club-city', {}, `${club.city}  ·  Est. ${club.founded}`),
          el('div.kits', {},
            el('div.kit', {}, shirtArt(club.home, 54, `${club.name} home kit`), el('span', {}, 'Home')),
            el('div.kit', {}, shirtArt(club.away, 54, `${club.name} away kit`), el('span', {}, 'Away'))),
          el('div.mini-crests', {}, CLUB_IDS.map((id) => el(`button.mini${id === choice[key] ? '.on' : ''}`, {
            'aria-label': clubById(id).name, title: clubById(id).name,
            onclick: () => { choice[key] = id; screens.clubs(); root.querySelector(`[data-picker="${key}"] .mini.on`)?.focus(); },
          }, crestArt(clubById(id), 30)))));
      };
      show('clubs', el('section.screen.menu', {},
        steps(1),
        el('h2.screen-title', {}, 'Choose the Clubs'),
        el('div.pickers', {}, picker('homeClub', 0), el('div.versus', {}, 'v'), picker('awayClub', 1)),
        el('div.actions', {},
          el('button.btn.ghost', { onclick: () => screens.mode() }, 'Back'),
          el('button.btn.primary', { onclick: () => screens.setup() }, 'Continue')),
      ), '.actions .primary', () => screens.mode());
    },

    setup() {
      const two = choice.mode === 'two';
      const home = clubById(choice.homeClub);
      const away = clubById(choice.awayClub);
      const kits = resolveKits(choice.homeClub, choice.awayClub);
      const refresh = (focusSelector) => { screens.setup(); root.querySelector(focusSelector)?.focus(); };
      const side = (club, kit, i) => el('div.matchup-side', {},
        crestArt(club, 96),
        el('div.matchup-name', {}, club.name),
        el('div.matchup-kit', {}, shirtArt(club[kit], 40, `${club.name} ${kit} kit`), el('span', {}, kit === 'home' ? 'Home kit' : 'Away kit')),
        two ? el('div.matchup-who', {}, badge(i), ` Player ${i + 1}`) : el('div.matchup-who', {}, i === 0 ? [badge(0), ' You'] : [el('span.cpu', {}, 'CPU')]));
      show('setup', el('section.screen.menu', {},
        steps(2),
        el('h2.screen-title', {}, 'Match settings'),
        el('div.panel.setup', {},
          el('div.matchup', {}, side(home, kits[0], 0), el('div.versus', {}, 'v'), side(away, kits[1], 1)),
          kits[1] === 'away' ? el('p.note', {}, `The kits clash, so ${away.name} wear their away kit.`) : null,
          two
            ? el('div.field', {}, el('div.field-label', {}, 'Difficulty'), el('p.field-note', {}, 'Both Teams are played by humans.'))
            : segmented('Difficulty', DIFFICULTIES, choice.difficulty, (v) => { choice.difficulty = v; refresh('[aria-label="Difficulty"] .seg.on'); }),
          segmented('Match Length', LENGTHS.map((m) => [m, `${m}`, 'minutes']), choice.matchLengthMinutes, (v) => { choice.matchLengthMinutes = v; refresh('[aria-label="Match Length"] .seg.on'); })),
        el('div.actions', {},
          el('button.btn.ghost', { onclick: () => screens.clubs() }, 'Back'),
          el('button.btn.primary', { onclick: () => handlers.onKickOff({ ...choice }) }, 'Kick off')),
      ), '.actions .primary', () => screens.clubs());
    },

    pause(humans) {
      show('pause', el('section.screen.overlay', {},
        el('div.panel.pause', {},
          el('h2.panel-title', {}, 'Paused'),
          controlsTable(humans),
          el('p.hint', {}, 'Escape or P resumes the Match'),
          el('div.actions', {},
            el('button.btn.ghost', { onclick: () => handlers.onQuit() }, 'Quit to menu'),
            el('button.btn.primary', { onclick: () => handlers.onResume() }, 'Resume')))),
      '.primary', () => handlers.onResume());
    },

    halfTime(state, clubs) {
      show('halftime', el('section.screen.overlay', {},
        el('div.panel.result', {},
          el('div.result-head', {}, 'Half Time'),
          scoreLine(state, clubs, 72),
          scorers(state),
          statistics(state, clubs),
          el('p.hint', {}, 'The Teams switch ends for the second half'))));
    },

    fullTime(state, clubs) {
      const [a, b] = state.score;
      const result = a === b ? 'A draw' : `${clubs[a > b ? 0 : 1].name} win`;
      show('fulltime', el('section.screen.overlay', {},
        el('div.panel.result', {},
          el('div.result-head', {}, 'Full Time'),
          scoreLine(state, clubs, 84),
          el('div.result-line', {}, result),
          scorers(state),
          statistics(state, clubs),
          el('div.actions', {},
            el('button.btn.ghost', { onclick: () => handlers.onMenu() }, 'Main menu'),
            el('button.btn.primary', { onclick: () => handlers.onPlayAgain() }, 'Play again')))));
    },
  };
  return screens;
}
