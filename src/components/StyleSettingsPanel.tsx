import type {
  AnimationPreset,
  AspectMode,
  BackgroundMode,
  BroadcastState,
} from '../types/fixture';

interface StyleSettingsPanelProps {
  state: BroadcastState;
  onUpdateFields: (patch: Partial<BroadcastState>) => void;
  onResetDefaults: () => void;
}

const PRESETS: { id: AnimationPreset; label: string; desc: string }[] = [
  { id: 'slanted-sweep', label: 'Slanted Sweep', desc: 'Staggered broadcast bar wipe' },
  { id: 'broadcast-slam', label: 'Broadcast Slam', desc: 'High-impact alternating slam' },
  { id: 'cinema-fade', label: 'Cinema Fade', desc: 'Smooth vertical broadcast rise' },
];

export function StyleSettingsPanel({
  state,
  onUpdateFields,
  onResetDefaults,
}: StyleSettingsPanelProps) {
  return (
    <section aria-labelledby="style-heading" className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
        <div>
          <h2 id="style-heading" className="text-base font-semibold text-zinc-100">
            Broadcast Titles & Motion
          </h2>
          <p className="text-xs text-zinc-400">
            Customize header labels, transition physics, aspect ratio, and vMix alpha background.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="px-3 py-1.5 rounded-lg border border-zinc-800 text-xs font-medium text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors whitespace-nowrap"
        >
          Reset Template
        </button>
      </div>

      {/* Text Labels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="headerTitle" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Main Header Title
          </label>
          <input
            id="headerTitle"
            type="text"
            value={state.headerTitle}
            onChange={(e) => onUpdateFields({ headerTitle: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 uppercase focus:outline-none focus:border-red-500"
          />
        </div>

        <div>
          <label htmlFor="bannerText" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Center Red Banner Text
          </label>
          <input
            id="bannerText"
            type="text"
            value={state.bannerText}
            onChange={(e) => onUpdateFields({ bannerText: e.target.value })}
            placeholder="Leave empty to hide red ribbon"
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 uppercase placeholder:normal-case placeholder:text-zinc-600 focus:outline-none focus:border-red-500"
          />
        </div>

        <div>
          <label htmlFor="leftColumnHeader" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Left Column Header
          </label>
          <input
            id="leftColumnHeader"
            type="text"
            value={state.leftColumnHeader}
            onChange={(e) => onUpdateFields({ leftColumnHeader: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 uppercase focus:outline-none focus:border-red-500"
          />
        </div>

        <div>
          <label htmlFor="rightColumnHeader" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Right Column Header
          </label>
          <input
            id="rightColumnHeader"
            type="text"
            value={state.rightColumnHeader}
            onChange={(e) => onUpdateFields({ rightColumnHeader: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 uppercase focus:outline-none focus:border-red-500"
          />
        </div>

        <div>
          <label htmlFor="vsLabel" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Match Divider Badge
          </label>
          <input
            id="vsLabel"
            type="text"
            value={state.vsLabel}
            onChange={(e) => onUpdateFields({ vsLabel: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-red-500"
          />
        </div>

        <div>
          <label htmlFor="byTeamsTitle" className="block text-xs font-medium text-zinc-300 mb-1.5">
            By Teams Header
          </label>
          <input
            id="byTeamsTitle"
            type="text"
            value={state.byTeamsTitle}
            onChange={(e) => onUpdateFields({ byTeamsTitle: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-zinc-100 uppercase focus:outline-none focus:border-red-500"
          />
        </div>
      </div>

      {/* Animation Preset */}
      <div className="space-y-2.5">
        <span className="block text-xs font-medium text-zinc-300">In / Out Animation Style</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PRESETS.map((preset) => {
            const active = state.animationPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateFields({ animationPreset: preset.id })}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  active
                    ? 'bg-red-950/40 border-red-500 text-white'
                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="text-xs font-semibold">{preset.label}</div>
                <div className="text-[11px] text-zinc-400 mt-0.5">{preset.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Aspect, Background, Speed */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
        <div>
          <span className="block text-xs font-medium text-zinc-300 mb-1.5">Canvas Aspect Ratio</span>
          <div className="flex p-1 bg-zinc-900 border border-zinc-800 rounded-lg">
            {(['16:9', '1:1'] as AspectMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateFields({ aspectMode: mode })}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  state.aspectMode === mode
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {mode === '16:9' ? '16:9 Stream' : '1:1 Square'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-zinc-300 mb-1.5">vMix Backdrop</span>
          <div className="flex p-1 bg-zinc-900 border border-zinc-800 rounded-lg">
            {(['stadium', 'transparent'] as BackgroundMode[]).map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => onUpdateFields({ bgMode: bg })}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  state.bgMode === bg
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {bg === 'stadium' ? 'Stadium Red' : 'Alpha Overlay'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="animSpeed" className="text-xs font-medium text-zinc-300">
              Transition Pace
            </label>
            <span className="text-xs font-mono-tabular text-zinc-400">
              {state.animationSpeed.toFixed(1)}x
            </span>
          </div>
          <input
            id="animSpeed"
            type="range"
            min="0.6"
            max="1.6"
            step="0.1"
            value={state.animationSpeed}
            onChange={(e) => onUpdateFields({ animationSpeed: Number(e.target.value) })}
            className="w-full accent-red-600 cursor-pointer mt-2"
          />
        </div>
      </div>
    </section>
  );
}
