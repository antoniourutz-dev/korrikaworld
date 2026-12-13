import React from 'react';
import { Lock, Route, Sparkles } from 'lucide-react';
import { GUARDIANS, GUARDIAN_LIST, GuardianId } from '../game/guardians';
import { MathDifficulty } from '../game/mathEngine';
import { getTopicOptionsForGuardian, TopicMode } from '../game/questionEngine';
import {
  ACCESSORIES,
  AccessoryId,
  buildAdventurePlan,
  computeLevelFromXp,
  GamePlayMode,
  getUnlockedAccessories,
  PersistedProgress,
  SpeedPreset,
} from '../game/rules';
import { GuardianAvatarSvg, TitleEmblemSvg } from './GameSvgIcons';

interface TitleOverlayProps {
  guardianId: GuardianId;
  playMode: GamePlayMode;
  topicMode: TopicMode;
  difficulty: MathDifficulty;
  speedPreset: SpeedPreset;
  accessory: AccessoryId;
  progress: PersistedProgress;
  onSelectGuardian: (id: GuardianId) => void;
  onSelectPlayMode: (mode: GamePlayMode) => void;
  onSelectTopic: (mode: TopicMode) => void;
  onSelectDifficulty: (diff: MathDifficulty) => void;
  onSelectSpeed: (preset: SpeedPreset) => void;
  onSelectAccessory: (acc: AccessoryId) => void;
  onStart: () => void;
}

const GUARDIAN_SHORT_SUBJECT: Record<GuardianId, string> = {
  ku: 'Mates',
  kimu: 'Mix',
  doinu: 'Música',
  bira: 'Euskara',
};

const DIFFICULTY_OPTIONS: Array<{ id: MathDifficulty; label: string }> = [
  { id: 'basico', label: 'Básico' },
  { id: 'medio', label: 'Medio' },
  { id: 'avanzado', label: 'Reto ?' },
];

const SPEED_OPTIONS: Array<{ id: SpeedPreset; label: string }> = [
  { id: 'entrenamiento', label: 'Entreno' },
  { id: 'tranquilo', label: 'Tranquilo' },
  { id: 'normal', label: 'Normal' },
  { id: 'rapido', label: 'Rápido' },
];

const ACCESSORY_SHORT_LABELS: Record<AccessoryId, string> = {
  none: 'Clásico',
  goggles: 'Gafas',
  cape: 'Capa',
  crown: 'Corona',
};

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  guardianId,
  playMode,
  topicMode,
  difficulty,
  speedPreset,
  accessory,
  progress,
  onSelectGuardian,
  onSelectPlayMode,
  onSelectTopic,
  onSelectDifficulty,
  onSelectSpeed,
  onSelectAccessory,
  onStart,
}) => {
  const activeGuardian = GUARDIANS[guardianId];
  const topicSpec = getTopicOptionsForGuardian(guardianId);
  const adventurePlan = buildAdventurePlan(guardianId);
  const startWorldPhases = adventurePlan.filter((p) => p.worldId === guardianId).slice(0, 3);
  const nextWorldNames = Array.from(
    new Set(adventurePlan.filter((p) => p.worldId !== guardianId).map((p) => GUARDIANS[p.worldId].name)),
  );
  const levelInfo = computeLevelFromXp(progress.xp);
  const unlockedAccessories = getUnlockedAccessories(progress.totalSolved);
  const xpRatio = Math.min(1, levelInfo.currentLevelXp / levelInfo.nextLevelXp);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3.5 sm:p-6">
      {/* Main asymmetric left panel leaving the right 55%+ open for the sunlit 3D city & guardian */}
      <div className="flex-1 flex items-center min-h-0">
        <section
          aria-label="Configuración de la carrera educativa"
          className="pointer-events-auto w-full max-w-[454px] max-h-[90vh] overflow-y-auto rounded-2xl border-2 border-[#6a8ed4] bg-[#0f1f40]/92 p-4 sm:p-5 shadow-[0_18px_48px_rgba(4,10,24,0.68)]"
        >
          {/* Bespoke SVG Title Lockup */}
          <div className="mb-2.5">
            <TitleEmblemSvg className="w-full max-w-[285px] h-auto mx-auto" />
            <p className="mt-0.5 text-center text-xs sm:text-sm font-medium text-[#d4e4ff]">
              ¡Corre por la ciudad aprendiendo mates, música y euskera!
            </p>
          </div>

          {/* Explorer Level & Unlockable 3D Guardian Accessories */}
          <div className="mb-3 rounded-xl border border-[#2d4880] bg-[#0b1630] px-3 py-2">
            <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
              <span className="flex items-center gap-1.5 text-[#ffe27a]">
                <Sparkles className="w-3.5 h-3.5" />
                Explorador Nivel {levelInfo.level}
              </span>
              <span className="text-[#9fc0f5] tabular-nums">
                {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP · {progress.totalSolved} retos
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#192d57] overflow-hidden mb-2">
              <div
                className="h-full bg-[#f5b427] transition-all duration-300"
                style={{ width: `${Math.max(6, xpRatio * 100)}%` }}
              />
            </div>
            <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label="Accesorio 3D del guardián">
              {ACCESSORIES.map((acc) => {
                const unlocked = unlockedAccessories.includes(acc.id);
                const selected = accessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!unlocked}
                    title={unlocked ? acc.label : `${acc.label}: ${acc.description}`}
                    onClick={() => unlocked && onSelectAccessory(acc.id)}
                    className={`flex items-center justify-center gap-1 py-1 px-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      selected
                        ? 'bg-[#2c5296] text-[#ffe27a] border border-[#ffe07d] cursor-pointer'
                        : unlocked
                          ? 'bg-[#15284f] text-[#cfe0ff] hover:bg-[#1f3970] border border-transparent cursor-pointer'
                          : 'bg-[#101e3b] text-[#647ca8] border border-transparent cursor-not-allowed'
                    }`}
                  >
                    {!unlocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                    <span>{ACCESSORY_SHORT_LABELS[acc.id]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Guardian & Biome World Picker */}
          <div className="mb-3">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold tracking-wide text-[#9db9eb] whitespace-nowrap">
                Guardián y Mundo
              </span>
              <span className="text-xs font-bold text-[#ffe07d] truncate">
                {activeGuardian.world}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Seleccionar guardián de IkasiGune"
              className="grid grid-cols-4 gap-1.5"
            >
              {GUARDIAN_LIST.map((g) => {
                const selected = g.id === guardianId;
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSelectGuardian(g.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-1 border-2 transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffe07d] ${
                      selected
                        ? 'border-[#ffe07d] bg-[#21396b] scale-[1.03] shadow-[0_4px_14px_rgba(0,0,0,0.4)]'
                        : 'border-[#2c4475] bg-[#16274b] hover:border-[#5779ba]'
                    }`}
                  >
                    <GuardianAvatarSvg id={g.id} className="w-9 h-9" />
                    <span className="font-display text-sm font-bold text-white leading-tight">
                      {g.name}
                    </span>
                    <span
                      className={`text-[10px] font-bold leading-none ${
                        selected ? 'text-[#ffe07d]' : 'text-[#9db9eb]'
                      }`}
                    >
                      {GUARDIAN_SHORT_SUBJECT[g.id]}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-[#cfe0ff] leading-snug">
              <strong className="text-[#ffe07d]">
                {activeGuardian.bonusTitle}:
              </strong>{' '}
              {activeGuardian.bonusDescription}
            </p>
          </div>

          {/* Game Mode Switcher: Progressive Adventure vs Free Run */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-[#9db9eb]">
                Modo de juego
              </span>
              <span className="text-[10px] font-semibold text-[#ffe07d]">
                {playMode === 'aventura'
                  ? `${adventurePlan.length} fases · De fácil a maestro`
                  : 'Elige tema y dificultad fijos'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 bg-[#0b1630] p-1 rounded-xl border border-[#2a4170]">
              <button
                type="button"
                data-testid="mode-aventura"
                onClick={() => onSelectPlayMode('aventura')}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  playMode === 'aventura'
                    ? 'bg-[#2c5296] text-[#ffe27a] shadow-sm'
                    : 'text-[#a3bde8] hover:text-white'
                }`}
              >
                Aventura por Fases
              </button>
              <button
                type="button"
                data-testid="mode-libre"
                onClick={() => onSelectPlayMode('libre')}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  playMode === 'libre'
                    ? 'bg-[#2c5296] text-white shadow-sm'
                    : 'text-[#a3bde8] hover:text-white'
                }`}
              >
                Modo Libre
              </button>
            </div>
          </div>

          {/* Decoupled Curriculum Topic, Academic Level, and Runner Pace */}
          <div className="space-y-2 mb-3.5">
            {playMode === 'aventura' ? (
              <div
                data-testid="adventure-roadmap"
                className="rounded-xl border border-[#2e4c85] bg-[#0b1630] px-3 py-2"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-[#9de8ff] mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Route className="w-3.5 h-3.5 shrink-0" />
                    Inicio en {activeGuardian.world}
                  </span>
                  <span className="text-[#ffe27a]">3 retos/fase</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  {startWorldPhases.map((step, idx) => (
                    <div
                      key={step.id}
                      className="rounded-lg bg-[#14254a] border border-[#2b4880] px-2 py-1 text-center"
                    >
                      <div className="font-bold text-white truncate">
                        {idx + 1}. {step.topicLabel}
                      </div>
                      <div className="text-[10px] font-semibold text-[#8ed8ff]">
                        {step.difficultyLabel}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-1.5 text-[10px] font-semibold text-[#a9c3ed] truncate">
                  Luego viajas a: {nextWorldNames.join(' → ')}
                </div>
              </div>
            ) : (
              <>
                <div>
                  <span className="block text-[11px] font-semibold text-[#9db9eb] mb-1">
                    {topicSpec.title}
                  </span>
                  {topicSpec.options.length > 1 ? (
                    <div className="grid grid-cols-4 gap-1 bg-[#0b1630] p-1 rounded-xl border border-[#2a4170]">
                      {topicSpec.options.map((opt) => {
                        const active = opt.id === topicMode;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onSelectTopic(opt.id)}
                            className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffe07d] ${
                              active
                                ? 'bg-[#2c5296] text-white shadow-sm'
                                : 'text-[#a3bde8] hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="bg-[#0b1630] px-3 py-1.5 rounded-xl border border-[#2a4170] flex items-center justify-between text-xs font-semibold text-[#d9ecff]">
                      <span>{topicSpec.options[0].label}</span>
                      <span className="text-[#a8e66f]">Rotación automática</span>
                    </div>
                  )}
                </div>

                {/* Academic Difficulty (decoupled from game speed) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-semibold text-[#9db9eb]">
                      Nivel de preguntas
                    </span>
                    <span className="text-[10px] text-[#8db0e8]">
                      Independiente de la velocidad
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-[#0b1630] p-1 rounded-xl border border-[#2a4170]">
                    {DIFFICULTY_OPTIONS.map((opt) => {
                      const active = opt.id === difficulty;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectDifficulty(opt.id)}
                          className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffe07d] ${
                            active
                              ? 'bg-[#2c5296] text-white shadow-sm'
                              : 'text-[#a3bde8] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Runner Pace including Training Mode */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-[#9db9eb]">
                  Ritmo de carrera
                </span>
                <span className="text-[10px] font-semibold text-[#7ae7ff]">
                  {speedPreset === 'entrenamiento'
                    ? 'Sin perder vidas · Ideal para practicar'
                    : speedPreset === 'tranquilo'
                      ? 'Ritmo suave con tiempo extra'
                      : speedPreset === 'rapido'
                        ? 'Velocidad turbo de arcade'
                        : 'Equilibrado'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1 bg-[#0b1630] p-1 rounded-xl border border-[#2a4170]">
                {SPEED_OPTIONS.map((opt) => {
                  const active = opt.id === speedPreset;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectSpeed(opt.id)}
                      className={`py-1.5 px-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffe07d] ${
                        active
                          ? opt.id === 'entrenamiento'
                            ? 'bg-[#0e7490] text-white shadow-sm'
                            : 'bg-[#2c5296] text-white shadow-sm'
                          : 'text-[#a3bde8] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary Start CTA */}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="w-full py-3 px-6 rounded-xl bg-[#f5b427] hover:bg-[#ffc642] active:translate-y-[1px] text-[#111c36] font-display text-xl font-bold tracking-wide border-2 border-[#fff0b3] shadow-[0_5px_0_#9e6809] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            {speedPreset === 'entrenamiento' ? '¡Empezar entrenamiento!' : '¡A correr!'}
          </button>

          {/* Quiet unboxed local best stats */}
          {progress.bestScore > 0 && (
            <div className="mt-2.5 flex items-center justify-center gap-3 text-[11px] text-[#a9c3ed] tabular-nums">
              <span>Mejor: {progress.bestScore.toLocaleString('es-ES')}</span>
              <span aria-hidden="true">·</span>
              <span>Racha máx: {progress.bestStreak}</span>
              <span aria-hidden="true">·</span>
              <span>Misiones: {progress.completedMissions}</span>
            </div>
          )}
        </section>
      </div>

      {/* Single flat control hint strip in bottom safe margin with crisp contrast over daylight roads */}
      <div className="flex justify-center">
        <p className="hidden sm:inline-block rounded-xl bg-[#0d1c3a]/82 border border-[#4c6ba8]/70 px-4 py-1 text-xs font-semibold text-[#e6f0ff] whitespace-nowrap shadow-[0_4px_14px_rgba(4,10,24,0.45)]">
          ← → / A D Carril · ↑ / Espacio Saltar · ↓ Agacharse · Shift Aero-Tabla · E Poción · Q Melodía
        </p>
        <p className="sm:hidden inline-block rounded-xl bg-[#0d1c3a]/82 border border-[#4c6ba8]/70 px-3 py-1 text-xs font-semibold text-[#e6f0ff] whitespace-nowrap">
          Desliza en pantalla para moverte, saltar o agacharte
        </p>
      </div>
    </div>
  );
};
