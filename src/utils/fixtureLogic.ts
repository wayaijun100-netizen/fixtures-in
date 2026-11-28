import type { BroadcastState, ByTeam, KnockoutBracket, MatchFixture } from '../types/fixture';

export const DEFAULT_MATCHES: MatchFixture[] = [
  { id: 'm-1', time: '10:00AM', teamA: 'RED STAR KANICHIRA (B)', teamB: 'VIJAY ACHAMTHURUTHI' },
  { id: 'm-2', time: '10:20 AM', teamA: 'SABARI KARUVALAM', teamB: 'NAVODAYA KANDAMKUTTICHAL' },
  { id: 'm-3', time: '10:40AM', teamA: 'RED STAR KOOKOT', teamB: 'EMS MUZHAKEEL' },
  { id: 'm-4', time: '11:00AM', teamA: 'SHAKTHI NEERALI', teamB: 'AKG ORKULAM' },
  { id: 'm-5', time: '11:20AM', teamA: 'POPULA MAICHA', teamB: 'REDSTAR PILICODE' },
  { id: 'm-6', time: '11:40AM', teamA: 'SABARI THEERTHAMKARA', teamB: 'SHARK FRIENDS PADANNAKKAD' },
  { id: 'm-7', time: '12:00PM', teamA: 'AKG MAICHA', teamB: 'RED STAR OZHINHAVALAPPU' },
  { id: 'm-8', time: '12:20PM', teamA: 'RAJEEV YOUTH KADINJIMOOLA', teamB: 'NAVAJYOTHI PADINJATAM KOZHUVAL' },
];

export const DEFAULT_BY_TEAMS: ByTeam[] = [
  { id: 'bt-1', name: 'RED STAR KANICHIRA' },
  { id: 'bt-2', name: 'RED STAR KURUNTHOOR' },
  { id: 'bt-3', name: 'INDIRA YOUTH ACHAMTHURUTHI' },
  { id: 'bt-4', name: 'SANJAY PADANNA' },
  { id: 'bt-5', name: 'SANGAM KOYAMBURAM' },
  { id: 'bt-6', name: 'AKG ORIE' },
  { id: 'bt-7', name: 'PEOPLES ERINJIKEEL' },
  { id: 'bt-8', name: 'ARJUNA ACHERY' },
];

export function createDefaultBracket(): KnockoutBracket {
  return {
    labels: {
      round1: 'PRE-QUARTER',
      quarterFinal: 'QUARTER FINAL',
      semiFinal: 'SEMI FINAL',
      winner: 'WINNER',
    },
    round1: ['', '', '', '', '', '', '', ''],
    quarterFinals: ['', '', '', ''],
    semiFinals: ['', ''],
    winner: '',
  };
}

export function createDefaultBroadcastState(): BroadcastState {
  return {
    boardMode: 'fixture-list',
    headerTitle: 'FIXTURE',
    bannerText: 'KABADDI CHAMPIONSHIP LIVE',
    leftColumnHeader: 'TEAM NAMES',
    rightColumnHeader: 'TEAM NAMES',
    vsLabel: 'V/s',
    byTeamsTitle: 'BY TEAMS',
    showByTeams: true,
    matches: DEFAULT_MATCHES.map((m) => ({ ...m })),
    byTeams: DEFAULT_BY_TEAMS.map((t) => ({ ...t })),
    bracket: createDefaultBracket(),
    visibility: 'in',
    animationPreset: 'slanted-sweep',
    animationSpeed: 1,
    aspectMode: '16:9',
    bgMode: 'stadium',
    sequenceId: 1,
    updatedAt: new Date().toISOString(),
  };
}

export function formatTimeSlotIncrement(lastTime: string | undefined, intervalMinutes = 20): string {
  if (!lastTime || typeof lastTime !== 'string') {
    return '10:00AM';
  }
  const match = lastTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    return '10:00AM';
  }
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  const period = match[3].toUpperCase();

  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
    return '10:00AM';
  }

  let totalMinutes = (hours % 12) * 60 + minutes + (period === 'PM' ? 12 * 60 : 0);
  totalMinutes = (totalMinutes + intervalMinutes) % (24 * 60);

  const next24Hour = Math.floor(totalMinutes / 60);
  const nextMinute = totalMinutes % 60;
  const nextPeriod = next24Hour >= 12 ? 'PM' : 'AM';
  const next12Hour = next24Hour % 12 === 0 ? 12 : next24Hour % 12;

  return `${next12Hour}:${String(nextMinute).padStart(2, '0')}${nextPeriod}`;
}

function nextUniqueId(prefix: string, existingIds: Set<string>): string {
  let idx = existingIds.size + 1;
  while (existingIds.has(`${prefix}-${idx}`)) {
    idx += 1;
  }
  return `${prefix}-${idx}`;
}

export function addMatch(matches: MatchFixture[], intervalMinutes = 20): MatchFixture[] {
  const existingIds = new Set(matches.map((m) => m.id));
  const lastTime = matches.length > 0 ? matches[matches.length - 1].time : undefined;
  const nextTime = matches.length === 0 ? '10:00AM' : formatTimeSlotIncrement(lastTime, intervalMinutes);
  const index = matches.length + 1;
  return [
    ...matches,
    {
      id: nextUniqueId('m', existingIds),
      time: nextTime,
      teamA: `TEAM ${index}A`,
      teamB: `TEAM ${index}B`,
    },
  ];
}

export function removeMatch(matches: MatchFixture[], id: string): MatchFixture[] {
  return matches.filter((m) => m.id !== id);
}

export function updateMatch(
  matches: MatchFixture[],
  id: string,
  patch: Partial<Omit<MatchFixture, 'id'>>,
): MatchFixture[] {
  return matches.map((m) => (m.id === id ? { ...m, ...patch } : m));
}

export function swapMatchTeams(matches: MatchFixture[], id: string): MatchFixture[] {
  return matches.map((m) =>
    m.id === id ? { ...m, teamA: m.teamB, teamB: m.teamA } : m,
  );
}

export function moveMatch(
  matches: MatchFixture[],
  id: string,
  direction: 'up' | 'down',
): MatchFixture[] {
  const index = matches.findIndex((m) => m.id === id);
  if (index === -1) return matches;
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= matches.length) return matches;
  const next = [...matches];
  const [item] = next.splice(index, 1);
  next.splice(targetIndex, 0, item);
  return next;
}

export function setMatchCount(
  matches: MatchFixture[],
  targetCount: number,
  intervalMinutes = 20,
): MatchFixture[] {
  const clamped = Math.max(0, Math.min(20, Math.floor(targetCount)));
  let next = [...matches];
  while (next.length < clamped) {
    next = addMatch(next, intervalMinutes);
  }
  if (next.length > clamped) {
    next = next.slice(0, clamped);
  }
  return next;
}

export function addByTeam(byTeams: ByTeam[]): ByTeam[] {
  const existingIds = new Set(byTeams.map((t) => t.id));
  const index = byTeams.length + 1;
  return [
    ...byTeams,
    {
      id: nextUniqueId('bt', existingIds),
      name: `BYE TEAM ${index}`,
    },
  ];
}

export function removeByTeam(byTeams: ByTeam[], id: string): ByTeam[] {
  return byTeams.filter((t) => t.id !== id);
}

export function updateByTeam(byTeams: ByTeam[], id: string, name: string): ByTeam[] {
  return byTeams.map((t) => (t.id === id ? { ...t, name } : t));
}

export function moveByTeam(
  byTeams: ByTeam[],
  id: string,
  direction: 'up' | 'down',
): ByTeam[] {
  const index = byTeams.findIndex((t) => t.id === id);
  if (index === -1) return byTeams;
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= byTeams.length) return byTeams;
  const next = [...byTeams];
  const [item] = next.splice(index, 1);
  next.splice(targetIndex, 0, item);
  return next;
}

export function setByTeamCount(byTeams: ByTeam[], targetCount: number): ByTeam[] {
  const clamped = Math.max(0, Math.min(24, Math.floor(targetCount)));
  let next = [...byTeams];
  while (next.length < clamped) {
    next = addByTeam(next);
  }
  if (next.length > clamped) {
    next = next.slice(0, clamped);
  }
  return next;
}

export type BracketStage = 'round1' | 'quarterFinals' | 'semiFinals' | 'winner';

export function updateBracketSlot(
  bracket: KnockoutBracket,
  stage: BracketStage,
  index: number,
  value: string,
): KnockoutBracket {
  if (stage === 'winner') {
    return { ...bracket, winner: value };
  }
  const arr = [...bracket[stage]];
  if (index < 0 || index >= arr.length) return bracket;
  arr[index] = value;
  return { ...bracket, [stage]: arr };
}

export function advanceBracketTeam(
  bracket: KnockoutBracket,
  fromStage: 'round1' | 'quarterFinals' | 'semiFinals',
  fromIndex: number,
): KnockoutBracket {
  const sourceArr = bracket[fromStage];
  if (fromIndex < 0 || fromIndex >= sourceArr.length) return bracket;
  const teamName = sourceArr[fromIndex];
  const targetIndex = Math.floor(fromIndex / 2);

  if (fromStage === 'round1') {
    const quarterFinals = [...bracket.quarterFinals];
    quarterFinals[targetIndex] = teamName;
    return { ...bracket, quarterFinals };
  }
  if (fromStage === 'quarterFinals') {
    const semiFinals = [...bracket.semiFinals];
    semiFinals[targetIndex] = teamName;
    return { ...bracket, semiFinals };
  }
  return { ...bracket, winner: teamName };
}

export function clearBracketProgress(bracket: KnockoutBracket): KnockoutBracket {
  return {
    ...bracket,
    quarterFinals: ['', '', '', ''],
    semiFinals: ['', ''],
    winner: '',
  };
}

export function syncBracketRound1FromMatches(
  bracket: KnockoutBracket,
  matches: MatchFixture[],
): KnockoutBracket {
  const nextRound1 = [...bracket.round1];
  for (let i = 0; i < 4; i += 1) {
    const match = matches[i];
    if (match) {
      nextRound1[i * 2] = match.teamA || nextRound1[i * 2];
      nextRound1[i * 2 + 1] = match.teamB || nextRound1[i * 2 + 1];
    }
  }
  return { ...bracket, round1: nextRound1 };
}

export interface ParsedFixtureTextResult {
  matches: MatchFixture[];
  byTeams: ByTeam[] | null;
  skippedLines: string[];
}

function normalizeTimeToken(raw: string): string {
  return raw.trim().replace(/\./g, ':').toUpperCase();
}

export function parseFixtureText(text: string): ParsedFixtureTextResult {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const matches: MatchFixture[] = [];
  const byTeams: ByTeam[] = [];
  const skippedLines: string[] = [];
  let inByTeamsSection = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (/^by\s*teams?\b[:\-]*$/i.test(trimmed)) {
      inByTeamsSection = true;
      continue;
    }
    if (/^(?:fixture|team\s*names?|matches?)\b[:\-]*$/i.test(trimmed)) {
      inByTeamsSection = false;
      continue;
    }

    if (inByTeamsSection) {
      const cleanedTeam = trimmed.replace(/^(?:\d{1,2}[.)]\s*|[-*•]\s*)/, '').trim();
      if (cleanedTeam) {
        byTeams.push({
          id: `bt-${byTeams.length + 1}`,
          name: cleanedTeam,
        });
      }
      continue;
    }

    // Strip optional leading numbering like "1. " or "Match 1:" without touching times like "10:00AM"
    const withoutPrefix = trimmed
      .replace(/^(?:match\s*\d+\s*[:\-–.]?\s*|\d{1,2}[.)]\s+)/i, '')
      .trim();

    // Extract optional leading time (requires :, ., or AM/PM so team numbers aren't mistaken for times)
    let time = '';
    let remainder = withoutPrefix;
    const timeMatch = withoutPrefix.match(
      /^(\d{1,2}(?:[:.]\d{2})\s*(?:AM|PM)?|\d{1,2}\s*(?:AM|PM))(?:\s*[-–|,\t]\s*|\s+)(.+)$/i,
    );
    if (timeMatch) {
      time = normalizeTimeToken(timeMatch[1]);
      remainder = timeMatch[2].trim();
    }

    // Split Team A vs Team B
    let teamA = '';
    let teamB = '';
    const vsParts = remainder.split(/\s+(?:v\/s|vs\.?|v\.)\s+/i);
    if (vsParts.length >= 2) {
      teamA = vsParts[0].replace(/^[\s|\-:–]+|[\s|\-:–]+$/g, '').trim();
      teamB = vsParts.slice(1).join(' vs ').replace(/^[\s|\-:–]+|[\s|\-:–]+$/g, '').trim();
    } else {
      const sepParts = remainder.split(/\s*\|\s*|\t+|\s+[–—-]\s+/);
      if (sepParts.length >= 2) {
        teamA = sepParts[0].trim();
        teamB = sepParts.slice(1).join(' ').trim();
      }
    }

    if (!teamA || !teamB) {
      skippedLines.push(trimmed);
      continue;
    }

    if (!time) {
      const lastTime = matches.length > 0 ? matches[matches.length - 1].time : undefined;
      time = matches.length === 0 ? '10:00AM' : formatTimeSlotIncrement(lastTime, 20);
    }

    matches.push({
      id: `m-${matches.length + 1}`,
      time,
      teamA,
      teamB,
    });
  }

  return {
    matches,
    byTeams: inByTeamsSection && byTeams.length > 0 ? byTeams : null,
    skippedLines,
  };
}

export function exportFixturesToText(matches: MatchFixture[], byTeams?: ByTeam[]): string {
  const matchLines = matches.map((m) => `${m.time} ${m.teamA} vs ${m.teamB}`.trim());
  if (byTeams && byTeams.length > 0) {
    const byLines = byTeams.map((t, i) => `${i + 1}. ${t.name}`);
    return [...matchLines, '', 'BY TEAMS', ...byLines].join('\n');
  }
  return matchLines.join('\n');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateStandaloneVmixHtml(
  state: BroadcastState,
  backgroundUrl = '/assets/aistudio/1777141946140_ba55c8f3.png',
): string {
  const safeTitle = escapeHtml(state.headerTitle || 'FIXTURE');
  const safeBanner = escapeHtml(state.bannerText || '');
  const bgCss =
    state.bgMode === 'transparent'
      ? 'background: transparent;'
      : `background: #0d0204 url('${escapeHtml(backgroundUrl)}') center/cover no-repeat;`;

  if (state.boardMode === 'knockout-bracket') {
    const b = state.bracket;
    const renderSlot = (name: string, tag: string, delay: number, isWinner = false) => `
      <div class="b-card ${isWinner ? 'b-winner' : ''} ${name.trim() ? '' : 'b-empty'}" style="--delay: ${delay.toFixed(2)}s">
        <div class="b-tag">${escapeHtml(tag)}</div>
        <div class="b-name">${escapeHtml(name.trim())}</div>
      </div>`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} Knockout Bracket — vMix Broadcast Output</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800;900&family=Plus+Jakarta+Sans:wght@800;900&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; ${bgCss} font-family: 'Barlow Condensed', Impact, sans-serif; }
    .stage { width: 100vw; height: 100vh; padding: 3vh 3.5vw; position: relative; display: flex; flex-direction: column; justify-content: space-between; }
    .top-title { position: absolute; right: 3.5vw; top: 2.6vh; text-align: center; transition: opacity .45s ease, transform .6s cubic-bezier(0.16,1,0.3,1); }
    body[data-state="out"] .top-title { opacity: 0; transform: translateY(-20px); }
    .title-main { font-family: 'Plus Jakarta Sans', sans-serif; font-size: clamp(44px, 7.6vh, 92px); font-weight: 900; letter-spacing: 0.05em; line-height: 0.85; background: linear-gradient(180deg,#fff,#e5e7eb 35%,#fff 65%,#cbd5e1); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 6px 12px rgba(0,0,0,0.8)); }
    .title-banner { position: absolute; left: 50%; top: 53%; transform: translate(-50%,-50%); width: 88%; background: linear-gradient(90deg, rgba(160,0,0,0.92), #cc0000 18%, #d40000 82%, rgba(160,0,0,0.92)); color: #fff; font-size: clamp(13px, 2vh, 22px); font-weight: 800; padding: 0.3vh 1vw; text-transform: uppercase; letter-spacing: 0.06em; }
    .headers { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.5vw; margin-top: 9vh; margin-bottom: 1.5vh; }
    .h-pill { background: linear-gradient(90deg, #b80000, #dc0000); color: #fff; text-align: center; font-size: clamp(15px, 2.2vh, 25px); font-weight: 800; padding: 0.4vh 1vw; text-transform: uppercase; letter-spacing: 0.05em; box-shadow: 0 4px 12px rgba(0,0,0,0.6); }
    .grid { flex: 1; display: grid; grid-template-columns: repeat(4, 1fr); gap: 2.5vw; align-items: stretch; }
    .col { display: flex; flex-direction: column; justify-content: space-around; gap: 1vh; }
    .b-card { display: flex; align-items: stretch; height: clamp(38px, 6.8vh, 66px); filter: drop-shadow(0 5px 10px rgba(0,0,0,0.75)); transition: opacity .45s ease, transform .55s cubic-bezier(0.16,1,0.3,1); transition-delay: var(--delay, 0s); }
    body[data-state="out"] .b-card { opacity: 0; transform: translateX(-40px); transition-delay: 0s; }
    .b-tag { width: 50px; background: linear-gradient(135deg, #d80000, #8f0000); color: #fff; display: flex; align-items: center; justify-content: center; font-size: clamp(13px, 1.9vh, 20px); font-weight: 800; clip-path: polygon(8px 0, 100% 0, calc(100% - 12px) 100%, 0 100%, 0 8px); margin-right: -10px; z-index: 2; }
    .b-winner .b-tag { background: linear-gradient(135deg, #f59e0b, #b45309); color: #18181b; width: 68px; }
    .b-name { flex: 1; background: linear-gradient(118deg, #e2e4e9 0%, #fff 28%, #fff 60%, #fdf1f2 100%); color: #09090b; display: flex; align-items: center; justify-content: center; text-align: center; padding: 0 18px; font-size: clamp(15px, 2.35vh, 26px); font-weight: 800; text-transform: uppercase; clip-path: polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%); }
    .b-empty .b-name { color: #71717a; }
  </style>
</head>
<body data-state="in">
  <main class="stage">
    <div class="top-title">
      <div class="title-main">${safeTitle}</div>
      ${safeBanner ? `<div class="title-banner">${safeBanner}</div>` : ''}
    </div>
    <div class="headers">
      <div class="h-pill">${escapeHtml(b.labels.round1)}</div>
      <div class="h-pill">${escapeHtml(b.labels.quarterFinal)}</div>
      <div class="h-pill">${escapeHtml(b.labels.semiFinal)}</div>
      <div class="h-pill">${escapeHtml(b.labels.winner)}</div>
    </div>
    <div class="grid">
      <div class="col">${b.round1.map((t, i) => renderSlot(t, `T${i + 1}`, 0.08 + i * 0.04)).join('')}</div>
      <div class="col">${b.quarterFinals.map((t, i) => renderSlot(t, `QF${i + 1}`, 0.35 + i * 0.06)).join('')}</div>
      <div class="col">${b.semiFinals.map((t, i) => renderSlot(t, `SF${i + 1}`, 0.58 + i * 0.08)).join('')}</div>
      <div class="col">${renderSlot(b.winner, 'WIN', 0.8, true)}</div>
    </div>
  </main>
  <script>
    window.addEventListener('keydown', function (e) {
      var k = e.key.toLowerCase();
      if (k === 'i') document.body.setAttribute('data-state', 'in');
      if (k === 'o') document.body.setAttribute('data-state', 'out');
    });
  </script>
</body>
</html>`;
  }

  const safeLeftHeader = escapeHtml(state.leftColumnHeader || 'TEAM NAMES');
  const safeRightHeader = escapeHtml(state.rightColumnHeader || 'TEAM NAMES');
  const safeVs = escapeHtml(state.vsLabel || 'V/s');
  const safeByTitle = escapeHtml(state.byTeamsTitle || 'BY TEAMS');

  const matchRowsHtml = state.matches
    .map((match, idx) => {
      const delay = (0.14 + idx * 0.055).toFixed(3);
      return `
        <div class="match-row" style="--delay: ${delay}s">
          <div class="match-card">
            <div class="match-tab"><span>${escapeHtml(match.time)}</span></div>
            <div class="match-team"><span>${escapeHtml(match.teamA)}</span></div>
          </div>
          <div class="match-card">
            <div class="match-tab vs-tab"><span>${safeVs}</span></div>
            <div class="match-team"><span>${escapeHtml(match.teamB)}</span></div>
          </div>
        </div>`;
    })
    .join('\n');

  const half = Math.ceil(state.byTeams.length / 2);
  const leftBy = state.byTeams.slice(0, half);
  const rightBy = state.byTeams.slice(half);

  const byTeamsRowsHtml =
    state.showByTeams && state.byTeams.length > 0
      ? `
        <section class="by-section" style="--delay: ${(0.22 + state.matches.length * 0.055).toFixed(3)}s">
          <div class="by-header">
            <div class="by-header-cap"></div>
            <div class="by-header-title">${safeByTitle}</div>
          </div>
          <div class="by-grid">
            <div class="by-col">
              ${leftBy
                .map(
                  (team, idx) =>
                    `<div class="by-item" style="--delay: ${(0.28 + state.matches.length * 0.055 + idx * 0.035).toFixed(3)}s">${idx + 1}. ${escapeHtml(team.name)}</div>`,
                )
                .join('\n')}
            </div>
            <div class="by-col">
              ${rightBy
                .map(
                  (team, idx) =>
                    `<div class="by-item" style="--delay: ${(0.28 + state.matches.length * 0.055 + idx * 0.035).toFixed(3)}s">${half + idx + 1}. ${escapeHtml(team.name)}</div>`,
                )
                .join('\n')}
            </div>
          </div>
        </section>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} — vMix Broadcast Output</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800;900&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      ${bgCss}
      font-family: 'Barlow Condensed', Impact, sans-serif;
    }
    .stage {
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2.2vh 3vw;
    }
    .board {
      width: ${state.aspectMode === '1:1' ? 'min(94vh, 94vw)' : 'min(1480px, 94vw)'};
      max-height: 95vh;
      display: flex;
      flex-direction: column;
      gap: 0.9vh;
      transition: opacity 0.5s ease, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
    }
    body[data-state="out"] .board {
      opacity: 0;
      transform: translateY(-24px) scale(0.96);
    }
    .title-wrap {
      position: relative;
      text-align: center;
      line-height: 0.85;
      margin-bottom: 0.6vh;
      transition: transform 0.65s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.45s ease;
    }
    body[data-state="out"] .title-wrap {
      opacity: 0;
      transform: scale(1.08);
    }
    .title-main {
      font-size: clamp(64px, 11.5vh, 148px);
      font-weight: 900;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      background: linear-gradient(180deg, #ffffff 0%, #e5e7eb 24%, #ffffff 48%, #cbd5e1 65%, #ffffff 100%);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
      filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.8));
    }
    .title-banner {
      position: absolute;
      left: 50%;
      top: 52%;
      transform: translate(-50%, -50%);
      width: 62%;
      background: linear-gradient(90deg, rgba(160,0,0,0.92), #cc0000 18%, #d40000 82%, rgba(160,0,0,0.92));
      color: #ffffff;
      font-size: clamp(18px, 2.8vh, 34px);
      font-weight: 800;
      letter-spacing: 0.05em;
      padding: 0.45vh 2vw;
      text-transform: uppercase;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
    }
    .col-headers {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2.2vw;
    }
    .col-header {
      background: #ffffff;
      color: #09090b;
      text-align: center;
      font-size: clamp(18px, 2.7vh, 32px);
      font-weight: 800;
      letter-spacing: 0.03em;
      padding: 0.35vh 1vw;
      text-transform: uppercase;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
    }
    .matches {
      display: flex;
      flex-direction: column;
      gap: 0.75vh;
    }
    .match-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2.2vw;
      transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.45s ease;
      transition-delay: var(--delay, 0s);
    }
    body[data-state="out"] .match-row {
      opacity: 0;
      transform: translateX(-48px);
      transition-delay: 0s;
    }
    .match-card {
      display: flex;
      align-items: stretch;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.65));
      min-height: clamp(28px, 4.1vh, 46px);
    }
    .match-tab {
      width: 22%;
      min-width: 78px;
      background: linear-gradient(135deg, #d80000 0%, #b40000 60%, #8f0000 100%);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: clamp(13px, 1.85vh, 22px);
      font-weight: 700;
      clip-path: polygon(10px 0, 100% 0, calc(100% - 14px) 100%, 0 100%, 0 8px);
      margin-right: -12px;
      padding-right: 8px;
    }
    .match-tab.vs-tab {
      width: 17%;
      min-width: 60px;
    }
    .match-team {
      flex: 1;
      background: linear-gradient(118deg, #e2e4e9 0%, #ffffff 24%, #ffffff 54%, #fdf1f2 74%, #fff7f7 100%);
      color: #09090b;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-size: clamp(16px, 2.55vh, 30px);
      font-weight: 800;
      text-transform: uppercase;
      padding: 0.25vh 22px;
      clip-path: polygon(18px 0, 100% 0, calc(100% - 18px) 100%, 0 100%);
    }
    .by-section {
      margin-top: 0.8vh;
      display: flex;
      flex-direction: column;
      gap: 0.7vh;
      transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.45s ease;
      transition-delay: var(--delay, 0.3s);
    }
    body[data-state="out"] .by-section {
      opacity: 0;
      transform: translateY(32px);
      transition-delay: 0s;
    }
    .by-header {
      position: relative;
      display: flex;
      align-items: center;
      background: #ffffff;
      height: clamp(30px, 4.3vh, 48px);
      box-shadow: 0 5px 12px rgba(0, 0, 0, 0.65);
      overflow: hidden;
    }
    .by-header-cap {
      width: 24%;
      height: 100%;
      background: linear-gradient(90deg, #b00000 0%, #6c0000 55%, #300000 100%);
      clip-path: polygon(0 0, 100% 0, calc(100% - 26px) 100%, 0 100%);
    }
    .by-header-title {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #09090b;
      font-size: clamp(19px, 2.8vh, 34px);
      font-weight: 800;
      text-transform: uppercase;
      pointer-events: none;
    }
    .by-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5vw;
    }
    .by-col {
      display: flex;
      flex-direction: column;
      gap: 0.6vh;
    }
    .by-item {
      background: #ffffff;
      color: #09090b;
      padding: 0.35vh 14px;
      font-size: clamp(15px, 2.35vh, 27px);
      font-weight: 800;
      text-transform: uppercase;
      box-shadow: 0 3px 8px rgba(0, 0, 0, 0.5);
    }
  </style>
</head>
<body data-state="in">
  <main class="stage">
    <div class="board">
      <div class="title-wrap">
        <div class="title-main">${safeTitle}</div>
        ${safeBanner ? `<div class="title-banner">${safeBanner}</div>` : ''}
      </div>
      <div class="col-headers">
        <div class="col-header">${safeLeftHeader}</div>
        <div class="col-header">${safeRightHeader}</div>
      </div>
      <div class="matches">
        ${matchRowsHtml}
      </div>
      ${byTeamsRowsHtml}
    </div>
  </main>
  <script>
    window.addEventListener('keydown', function (e) {
      var key = e.key.toLowerCase();
      if (key === 'i') document.body.setAttribute('data-state', 'in');
      if (key === 'o') document.body.setAttribute('data-state', 'out');
      if (key === 'r') {
        document.body.setAttribute('data-state', 'out');
        setTimeout(function () { document.body.setAttribute('data-state', 'in'); }, 450);
      }
    });
    window.vmixIn = function () { document.body.setAttribute('data-state', 'in'); };
    window.vmixOut = function () { document.body.setAttribute('data-state', 'out'); };
  </script>
</body>
</html>`;
}
