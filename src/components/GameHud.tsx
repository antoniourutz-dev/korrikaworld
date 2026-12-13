import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Flame, Magnet, Music, Pause, Target, Volume2, VolumeX, Zap } from 'lucide-react';
import type { HudSnapshot } from '../game/RunnerEngine';
import { ACADEMIC_MISTAKES_PER_LIFE, DISTRICT_META, earnedXp, LaneIndex, POTION_DURATION_SECONDS, POTION_MAX_CHARGE } from '../game/rules';
import { SUBJECT_ACCENT_HEX } from '../game/questionEngine';
import { CoinSvg, HeartSocketSvg, PotionVialSvg, ShieldSocketSvg } from './GameSvgIcons';
import './GameHud.css';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onPause: () => void;
  onUsePotion: () => void;
  onTriggerHoverboard: () => void;
  onReplayAudio: () => void;
  onChooseLane: (lane: LaneIndex) => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onSlide: () => void;
}

const lanes = [-1, 0, 1] as const;

export function GameHud({
  hud, onToggleMute, onToggleMusic, onPause, onUsePotion, onTriggerHoverboard,
  onReplayAudio, onChooseLane, onMoveLeft, onMoveRight, onJump, onSlide,
}: GameHudProps) {
  const { stats, activeQuestion: question, questionProgress, feedback, eventBanner,
    missionToast, bossState, muted, musicEnabled, hitFlash } = hud;
  const { mission, trainingMode, hoverboardRemaining, hoverboardCooldown, potionActiveRemaining,
    potionCharge, feverRemaining, multiplier2xRemaining, magnetRemaining } = stats;
  const audio = question && (question.audioCueNotes?.length || question.audioCueHz);
  const boardTimer = Math.ceil(hoverboardRemaining || hoverboardCooldown);
  const inDanger = !trainingMode && stats.lives === 1 && stats.shields === 0;
  const phase = stats.playMode === 'aventura';
  return (
    <div className="race" inert={hud.phase === 'paused'}
      style={{boxShadow: hitFlash > .05 || inDanger ? 'inset 0 0 70px #ff204477' :
        feverRemaining > 0 ? 'inset 0 0 70px #ffca2266' : undefined}}
      onClick={event => (event.target as HTMLElement).closest('button')?.blur()}>
      <div className="race-stats">
        <div className="health">
          {trainingMode ? <b>∞ Entreno</b> : <>
            <div aria-label={`Vidas: ${stats.lives} de ${stats.maxLives}`}>
              {Array.from({ length: stats.maxLives }, (_,i) =>
                <HeartSocketSvg key={i} filled={i < stats.lives} className="life" />)}
              {stats.shields > 0 && <span aria-label={`Escudos: ${stats.shields}`}>
                <ShieldSocketSvg className="life" />{stats.shields > 1 && stats.shields}
              </span>}
            </div>
            <small data-testid="mistakes-meter">Fallos {stats.academicMistakesMeter}/{ACADEMIC_MISTAKES_PER_LIFE}</small>
          </>}
        </div>
        <div className="points">
          <b data-testid="hud-score">{Math.round(stats.score).toLocaleString('es-ES')} pts</b>
          <span><CoinSvg className="coin" />{stats.coins}
            <span data-testid="hud-solved"><Check size={15}/>{stats.solvedCount}</span>
            {stats.multiplier > 1 && <em>×{stats.multiplier}</em>}
          </span>
        </div>
      </div>
      <div className="race-menu">
        <button aria-label={musicEnabled ? 'Silenciar música de fondo' : 'Activar música de fondo'} onClick={onToggleMusic} aria-pressed={musicEnabled}><Music /></button>
        <button aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'} onClick={onToggleMute}>{muted ? <VolumeX /> : <Volume2 />}</button>
        <button aria-label="Pausar juego (P)" onClick={onPause}><Pause fill="currentColor" /></button>
      </div>
      <div className="race-meta">
        <div>{DISTRICT_META[stats.districtIndex].name.split('·')[0]} · {Math.round(stats.distance)} m · Racha {stats.streak} · +{earnedXp(stats)} XP</div>
        <div data-testid="hud-mission"><Target size={16}/> {mission.label} · {Math.min(mission.current,mission.target)}/{mission.target}</div>
      </div>
      <section className="challenge">
        <div className="task-card" data-testid="math-equation-banner"
          style={{borderColor: question ? SUBJECT_ACCENT_HEX[question.subject] : undefined}}>
          <div className="phase-label">
            {question?.isReview ? 'Repaso' : phase ?
              <span data-testid="adventure-phase-tracker">Fase {stats.phaseIndex+1}/{stats.phaseTotal} · {stats.activePhaseLabel} · {stats.phaseSolves}/{stats.phaseTargetSolves}</span>
              : question?.subjectLabel}
            {bossState && <b data-testid="boss-hud-bar">Dron {bossState.hp}/{bossState.maxHp}</b>}
          </div>
          {question && <>
            <div className="prompt" aria-live="polite">
              <strong className={question.prompt.length > 12 ? 'long' : ''}>{question.prompt}</strong>
              {!!audio && <button aria-label={muted ? 'Activar sonido y repetir melodía' : 'Repetir melodía (Q)'}
                onClick={onReplayAudio}>{muted ? <VolumeX /> : <Volume2 />}</button>}
            </div>
            {question.hint && (trainingMode || question.isReview) && <div className="hint">{question.hint}</div>}
            <div className="time-left"><i style={{transform: `scaleX(${1-questionProgress})`}}/></div>
          </>}
        </div>
        {question && <div className="answers" role="group" aria-label="Elige el carril de tu respuesta">
          {lanes.map((lane,i) => <button key={lane} aria-pressed={lane === hud.lane}
            onClick={() => onChooseLane(lane)} aria-keyshortcuts={String(i+1)}
            className={question.choices[i].length > 5 ? 'word' : ''}>
            <kbd>{i+1}</kbd>{question.choices[i]}
          </button>)}
        </div>}
        <div role="status" className="notifications">
          {feedback ? <div data-testid="math-feedback" className={feedback.correct ? 'correct' : 'miss'}>
            {feedback.correct ? (feedback.isReview ? '¡Dominado! ' : '¡Bien! ') : 'Solución · '}
            {feedback.equation} {feedback.correct ? '+' + feedback.points : feedback.lifeLostFromMistakes ? ' · −1 vida' : ''}
          </div> : missionToast ? <div data-testid="mission-toast">¡Misión completada! +{missionToast.xp} XP</div> :
            eventBanner && stats.attemptedCount > 0 && <div data-testid="event-banner">{eventBanner.title}<small>{eventBanner.subtitle}</small></div>}
        </div>
      </section>
      <div className="powers">
        <button data-testid="hoverboard-btn" aria-label="Activar Aero-Tabla (Mayús)" disabled={boardTimer > 0} onClick={onTriggerHoverboard}>
          <Zap size={20} fill={hoverboardRemaining > 0 ? 'currentColor' : 'none'}/> {boardTimer ? boardTimer + ' s' : 'Tabla'}<kbd>⇧</kbd>
        </button>
        <button aria-label="Activar poción (E)" disabled={potionCharge < POTION_MAX_CHARGE || potionActiveRemaining > 0} onClick={onUsePotion}>
          <PotionVialSvg className="potion" fillRatio={potionActiveRemaining ? potionActiveRemaining / POTION_DURATION_SECONDS : potionCharge / POTION_MAX_CHARGE}/>
          {potionActiveRemaining ? Math.ceil(potionActiveRemaining)+' s' : potionCharge + '/' + POTION_MAX_CHARGE}<kbd>E</kbd>
        </button>
      </div>
      <div className="boosts">
        {feverRemaining > 0 && <span><Flame size={16}/>×2 · {Math.ceil(feverRemaining)} s</span>}
        {multiplier2xRemaining > 0 && <span>×2 · {Math.ceil(multiplier2xRemaining)} s</span>}
        {magnetRemaining > 0 && !feverRemaining && <span><Magnet size={15}/> {Math.ceil(magnetRemaining)} s</span>}
      </div>
      <div className="steer">
        <button aria-label="Mover a la izquierda" onClick={onMoveLeft}><ArrowLeft /></button>
        <button aria-label="Mover a la derecha" onClick={onMoveRight}><ArrowRight /></button>
        <button aria-label="Agacharse" onClick={onSlide}><ArrowDown /></button>
        <button aria-label="Saltar" onClick={onJump}><ArrowUp /></button>
      </div>
    </div>
  );
}
