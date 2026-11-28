import { ArrowRight, Eraser, RefreshCw, Trophy } from 'lucide-react';
import type { KnockoutBracket } from '../types/fixture';
import type { BracketStage } from '../utils/fixtureLogic';

interface BracketEditorProps {
  bracket: KnockoutBracket;
  onUpdateSlot: (stage: BracketStage, index: number, value: string) => void;
  onAdvanceTeam: (fromStage: 'round1' | 'quarterFinals' | 'semiFinals', fromIndex: number) => void;
  onUpdateLabels: (patch: Partial<KnockoutBracket['labels']>) => void;
  onSyncFromMatches: () => void;
  onClearProgress: () => void;
}

export function BracketEditor({
  bracket,
  onUpdateSlot,
  onAdvanceTeam,
  onUpdateLabels,
  onSyncFromMatches,
  onClearProgress,
}: BracketEditorProps) {
  return (
    <section aria-labelledby="bracket-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-800">
        <div>
          <h2 id="bracket-heading" className="text-base font-semibold text-zinc-100">
            Knockout Bracket (Quarter Final, Semi Final, Winner)
          </h2>
          <p className="text-xs text-zinc-400">
            Fill in any bracket round manually, or use Win → to promote a team to the next stage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSyncFromMatches}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync from Matches
          </button>
          <button
            type="button"
            onClick={onClearProgress}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-800 text-xs font-medium text-zinc-300 transition-colors whitespace-nowrap"
          >
            <Eraser className="w-3.5 h-3.5" />
            Clear Results
          </button>
        </div>
      </div>

      {/* Stage Column Titles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div>
          <label htmlFor="lbl-round1" className="block text-[11px] text-zinc-400 mb-1">
            Col 1 Label
          </label>
          <input
            id="lbl-round1"
            type="text"
            value={bracket.labels.round1}
            onChange={(e) => onUpdateLabels({ round1: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase focus:outline-none focus:border-red-500"
          />
        </div>
        <div>
          <label htmlFor="lbl-qf" className="block text-[11px] text-zinc-400 mb-1">
            Col 2 Label
          </label>
          <input
            id="lbl-qf"
            type="text"
            value={bracket.labels.quarterFinal}
            onChange={(e) => onUpdateLabels({ quarterFinal: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase focus:outline-none focus:border-red-500"
          />
        </div>
        <div>
          <label htmlFor="lbl-sf" className="block text-[11px] text-zinc-400 mb-1">
            Col 3 Label
          </label>
          <input
            id="lbl-sf"
            type="text"
            value={bracket.labels.semiFinal}
            onChange={(e) => onUpdateLabels({ semiFinal: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase focus:outline-none focus:border-red-500"
          />
        </div>
        <div>
          <label htmlFor="lbl-win" className="block text-[11px] text-zinc-400 mb-1">
            Col 4 Label
          </label>
          <input
            id="lbl-win"
            type="text"
            value={bracket.labels.winner}
            onChange={(e) => onUpdateLabels({ winner: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md bg-zinc-950 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase focus:outline-none focus:border-red-500"
          />
        </div>
      </div>

      {/* Round 1 (8 Slots -> 4 Quarter Finalists) */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-zinc-200">{bracket.labels.round1} (8 Teams)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((pairIdx) => (
            <div
              key={`r1-pair-${pairIdx}`}
              className="p-3 rounded-lg bg-zinc-950/70 border border-zinc-800 space-y-2"
            >
              <div className="text-[11px] font-mono-tabular text-zinc-400">
                Match {pairIdx + 1} → QF{pairIdx + 1}
              </div>
              {[0, 1].map((offset) => {
                const slotIdx = pairIdx * 2 + offset;
                const val = bracket.round1[slotIdx] ?? '';
                const isAdvanced =
                  val.trim().length > 0 && bracket.quarterFinals[pairIdx] === val;
                return (
                  <div key={`r1-slot-${slotIdx}`} className="flex items-center gap-1.5">
                    <span className="w-6 text-[11px] font-mono-tabular text-zinc-500 shrink-0">
                      M{slotIdx + 1}
                    </span>
                    <label htmlFor={`r1-input-${slotIdx}`} className="sr-only">
                      Round 1 slot {slotIdx + 1}
                    </label>
                    <input
                      id={`r1-input-${slotIdx}`}
                      type="text"
                      value={val}
                      onChange={(e) => onUpdateSlot('round1', slotIdx, e.target.value)}
                      placeholder="Enter team name"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase placeholder:normal-case placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                    <button
                      type="button"
                      onClick={() => onAdvanceTeam('round1', slotIdx)}
                      disabled={!val.trim()}
                      aria-label={`Advance ${val || `M${slotIdx + 1}`} to Quarter Final ${pairIdx + 1}`}
                      className={`px-2 py-1.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors shrink-0 ${
                        isAdvanced
                          ? 'bg-emerald-600 text-white'
                          : 'bg-zinc-800 hover:bg-red-600 text-zinc-200 hover:text-white disabled:opacity-30'
                      }`}
                    >
                      <span>Win</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Quarter Finals (4 Slots -> 2 Semi Finalists) */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-zinc-200">
          {bracket.labels.quarterFinal} (4 Slots)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[0, 1].map((sfIdx) => (
            <div
              key={`qf-pair-${sfIdx}`}
              className="p-3 rounded-lg bg-zinc-950/70 border border-zinc-800 space-y-2"
            >
              <div className="text-[11px] font-mono-tabular text-zinc-400">
                Quarter Final {sfIdx + 1} → SF{sfIdx + 1}
              </div>
              {[0, 1].map((offset) => {
                const slotIdx = sfIdx * 2 + offset;
                const val = bracket.quarterFinals[slotIdx] ?? '';
                const isAdvanced =
                  val.trim().length > 0 && bracket.semiFinals[sfIdx] === val;
                return (
                  <div key={`qf-slot-${slotIdx}`} className="flex items-center gap-1.5">
                    <span className="w-7 text-[11px] font-mono-tabular text-zinc-500 shrink-0">
                      QF{slotIdx + 1}
                    </span>
                    <label htmlFor={`qf-input-${slotIdx}`} className="sr-only">
                      Quarter Final slot {slotIdx + 1}
                    </label>
                    <input
                      id={`qf-input-${slotIdx}`}
                      type="text"
                      value={val}
                      onChange={(e) => onUpdateSlot('quarterFinals', slotIdx, e.target.value)}
                      placeholder="Enter team name"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase placeholder:normal-case placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                    />
                    <button
                      type="button"
                      onClick={() => onAdvanceTeam('quarterFinals', slotIdx)}
                      disabled={!val.trim()}
                      aria-label={`Advance ${val || `QF${slotIdx + 1}`} to Semi Final ${sfIdx + 1}`}
                      className={`px-2 py-1.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors shrink-0 ${
                        isAdvanced
                          ? 'bg-emerald-600 text-white'
                          : 'bg-zinc-800 hover:bg-red-600 text-zinc-200 hover:text-white disabled:opacity-30'
                      }`}
                    >
                      <span>Win</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Semi Finals & Winner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3 rounded-lg bg-zinc-950/70 border border-zinc-800 space-y-2">
          <h3 className="text-xs font-semibold text-zinc-200">
            {bracket.labels.semiFinal} (2 Slots)
          </h3>
          {[0, 1].map((slotIdx) => {
            const val = bracket.semiFinals[slotIdx] ?? '';
            const isAdvanced = val.trim().length > 0 && bracket.winner === val;
            return (
              <div key={`sf-slot-${slotIdx}`} className="flex items-center gap-1.5">
                <span className="w-7 text-[11px] font-mono-tabular text-zinc-500 shrink-0">
                  SF{slotIdx + 1}
                </span>
                <label htmlFor={`sf-input-${slotIdx}`} className="sr-only">
                  Semi Final slot {slotIdx + 1}
                </label>
                <input
                  id={`sf-input-${slotIdx}`}
                  type="text"
                  value={val}
                  onChange={(e) => onUpdateSlot('semiFinals', slotIdx, e.target.value)}
                  placeholder="Enter team name"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-100 uppercase placeholder:normal-case placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
                />
                <button
                  type="button"
                  onClick={() => onAdvanceTeam('semiFinals', slotIdx)}
                  disabled={!val.trim()}
                  aria-label={`Crown ${val || `SF${slotIdx + 1}`} as Winner`}
                  className={`px-2 py-1.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors shrink-0 ${
                    isAdvanced
                      ? 'bg-amber-500 text-zinc-950'
                      : 'bg-zinc-800 hover:bg-amber-500 text-zinc-200 hover:text-zinc-950 disabled:opacity-30'
                  }`}
                >
                  <Trophy className="w-3 h-3" />
                  <span>Champion</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="p-3 rounded-lg bg-zinc-950/70 border border-amber-500/40 space-y-2 flex flex-col justify-center">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold text-amber-300">{bracket.labels.winner}</h3>
          </div>
          <label htmlFor="winner-input" className="sr-only">
            Tournament Winner team name
          </label>
          <input
            id="winner-input"
            type="text"
            value={bracket.winner}
            onChange={(e) => onUpdateSlot('winner', 0, e.target.value)}
            placeholder="Enter winner team name"
            className="w-full px-3 py-2 rounded-md bg-zinc-900 border border-amber-500/40 text-sm font-semibold text-white uppercase placeholder:normal-case placeholder:text-zinc-600 focus:outline-none focus:border-amber-400"
          />
          <p className="text-[11px] text-zinc-400">
            Updates both the live Studio monitor and your vMix broadcast output.
          </p>
        </div>
      </div>
    </section>
  );
}
