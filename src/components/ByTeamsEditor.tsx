import { ArrowDown, ArrowUp, Minus, Plus, Trash2 } from 'lucide-react';
import type { ByTeam } from '../types/fixture';

interface ByTeamsEditorProps {
  byTeams: ByTeam[];
  showByTeams: boolean;
  onToggleShow: (show: boolean) => void;
  onAddByTeam: () => void;
  onRemoveByTeam: (id: string) => void;
  onUpdateByTeam: (id: string, name: string) => void;
  onMoveByTeam: (id: string, direction: 'up' | 'down') => void;
  onSetCount: (count: number) => void;
}

export function ByTeamsEditor({
  byTeams,
  showByTeams,
  onToggleShow,
  onAddByTeam,
  onRemoveByTeam,
  onUpdateByTeam,
  onMoveByTeam,
  onSetCount,
}: ByTeamsEditorProps) {
  return (
    <section aria-labelledby="byteams-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div>
          <h2 id="byteams-heading" className="text-base font-semibold text-zinc-100">
            By Teams List
          </h2>
          <p className="text-xs text-zinc-400">
            Manage bye/seeded teams displayed in the two-column grid below the fixtures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={showByTeams}
              onChange={(e) => onToggleShow(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-950 text-red-600 focus:ring-red-500"
            />
            Show Section
          </label>

          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-1">
            <button
              type="button"
              onClick={() => onSetCount(byTeams.length - 1)}
              disabled={byTeams.length <= 0}
              aria-label="Decrease by teams"
              className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-mono-tabular font-medium text-zinc-200 whitespace-nowrap">
              {byTeams.length} {byTeams.length === 1 ? 'Team' : 'Teams'}
            </span>
            <button
              type="button"
              onClick={() => onSetCount(byTeams.length + 1)}
              disabled={byTeams.length >= 24}
              aria-label="Increase by teams"
              className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onAddByTeam}
            disabled={byTeams.length >= 24}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add By Team
          </button>
        </div>
      </div>

      {byTeams.length === 0 ? (
        <div className="py-10 px-6 text-center border border-dashed border-zinc-800 rounded-xl bg-zinc-900/40">
          <p className="text-sm font-medium text-zinc-200 mb-1">No By Teams listed</p>
          <p className="text-xs text-zinc-400 mb-4">
            Add teams that received a bye, or uncheck Show Section to hide this area.
          </p>
          <button
            type="button"
            onClick={onAddByTeam}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-500 text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add First By Team
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {byTeams.map((team, idx) => (
            <div
              key={team.id}
              className="flex items-center gap-2 p-2 rounded-lg bg-zinc-900/70 border border-zinc-800/90 hover:border-zinc-700 transition-colors"
            >
              <span className="w-7 text-center text-xs font-mono-tabular font-semibold text-zinc-400 shrink-0">
                {idx + 1}.
              </span>

              <label htmlFor={`by-team-${team.id}`} className="sr-only">
                By team {idx + 1} name
              </label>
              <input
                id={`by-team-${team.id}`}
                type="text"
                value={team.name}
                onChange={(e) => onUpdateByTeam(team.id, e.target.value)}
                placeholder="Team name"
                className="flex-1 min-w-0 px-2.5 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
              />

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onMoveByTeam(team.id, 'up')}
                  disabled={idx === 0}
                  aria-label={`Move by team ${idx + 1} up`}
                  className="w-7 h-7 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveByTeam(team.id, 'down')}
                  disabled={idx === byTeams.length - 1}
                  aria-label={`Move by team ${idx + 1} down`}
                  className="w-7 h-7 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveByTeam(team.id)}
                  aria-label={`Remove by team ${idx + 1}`}
                  className="w-7 h-7 flex items-center justify-center rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-950/50 transition-colors"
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
