import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { BroadcastState } from '../types/fixture';
import { BracketBoard } from './BracketBoard';

interface FixtureBoardProps {
  state: BroadcastState;
  isPreview?: boolean;
}

const STADIUM_BG_URL = '/assets/aistudio/1777141946140_ba55c8f3.png';

export function FixtureBoard({ state, isPreview = false }: FixtureBoardProps) {
  if (state.boardMode === 'knockout-bracket') {
    return <BracketBoard state={state} isPreview={isPreview} />;
  }
  return <FixtureListBoard state={state} isPreview={isPreview} />;
}

function FixtureListBoard({ state, isPreview = false }: FixtureBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const canvasWidth = state.aspectMode === '1:1' ? 1080 : 1920;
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
  }, [canvasWidth, canvasHeight]);

  const isVisible = state.visibility === 'in';
  const speed = state.animationSpeed || 1;
  const matchCount = state.matches.length;
  const byTeamCount = state.showByTeams ? state.byTeams.length : 0;

  // Dynamically size rows so 1 to 16 matches + By Teams always fit inside 1080px height cleanly
  const byRows = byTeamCount > 0 ? Math.ceil(byTeamCount / 2) : 0;
  const totalLines = matchCount + (byRows > 0 ? byRows + 1.5 : 0);
  const isDense = totalLines > 13;
  const isExtraDense = totalLines > 17;

  const rowHeight = isExtraDense ? 36 : isDense ? 42 : 48;
  const rowGap = isExtraDense ? 5 : isDense ? 7 : 9;
  const teamFontSize = isExtraDense ? 23 : isDense ? 28 : 32;
  const tabFontSize = isExtraDense ? 16 : isDense ? 19 : 22;
  const byFontSize = isExtraDense ? 21 : isDense ? 25 : 28;
  const byHeight = isExtraDense ? 30 : isDense ? 36 : 42;

  const halfBy = Math.ceil(state.byTeams.length / 2);
  const leftByTeams = state.byTeams.slice(0, halfBy);
  const rightByTeams = state.byTeams.slice(halfBy);

  const boardWidth = state.aspectMode === '1:1' ? 960 : 1380;

  const getRowVariants = (index: number) => {
    if (state.animationPreset === 'broadcast-slam') {
      const direction = index % 2 === 0 ? -90 : 90;
      return {
        hidden: { opacity: 0, x: direction, scale: 0.94 },
        visible: {
          opacity: 1,
          x: 0,
          scale: 1,
          transition: {
            type: 'spring' as const,
            stiffness: 340 / speed,
            damping: 26,
            delay: (0.14 + index * 0.05) * speed,
          },
        },
        exit: {
          opacity: 0,
          x: -direction,
          scale: 0.95,
          transition: { duration: 0.28 * speed, delay: index * 0.02 * speed },
        },
      };
    }

    if (state.animationPreset === 'cinema-fade') {
      return {
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.45 * speed,
            ease: [0.16, 1, 0.3, 1] as const,
            delay: (0.12 + index * 0.045) * speed,
          },
        },
        exit: {
          opacity: 0,
          y: -14,
          transition: { duration: 0.26 * speed, delay: index * 0.015 * speed },
        },
      };
    }

    // Default: slanted-sweep (signature vMix broadcast wipe)
    return {
      hidden: { opacity: 0, x: -72, skewX: -8 },
      visible: {
        opacity: 1,
        x: 0,
        skewX: 0,
        transition: {
          duration: 0.48 * speed,
          ease: [0.16, 1, 0.3, 1] as const,
          delay: (0.15 + index * 0.055) * speed,
        },
      },
      exit: {
        opacity: 0,
        x: 72,
        skewX: 6,
        transition: {
          duration: 0.3 * speed,
          ease: [0.4, 0, 1, 1] as const,
          delay: Math.max(0, (matchCount - index) * 0.02 * speed),
        },
      },
    };
  };

  return (
    <div
      ref={containerRef}
      data-testid="fixture-board-stage"
      data-visibility={state.visibility}
      className={`relative w-full h-full overflow-hidden select-none ${
        state.bgMode === 'transparent'
          ? isPreview
            ? 'bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px] bg-zinc-950'
            : 'bg-transparent'
          : 'bg-[#110204]'
      }`}
    >
      {/* Scaled Broadcast Stage (absolute so it never pushes parent grid width) */}
      <div
        style={{
          width: `${canvasWidth}px`,
          height: `${canvasHeight}px`,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: 'center center',
        }}
        className="absolute left-1/2 top-1/2 overflow-hidden flex items-center justify-center"
      >
        {/* Stadium Backdrop */}
        <AnimatePresence>
          {state.bgMode === 'stadium' && (isVisible || isPreview) && (
            <motion.div
              key="stadium-backdrop"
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
              {/* Subtle atmospheric arena lighting vignette */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 42%, rgba(220,38,38,0.12) 0%, rgba(10,2,3,0.45) 85%, rgba(0,0,0,0.72) 100%)',
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Animated Main Broadcast Graphic */}
        <AnimatePresence mode="wait">
          {isVisible && (
            <motion.div
              key={`board-${state.sequenceId}`}
              initial="hidden"
              animate="visible"
              exit="exit"
              style={{ width: `${boardWidth}px` }}
              className="relative z-10 flex flex-col items-stretch py-3"
            >
              {/* Title + Red Banner */}
              <motion.div
                variants={{
                  hidden: { opacity: 0, scale: 1.12, y: -18 },
                  visible: {
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    transition: { duration: 0.52 * speed, ease: [0.16, 1, 0.3, 1] },
                  },
                  exit: {
                    opacity: 0,
                    scale: 0.94,
                    y: -24,
                    transition: { duration: 0.32 * speed },
                  },
                }}
                className="relative flex items-center justify-center mb-4 pt-1"
              >
                <h1
                  className="font-black uppercase tracking-[0.06em] leading-[0.86] text-center fixture-chrome-text scale-x-[1.35]"
                  style={{
                    fontFamily: "'Plus Jakarta Sans', 'Barlow Condensed', sans-serif",
                    fontSize: isExtraDense ? '106px' : isDense ? '118px' : '132px',
                  }}
                >
                  {state.headerTitle || 'FIXTURE'}
                </h1>

                {state.bannerText.trim().length > 0 && (
                  <motion.div
                    variants={{
                      hidden: { opacity: 0, scaleX: 0 },
                      visible: {
                        opacity: 1,
                        scaleX: 1,
                        transition: {
                          duration: 0.45 * speed,
                          delay: 0.1 * speed,
                          ease: [0.16, 1, 0.3, 1],
                        },
                      },
                      exit: {
                        opacity: 0,
                        scaleX: 0,
                        transition: { duration: 0.25 * speed },
                      },
                    }}
                    className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-[58%] py-1.5 px-8 text-center shadow-[0_6px_18px_rgba(0,0,0,0.65)] overflow-hidden"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(160,0,0,0.92) 0%, #cc0000 18%, #d60000 82%, rgba(160,0,0,0.92) 100%)',
                    }}
                  >
                    <span className="font-broadcast font-extrabold uppercase tracking-[0.06em] text-white text-[30px] leading-none block drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                      {state.bannerText}
                    </span>
                    <div className="sheen-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
                  </motion.div>
                )}
              </motion.div>

              {/* Column Headers (TEAM NAMES | TEAM NAMES) */}
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: -14 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.4 * speed, delay: 0.1 * speed },
                  },
                  exit: {
                    opacity: 0,
                    y: -10,
                    transition: { duration: 0.24 * speed },
                  },
                }}
                className="grid grid-cols-2 gap-8 mb-2.5"
              >
                <div className="bg-white text-zinc-950 font-broadcast font-extrabold uppercase text-center text-[31px] leading-tight py-1 shadow-[0_5px_12px_rgba(0,0,0,0.55)] tracking-[0.02em]">
                  {state.leftColumnHeader || 'TEAM NAMES'}
                </div>
                <div className="bg-white text-zinc-950 font-broadcast font-extrabold uppercase text-center text-[31px] leading-tight py-1 shadow-[0_5px_12px_rgba(0,0,0,0.55)] tracking-[0.02em]">
                  {state.rightColumnHeader || 'TEAM NAMES'}
                </div>
              </motion.div>

              {/* Match Rows */}
              <div className="flex flex-col" style={{ gap: `${rowGap}px` }}>
                {state.matches.map((match, idx) => (
                  <motion.div
                    key={match.id}
                    variants={getRowVariants(idx)}
                    className="grid grid-cols-2 gap-8"
                  >
                    {/* Left Team Card (Time + Team A) */}
                    <div
                      className="flex items-stretch filter drop-shadow-[0_5px_8px_rgba(0,0,0,0.68)]"
                      style={{ height: `${rowHeight}px` }}
                    >
                      <div
                        className="match-bar-red text-white font-broadcast font-bold flex items-center justify-center shrink-0 pr-3 pl-2 mr-[-16px] z-10"
                        style={{
                          width: '132px',
                          fontSize: `${tabFontSize}px`,
                          clipPath: 'polygon(12px 0, 100% 0, calc(100% - 18px) 100%, 0 100%, 0 10px)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        <span className="truncate">{match.time}</span>
                      </div>
                      <div
                        className="match-bar-white relative flex-1 flex items-center justify-center px-7 overflow-hidden"
                        style={{
                          clipPath: 'polygon(22px 0, 100% 0, calc(100% - 22px) 100%, 0 100%)',
                        }}
                      >
                        <span
                          className="font-broadcast font-extrabold uppercase text-zinc-950 leading-none text-center truncate tracking-[0.01em]"
                          style={{ fontSize: `${teamFontSize}px` }}
                        >
                          {match.teamA || 'TBA'}
                        </span>
                      </div>
                    </div>

                    {/* Right Team Card (V/s + Team B) */}
                    <div
                      className="flex items-stretch filter drop-shadow-[0_5px_8px_rgba(0,0,0,0.68)]"
                      style={{ height: `${rowHeight}px` }}
                    >
                      <div
                        className="match-bar-red text-white font-broadcast font-bold flex items-center justify-center shrink-0 pr-3 pl-2 mr-[-16px] z-10"
                        style={{
                          width: '96px',
                          fontSize: `${tabFontSize + 1}px`,
                          clipPath: 'polygon(12px 0, 100% 0, calc(100% - 18px) 100%, 0 100%, 0 10px)',
                        }}
                      >
                        <span>{state.vsLabel || 'V/s'}</span>
                      </div>
                      <div
                        className="match-bar-white relative flex-1 flex items-center justify-center px-7 overflow-hidden"
                        style={{
                          clipPath: 'polygon(22px 0, 100% 0, calc(100% - 22px) 100%, 0 100%)',
                        }}
                      >
                        <span
                          className="font-broadcast font-extrabold uppercase text-zinc-950 leading-none text-center truncate tracking-[0.01em]"
                          style={{ fontSize: `${teamFontSize}px` }}
                        >
                          {match.teamB || 'TBA'}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* BY TEAMS Section */}
              {state.showByTeams && state.byTeams.length > 0 && (
                <motion.div
                  variants={{
                    hidden: { opacity: 0, y: 28 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: 0.46 * speed,
                        delay: (0.2 + matchCount * 0.05) * speed,
                        ease: [0.16, 1, 0.3, 1],
                      },
                    },
                    exit: {
                      opacity: 0,
                      y: 28,
                      transition: { duration: 0.28 * speed },
                    },
                  }}
                  className="mt-3.5 flex flex-col gap-2"
                >
                  {/* BY TEAMS Header Bar */}
                  <div
                    className="relative flex items-center bg-white shadow-[0_5px_12px_rgba(0,0,0,0.68)] overflow-hidden"
                    style={{ height: `${rowHeight}px` }}
                  >
                    <div
                      className="by-teams-cap h-full shrink-0"
                      style={{
                        width: '24%',
                        clipPath: 'polygon(0 0, 100% 0, calc(100% - 30px) 100%, 0 100%)',
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="font-broadcast font-extrabold uppercase text-zinc-950 text-[34px] leading-none tracking-[0.02em]">
                        {state.byTeamsTitle || 'BY TEAMS'}
                      </span>
                    </div>
                  </div>

                  {/* Two-column numbered team bars */}
                  <div className="grid grid-cols-2 gap-6 px-3">
                    <div className="flex flex-col" style={{ gap: `${Math.max(4, rowGap - 2)}px` }}>
                      {leftByTeams.map((team, idx) => (
                        <motion.div
                          key={team.id}
                          variants={{
                            hidden: { opacity: 0, x: -24 },
                            visible: {
                              opacity: 1,
                              x: 0,
                              transition: {
                                duration: 0.35 * speed,
                                delay: (0.28 + matchCount * 0.05 + idx * 0.03) * speed,
                              },
                            },
                            exit: { opacity: 0, x: -20, transition: { duration: 0.2 * speed } },
                          }}
                          style={{ height: `${byHeight}px` }}
                          className="bg-white text-zinc-950 flex items-center px-4 shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
                        >
                          <span
                            className="font-broadcast font-extrabold uppercase leading-none truncate tracking-[0.01em]"
                            style={{ fontSize: `${byFontSize}px` }}
                          >
                            {idx + 1}. {team.name || 'TBA'}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                    <div className="flex flex-col" style={{ gap: `${Math.max(4, rowGap - 2)}px` }}>
                      {rightByTeams.map((team, idx) => (
                        <motion.div
                          key={team.id}
                          variants={{
                            hidden: { opacity: 0, x: 24 },
                            visible: {
                              opacity: 1,
                              x: 0,
                              transition: {
                                duration: 0.35 * speed,
                                delay: (0.28 + matchCount * 0.05 + idx * 0.03) * speed,
                              },
                            },
                            exit: { opacity: 0, x: 20, transition: { duration: 0.2 * speed } },
                          }}
                          style={{ height: `${byHeight}px` }}
                          className="bg-white text-zinc-950 flex items-center px-4 shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
                        >
                          <span
                            className="font-broadcast font-extrabold uppercase leading-none truncate tracking-[0.01em]"
                            style={{ fontSize: `${byFontSize}px` }}
                          >
                            {halfBy + idx + 1}. {team.name || 'TBA'}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
