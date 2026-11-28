import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Download,
  FileText,
  Minus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { ByTeam, MatchFixture } from '../types/fixture';
import { exportFixturesToText, parseFixtureText } from '../utils/fixtureLogic';

interface MatchEditorProps {
  matches: MatchFixture[];
  byTeams: ByTeam[];
  onAddMatch: () => void;
  onRemoveMatch: (id: string) => void;
  onUpdateMatch: (id: string, patch: Partial<Omit<MatchFixture, 'id'>>) => void;
  onSwapTeams: (id: string) => void;
  onMoveMatch: (id: string, direction: 'up' | 'down') => void;
  onSetCount: (count: number) => void;
  onImportParsed: (
    matches: MatchFixture[],
    byTeams: ByTeam[] | null,
    mode: 'replace' | 'append',
  ) => void;
}

export function MatchEditor({
  matches,
  byTeams,
  onAddMatch,
  onRemoveMatch,
  onUpdateMatch,
  onSwapTeams,
  onMoveMatch,
  onSetCount,
  onImportParsed,
}: MatchEditorProps) {
  const [showTextImport, setShowTextImport] = useState(false);
  const [rawText, setRawText] = useState('');
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseFixtureText(rawText), [rawText]);

  const handleOpenImport = () => {
    if (!showTextImport && !rawText.trim()) {
      setRawText(exportFixturesToText(matches, byTeams));
    }
    setShowTextImport((prev) => !prev);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadSampleTxt = () => {
    const content = exportFixturesToText(matches, byTeams);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kabaddi-fixtures.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleApplyImport = (mode: 'replace' | 'append') => {
    if (parsed.matches.length === 0 && (!parsed.byTeams || parsed.byTeams.length === 0)) {
      return;
    }
    onImportParsed(parsed.matches, parsed.byTeams, mode);
    setShowTextImport(false);
  };

  return (
    <section aria-labelledby="matches-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div>
          <h2 id="matches-heading" className="text-base font-semibold text-zinc-100">
            Match Fixtures
          </h2>
          <p className="text-xs text-zinc-400">
            Increase, decrease, edit manually, or import line-by-line from a .txt file.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenImport}
            aria-expanded={showTextImport}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              showTextImport
                ? 'bg-zinc-800 border-zinc-600 text-white'
                : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Import .txt / Text
          </button>

          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-1">
            <button
              type="button"
              onClick={() => onSetCount(matches.length - 1)}
              disabled={matches.length <= 0}
              aria-label="Decrease matches"
              className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-mono-tabular font-medium text-zinc-200 whitespace-nowrap">
              {matches.length} {matches.length === 1 ? 'Match' : 'Matches'}
            </span>
            <button
              type="button"
              onClick={() => onSetCount(matches.length + 1)}
              disabled={matches.length >= 20}
              aria-label="Increase matches"
              className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onAddMatch}
            disabled={matches.length >= 20}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Match
          </button>
        </div>
      </div>

      {/* Text / .txt Line-by-Line Import Panel */}
      {showTextImport && (
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-zinc-100">
                Line-by-Line Text / .txt Fixture Detector
              </h3>
              <p className="text-[11px] text-zinc-400">
                Format: <span className="font-mono-tabular text-zinc-300">10:00AM TEAM A vs TEAM B</span> (also supports V/s, |, or optional BY TEAMS section).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTextImport(false)}
              aria-label="Close text import"
              className="w-7 h-7 flex items-center justify-center rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,text/plain"
              onChange={handleFileUpload}
              aria-label="Upload fixture text file"
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload .txt File
            </button>
            <button
              type="button"
              onClick={handleDownloadSampleTxt}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-800 hover:bg-zinc-900 text-xs font-medium text-zinc-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export Current .txt
            </button>
            {loadedFileName && (
              <span className="text-[11px] text-zinc-400 font-mono-tabular">
                Loaded: {loadedFileName}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="fixture-text-input" className="sr-only">
              Paste or edit fixture lines
            </label>
            <textarea
              id="fixture-text-input"
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`10:00AM RED STAR KANICHIRA (B) vs VIJAY ACHAMTHURUTHI\n10:20 AM SABARI KARUVALAM vs NAVODAYA KANDAMKUTTICHAL`}
              className="w-full p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-mono-tabular text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-red-500 leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs text-zinc-400 font-mono-tabular">
              <span>
                Detected <strong className="text-zinc-100">{parsed.matches.length}</strong>{' '}
                {parsed.matches.length === 1 ? 'match' : 'matches'}
              </span>
              {parsed.byTeams && parsed.byTeams.length > 0 && (
                <span>
                  {' '}
                  · <strong className="text-zinc-100">{parsed.byTeams.length}</strong> by teams
                </span>
              )}
              {parsed.skippedLines.length > 0 && (
                <span className="text-amber-400">
                  {' '}
                  · {parsed.skippedLines.length} skipped
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleApplyImport('append')}
                disabled={parsed.matches.length === 0}
                className="px-3 py-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-xs font-medium text-zinc-200 disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                Append Matches
              </button>
              <button
                type="button"
                onClick={() => handleApplyImport('replace')}
                disabled={parsed.matches.length === 0 && (!parsed.byTeams || parsed.byTeams.length === 0)}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                Arrange & Apply ({parsed.matches.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {matches.length === 0 ? (
        <div className="py-10 px-6 text-center border border-dashed border-zinc-800 rounded-xl bg-zinc-900/40">
          <p className="text-sm font-medium text-zinc-200 mb-1">No matches scheduled</p>
          <p className="text-xs text-zinc-400 mb-4">
            Add your first Kabaddi match fixture or import from a .txt file.
          </p>
          <button
            type="button"
            onClick={onAddMatch}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add First Match
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="hidden sm:grid sm:grid-cols-[88px_minmax(0,1fr)_28px_minmax(0,1fr)_auto] gap-2 px-2 text-[11px] font-medium text-zinc-400">
            <span>Time</span>
            <span>Team A (Left)</span>
            <span aria-hidden="true" />
            <span>Team B (Right)</span>
            <span className="text-right">Actions</span>
          </div>

          {matches.map((match, idx) => (
            <div
              key={match.id}
              className="grid grid-cols-1 sm:grid-cols-[88px_minmax(0,1fr)_28px_minmax(0,1fr)_auto] items-center gap-2 p-2 rounded-lg bg-zinc-900/70 border border-zinc-800/90 hover:border-zinc-700 transition-colors"
            >
              <div>
                <label htmlFor={`time-${match.id}`} className="sr-only">
                  Match {idx + 1} time
                </label>
                <input
                  id={`time-${match.id}`}
                  type="text"
                  value={match.time}
                  onChange={(e) => onUpdateMatch(match.id, { time: e.target.value })}
                  placeholder="10:00AM"
                  className="w-full px-2.5 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-mono-tabular text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label htmlFor={`teamA-${match.id}`} className="sr-only">
                  Match {idx + 1} Team A
                </label>
                <input
                  id={`teamA-${match.id}`}
                  type="text"
                  value={match.teamA}
                  onChange={(e) => onUpdateMatch(match.id, { teamA: e.target.value })}
                  placeholder="Team A name"
                  className="w-full px-2.5 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                />
              </div>

              <button
                type="button"
                onClick={() => onSwapTeams(match.id)}
                title="Swap teams"
                aria-label={`Swap teams for match ${idx + 1}`}
                className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors justify-self-center"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>

              <div>
                <label htmlFor={`teamB-${match.id}`} className="sr-only">
                  Match {idx + 1} Team B
                </label>
                <input
                  id={`teamB-${match.id}`}
                  type="text"
                  value={match.teamB}
                  onChange={(e) => onUpdateMatch(match.id, { teamB: e.target.value })}
                  placeholder="Team B name"
                  className="w-full px-2.5 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => onMoveMatch(match.id, 'up')}
                  disabled={idx === 0}
                  aria-label={`Move match ${idx + 1} up`}
                  className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveMatch(match.id, 'down')}
                  disabled={idx === matches.length - 1}
                  aria-label={`Move match ${idx + 1} down`}
                  className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveMatch(match.id)}
                  aria-label={`Remove match ${idx + 1}`}
                  className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-950/50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
