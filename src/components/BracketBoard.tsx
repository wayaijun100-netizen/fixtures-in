import { Trophy } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { BroadcastState } from '../types/fixture';

interface BracketBoardProps {
  state: BroadcastState;
  isPreview?: boolean;
}

const STADIUM_BG_URL = '/assets/aistudio/1777141946140_ba55c8f3.png';

const COL1_X = 64;
const COL1_W = 370;
const COL1_H = 70;

const COL2_X = 532;
const COL2_W = 365;
const COL2_H = 76;

const COL3_X = 995;
const COL3_W = 365;
const COL3_H = 82;

const COL4_X = 1460;
const COL4_W = 396;
const COL4_H = 96;

const TOP_Y = 236;
const STEP_Y = 99.5;

const R1_CENTERS = Array.from({ length: 8 }, (_, i) => TOP_Y + (i + 0.5) * STEP_Y);
const QF_CENTERS = Array.from(
  { length: 4 },
  (_, k) => (R1_CENTERS[k * 2] + R1_CENTERS[k * 2 + 1]) / 2,
);
const SF_CENTERS = Array.from(
  { length: 2 },
  (_, m) => (QF_CENTERS[m * 2] + QF_CENTERS[m * 2 + 1]) / 2,
);
const WIN_CENTER = (SF_CENTERS[0] + SF_CENTERS[1]) / 2;

interface BracketSlotCardProps {
  x: number;
  centerY: number;
  width: number;
  height: number;
  tag: string;
  name: string;
  delay: number;
  speed: number;
  isWinner?: boolean;
  preset: BroadcastState['animationPreset'];
}

function BracketSlotCard({
  x,
  centerY,
  width,
  height,
  tag,
  name,
  delay,
  speed,
  isWinner = false,
  preset,
}: BracketSlotCardProps) {
  const isEmpty = name.trim().length === 0;
  const top = centerY - height / 2;

  const initialVariant =
    preset === 'cinema-fade'
      ? { opacity: 0, y: 18 }
      : preset === 'broadcast-slam'
        ? { opacity: 0, scale: 0.86, x: -36 }
        : { opacity: 0, x: -48, skewX: -6 };

  return (
    <motion.div
      initial={initialVariant}
      animate={{
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        skewX: 0,
        transition:
          preset === 'broadcast-slam'
            ? { type: 'spring', stiffness: 320 / speed, damping: 24, delay: delay * speed }
            : { duration: 0.45 * speed, ease: [0.16, 1, 0.3, 1], delay: delay * speed },
      }}
      exit={{
        opacity: 0,
        x: 40,
        transition: { duration: 0.25 * speed },
      }}
      style={{
        position: 'absolute',
        left: `${x}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
      }}
      className={`flex items-stretch ${
        isWinner
          ? 'filter drop-shadow-[0_8px_22px_rgba(245,158,11,0.45)]'
          : 'filter drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]'
      }`}
    >
      {/* Left Accent Tag */}
      <div
        className={`font-broadcast font-extrabold flex items-center justify-center shrink-0 pr-2.5 pl-1.5 mr-[-14px] z-10 ${
          isWinner ? 'text-zinc-950' : 'match-bar-red text-white'
        }`}
        style={{
          width: isWinner ? '76px' : '62px',
          fontSize: isWinner ? '22px' : '20px',
          background: isWinner
            ? 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 55%, #b45309 100%)'
            : undefined,
          clipPath: 'polygon(10px 0, 100% 0, calc(100% - 16px) 100%, 0 100%, 0 10px)',
        }}
      >
        {isWinner ? <Trophy className="w-6 h-6" /> : <span>{tag}</span>}
      </div>

      {/* Main Pearl-White Card */}
      <div
        className={`relative flex-1 flex items-center justify-center px-6 overflow-hidden border-2 match-bar-white ${
          isWinner ? 'border-amber-400' : 'border-white/95'
        }`}
        style={{
          clipPath: 'polygon(18px 0, 100% 0, calc(100% - 18px) 100%, 0 100%)',
        }}
      >
        <span
          className="font-broadcast font-extrabold uppercase leading-none text-center truncate tracking-[0.015em] text-zinc-950"
          style={{
            fontSize: isWinner ? '32px' : height >= 80 ? '28px' : '25px',
          }}
        >
          {isEmpty ? '\u00A0' : name}
        </span>

        {isWinner && !isEmpty && (
          <div className="sheen-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/60 to-transparent pointer-events-none" />
        )}
      </div>
    </motion.div>
  );
}

export function BracketBoard({ state, isPreview = false }: BracketBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const canvasWidth = 1920;
  const canvasHeight = 1080;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const s = Math.min(rect.width / canvasWidth, rect.height / canvasHeight);
      setScale(s);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isVisible = state.visibility === 'in';
  const speed = state.animationSpeed || 1;
  const bracket = state.bracket;

  const col1Right = COL1_X + COL1_W;
  const elbow1X = (col1Right + COL2_X) / 2;

  const col2Right = COL2_X + COL2_W;
  const elbow2X = (col2Right + COL3_X) / 2;

  const col3Right = COL3_X + COL3_W;
  const elbow3X = (col3Right + COL4_X) / 2;

  return (
    <div
      ref={containerRef}
      data-testid="bracket-board-stage"
      data-visibility={state.visibility}
      className={`relative w-full h-full overflow-hidden select-none ${
        state.bgMode === 'transparent'
          ? isPreview
            ? 'bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px] bg-zinc-950'
            : 'bg-transparent'
          : 'bg-[#110204]'
      }`}
    >
      <div
        style={{
          width: `${canvasWidth}px`,
          height: `${canvasHeight}px`,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: 'center center',
        }}
        className="absolute left-1/2 top-1/2 overflow-hidden"
      >
        {/* Stadium Backdrop */}
        <AnimatePresence>
          {state.bgMode === 'stadium' && (isVisible || isPreview) && (
            <motion.div
              key="bracket-backdrop"
              initial={{ opacity: isPreview ? 1 : 0, scale: 1.05 }}
              animate={{
                opacity: isVisible ? 1 : 0.25,
                scale: isVisible ? 1 : 1.04,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 * speed, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 pointer-events-none"
            >
              <img
                src={STADIUM_BG_URL}
                alt="Kabaddi stadium arena background"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 55% 48%, rgba(220,38,38,0.12) 0%, rgba(10,2,3,0.48) 85%, rgba(0,0,0,0.75) 100%)',
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Animated Knockout Bracket Stage */}
        <AnimatePresence mode="wait">
          {isVisible && (
            <motion.div
              key={`bracket-${state.sequenceId}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.25 * speed } }}
              exit={{ opacity: 0, transition: { duration: 0.3 * speed } }}
              className="relative w-full h-full z-10"
            >
              {/* Top-Right FIXTURE Title & Red Banner (matching reference placement) */}
              <motion.div
                initial={{ opacity: 0, y: -22, scale: 1.08 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  transition: { duration: 0.5 * speed, ease: [0.16, 1, 0.3, 1] },
                }}
                exit={{ opacity: 0, y: -18 }}
                style={{ right: '64px', top: '26px', width: '740px' }}
                className="absolute flex items-center justify-center"
              >
                <h1
                  className="font-black uppercase tracking-[0.06em] leading-[0.86] text-center fixture-chrome-text scale-x-[1.28]"
                  style={{
                    fontFamily: "'Plus Jakarta Sans', 'Barlow Condensed', sans-serif",
                    fontSize: '104px',
                  }}
                >
                  {state.headerTitle || 'FIXTURE'}
                </h1>

                {state.bannerText.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scaleX: 0 }}
                    animate={{
                      opacity: 1,
                      scaleX: 1,
                      transition: {
                        duration: 0.42 * speed,
                        delay: 0.1 * speed,
                        ease: [0.16, 1, 0.3, 1],
                      },
                    }}
                    className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 w-[72%] py-1 px-5 text-center shadow-[0_6px_18px_rgba(0,0,0,0.65)] overflow-hidden"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(160,0,0,0.92) 0%, #cc0000 18%, #d60000 82%, rgba(160,0,0,0.92) 100%)',
                    }}
                  >
                    <span className="font-broadcast font-extrabold uppercase tracking-[0.06em] text-white text-[24px] leading-none block drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                      {state.bannerText}
                    </span>
                    <div className="sheen-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
                  </motion.div>
                )}
              </motion.div>

              {/* Stage Column Headers */}
              {[
                { x: COL1_X, w: COL1_W, label: bracket.labels.round1, delay: 0.08, gold: false },
                { x: COL2_X, w: COL2_W, label: bracket.labels.quarterFinal, delay: 0.25, gold: false },
                { x: COL3_X, w: COL3_W, label: bracket.labels.semiFinal, delay: 0.45, gold: false },
                { x: COL4_X, w: COL4_W, label: bracket.labels.winner, delay: 0.65, gold: true },
              ].map((hdr) => (
                <motion.div
                  key={hdr.label + hdr.x}
                  initial={{ opacity: 0, y: -12 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.38 * speed, delay: hdr.delay * speed },
                  }}
                  style={{
                    left: `${hdr.x}px`,
                    top: '172px',
                    width: `${hdr.w}px`,
                    height: '42px',
                    clipPath: 'polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%)',
                  }}
                  className={`absolute flex items-center justify-center shadow-[0_5px_14px_rgba(0,0,0,0.65)] ${
                    hdr.gold
                      ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-zinc-950'
                      : 'bg-gradient-to-r from-[#b80000] via-[#dc0000] to-[#9b0000] text-white'
                  }`}
                >
                  <span className="font-broadcast font-extrabold uppercase tracking-[0.06em] text-[24px] leading-none">
                    {hdr.label}
                  </span>
                </motion.div>
              ))}

              {/* Animated SVG Bracket Connector Lines */}
              <svg
                width={canvasWidth}
                height={canvasHeight}
                viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
                className="absolute inset-0 pointer-events-none"
                style={{ filter: 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.45))' }}
              >
                {/* Round 1 -> Quarter Final Connectors */}
                {[0, 1, 2, 3].map((k) => {
                  const yTop = R1_CENTERS[k * 2];
                  const yBot = R1_CENTERS[k * 2 + 1];
                  const yMid = QF_CENTERS[k];
                  const d = `M ${col1Right} ${yTop} H ${elbow1X} V ${yBot} H ${col1Right} M ${elbow1X} ${yMid} H ${COL2_X}`;
                  return (
                    <motion.path
                      key={`r1-qf-${k}`}
                      d={d}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="5"
                      strokeLinecap="square"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{
                        pathLength: 1,
                        opacity: 0.95,
                        transition: {
                          duration: 0.48 * speed,
                          delay: (0.28 + k * 0.06) * speed,
                          ease: [0.16, 1, 0.3, 1],
                        },
                      }}
                    />
                  );
                })}

                {/* Quarter Final -> Semi Final Connectors */}
                {[0, 1].map((m) => {
                  const yTop = QF_CENTERS[m * 2];
                  const yBot = QF_CENTERS[m * 2 + 1];
                  const yMid = SF_CENTERS[m];
                  const d = `M ${col2Right} ${yTop} H ${elbow2X} V ${yBot} H ${col2Right} M ${elbow2X} ${yMid} H ${COL3_X}`;
                  return (
                    <motion.path
                      key={`qf-sf-${m}`}
                      d={d}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="5.5"
                      strokeLinecap="square"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{
                        pathLength: 1,
                        opacity: 0.96,
                        transition: {
                          duration: 0.5 * speed,
                          delay: (0.52 + m * 0.09) * speed,
                          ease: [0.16, 1, 0.3, 1],
                        },
                      }}
                    />
                  );
                })}

                {/* Semi Final -> Winner Champion Connector */}
                <motion.path
                  d={`M ${col3Right} ${SF_CENTERS[0]} H ${elbow3X} V ${SF_CENTERS[1]} H ${col3Right} M ${elbow3X} ${WIN_CENTER} H ${COL4_X}`}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="6"
                  strokeLinecap="square"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{
                    pathLength: 1,
                    opacity: 1,
                    transition: {
                      duration: 0.55 * speed,
                      delay: 0.74 * speed,
                      ease: [0.16, 1, 0.3, 1],
                    },
                  }}
                />
              </svg>

              {/* Column 1: 8 Round-1 Teams */}
              {bracket.round1.map((team, idx) => (
                <BracketSlotCard
                  key={`r1-${idx}`}
                  x={COL1_X}
                  centerY={R1_CENTERS[idx]}
                  width={COL1_W}
                  height={COL1_H}
                  tag={`M${idx + 1}`}
                  name={team}
                  delay={0.1 + idx * 0.04}
                  speed={speed}
                  preset={state.animationPreset}
                />
              ))}

              {/* Column 2: 4 Quarter Final Slots */}
              {bracket.quarterFinals.map((team, idx) => (
                <BracketSlotCard
                  key={`qf-${idx}`}
                  x={COL2_X}
                  centerY={QF_CENTERS[idx]}
                  width={COL2_W}
                  height={COL2_H}
                  tag={`QF${idx + 1}`}
                  name={team}
                  delay={0.38 + idx * 0.06}
                  speed={speed}
                  preset={state.animationPreset}
                />
              ))}

              {/* Column 3: 2 Semi Final Slots */}
              {bracket.semiFinals.map((team, idx) => (
                <BracketSlotCard
                  key={`sf-${idx}`}
                  x={COL3_X}
                  centerY={SF_CENTERS[idx]}
                  width={COL3_W}
                  height={COL3_H}
                  tag={`SF${idx + 1}`}
                  name={team}
                  delay={0.62 + idx * 0.08}
                  speed={speed}
                  preset={state.animationPreset}
                />
              ))}

              {/* Column 4: Winner Champion Slot */}
              <BracketSlotCard
                x={COL4_X}
                centerY={WIN_CENTER}
                width={COL4_W}
                height={COL4_H}
                tag="WIN"
                name={bracket.winner}
                delay={0.86}
                speed={speed}
                isWinner
                preset={state.animationPreset}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
