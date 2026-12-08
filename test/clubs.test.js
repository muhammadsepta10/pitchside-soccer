// Seam 1 (Clubs): the six fictional Clubs and kit clash resolution, through the Clubs module.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLUB_IDS, clubById, resolveKits } from '../game/src/data/clubs.js';

test('there are six Clubs, each with a city, crest and eleven named players numbered 1 to 11', () => {
  assert.deepEqual(CLUB_IDS.map((id) => clubById(id).name), [
    'Harbor City FC', 'Redcliff Athletic', 'Northvale Rovers', 'Sunport United', 'Ironbridge Town', 'Lakeshore Wanderers',
  ]);
  const allNames = new Set();
  for (const id of CLUB_IDS) {
    const club = clubById(id);
    assert.ok(club.city.length > 0);
    assert.ok(club.crest && club.crest.emblem);
    assert.deepEqual(club.roster.map((p) => p.number).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const p of club.roster) {
      assert.match(p.name, /^\S+ \S+/);
      allNames.add(p.name);
    }
  }
  assert.equal(allNames.size, 66, 'every player name is unique');
});

test('the away Team keeps its home kit when the home kits do not clash', () => {
  assert.deepEqual(resolveKits('harbor', 'redcliff'), ['home', 'home']);
  assert.deepEqual(resolveKits('northvale', 'sunport'), ['home', 'home']);
});

test('the away Team changes to its away kit when the home kits clash', () => {
  assert.deepEqual(resolveKits('harbor', 'harbor'), ['home', 'away']);
  assert.deepEqual(resolveKits('redcliff', 'sunport'), ['home', 'away'], 'red and orange shirts clash');
  assert.deepEqual(resolveKits('lakeshore', 'ironbridge'), ['home', 'away'], 'light blue and grey shirts clash');
});
