import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Play,
  RotateCcw,
  Send,
  Square,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { BroadcastState, MatchFixture } from '../types/fixture';
import {
  addByTeam,
  addMatch,
  advanceBracketTeam,
  clearBracketProgress,
  createDefaultBroadcastState,
  moveByTeam,
  moveMatch,
  removeByTeam,
  removeMatch,
  setByTeamCount,
  setMatchCount,
  swapMatchTeams,
  syncBracketRound1FromMatches,
  updateBracketSlot,
  updateByTeam,
  updateMatch,
} from '../utils/fixtureLogic';
import { BracketEditor } from './BracketEditor';
import { ByTeamsEditor } from './ByTeamsEditor';
import { FixtureBoard } from './FixtureBoard';
import { MatchEditor } from './MatchEditor';
import { StyleSettingsPanel } from './StyleSettingsPanel';

type StudioTab = 'matches' | 'bracket' | 'byteams' | 'style' | 'vmix';

export function BroadcastStudio() {
  const [draft, setDraft] = useState<BroadcastState>(() => createDefaultBroadcastState());
  const [activeTab, setActiveTab] = useState<StudioTab>('matches');
  const [autoPush, setAutoPush] = useState(true);
  const [hasPendingChanges, setHasPendingChanges] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [connectedViewers, setConnectedViewers] = useState(0);
  const [copied, setCopied] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const vmixUrl = useMemo(() => {
    if (typeof window === 'undefined') return '/vmix';
    return `${window.location.origin}/vmix`;
  }, []);

  const broadcastLocalSync = useCallback((nextState: BroadcastState) => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('kabaddi-fixture-sync');
      ch.postMessage({ type: 'state', state: nextState });
      ch.close();
    }
  }, []);

  const pushStateToServer = useCallback(
    async (nextState: BroadcastState, incrementSequence = false) => {
      setIsPushing(true);
      try {
        const res = await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...nextState, incrementSequence }),
        });
        if (!res.ok) throw new Error('Failed to push state');
        const data = (await res.json()) as { state: BroadcastState; connectedViewers: number };
        setDraft(data.state);
        setConnectedViewers(data.connectedViewers ?? 0);
        setHasPendingChanges(false);
        setLoadError(null);
        broadcastLocalSync(data.state);
      } catch {
        setLoadError('Unable to reach live broadcast server. Changes remain in local preview.');
      } finally {
        setIsPushing(false);
      }
    },
    [broadcastLocalSync],
  );

  // Initial load + live viewer count stream
  useEffect(() => {
    let active = true;

    fetch('/api/state')
      .then((res) => {
        if (!res.ok) throw new Error('Server error');
        return res.json();
      })
      .then((data: { state: BroadcastState; connectedViewers: number }) => {
        if (!active) return;
        if (data.state) {
          setDraft(data.state);
        }
        setConnectedViewers(data.connectedViewers ?? 0);
        setIsLoaded(true);
      })
      .catch(() => {
        if (active) {
          setLoadError('Could not load saved server state; using default template.');
          setIsLoaded(true);
        }
      });

    const es = new EventSource('/api/stream');
    es.addEventListener('viewers', (e: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(e.data) as { count?: number };
        if (active && typeof parsed.count === 'number') {
          setConnectedViewers(parsed.count);
        }
      } catch {
        // ignore
      }
    });

    return () => {
      active = false;
      es.close();
    };
  }, []);

  // Debounced auto-push when enabled
  useEffect(() => {
    if (!isLoaded || !autoPush || !hasPendingChanges) return;
    const timer = window.setTimeout(() => {
      void pushStateToServer(draft, false);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [autoPush, draft, hasPendingChanges, isLoaded, pushStateToServer]);

  const applyDraftUpdate = useCallback((updater: (prev: BroadcastState) => BroadcastState) => {
    setDraft((prev) => updater(prev));
    setHasPendingChanges(true);
  }, []);

  const handleTrigger = async (action: 'in' | 'out' | 'replay') => {
    if (hasPendingChanges) {
      await pushStateToServer(draft, false);
    }

    if (action === 'replay') {
      setDraft((prev) => ({ ...prev, visibility: 'out' }));
      window.setTimeout(async () => {
        try {
          const res = await fetch('/api/trigger', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'replay' }),
          });
          if (res.ok) {
            const data = (await res.json()) as { state: BroadcastState; connectedViewers: number };
            setDraft(data.state);
            setConnectedViewers(data.connectedViewers ?? 0);
            broadcastLocalSync(data.state);
          }
        } catch {
          setDraft((prev) => ({
            ...prev,
            visibility: 'in',
            sequenceId: prev.sequenceId + 1,
          }));
        }
      }, 360);
      return;
    }

    // Immediate optimistic state update for responsive UI
    setDraft((prev) => ({
      ...prev,
      visibility: action,
      sequenceId: prev.sequenceId + 1,
    }));

    try {
      const res = await fetch('/api/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        const data = (await res.json()) as { state: BroadcastState; connectedViewers: number };
        setDraft(data.state);
        setConnectedViewers(data.connectedViewers ?? 0);
        broadcastLocalSync(data.state);
      }
    } catch {
      // keep optimistic UI
    }
  };

  const handleResetDefaults = async () => {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (res.ok) {
        const data = (await res.json()) as { state: BroadcastState; connectedViewers: number };
        setDraft(data.state);
        setHasPendingChanges(false);
        broadcastLocalSync(data.state);
        return;
      }
    } catch {
      // fallback local reset
    }
    const fresh = createDefaultBroadcastState();
    setDraft(fresh);
    setHasPendingChanges(true);
  };

  const handleCopyVmixUrl = async () => {
    try {
      await navigator.clipboard.writeText(vmixUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in headless environments
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Top Bar Contract: Brand — Nav Links — 1 Primary Action */}
      <header className="border-b border-zinc-800/90 bg-zinc-950/95 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            KabaddiCast Studio
          </a>

          <nav aria-label="Studio sections" className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => {
                setActiveTab('matches');
                applyDraftUpdate((prev) =>
                  prev.boardMode === 'fixture-list' ? prev : { ...prev, boardMode: 'fixture-list' },
                );
              }}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'matches'
                  ? 'text-white border-red-500'
                  : 'text-zinc-400 border-transparent hover:text-zinc-200'
              }`}
            >
              Fixtures
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('bracket');
                applyDraftUpdate((prev) =>
                  prev.boardMode === 'knockout-bracket'
                    ? prev
                    : { ...prev, boardMode: 'knockout-bracket' },
                );
              }}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'bracket'
                  ? 'text-white border-red-500'
                  : 'text-zinc-400 border-transparent hover:text-zinc-200'
              }`}
            >
              Knockout Bracket
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('byteams');
                applyDraftUpdate((prev) =>
                  prev.boardMode === 'fixture-list' ? prev : { ...prev, boardMode: 'fixture-list' },
                );
              }}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'byteams'
                  ? 'text-white border-red-500'
                  : 'text-zinc-400 border-transparent hover:text-zinc-200'
              }`}
            >
              By Teams
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('style')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'style'
                  ? 'text-white border-red-500'
                  : 'text-zinc-400 border-transparent hover:text-zinc-200'
              }`}
            >
              Broadcast Style
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('vmix')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'vmix'
                  ? 'text-white border-red-500'
                  : 'text-zinc-400 border-transparent hover:text-zinc-200'
              }`}
            >
              vMix Setup
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => void pushStateToServer(draft, true)}
              disabled={isPushing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              {isPushing ? 'Pushing...' : hasPendingChanges ? 'Push Live Changes' : 'Push to vMix Live'}
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <div className="flex md:hidden border-t border-zinc-800/80 px-4 py-2 gap-2 overflow-x-auto">
          {(
            [
              { id: 'matches', label: 'Fixtures' },
              { id: 'bracket', label: 'Knockout Bracket' },
              { id: 'byteams', label: 'By Teams' },
              { id: 'style', label: 'Broadcast Style' },
              { id: 'vmix', label: 'vMix Setup' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'bracket') {
                  applyDraftUpdate((prev) => ({ ...prev, boardMode: 'knockout-bracket' }));
                } else if (tab.id === 'matches' || tab.id === 'byteams') {
                  applyDraftUpdate((prev) => ({ ...prev, boardMode: 'fixture-list' }));
                }
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === tab.id ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {loadError && (
        <div className="bg-amber-950/60 border-b border-amber-800/60 px-6 py-2 text-xs text-amber-200 text-center">
          {loadError}
        </div>
      )}

      {/* Main Workspace Split */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
        {/* Left Column: Fixture / By Teams / Style Editor */}
        <div className="min-w-0 bg-zinc-900/50 border border-zinc-800/90 rounded-xl p-5">
          {activeTab === 'matches' && (
            <MatchEditor
              matches={draft.matches}
              byTeams={draft.byTeams}
              onAddMatch={() =>
                applyDraftUpdate((prev) => ({ ...prev, matches: addMatch(prev.matches) }))
              }
              onRemoveMatch={(id: string) =>
                applyDraftUpdate((prev) => ({ ...prev, matches: removeMatch(prev.matches, id) }))
              }
              onUpdateMatch={(id: string, patch: Partial<Omit<MatchFixture, 'id'>>) =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  matches: updateMatch(prev.matches, id, patch),
                }))
              }
              onSwapTeams={(id: string) =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  matches: swapMatchTeams(prev.matches, id),
                }))
              }
              onMoveMatch={(id: string, dir: 'up' | 'down') =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  matches: moveMatch(prev.matches, id, dir),
                }))
              }
              onSetCount={(count: number) =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  matches: setMatchCount(prev.matches, count),
                }))
              }
              onImportParsed={(importedMatches, importedByTeams, mode) =>
                applyDraftUpdate((prev) => {
                  const nextMatches =
                    mode === 'append'
                      ? [
                          ...prev.matches,
                          ...importedMatches.map((m, idx) => ({
                            ...m,
                            id: `m-${Date.now()}-${idx}`,
                          })),
                        ].slice(0, 20)
                      : importedMatches.slice(0, 20);
                  const nextByTeams = importedByTeams
                    ? mode === 'append'
                      ? [
                          ...prev.byTeams,
                          ...importedByTeams.map((t, idx) => ({
                            ...t,
                            id: `bt-${Date.now()}-${idx}`,
                          })),
                        ].slice(0, 24)
                      : importedByTeams.slice(0, 24)
                    : prev.byTeams;
                  return {
                    ...prev,
                    matches: nextMatches,
                    byTeams: nextByTeams,
                  };
                })
              }
            />
          )}

          {activeTab === 'bracket' && (
            <BracketEditor
              bracket={draft.bracket}
              onUpdateSlot={(stage, index, value) =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  bracket: updateBracketSlot(prev.bracket, stage, index, value),
                }))
              }
              onAdvanceTeam={(fromStage, fromIndex) =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  bracket: advanceBracketTeam(prev.bracket, fromStage, fromIndex),
                }))
              }
              onUpdateLabels={(patch) =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  bracket: {
                    ...prev.bracket,
                    labels: { ...prev.bracket.labels, ...patch },
                  },
                }))
              }
              onSyncFromMatches={() =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  bracket: syncBracketRound1FromMatches(prev.bracket, prev.matches),
                }))
              }
              onClearProgress={() =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  bracket: clearBracketProgress(prev.bracket),
                }))
              }
            />
          )}

          {activeTab === 'byteams' && (
            <ByTeamsEditor
              byTeams={draft.byTeams}
              showByTeams={draft.showByTeams}
              onToggleShow={(show: boolean) =>
                applyDraftUpdate((prev) => ({ ...prev, showByTeams: show }))
              }
              onAddByTeam={() =>
                applyDraftUpdate((prev) => ({ ...prev, byTeams: addByTeam(prev.byTeams) }))
              }
              onRemoveByTeam={(id: string) =>
                applyDraftUpdate((prev) => ({ ...prev, byTeams: removeByTeam(prev.byTeams, id) }))
              }
              onUpdateByTeam={(id: string, name: string) =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  byTeams: updateByTeam(prev.byTeams, id, name),
                }))
              }
              onMoveByTeam={(id: string, dir: 'up' | 'down') =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  byTeams: moveByTeam(prev.byTeams, id, dir),
                }))
              }
              onSetCount={(count: number) =>
                applyDraftUpdate((prev) => ({
                  ...prev,
                  byTeams: setByTeamCount(prev.byTeams, count),
                }))
              }
            />
          )}

          {activeTab === 'style' && (
            <StyleSettingsPanel
              state={draft}
              onUpdateFields={(patch) => applyDraftUpdate((prev) => ({ ...prev, ...patch }))}
              onResetDefaults={() => void handleResetDefaults()}
            />
          )}

          {activeTab === 'vmix' && (
            <section aria-labelledby="vmix-setup-heading" className="space-y-5">
              <div className="pb-3 border-b border-zinc-800">
                <h2 id="vmix-setup-heading" className="text-base font-semibold text-zinc-100">
                  vMix Browser Input Setup
                </h2>
                <p className="text-xs text-zinc-400">
                  Connect this HTML fixture engine directly into vMix for your YouTube live stream.
                </p>
              </div>

              <div className="space-y-3 text-sm text-zinc-300">
                <div className="p-4 rounded-lg bg-zinc-950 border border-zinc-800 space-y-2">
                  <div className="text-xs font-semibold text-zinc-100">
                    1. Add Web Browser Input in vMix
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    In vMix, click <strong>Add Input</strong> → <strong>Web Browser</strong>.
                    Paste the Live Output URL below, set Width to <strong>1920</strong> and Height
                    to <strong>1080</strong> (or 1080×1080 for Square mode).
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      readOnly
                      value={vmixUrl}
                      aria-label="vMix browser output URL"
                      className="flex-1 px-3 py-2 rounded-md bg-zinc-900 border border-zinc-800 text-xs font-mono-tabular text-zinc-200"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyVmixUrl()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-zinc-950 border border-zinc-800 space-y-2">
                  <div className="text-xs font-semibold text-zinc-100">
                    2. Trigger Live In / Out Transitions
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Keep this Studio open on your operator monitor. Any edits you push—and every{' '}
                    <strong>Animate In</strong>, <strong>Animate Out</strong>, or{' '}
                    <strong>Replay</strong> command—pushes immediately to the vMix Browser source.
                    You can also press <strong>I</strong> (In), <strong>O</strong> (Out), or{' '}
                    <strong>R</strong> (Replay) directly inside vMix browser interaction.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-zinc-950 border border-zinc-800 space-y-2">
                  <div className="text-xs font-semibold text-zinc-100">
                    3. Offline Standalone HTML Export
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Prefer a local HTML file with no live server connection? Download a standalone
                    HTML snapshot of your current fixtures to load directly in vMix.
                  </p>
                  <div className="pt-1">
                    <a
                      href="/api/export-html"
                      download="kabaddi-fixture-vmix.html"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Standalone vMix HTML
                    </a>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Sticky Live Broadcast Monitor & Transport Controls */}
        <aside className="min-w-0 w-full lg:sticky lg:top-22 space-y-4">
          <div className="bg-zinc-900/50 border border-zinc-800/90 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold text-zinc-100">Live Program Monitor</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="font-mono-tabular text-zinc-400">
                  {draft.visibility === 'in' ? 'ON AIR (IN)' : 'OFF AIR (OUT)'}
                </span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="font-mono-tabular text-zinc-400">
                  {connectedViewers} {connectedViewers === 1 ? 'vMix Output' : 'vMix Outputs'}
                </span>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPush}
                  onChange={(e) => setAutoPush(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-950 text-red-600 focus:ring-red-500"
                />
                Auto-Push Edits
              </label>
            </div>

            {/* Board Mode Toggle + Preview Viewport */}
            <div className="flex items-center gap-1 p-1 bg-zinc-950 border border-zinc-800 rounded-lg">
              <button
                type="button"
                onClick={() =>
                  applyDraftUpdate((prev) => ({ ...prev, boardMode: 'fixture-list' }))
                }
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  draft.boardMode === 'fixture-list'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Match Fixture List
              </button>
              <button
                type="button"
                onClick={() =>
                  applyDraftUpdate((prev) => ({ ...prev, boardMode: 'knockout-bracket' }))
                }
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  draft.boardMode === 'knockout-bracket'
                    ? 'bg-red-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Knockout Bracket (QF / SF / Winner)
              </button>
            </div>

            <div
              className={`w-full overflow-hidden rounded-lg border border-zinc-800 bg-black ${
                draft.aspectMode === '1:1' && draft.boardMode === 'fixture-list'
                  ? 'aspect-square max-h-[540px] mx-auto'
                  : 'aspect-video'
              }`}
            >
              <FixtureBoard state={draft} isPreview />
            </div>

            {/* In / Out / Replay Broadcast Transport */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => void handleTrigger('in')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                  draft.visibility === 'in'
                    ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                    : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                Animate In
              </button>

              <button
                type="button"
                onClick={() => void handleTrigger('out')}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                  draft.visibility === 'out'
                    ? 'bg-red-600 text-white hover:bg-red-500'
                    : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                Animate Out
              </button>

              <button
                type="button"
                onClick={() => void handleTrigger('replay')}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Replay In
              </button>
            </div>

            {/* vMix Output URL & Export Bar */}
            <div className="pt-3 border-t border-zinc-800/90 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>vMix Live HTML Source URL</span>
                <span className="font-mono-tabular text-zinc-500">
                  {draft.aspectMode === '1:1' ? '1080×1080' : '1920×1080'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={vmixUrl}
                  aria-label="Live vMix output link"
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-mono-tabular text-zinc-300"
                />
                <button
                  type="button"
                  onClick={() => void handleCopyVmixUrl()}
                  aria-label="Copy vMix URL"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100 transition-colors shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="/vmix"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-zinc-700 hover:border-zinc-500 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-100 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open vMix Output
                </a>
                <a
                  href="/api/export-html"
                  download="kabaddi-fixture-vmix.html"
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-zinc-700 hover:border-zinc-500 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-100 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download HTML
                </a>
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
