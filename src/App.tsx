import { useEffect, useRef, useState } from 'react';
import { GuardianId } from './game/guardians';
import { MathDifficulty } from './game/mathEngine';
import { getTopicOptionsForGuardian, TopicMode } from './game/questionEngine';
import {
  AccessoryId,
  createInitialRunStats,
  GamePlayMode,
  loadProgress,
  SpeedPreset,
} from './game/rules';
import { HudSnapshot, RunnerEngine } from './game/RunnerEngine';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import { GameOverModal, PauseModal } from './components/StatusModals';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);

  const [guardianId, setGuardianId] = useState<GuardianId>('ku');
  const [playMode, setPlayMode] = useState<GamePlayMode>('aventura');
  const [topicMode, setTopicMode] = useState<TopicMode>('mixed');
  const [difficulty, setDifficulty] = useState<MathDifficulty>('medio');
  const [speedPreset, setSpeedPreset] = useState<SpeedPreset>('normal');
  const [accessory, setAccessory] = useState<AccessoryId>(
    () => loadProgress().selectedAccessory,
  );

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const progress = loadProgress();
    return {
      phase: 'title',
      lane: 0,
      guardianId: 'ku',
      stats: createInitialRunStats('ku', progress.bestScore, 'normal', 0, 'aventura'),
      progress,
      activeQuestion: null,
      questionProgress: 0,
      feedback: null,
      missionToast: null,
      eventBanner: null,
      bossState: null,
      muted: false,
      musicEnabled: true,
      hitFlash: 0,
    };
  });

  // Mount Three.js RunnerEngine exactly once inside isolated sibling div
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    document.body.dataset.state = 'title';
    const initialProgress = loadProgress();

    const engine = new RunnerEngine(
      mountEl,
      {
        guardianId: 'ku',
        playMode: 'aventura',
        topicMode: 'mixed',
        difficulty: 'medio',
        speedPreset: 'normal',
        accessory: initialProgress.selectedAccessory,
      },
      (snapshot) => {
        setHud(snapshot);
      },
    );
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startRun();
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectGuardian = (id: GuardianId) => {
    const defaultTopic = getTopicOptionsForGuardian(id).defaultTopic;
    setGuardianId(id);
    setTopicMode(defaultTopic);
    engineRef.current?.setConfig({ guardianId: id, topicMode: defaultTopic });
  };

  const handleSelectPlayMode = (mode: GamePlayMode) => {
    setPlayMode(mode);
    engineRef.current?.setConfig({ playMode: mode });
  };

  const handleSelectTopic = (mode: TopicMode) => {
    setTopicMode(mode);
    engineRef.current?.setConfig({ topicMode: mode });
  };

  const handleSelectDifficulty = (diff: MathDifficulty) => {
    setDifficulty(diff);
    engineRef.current?.setConfig({ difficulty: diff });
  };

  const handleSelectSpeed = (preset: SpeedPreset) => {
    setSpeedPreset(preset);
    engineRef.current?.setConfig({ speedPreset: preset });
  };

  const handleSelectAccessory = (acc: AccessoryId) => {
    setAccessory(acc);
    engineRef.current?.setConfig({ accessory: acc });
  };

  const handleStart = () => {
    engineRef.current?.startRun();
  };

  const handlePause = () => {
    engineRef.current?.pause();
  };

  const handleResume = () => {
    engineRef.current?.resume();
  };

  const handleFinishRun = () => {
    engineRef.current?.finishRun();
  };

  const handleReturnTitle = () => {
    engineRef.current?.returnToTitle();
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
  };

  return (
    <main className="relative w-screen h-dvh overflow-hidden bg-[#1e407a]">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-mount"
        className="absolute inset-0 w-full h-full"
      />

      {/* Game Shell Overlays */}
      {hud.phase === 'title' && (
        <TitleOverlay
          onFrame={frame => engineRef.current?.frameGuardian(frame)}
          onRotate={angle => engineRef.current?.rotateGuardian(angle)}
          onPreview={active => engineRef.current?.previewGuardian(active)}
          muted={hud.muted}
          onToggleMute={handleToggleMute}
          guardianId={guardianId}
          playMode={playMode}
          topicMode={topicMode}
          difficulty={difficulty}
          speedPreset={speedPreset}
          accessory={accessory}
          progress={hud.progress}
          onSelectGuardian={handleSelectGuardian}
          onSelectPlayMode={handleSelectPlayMode}
          onSelectTopic={handleSelectTopic}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectSpeed={handleSelectSpeed}
          onSelectAccessory={handleSelectAccessory}
          onStart={handleStart}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHud
          hud={hud}
          onToggleMute={handleToggleMute}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
          onPause={handlePause}
          onChooseLane={lane => engineRef.current?.chooseLane(lane)}
          onUsePotion={() => engineRef.current?.triggerPotion()}
          onTriggerHoverboard={() => engineRef.current?.triggerHoverboard()}
          onReplayAudio={() => engineRef.current?.replayAudioCue()}
          onMoveLeft={() => engineRef.current?.shiftLane(-1)}
          onMoveRight={() => engineRef.current?.shiftLane(1)}
          onJump={() => engineRef.current?.triggerJump()}
          onSlide={() => engineRef.current?.triggerSlide()}
        />
      )}

      {hud.phase === 'paused' && (
        <PauseModal
          guardianId={hud.guardianId}
          stats={hud.stats}
          onResume={handleResume}
          onRestart={handleStart}
          onFinishRun={handleFinishRun}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {hud.phase === 'gameover' && (
        <GameOverModal
          onListen={question => engineRef.current?.playQuestionAudio(question)}
          guardianId={hud.guardianId}
          stats={hud.stats}
          progress={hud.progress}
          onRestart={handleStart}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
