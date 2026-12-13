import React, { useRef, useState } from 'react';
import { Check, ChevronsRight, CircleHelp, Flag, Gauge, Lock, Map, Play, Rotate3D, Shirt, Square, SlidersHorizontal,
  Star, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { GUARDIANS, GUARDIAN_LIST, GuardianId } from '../game/guardians';
import { MathDifficulty } from '../game/mathEngine';
import { getTopicOptionsForGuardian, TopicMode } from '../game/questionEngine';
import {
  ACCESSORIES,
  AccessoryId,
  buildAdventurePlan,
  computeLevelFromXp,
  GamePlayMode,
  PersistedProgress,
  SpeedPreset,
} from '../game/rules';
import { GuardianPortrait } from './GuardianPortrait';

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
  muted: boolean;
  onToggleMute: () => void;
  onFrame: (frame: DOMRect) => void;
  onRotate: (radians: number) => void;
  onPreview: (active: boolean) => void;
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
  { id: 'avanzado', label: 'Avanzado' },
];

const SPEED_OPTIONS: Array<{ id: SpeedPreset; label: string }> = [
  { id: 'entrenamiento', label: 'Entreno' },
  { id: 'tranquilo', label: 'Tranquilo' },
  { id: 'normal', label: 'Normal' },
  { id: 'rapido', label: 'Rápido' },
];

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
  onFrame, onRotate, onPreview, onStart, muted, onToggleMute,
}) => {
  const activeGuardian = GUARDIANS[guardianId];
  const topicSpec = getTopicOptionsForGuardian(guardianId);
  const adventurePlan = buildAdventurePlan(guardianId);
  const level = computeLevelFromXp(progress.xp);
  const stage = useRef<HTMLDivElement>(null);
  const dragX = useRef(0);
  const [preview, setPreview] = useState(false);
  React.useEffect(() => {
    const element = stage.current!;
    const observer = new ResizeObserver(() => onFrame(element.getBoundingClientRect()));
    observer.observe(element);
    return () => observer.disconnect();
  }, [onFrame]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<'race' | 'locker' | 'help'>('race');
  const open = (next: typeof panel) => {
    setPanel(next);
    dialog.current?.showModal();
  };
  const pace = SPEED_OPTIONS.find(item => item.id === speedPreset)!;
  const topic = topicSpec.options.find(item => item.id === topicMode);
  const bonus = {
    ku: 'Un escudo para empezar', kimu: 'Atrae monedas desde más lejos',
    doinu: 'Más tiempo para escuchar', bira: 'Más tiempo para leer',
  }[guardianId];

  return (
    <section className="lobby" aria-label="Korrika World">
      <header className="lobby-header">
        <button className="profile" onClick={() => open('locker')} aria-label="Mi progreso y accesorios">
          <Star fill="#ffcf39" color="#ffec94" size={27} />
          <span>Nivel {level.level}<small>{level.currentLevelXp} / {level.nextLevelXp} XP</small>
            <i><b style={{width: level.currentLevelXp / level.nextLevelXp * 100 + '%'}} /></i>
          </span>
        </button>
        <div className="record"><Trophy size={21} color="#ffdc49" />Récord {progress.bestScore.toLocaleString('es-ES')}</div>
        <button className="round" aria-label="Accesorios" onClick={() => open('locker')}><Shirt /></button>
        <button className="round" aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'} onClick={onToggleMute}>{muted ? <VolumeX /> : <Volume2 />}</button>
        <button className="round" aria-label="Cómo jugar" onClick={() => open('help')}><CircleHelp /></button>
      </header>
      <h1 className="game-logo">
        <small><i/> IkasiGune <i/></small>
        <span>KORRIKA</span><strong>WORLD</strong>
      </h1>
      <div className="showcase">
        <div ref={stage} className="guardian-stage">
          <div className="turntable" aria-hidden="true"
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              dragX.current = e.clientX;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              onRotate((e.clientX - dragX.current) * 2 * Math.PI / e.currentTarget.clientWidth);
              dragX.current = e.clientX;
            }} />
          <button className="show-action rotate" title="Arrastra para girar o usa las flechas"
            aria-label="Girar guardián" onClick={() => onRotate(Math.PI/2)}
            onKeyDown={e => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              e.preventDefault();
              onRotate((e.key === 'ArrowLeft' ? -1 : 1)*Math.PI/12);
            }}>
            <Rotate3D /> Girar
          </button>
          <button className="show-action preview" aria-pressed={preview}
            onClick={() => { onPreview(!preview); setPreview(!preview); }}>
            {preview ? <Square fill="currentColor" /> : <Play fill="currentColor" />}
            {preview ? 'Parar' : 'Acción'}
          </button>
        </div>
        <div className="guardian-tag" aria-live="polite">
          <strong>{activeGuardian.name}</strong><span>{bonus}</span>
        </div>
      </div>
      <div className="lobby-options">
        <div className="pick-title">Elige tu guardián</div>
        <div className="guardians" role="group" aria-label="Guardianes">
          {GUARDIAN_LIST.map(g => (
            <button key={g.id} aria-pressed={g.id === guardianId}
              style={{'--color': g.palette.cssPrimary, '--shine': g.palette.cssAccent} as React.CSSProperties}
              onClick={() => onSelectGuardian(g.id)}>
              <GuardianPortrait id={g.id} />
              <b>{g.name}</b>
              <small>{GUARDIAN_SHORT_SUBJECT[g.id]}</small>
              {g.id === guardianId && <Check size={20} strokeWidth={4} />}
            </button>
          ))}
        </div>
        <div className="modes">
          <button data-testid="mode-aventura" aria-pressed={playMode === 'aventura'}
            onClick={() => onSelectPlayMode('aventura')}><Map />Aventura</button>
          <button data-testid="mode-libre" aria-pressed={playMode === 'libre'}
            onClick={() => { onSelectPlayMode('libre'); open('race'); }}><Flag />Libre</button>
        </div>
        <button className="setup" onClick={() => open('race')} aria-label="Configurar carrera">
          <Gauge size={19} /> {pace.label} · {playMode === 'aventura'
            ? adventurePlan.length + ' fases'
            : topic?.label + ' · ' + DIFFICULTY_OPTIONS.find(item => item.id === difficulty)?.label}
          <SlidersHorizontal size={19} />
        </button>
        <button data-start="true" className="go" onClick={onStart}>
          {speedPreset === 'entrenamiento' ? '¡A entrenar!' : '¡A correr!'} <ChevronsRight size={34} strokeWidth={4} />
        </button>
      </div>

      <dialog ref={dialog} className="options-sheet" aria-labelledby="sheet-title"
        onClick={e => { if (e.currentTarget === e.target) dialog.current?.close(); }}>
        <div>
          <header>
            <h2 id="sheet-title">{{race:'Configura tu carrera', locker:'Mi guardián', help:'Cómo jugar'}[panel]}</h2>
            <button className="round" aria-label="Cerrar" onClick={() => dialog.current?.close()}><X /></button>
          </header>
          {panel === 'race' && <>
            <h3>Ritmo</h3>
            <div className="choices">
              {SPEED_OPTIONS.map(opt => <button key={opt.id} aria-pressed={speedPreset === opt.id} onClick={() => onSelectSpeed(opt.id)}>{opt.label}</button>)}
            </div>
            <p>{{entrenamiento:'Vidas infinitas y pistas para practicar.', tranquilo:'Más tiempo para pensar y esquivar.', normal:'El ritmo aumenta mientras corres.', rapido:'Máxima velocidad desde la salida.'}[speedPreset]}</p>
            {playMode === 'aventura' ? (
              <div data-testid="adventure-roadmap">
                <h3>{adventurePlan.length} fases · Empiezas en {activeGuardian.world}</h3>
                <ol>{adventurePlan.map(step => <li key={step.id}>
                  <b>{GUARDIANS[step.worldId].name} · {step.topicLabel}</b>
                  <span>{step.difficultyLabel} · {step.targetSolves} retos</span>
                </li>)}</ol>
              </div>
            ) : <>
              <h3>{topicSpec.title}</h3>
              <div className="choices">
                {topicSpec.options.map(opt => <button key={opt.id} aria-pressed={topicMode === opt.id} onClick={() => onSelectTopic(opt.id)}>{opt.label}</button>)}
              </div>
              <h3>Nivel de las preguntas</h3>
              <div className="choices">
                {DIFFICULTY_OPTIONS.map(opt => <button key={opt.id} aria-pressed={difficulty === opt.id} onClick={() => onSelectDifficulty(opt.id)}>{opt.label}</button>)}
              </div>
            </>}
          </>}
          {panel === 'locker' && <>
            <h3>{activeGuardian.name} · {activeGuardian.bonusTitle}</h3>
            <p>{activeGuardian.bonusDescription}</p>
            <h3>Accesorios · {progress.totalSolved} aciertos</h3>
            <div className="lockers">
              {ACCESSORIES.map(item => {
                const remaining = item.unlockSolved - progress.totalSolved;
                return <button key={item.id} disabled={remaining > 0}
                  aria-pressed={accessory === item.id} onClick={() => onSelectAccessory(item.id)}>
                  {item.label}{remaining > 0 && <small><Lock size={13} /> Faltan {remaining}</small>}
                </button>;
              })}
            </div>
            <h3>Mis marcas</h3>
            <p>{progress.bestScore} puntos · Racha de {progress.bestStreak} · {progress.completedMissions} misiones</p>
          </>}
          {panel === 'help' && <>
            <h3>1. Elige el carril correcto</h3>
            <p>Toca una respuesta o pulsa 1, 2 o 3 para cambiar de carril. Cuenta el carril por el que cruzas el portal.</p>
            <h3>2. Esquiva los obstáculos</h3>
            <p>Desliza el dedo o usa las flechas. Arriba para saltar y abajo para agacharte. Con tres aciertos seguidos duplicas los puntos por un tiempo.</p>
            <h3>3. Usa tus poderes</h3>
            <p>La tabla (Mayús) protege de un choque. La poción (E) te da velocidad. Pulsa Q para repetir una melodía y P para hacer una pausa.</p>
            <h3>¿Quieres practicar?</h3>
            <p>Elige Entreno en los ajustes de ritmo. En los demás ritmos pierdes una vida cada cuatro respuestas fallidas.</p>
          </>}
          <button className="go" onClick={() => dialog.current?.close()}>Listo <Check /></button>
        </div>
      </dialog>
    </section>
  );
};
