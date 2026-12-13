import React from 'react';
import { CheckCircle2, Sparkles, Target } from 'lucide-react';
import { GUARDIANS, GuardianId } from '../game/guardians';
import {
  PortalQuestion,
  QuestionSubject,
  SUBJECT_ACCENT_HEX,
  SUBJECT_LABELS,
} from '../game/questionEngine';
import {
  computeAccuracyPercent,
  earnedXp,
  computeLevelFromXp,
  PersistedProgress,
  RunStats,
} from '../game/rules';
import { GuardianPortrait } from './GuardianPortrait';

interface PauseModalProps {
  guardianId: GuardianId;
  stats: RunStats;
  onResume: () => void;
  onRestart: () => void;
  onFinishRun: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  guardianId,
  stats,
  onResume,
  onRestart,
  onFinishRun,
  onReturnTitle,
}) => {
  const guardian = GUARDIANS[guardianId];
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#071022]/72 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="w-full max-w-[395px] max-h-[92dvh] overflow-y-auto rounded-2xl border-2 border-[#6d8cc9] bg-[#122244] p-5 sm:p-6 shadow-[0_22px_54px_rgba(3,8,20,0.8)]"
      >
        <div className="flex items-center gap-3 mb-4">
          <GuardianPortrait id={guardianId} className="w-12 h-12 shrink-0" />
          <div>
            <h2
              id="pause-title"
              className="font-display text-2xl font-bold text-white leading-tight"
            >
              Juego en pausa
            </h2>
            <p className="text-xs font-medium text-[#a5c0ed]">
              {guardian.name} ·{' '}
              {stats.playMode === 'aventura'
                ? `Fase ${stats.phaseIndex + 1}/${stats.phaseTotal} (${stats.activePhaseLabel})`
                : guardian.world}
              {stats.trainingMode ? ' · Entreno' : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3.5">
          <div className="rounded-xl bg-[#0d1934] border border-[#2a4275] p-2.5 text-center">
            <div className="text-[11px] font-semibold text-[#96b2e6]">Puntos</div>
            <div className="font-display text-lg font-bold text-[#ffe27a] tabular-nums">
              {Math.round(stats.score).toLocaleString('es-ES')}
            </div>
          </div>
          <div className="rounded-xl bg-[#0d1934] border border-[#2a4275] p-2.5 text-center">
            <div className="text-[11px] font-semibold text-[#96b2e6]">Resueltas</div>
            <div className="font-display text-lg font-bold text-[#8ef5a8] tabular-nums">
              {stats.solvedCount}
            </div>
          </div>
          <div className="rounded-xl bg-[#0d1934] border border-[#2a4275] p-2.5 text-center">
            <div className="text-[11px] font-semibold text-[#96b2e6]">XP ganada</div>
            <div className="font-display text-lg font-bold text-[#7ad8ff] tabular-nums">
              +{earnedXp(stats)}
            </div>
          </div>
        </div>

        {/* Mission Status */}
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-[#0d1830] border border-[#2a4275] px-3 py-2 text-xs text-[#d6e6ff]">
          {stats.mission.completed ? (
            <CheckCircle2 className="w-4 h-4 text-[#8df7b2] shrink-0" />
          ) : (
            <Target className="w-4 h-4 text-[#ffe07d] shrink-0" />
          )}
          <span className="truncate">{stats.mission.label}</span>
          <span className="ml-auto font-bold tabular-nums text-[#ffe07d]">
            {Math.min(stats.mission.current, stats.mission.target)}/{stats.mission.target}
          </span>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onResume();
            }}
            className="w-full py-3 px-4 rounded-xl bg-[#f5b427] hover:bg-[#ffc642] text-[#111c36] font-display text-lg font-bold border-2 border-[#fff0b3] shadow-[0_4px_0_#9e6809] cursor-pointer"
          >
            Reanudar
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="py-2.5 px-3 rounded-xl bg-[#1e366b] hover:bg-[#2a498c] text-white text-sm font-semibold border border-[#4f6da8] cursor-pointer"
            >
              Reiniciar
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onFinishRun();
              }}
              className="py-2.5 px-3 rounded-xl bg-[#164a46] hover:bg-[#1e615c] text-[#d9fff8] text-sm font-semibold border border-[#3aa69b] cursor-pointer"
            >
              Ver resumen
            </button>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnTitle();
            }}
            className="w-full py-2 px-3 rounded-xl bg-[#17284d] hover:bg-[#213869] text-[#cfe0ff] text-xs font-semibold border border-[#3a558c] cursor-pointer"
          >
            Volver al inicio y guardar
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  onListen: (question: PortalQuestion) => void;
  guardianId: GuardianId;
  stats: RunStats;
  progress: PersistedProgress;
  onRestart: () => void;
  onReturnTitle: () => void;
}

const SUBJECT_ORDER: QuestionSubject[] = ['math', 'music', 'euskara'];

export const GameOverModal: React.FC<GameOverModalProps> = ({
  onListen,
  guardianId,
  stats,
  progress,
  onRestart,
  onReturnTitle,
}) => {
  const guardian = GUARDIANS[guardianId];
  const accuracy = computeAccuracyPercent(stats.solvedCount, stats.attemptedCount);
  const levelInfo = computeLevelFromXp(progress.xp);

  const activeMasterySubjects = SUBJECT_ORDER.filter(
    (s) => (progress.subjectMastery[s]?.attempted ?? 0) > 0,
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#071022]/78 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
        className="w-full max-w-[446px] max-h-[92dvh] overflow-y-auto rounded-2xl border-2 border-[#7292d1] bg-[#122244] p-5 sm:p-6 shadow-[0_24px_60px_rgba(3,8,20,0.85)]"
      >
        <div className="flex items-center gap-3 mb-3.5">
          <GuardianPortrait id={guardianId} className="w-13 h-13 shrink-0" />
          <div>
            <h2
              id="gameover-title"
              className="font-display text-2xl font-bold text-[#ffe27a] leading-tight"
            >
              ¡Buena carrera con {guardian.name}!
            </h2>
            <p className="text-xs font-medium text-[#adc7f2]">
              {Math.round(stats.distance)} m · Racha máx {stats.maxStreak} ·{' '}
              {stats.playMode === 'aventura'
                ? `Fase ${stats.phaseIndex + 1}/${stats.phaseTotal} (${stats.phasesCompleted} completadas) · `
                : ''}
              <span className="text-[#ffe27a] font-bold">+{earnedXp(stats)} XP</span>
            </p>
          </div>
        </div>

        {/* Explorer Level & Mission Badge */}
        <div className="mb-3.5 flex items-center justify-between gap-2 rounded-xl bg-[#0d1934] border border-[#2d4880] px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 font-bold text-[#ffe27a]">
            <Sparkles className="w-4 h-4 shrink-0" />
            Explorador Nivel {levelInfo.level}
          </span>
          <span className="text-[#9fc0f5] tabular-nums">
            {stats.mission.completed
              ? '¡Misión completada!'
              : `Misión: ${Math.min(stats.mission.current, stats.mission.target)}/${stats.mission.target}`}
          </span>
        </div>

        {/* Mastery & Progress Stat Tiles */}
        <div className="grid grid-cols-3 gap-2.5 mb-3.5">
          <div className="rounded-xl bg-[#0d1934] border border-[#2d4880] p-2.5 text-center">
            <div className="text-[11px] font-semibold text-[#96b2e6]">Puntuación</div>
            <div className="font-display text-xl font-bold text-[#ffe27a] tabular-nums">
              {Math.round(stats.score).toLocaleString('es-ES')}
            </div>
            <div className="text-[10px] text-[#88a4d9] tabular-nums">
              Mejor {Math.round(stats.bestScore).toLocaleString('es-ES')}
            </div>
          </div>

          <div className="rounded-xl bg-[#0d1934] border border-[#2d4880] p-2.5 text-center">
            <div className="text-[11px] font-semibold text-[#96b2e6]">Resueltas</div>
            <div className="font-display text-xl font-bold text-[#8ef5a8] tabular-nums">
              {stats.solvedCount}
            </div>
            <div className="text-[10px] text-[#88a4d9] tabular-nums">
              de {stats.attemptedCount} retos
            </div>
          </div>

          <div className="rounded-xl bg-[#0d1934] border border-[#2d4880] p-2.5 text-center">
            <div className="text-[11px] font-semibold text-[#96b2e6]">Precisión</div>
            <div className="font-display text-xl font-bold text-[#7ad8ff] tabular-nums">
              {accuracy}%
            </div>
            <div className="text-[10px] text-[#88a4d9] tabular-nums">
              {stats.coins} monedas
            </div>
          </div>
        </div>

        {/* Subject Mastery Progress Bars */}
        {activeMasterySubjects.length > 0 && (
          <div className="mb-3.5 rounded-xl bg-[#0d1830] border border-[#2a4275] p-3">
            <div className="text-[11px] font-semibold text-[#b8d0fa] mb-2">
              Tu dominio por materia
            </div>
            <div className="space-y-1.5">
              {activeMasterySubjects.map((subj) => {
                const st = progress.subjectMastery[subj];
                const pct = computeAccuracyPercent(st.solved, st.attempted);
                return (
                  <div key={subj} className="flex items-center gap-2 text-xs">
                    <span className="w-22 font-semibold text-[#dbe9ff] truncate">
                      {SUBJECT_LABELS[subj]}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[#1a2f59] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(5, pct)}%`,
                          backgroundColor: SUBJECT_ACCENT_HEX[subj],
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-bold tabular-nums text-[#cfe0ff]">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {stats.missedEquations.length > 0 && (
          <Practice mistakes={stats.missedEquations} onListen={onListen} />
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-full py-3 px-5 rounded-xl bg-[#f5b427] hover:bg-[#ffc642] text-[#111c36] font-display text-xl font-bold border-2 border-[#fff0b3] shadow-[0_5px_0_#9e6809] cursor-pointer"
          >
            Volver a jugar
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnTitle();
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-[#1a2f5c] hover:bg-[#24407a] text-[#d9e7ff] text-sm font-semibold border border-[#46649e] cursor-pointer"
          >
            Cambiar Guardián o Nivel
          </button>
        </div>
      </div>
    </div>
  );
};

// A second attempt is for practice only. It never writes to the run or its rewards.
function Practice({ mistakes, onListen }: {
  mistakes: RunStats['missedEquations'];
  onListen: GameOverModalProps['onListen'];
}) {
  const [index, setIndex] = React.useState(0);
  const [choice, setChoice] = React.useState<string>();
  const miss = mistakes[index];
  const q = miss?.question;
  const answered = choice !== undefined;
  const correct = choice === String(miss?.correct);
  return (
    <section className="mb-4 rounded-xl bg-[#0d1830] border border-[#324c82] p-3 text-center text-sm" aria-label="Repaso sin tiempo">
      {!miss ? <b className="text-green-300">¡Repaso terminado!</b> : <>
        <div className="text-xs font-bold text-cyan-200">Repaso sin tiempo · {index + 1} de {mistakes.length}</div>
        <div className="font-display font-semibold text-lg my-1">{miss.prompt}</div>
        {(q?.audioCueHz || q?.audioCueNotes) && (
          <button className="mb-2 underline text-cyan-200" onClick={() => onListen(q)}>Escuchar de nuevo</button>
        )}
        {q && <div className="grid grid-cols-3 gap-1">
          {q.choices.map(label => <button key={label} disabled={answered}
            onClick={() => setChoice(label)}
            className={`rounded-lg min-h-11 p-1 font-bold wrap-anywhere ${answered && label === q.correctLabel
              ? 'bg-green-800' : label === choice ? 'bg-red-900' : 'bg-[#21407a]'}`}>
            {label}
          </button>)}
        </div>}
        {(!q || answered) && <div role="status" className="mt-2">
          <div className="font-bold">{correct ? '¡Bien! ' : 'Solución · '}{miss.fullEquation}</div>
          <div className="text-xs text-[#b8d0fa]">En carrera elegiste «{miss.chosen}».</div>
          <button className="mt-2 py-2 px-4 rounded-xl bg-[#2456bb] font-bold"
            onClick={() => {setChoice(undefined); setIndex(index + 1);}}>
            {index + 1 === mistakes.length ? 'Terminar repaso' : 'Siguiente reto'}
          </button>
        </div>}
      </>}
    </section>
  );
}
