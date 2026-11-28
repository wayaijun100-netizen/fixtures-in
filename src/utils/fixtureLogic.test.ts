import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addByTeam,
  addMatch,
  advanceBracketTeam,
  clearBracketProgress,
  createDefaultBracket,
  createDefaultBroadcastState,
  exportFixturesToText,
  formatTimeSlotIncrement,
  generateStandaloneVmixHtml,
  moveByTeam,
  moveMatch,
  parseFixtureText,
  removeByTeam,
  removeMatch,
  setByTeamCount,
  setMatchCount,
  swapMatchTeams,
  syncBracketRound1FromMatches,
  updateBracketSlot,
  updateByTeam,
  updateMatch,
} from './fixtureLogic';

test('formatTimeSlotIncrement advances 12-hour times accurately across noon and midnight', () => {
  assert.equal(formatTimeSlotIncrement('10:00AM', 20), '10:20AM');
  assert.equal(formatTimeSlotIncrement('11:40AM', 20), '12:00PM');
  assert.equal(formatTimeSlotIncrement('12:20PM', 20), '12:40PM');
  assert.equal(formatTimeSlotIncrement('12:40PM', 20), '1:00PM');
  assert.equal(formatTimeSlotIncrement('11:45PM', 20), '12:05AM');
});

test('match count can be increased, decreased, edited, swapped, and reordered', () => {
  const initial = createDefaultBroadcastState().matches;
  assert.equal(initial.length, 8);

  const added = addMatch(initial);
  assert.equal(added.length, 9);
  assert.equal(added[8].time, '12:40PM');

  const reduced = removeMatch(added, added[8].id);
  assert.equal(reduced.length, 8);

  const scaledUp = setMatchCount(initial, 11);
  assert.equal(scaledUp.length, 11);
  assert.equal(scaledUp[10].time, '1:20PM');

  const scaledDown = setMatchCount(scaledUp, 4);
  assert.equal(scaledDown.length, 4);

  const updated = updateMatch(scaledDown, 'm-1', { teamA: 'UPDATED TEAM' });
  assert.equal(updated[0].teamA, 'UPDATED TEAM');

  const swapped = swapMatchTeams(updated, 'm-1');
  assert.equal(swapped[0].teamA, 'VIJAY ACHAMTHURUTHI');
  assert.equal(swapped[0].teamB, 'UPDATED TEAM');

  const moved = moveMatch(swapped, 'm-1', 'down');
  assert.equal(moved[1].id, 'm-1');
});

test('by teams can be increased, decreased, edited, and reordered', () => {
  const initial = createDefaultBroadcastState().byTeams;
  assert.equal(initial.length, 8);

  const added = addByTeam(initial);
  assert.equal(added.length, 9);

  const removed = removeByTeam(added, 'bt-1');
  assert.equal(removed.length, 8);
  assert.equal(removed.some((t) => t.id === 'bt-1'), false);

  const updated = updateByTeam(removed, 'bt-2', 'NEW WARRIORS');
  assert.equal(updated[0].name, 'NEW WARRIORS');

  const moved = moveByTeam(updated, 'bt-2', 'down');
  assert.equal(moved[1].id, 'bt-2');

  const scaled = setByTeamCount(moved, 3);
  assert.equal(scaled.length, 3);
});

test('knockout bracket initializes completely blank and slots can be edited, cleared, synced, and advanced', () => {
  const initial = createDefaultBracket();
  assert.deepEqual(initial.round1, ['', '', '', '', '', '', '', '']);
  assert.deepEqual(initial.quarterFinals, ['', '', '', '']);
  assert.deepEqual(initial.semiFinals, ['', '']);
  assert.equal(initial.winner, '');

  const base = clearBracketProgress(initial);
  assert.deepEqual(base.quarterFinals, ['', '', '', '']);
  assert.deepEqual(base.semiFinals, ['', '']);
  assert.equal(base.winner, '');

  const edited = updateBracketSlot(base, 'round1', 1, 'VICTORY CLUB');
  assert.equal(edited.round1[1], 'VICTORY CLUB');

  // Advance round1[1] -> quarterFinals[0]
  const qf = advanceBracketTeam(edited, 'round1', 1);
  assert.equal(qf.quarterFinals[0], 'VICTORY CLUB');

  // Advance quarterFinals[0] -> semiFinals[0]
  const sf = advanceBracketTeam(qf, 'quarterFinals', 0);
  assert.equal(sf.semiFinals[0], 'VICTORY CLUB');

  // Advance semiFinals[0] -> winner
  const win = advanceBracketTeam(sf, 'semiFinals', 0);
  assert.equal(win.winner, 'VICTORY CLUB');

  // Sync round1 from matches
  const matches = updateMatch(createDefaultBroadcastState().matches, 'm-1', { teamA: 'SYNCED ALPHA' });
  const synced = syncBracketRound1FromMatches(win, matches);
  assert.equal(synced.round1[0], 'SYNCED ALPHA');
});

test('parseFixtureText detects time, team A, vs, team B, optional numbering, and BY TEAMS', () => {
  const sample = [
    'FIXTURE',
    '10:00AM RED STAR KANICHIRA (B) vs VIJAY ACHAMTHURUTHI',
    '2. 10:20 AM | SABARI KARUVALAM V/s NAVODAYA KANDAMKUTTICHAL',
    'Match 3: 10.40PM RED STAR KOOKOT VS. EMS MUZHAKEEL',
    'SHAKTHI NEERALI vs AKG ORKULAM',
    'invalid line without separator',
    '',
    'BY TEAMS',
    '1. RED STAR KANICHIRA',
    '2. AKG ORIE',
  ].join('\n');

  const parsed = parseFixtureText(sample);
  assert.equal(parsed.matches.length, 4);
  assert.deepEqual(parsed.matches[0], {
    id: 'm-1',
    time: '10:00AM',
    teamA: 'RED STAR KANICHIRA (B)',
    teamB: 'VIJAY ACHAMTHURUTHI',
  });
  assert.deepEqual(parsed.matches[1], {
    id: 'm-2',
    time: '10:20 AM',
    teamA: 'SABARI KARUVALAM',
    teamB: 'NAVODAYA KANDAMKUTTICHAL',
  });
  assert.deepEqual(parsed.matches[2], {
    id: 'm-3',
    time: '10:40PM',
    teamA: 'RED STAR KOOKOT',
    teamB: 'EMS MUZHAKEEL',
  });
  // Missing time auto-increments by 20 mins from previous match
  assert.equal(parsed.matches[3].time, '11:00PM');
  assert.equal(parsed.matches[3].teamA, 'SHAKTHI NEERALI');
  assert.equal(parsed.matches[3].teamB, 'AKG ORKULAM');
  assert.equal(parsed.skippedLines.length, 1);
  assert.equal(parsed.byTeams?.length, 2);
  assert.equal(parsed.byTeams?.[1].name, 'AKG ORIE');

  const exported = exportFixturesToText(parsed.matches, parsed.byTeams ?? undefined);
  assert.ok(exported.includes('10:00AM RED STAR KANICHIRA (B) vs VIJAY ACHAMTHURUTHI'));
  assert.ok(exported.includes('BY TEAMS'));
});

test('standalone vMix HTML output escapes XSS for both fixture-list and knockout-bracket modes', () => {
  const state = createDefaultBroadcastState();
  state.bannerText = 'LIVE <SCRIPT>TEST';
  state.matches = updateMatch(state.matches, 'm-1', { teamA: 'ALPHA & OMEGA' });

  const htmlList = generateStandaloneVmixHtml(state);
  assert.ok(htmlList.includes('<!DOCTYPE html>'));
  assert.ok(htmlList.includes('LIVE &lt;SCRIPT&gt;TEST'));
  assert.ok(htmlList.includes('ALPHA &amp; OMEGA'));
  assert.ok(htmlList.includes('BY TEAMS'));

  state.boardMode = 'knockout-bracket';
  state.bracket = updateBracketSlot(state.bracket, 'winner', 0, 'CHAMPION <X>');
  const htmlBracket = generateStandaloneVmixHtml(state);
  assert.ok(htmlBracket.includes('Knockout Bracket'));
  assert.ok(htmlBracket.includes('CHAMPION &lt;X&gt;'));
  assert.ok(htmlBracket.includes('QUARTER FINAL'));
  assert.ok(htmlBracket.includes('SEMI FINAL'));
});
