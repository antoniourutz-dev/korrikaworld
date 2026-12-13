import React from 'react';
import {
  Volume2,
  VolumeX,
  Music,
  Pause,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Target,
  Infinity as InfinityIcon,
  Sparkles,
  Zap,
  Magnet,
  Flame,
  Lightbulb,
  ShieldAlert,
  Star,
  Compass,
} from 'lucide-react';
import { HudSnapshot } from '../game/RunnerEngine';
import {
  ACADEMIC_MISTAKES_PER_LIFE,
  DISTRICT_META,
  HOVERBOARD_DURATION_SECONDS,
  POTION_MAX_CHARGE,
} from '../game/rules';
import { SUBJECT_ACCENT_HEX } from '../game/questionEngine';
import {
  CoinSvg,
  EuskaraLeafSvg,
  GuardianAvatarSvg,
  HeartSocketSvg,
  MusicNoteSvg,
  PotionVialSvg,
  ShieldSocketSvg,
} from './GameSvgIcons';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onPause: () => void;
  onRestart: () => void;
  onUsePotion: () => void;
  onTriggerHoverboard: () => void;
  onReplayAudio: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onSlide: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onToggleMute,
  onToggleMusic,
  onPause,
  onRestart,
  onUsePotion,
  onTriggerHoverboard,
  onReplayAudio,
  onMoveLeft,
  onMoveRight,
  onJump,
  onSlide,
}) => {
  const {
    stats,
    guardianId,
    activeQuestion,
    questionProgress,
    feedback,
    missionToast,
    eventBanner,
    bossState,
    muted,
    musicEnabled,
    hitFlash,
  } = hud;
  const potionReady =
    stats.potionCharge >= POTION_MAX_CHARGE && stats.potionActiveRemaining <= 0;
  const potionActive = stats.potionActiveRemaining > 0;
  const hoverActive = stats.hoverboardRemaining > 0;
  const hoverReady = !hoverActive && stats.hoverboardCooldown <= 0;
  const feverActive = stats.feverRemaining > 0;
  const magnetActive = stats.magnetRemaining > 0;
  const star2xActive = stats.multiplier2xRemaining > 0;
  const lowHp = !stats.trainingMode && stats.lives === 1 && stats.shields === 0;
  const hasAudioCue = Boolean(
    activeQuestion &&
      ((activeQuestion.audioCueNotes && activeQuestion.audioCueNotes.length > 0) ||
        activeQuestion.audioCueHz),
  );
  const showSmartHint = Boolean(
    activeQuestion?.hint && (activeQuestion.isReview || stats.trainingMode),
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Subtle damage flash, critical low HP, or Golden Knowledge Fever peripheral glow */}
      {(hitFlash > 0.05 || lowHp || feverActive) && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            boxShadow:
              hitFlash > 0.05
                ? `inset 0 0 90px rgba(244, 63, 94, ${Math.min(0.65, hitFlash * 0.7)})`
                : feverActive
                  ? 'inset 0 0 85px rgba(255, 210, 64, 0.34)'
                  : 'inset 0 0 70px rgba(244, 63, 94, 0.28)',
          }}
        />
      )}

      {/* Top Row: 3 compact perimeter clusters leaving >=85% center playfield unobstructed */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Vitality, Aero-Tabla Hoverboard, Potion, Power-Ups & Active Mission */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#5c7ab8] bg-[#132347]/92 px-3 py-1.5 shadow-[0_6px_18px_rgba(4,10,24,0.45)]">
            <GuardianAvatarSvg id={guardianId} className="w-9 h-9 shrink-0" />
            {stats.trainingMode ? (
              <div
                className="flex items-center gap-1.5 text-xs font-bold text-[#7ae7ff]"
                aria-label="Modo entrenamiento sin pérdida de vidas"
              >
                <InfinityIcon className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Entreno</span>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                <div
                  className="flex items-center gap-1"
                  aria-label={`Vidas: ${stats.lives} de ${stats.maxLives}`}
                >
                  {Array.from({ length: stats.maxLives }).map((_, idx) => (
                    <HeartSocketSvg
                      key={idx}
                      filled={idx < stats.lives}
                      className="w-5 h-5 sm:w-6 sm:h-6"
                    />
                  ))}
                  {stats.shields > 0 && (
                    <div
                      className="ml-0.5 flex items-center gap-0.5"
                      aria-label={`Escudos activos: ${stats.shields}`}
                    >
                      {Array.from({ length: stats.shields }).map((_, sIdx) => (
                        <ShieldSocketSvg key={sIdx} className="w-5 h-5 sm:w-6 sm:h-6" />
                      ))}
                    </div>
                  )}
                </div>

                {/* 4-Mistake Danger Meter (4 academic errors = -1 life) */}
                <div
                  data-testid="mistakes-meter"
                  title={`Fallos de elección: ${stats.academicMistakesMeter} de ${ACADEMIC_MISTAKES_PER_LIFE} (al 4.º pierdes 1 vida)`}
                  aria-label={`Fallos acumulados: ${stats.academicMistakesMeter} de ${ACADEMIC_MISTAKES_PER_LIFE}`}
                  className="flex items-center gap-1.5"
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#b7cdef] leading-none">
                    Fallos
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: ACADEMIC_MISTAKES_PER_LIFE }).map(
                      (_, mIdx) => {
                        const filled = mIdx < stats.academicMistakesMeter;
                        const danger =
                          stats.academicMistakesMeter >=
                          ACADEMIC_MISTAKES_PER_LIFE - 1;
                        return (
                          <span
                            key={mIdx}
                            className={`h-2 w-3.5 rounded-sm border transition-colors ${
                              filled
                                ? danger
                                  ? 'border-[#ff9bb0] bg-[#ff3b5c]'
                                  : 'border-[#ffe28a] bg-[#ff9f1c]'
                                : 'border-[#3c568c] bg-[#0d1a36]'
                            }`}
                          />
                        );
                      },
                    )}
                  </div>
                  <span className="text-[10px] font-bold tabular-nums text-[#dce9ff] leading-none">
                    {stats.academicMistakesMeter}/{ACADEMIC_MISTAKES_PER_LIFE}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Power-Up Row: Aero-Tabla (Shift) + Elixir Potion (E) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hoverboard-btn"
              disabled={!hoverReady}
              onClick={(e) => {
                e.currentTarget.blur();
                onTriggerHoverboard();
              }}
              aria-label={
                hoverActive
                  ? `Aero-Tabla activa ${stats.hoverboardRemaining.toFixed(1)} segundos`
                  : hoverReady
                    ? 'Activar Aero-Tabla (tecla Shift)'
                    : `Aero-Tabla recargando ${Math.ceil(stats.hoverboardCooldown)} segundos`
              }
              className={`pointer-events-auto flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 text-[11px] font-bold transition-transform duration-150 ${
                hoverActive
                  ? 'border-[#5ef2ff] bg-[#0e5a78]/95 text-[#e6fcff] shadow-[0_0_14px_rgba(56,226,255,0.5)]'
                  : hoverReady
                    ? 'border-[#38e2ff] bg-[#143766]/94 text-[#e0f8ff] hover:scale-[1.03] cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.4)]'
                    : 'border-[#334b7a] bg-[#101e3d]/85 text-[#8ca8db] cursor-default'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#5ef2ff] shrink-0" />
              <span className="whitespace-nowrap tabular-nums">
                {hoverActive
                  ? `Tabla ${stats.hoverboardRemaining.toFixed(1)}s`
                  : hoverReady
                    ? 'Tabla [Shift]'
                    : `Tabla ${Math.ceil(stats.hoverboardCooldown)}s`}
              </span>
              {hoverActive && (
                <span className="h-1.5 w-8 rounded-full bg-[#0a2f42] overflow-hidden">
                  <span
                    className="block h-full bg-[#5ef2ff]"
                    style={{
                      width: `${Math.min(100, (stats.hoverboardRemaining / HOVERBOARD_DURATION_SECONDS) * 100)}%`,
                    }}
                  />
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              disabled={!potionReady}
              onClick={(e) => {
                e.currentTarget.blur();
                onUsePotion();
              }}
              aria-label={
                potionActive
                  ? `Impulso de poción activo ${stats.potionActiveRemaining.toFixed(1)} segundos`
                  : potionReady
                    ? 'Activar poción mágica (tecla E)'
                    : `Carga de poción ${stats.potionCharge} de ${POTION_MAX_CHARGE}`
              }
              className={`pointer-events-auto flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 text-[11px] font-bold transition-transform duration-150 ${
                potionActive
                  ? 'border-[#ffd866] bg-[#5e233b]/95 text-[#fff0c2]'
                  : potionReady
                    ? 'border-[#ff8aa0] bg-[#4f1d35]/95 text-white hover:scale-[1.03] cursor-pointer shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                    : 'border-[#3d5991] bg-[#132347]/90 text-[#cfe0ff] cursor-default'
              }`}
            >
              <PotionVialSvg
                className="w-4 h-4 shrink-0"
                fillRatio={
                  potionActive
                    ? stats.potionActiveRemaining / 6.5
                    : stats.potionCharge / POTION_MAX_CHARGE
                }
              />
              <span className="whitespace-nowrap tabular-nums">
                {potionActive
                  ? `¡Poción ${stats.potionActiveRemaining.toFixed(1)}s!`
                  : potionReady
                    ? 'Poción [E]'
                    : `${stats.potionCharge}/${POTION_MAX_CHARGE}`}
              </span>
            </button>
          </div>

          {/* Active Fever, 2x Star & Magnet Status Chips */}
          {(feverActive || magnetActive || star2xActive) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {feverActive && (
                <div className="flex items-center gap-1 rounded-lg border border-[#ffe27a] bg-[#5c3c09]/92 px-2 py-0.5 text-[11px] font-extrabold text-[#ffe46b] tabular-nums">
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span>¡FIEBRE ×2! {stats.feverRemaining.toFixed(1)}s</span>
                </div>
              )}
              {star2xActive && (
                <div className="flex items-center gap-1 rounded-lg border border-[#ffe27a] bg-[#4a3208]/92 px-2 py-0.5 text-[11px] font-extrabold text-[#ffe97a] tabular-nums">
                  <Star className="w-3.5 h-3.5 shrink-0 fill-[#ffe27a]" />
                  <span>×2 PUNTOS {stats.multiplier2xRemaining.toFixed(1)}s</span>
                </div>
              )}
              {magnetActive && !feverActive && (
                <div className="flex items-center gap-1 rounded-lg border border-[#5ef2ff] bg-[#103b5c]/92 px-2 py-0.5 text-[11px] font-bold text-[#9cf4ff] tabular-nums">
                  <Magnet className="w-3.5 h-3.5 shrink-0" />
                  <span>Imán {stats.magnetRemaining.toFixed(1)}s</span>
                </div>
              )}
            </div>
          )}

          {/* Adventure Phase Progress Tracker */}
          {stats.playMode === 'aventura' && (
            <div
              data-testid="adventure-phase-tracker"
              className="flex items-center gap-2 rounded-xl border border-[#4a6eb5] bg-[#102247]/92 px-2.5 py-1 text-[11px] font-bold text-[#e6f1ff] max-w-[285px]"
            >
              <Compass className="w-3.5 h-3.5 text-[#5ef2ff] shrink-0" />
              <span className="truncate">
                Fase {stats.phaseIndex + 1}/{stats.phaseTotal} · {stats.activePhaseLabel}
              </span>
              <div className="ml-auto flex items-center gap-0.5 shrink-0">
                {Array.from({ length: stats.phaseTargetSolves }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-2.5 rounded-sm ${
                      idx < stats.phaseSolves ? 'bg-[#8ef5a8]' : 'bg-[#284275]'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Active Run Mission Tracker (compact, unobtrusive) */}
          <div
            data-testid="hud-mission"
            className={`hidden sm:flex items-center gap-2 rounded-xl border px-2.5 py-1 text-[11px] font-semibold max-w-[285px] ${
              stats.mission.completed
                ? 'border-[#8df7b2] bg-[#144a34]/90 text-[#e8fff0]'
                : 'border-[#35518a] bg-[#102042]/88 text-[#cfe0ff]'
            }`}
          >
            {stats.mission.completed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#8df7b2] shrink-0" />
            ) : (
              <Target className="w-3.5 h-3.5 text-[#ffe07d] shrink-0" />
            )}
            <span className="truncate">{stats.mission.label}</span>
            <span className="ml-auto font-bold tabular-nums text-[#ffe07d] shrink-0">
              {Math.min(stats.mission.current, stats.mission.target)}/{stats.mission.target}
            </span>
          </div>
        </div>

        {/* Top-Right: Tabular-nums Score, Streak, Coins & Compact Square Utility Buttons */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-3.5 rounded-2xl border-2 border-[#5c7ab8] bg-[#132347]/92 px-3.5 py-1.5 shadow-[0_6px_18px_rgba(4,10,24,0.45)]">
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#9bb8eb] leading-none">
                  Puntos
                </div>
                <div
                  data-testid="hud-score"
                  className="font-display text-2xl font-bold text-[#ffe27a] tabular-nums leading-tight text-stroke-sm"
                >
                  {Math.round(stats.score).toLocaleString('es-ES')}
                </div>
              </div>

              <div className="h-7 w-px bg-[#37548c]" aria-hidden="true" />

              <div className="flex items-center gap-2.5 text-xs font-bold tabular-nums text-[#e8f1ff]">
                <span className="flex items-center gap-1" title="Monedas">
                  <CoinSvg className="w-4 h-4" />
                  {stats.coins}
                </span>
                <span
                  className="text-[#8ef5a8]"
                  data-testid="hud-solved"
                  title="Retos resueltos"
                >
                  {stats.solvedCount}✓
                </span>
                {stats.multiplier > 1 && (
                  <span className="font-display text-sm text-[#ffd866]">
                    ×{stats.multiplier}
                  </span>
                )}
              </div>
            </div>

            {/* Utility icon buttons: Music groove, SFX mute, Pause, Restart */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                aria-label={musicEnabled ? 'Silenciar música de fondo' : 'Activar música de fondo'}
                title={musicEnabled ? 'Música ON' : 'Música OFF'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMusic();
                }}
                className={`w-9 h-9 rounded-xl border-2 flex items-center justify-center cursor-pointer ${
                  musicEnabled && !muted
                    ? 'border-[#5c86d6] bg-[#183369]/92 text-[#ffe27a] hover:bg-[#22458a]'
                    : 'border-[#3d5482] bg-[#101d3b]/90 text-[#7d95c4] hover:bg-[#192c54]'
                }`}
              >
                <Music className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label={muted ? 'Activar sonido (M)' : 'Silenciar sonido (M)'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-9 h-9 rounded-xl border-2 border-[#4f6da8] bg-[#132347]/92 hover:bg-[#1e366b] text-[#e6f0ff] flex items-center justify-center cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Pausar juego (P)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                className="w-9 h-9 rounded-xl border-2 border-[#4f6da8] bg-[#132347]/92 hover:bg-[#1e366b] text-[#e6f0ff] flex items-center justify-center cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Reiniciar carrera (R)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="w-9 h-9 rounded-xl border-2 border-[#4f6da8] bg-[#132347]/92 hover:bg-[#1e366b] text-[#e6f0ff] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="text-xs font-bold text-[#ffffff] tabular-nums text-stroke-dark pr-1">
            {DISTRICT_META[stats.districtIndex].name.split('·')[0].trim()} ·{' '}
            {Math.round(stats.distance)} m · Racha {stats.streak} · +{stats.xpEarned} XP
          </div>
        </div>
      </div>

      {/* Iconic Framed Educational Challenge Plaque + Boss Bar + Event Banners */}
      <div className="fixed top-16 sm:top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none w-full max-w-[454px] px-3">
        {/* Active District Mega-Boss Drone Energy Bar */}
        {bossState && bossState.active && (
          <div
            data-testid="boss-hud-bar"
            className="w-full rounded-xl border-2 border-[#ff6b8b] bg-[#361124]/95 px-3.5 py-1.5 flex items-center gap-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.6)]"
          >
            <ShieldAlert className="w-4 h-4 text-[#ff8aa0] shrink-0" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#ffd9e2] whitespace-nowrap">
              {bossState.name}
            </span>
            <div className="flex-1 flex gap-1.5">
              {Array.from({ length: bossState.maxHp }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-2.5 flex-1 rounded-sm border border-[#1a0812] ${
                    idx < bossState.hp ? 'bg-[#ff4d6d]' : 'bg-[#2a1220]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-bold text-[#ffe27a] tabular-nums">
              {bossState.hp}/{bossState.maxHp}
            </span>
          </div>
        )}

        {activeQuestion && (
          <div
            data-testid="math-equation-banner"
            className="w-full rounded-2xl border-[3px] bg-[#163363]/95 px-4 py-2 shadow-[0_10px_28px_rgba(4,12,28,0.65),inset_0_2px_0_rgba(255,255,255,0.28)]"
            style={{ borderColor: SUBJECT_ACCENT_HEX[activeQuestion.subject] }}
          >
            <div className="flex items-center justify-center gap-3">
              {activeQuestion.subject === 'music' ? (
                <MusicNoteSvg className="w-9 h-9 shrink-0" />
              ) : activeQuestion.subject === 'euskara' ? (
                <EuskaraLeafSvg className="w-9 h-9 shrink-0" />
              ) : (
                <PotionVialSvg className="w-9 h-9 shrink-0" fillRatio={0.78} />
              )}
              <div className="flex flex-col items-center min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-[0.12em] leading-none"
                    style={{ color: SUBJECT_ACCENT_HEX[activeQuestion.subject] }}
                  >
                    {activeQuestion.subjectLabel} · {activeQuestion.mechanicLabel}
                  </span>
                  {activeQuestion.isReview && (
                    <span className="rounded bg-[#f5b427] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#111c36] leading-none">
                      Repaso
                    </span>
                  )}
                </div>
                <div
                  className={`font-display font-bold tracking-wide text-white text-stroke-dark tabular-nums text-center leading-tight ${
                    activeQuestion.prompt.length <= 12
                      ? 'text-3xl sm:text-4xl whitespace-nowrap'
                      : activeQuestion.prompt.length <= 20
                        ? 'text-xl sm:text-2xl whitespace-nowrap'
                        : 'text-base sm:text-xl'
                  }`}
                >
                  {activeQuestion.prompt}
                </div>
              </div>

              {/* Dedicated Replay Melody Button for Doinu auditory challenges */}
              {hasAudioCue && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onReplayAudio();
                  }}
                  title="Repetir melodía (tecla Q)"
                  aria-label="Repetir melodía musical (tecla Q)"
                  className="pointer-events-auto flex flex-col items-center justify-center rounded-xl border border-[#ffe07d] bg-[#2a4a85] hover:bg-[#3860ab] px-2 py-1 text-[#ffe07d] cursor-pointer shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  <span className="text-[9px] font-extrabold leading-none mt-0.5">[Q]</span>
                </button>
              )}
            </div>

            {/* Smart Pedagogical Micro-Hint during Training Mode or Adaptive Review */}
            {showSmartHint && (
              <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#ffe89e] text-center">
                <Lightbulb className="w-3.5 h-3.5 shrink-0 text-[#ffd859]" />
                <span>Pista: {activeQuestion.hint}</span>
              </div>
            )}

            {/* Challenge approach gauge */}
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#0e1f40] overflow-hidden">
              <div
                className="h-full transition-transform duration-75 origin-left"
                style={{
                  backgroundColor: SUBJECT_ACCENT_HEX[activeQuestion.subject],
                  transform: `scaleX(${Math.max(0.05, questionProgress)})`,
                }}
              />
            </div>
          </div>
        )}

        {/* Pedagogical Feedback Banner (with 4-Mistake Life Loss warning) */}
        {feedback && (
          <div
            key={feedback.id}
            data-testid="math-feedback"
            className={`rounded-xl border-2 px-4 py-1.5 font-display text-sm sm:text-base font-bold shadow-[0_6px_18px_rgba(4,10,24,0.55)] text-center ${
              feedback.correct
                ? 'border-[#8df7b2] bg-[#144a34]/95 text-[#e8fff0]'
                : feedback.lifeLostFromMistakes
                  ? 'border-[#ff6b8b] bg-[#4f1328]/95 text-[#ffe6ec]'
                  : 'border-[#ffd07d] bg-[#4a2b14]/95 text-[#fff2d6]'
            }`}
          >
            {feedback.correct
              ? feedback.isReview
                ? `¡Dominado! ${feedback.equation} (+${feedback.points})`
                : `¡Genial! ${feedback.equation} (+${feedback.points})`
              : feedback.lifeLostFromMistakes
                ? `¡${ACADEMIC_MISTAKES_PER_LIFE} fallos! -1 vida · Era ${feedback.equation}`
                : stats.trainingMode
                  ? `¡Casi! Era ${feedback.equation} · Lo repasaremos`
                  : `¡Casi! Era ${feedback.equation} · Fallo ${feedback.mistakesCount ?? stats.academicMistakesMeter}/${ACADEMIC_MISTAKES_PER_LIFE}`}
          </div>
        )}

        {/* High-Impact Arcade Event Banner (Fever, Boss, District Shift, Hoverboard, Boost) */}
        {eventBanner && (
          <div
            key={eventBanner.id}
            data-testid="event-banner"
            className={`rounded-xl border-2 px-4 py-1.5 text-center shadow-[0_8px_24px_rgba(4,10,24,0.65)] ${
              eventBanner.tone === 'fever'
                ? 'border-[#ffe27a] bg-[#5e3b08]/95 text-[#fff4c2]'
                : eventBanner.tone === 'boss'
                  ? 'border-[#ff6b8b] bg-[#4f1328]/95 text-[#ffe6ec]'
                  : eventBanner.tone === 'district'
                    ? 'border-[#8fb8ff] bg-[#182e63]/95 text-[#e8f2ff]'
                    : 'border-[#5ef2ff] bg-[#0e4466]/95 text-[#e0fbff]'
            }`}
          >
            <div className="font-display text-sm sm:text-base font-bold leading-tight">
              {eventBanner.title}
            </div>
            {eventBanner.subtitle && (
              <div className="text-[11px] font-semibold opacity-95">
                {eventBanner.subtitle}
              </div>
            )}
          </div>
        )}

        {/* Celebratory Mission Completion Toast */}
        {missionToast && (
          <div
            key={missionToast.id}
            data-testid="mission-toast"
            className="flex items-center gap-2 rounded-xl border-2 border-[#ffe27a] bg-[#243d73]/96 px-4 py-1.5 text-sm font-bold text-[#ffe27a] shadow-[0_8px_22px_rgba(4,10,24,0.6)]"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>¡Misión completada! +{missionToast.xp} XP</span>
          </div>
        )}
      </div>

      {/* Mobile-only unobtrusive corner touch buttons (desktop stays pure 3D viewport) */}
      <div className="md:hidden pointer-events-auto flex items-end justify-between pb-1">
        <div className="flex gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Mover a la izquierda"
            onClick={onMoveLeft}
            className="w-13 h-13 rounded-2xl border-2 border-[#6a88c4] bg-[#132347]/88 active:bg-[#2a4a8a] text-white flex items-center justify-center"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Mover a la derecha"
            onClick={onMoveRight}
            className="w-13 h-13 rounded-2xl border-2 border-[#6a88c4] bg-[#132347]/88 active:bg-[#2a4a8a] text-white flex items-center justify-center"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Agacharse"
            onClick={onSlide}
            className="w-13 h-13 rounded-2xl border-2 border-[#6a88c4] bg-[#132347]/88 active:bg-[#2a4a8a] text-white flex items-center justify-center"
          >
            <ArrowDown className="w-6 h-6" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Saltar"
            onClick={onJump}
            className="w-13 h-13 rounded-2xl border-2 border-[#ffe07d] bg-[#243d73]/92 active:bg-[#385da8] text-[#ffe07d] flex items-center justify-center"
          >
            <ArrowUp className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};
