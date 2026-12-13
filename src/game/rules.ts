import { GUARDIANS, GuardianId } from './guardians';
import { MathDifficulty } from './mathEngine';
import { PortalQuestion, QuestionSubject, TopicMode } from './questionEngine';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type GamePlayMode = 'aventura' | 'libre';
export type LaneIndex = -1 | 0 | 1;
export type SpeedPreset = 'entrenamiento' | 'tranquilo' | 'normal' | 'rapido';
export type AccessoryId = 'none' | 'goggles' | 'cape' | 'crown';

export interface AdventurePhaseSpec {
  id: string;
  worldId: GuardianId;
  worldName: string;
  topicMode: TopicMode;
  topicLabel: string;
  difficulty: MathDifficulty;
  difficultyLabel: string;
  targetSolves: number;
}

export interface AccessorySpec {
  id: AccessoryId;
  label: string;
  unlockSolved: number;
  description: string;
}

export const ACCESSORIES: AccessorySpec[] = [
  { id: 'none', label: 'Clásico', unlockSolved: 0, description: 'Atuendo oficial del guardián' },
  { id: 'goggles', label: 'Gafas Turbo', unlockSolved: 3, description: 'Desbloqueado al resolver 3 retos' },
  { id: 'cape', label: 'Capa Estelar', unlockSolved: 8, description: 'Desbloqueado al resolver 8 retos' },
  { id: 'crown', label: 'Corona Sabia', unlockSolved: 15, description: 'Desbloqueado al resolver 15 retos' },
];

export interface RunMission {
  id: string;
  label: string;
  kind: 'solve_total' | 'solve_streak' | 'collect_coins' | 'climb_platforms';
  target: number;
  current: number;
  xpReward: number;
  completed: boolean;
}

export interface MissedEquation {
  question?: PortalQuestion;
  subject?: QuestionSubject;
  prompt: string;
  fullEquation: string;
  chosen: string | number;
  correct: string | number;
}

export interface SubjectStats {
  solved: number;
  attempted: number;
}

export interface RunStats {
  score: number;
  bestScore: number;
  distance: number;
  coins: number;
  solvedCount: number;
  attemptedCount: number;
  reviewRecoveredCount: number;
  platformsClimbed: number;
  xpEarned: number;
  streak: number;
  maxStreak: number;
  multiplier: number;
  lives: number;
  maxLives: number;
  academicMistakesMeter: number; // 0 to ACADEMIC_MISTAKES_PER_LIFE - 1 (4 mistakes = -1 life!)
  shields: number;
  potionCharge: number; // 0 to POTION_MAX_CHARGE
  potionActiveRemaining: number; // seconds
  hoverboardRemaining: number; // seconds active
  hoverboardCooldown: number; // seconds before next activation
  magnetRemaining: number; // seconds active
  feverRemaining: number; // seconds active (Knowledge Fever!)
  multiplier2xRemaining: number; // seconds active (2x Star Multiplier!)
  playMode: GamePlayMode;
  activeWorldId: GuardianId;
  activeTopicMode: TopicMode;
  activeDifficulty: MathDifficulty;
  phaseIndex: number;
  phaseTotal: number;
  phaseTargetSolves: number;
  phaseSolves: number;
  phasesCompleted: number;
  activePhaseLabel: string;
  districtIndex: 0 | 1 | 2; // 0: Mañana, 1: Atardecer, 2: Neón Crepuscular
  bossesDefeated: number;
  speed: number;
  trainingMode: boolean;
  mission: RunMission;
  subjectBreakdown: Record<QuestionSubject, SubjectStats>;
  missedEquations: MissedEquation[];
}

export interface PersistedProgress {
  bestScore: number;
  totalSolved: number;
  bestStreak: number;
  xp: number;
  level: number;
  completedMissions: number;
  selectedAccessory: AccessoryId;
  subjectMastery: Record<QuestionSubject, SubjectStats>;
}

export const MAX_LIVES = 3;
export const MAX_SHIELDS = 2;
export const ACADEMIC_MISTAKES_PER_LIFE = 4;
export const POTION_MAX_CHARGE = 3;
export const POTION_DURATION_SECONDS = 6.5;
export const HOVERBOARD_DURATION_SECONDS = 9.0;
export const HOVERBOARD_COOLDOWN_SECONDS = 12.0;
export const MAGNET_DURATION_SECONDS = 9.5;
export const FEVER_DURATION_SECONDS = 8.0;
export const FEVER_STREAK_TRIGGER = 3;
export const MULTIPLIER_2X_DURATION_SECONDS = 10.0;
export const PHASE_TARGET_SOLVES = 3;
export const LANE_WIDTH = 2.75;
export const GRAVITY = 40;
export const JUMP_VELOCITY = 15.6;
export const SLIDE_DURATION = 0.65;

const WORLD_PHASES_BY_GUARDIAN: Record<GuardianId, AdventurePhaseSpec[]> = {
  ku: [
    {
      id: 'ku_calculo',
      worldId: 'ku',
      worldName: GUARDIANS.ku.world,
      topicMode: 'calculo',
      topicLabel: 'Cálculo',
      difficulty: 'basico',
      difficultyLabel: 'Básico',
      targetSolves: PHASE_TARGET_SOLVES,
    },
    {
      id: 'ku_mul',
      worldId: 'ku',
      worldName: GUARDIANS.ku.world,
      topicMode: 'mul',
      topicLabel: 'Tablas ×',
      difficulty: 'medio',
      difficultyLabel: 'Medio',
      targetSolves: PHASE_TARGET_SOLVES,
    },
    {
      id: 'ku_logica',
      worldId: 'ku',
      worldName: GUARDIANS.ku.world,
      topicMode: 'logica',
      topicLabel: 'Lógica y Geo',
      difficulty: 'avanzado',
      difficultyLabel: 'Avanzado',
      targetSolves: PHASE_TARGET_SOLVES,
    },
  ],
  doinu: [
    {
      id: 'doinu_notas',
      worldId: 'doinu',
      worldName: GUARDIANS.doinu.world,
      topicMode: 'notas',
      topicLabel: 'Notas',
      difficulty: 'basico',
      difficultyLabel: 'Básico',
      targetSolves: PHASE_TARGET_SOLVES,
    },
    {
      id: 'doinu_ritmo',
      worldId: 'doinu',
      worldName: GUARDIANS.doinu.world,
      topicMode: 'ritmo',
      topicLabel: 'Ritmo',
      difficulty: 'medio',
      difficultyLabel: 'Medio',
      targetSolves: PHASE_TARGET_SOLVES,
    },
    {
      id: 'doinu_audicion',
      worldId: 'doinu',
      worldName: GUARDIANS.doinu.world,
      topicMode: 'audicion',
      topicLabel: 'Audición',
      difficulty: 'avanzado',
      difficultyLabel: 'Avanzado',
      targetSolves: PHASE_TARGET_SOLVES,
    },
  ],
  bira: [
    {
      id: 'bira_vocab',
      worldId: 'bira',
      worldName: GUARDIANS.bira.world,
      topicMode: 'vocabulario',
      topicLabel: 'Palabras',
      difficulty: 'basico',
      difficultyLabel: 'Básico',
      targetSolves: PHASE_TARGET_SOLVES,
    },
    {
      id: 'bira_esaldiak',
      worldId: 'bira',
      worldName: GUARDIANS.bira.world,
      topicMode: 'esaldiak',
      topicLabel: 'Frases',
      difficulty: 'medio',
      difficultyLabel: 'Medio',
      targetSolves: PHASE_TARGET_SOLVES,
    },
    {
      id: 'bira_gramatika',
      worldId: 'bira',
      worldName: GUARDIANS.bira.world,
      topicMode: 'gramatika',
      topicLabel: 'Gramatika',
      difficulty: 'avanzado',
      difficultyLabel: 'Avanzado',
      targetSolves: PHASE_TARGET_SOLVES,
    },
  ],
  kimu: [
    {
      id: 'kimu_mix_basico',
      worldId: 'kimu',
      worldName: GUARDIANS.kimu.world,
      topicMode: 'mix_all',
      topicLabel: 'Mix Inicial',
      difficulty: 'basico',
      difficultyLabel: 'Básico',
      targetSolves: PHASE_TARGET_SOLVES,
    },
    {
      id: 'kimu_mix_medio',
      worldId: 'kimu',
      worldName: GUARDIANS.kimu.world,
      topicMode: 'mix_all',
      topicLabel: 'Mix Reto',
      difficulty: 'medio',
      difficultyLabel: 'Medio',
      targetSolves: PHASE_TARGET_SOLVES,
    },
    {
      id: 'kimu_mix_avanzado',
      worldId: 'kimu',
      worldName: GUARDIANS.kimu.world,
      topicMode: 'mix_all',
      topicLabel: 'Gran Mix Final',
      difficulty: 'avanzado',
      difficultyLabel: 'Avanzado',
      targetSolves: PHASE_TARGET_SOLVES + 1,
    },
  ],
};

/**
 * Builds an ordered easy -> hard multi-world campaign starting from the chosen Guardian's world.
 * Ku/Doinu/Bira start in their own 3 progressive phases, tour the remaining subject worlds,
 * and culminate in Kimu's Grand Mix Finale. Selecting Kimu starts with Kimu's progressive mix
 * and tours Ku, Doinu, and Bira before returning to endless Kimu Master Mix.
 */
export function buildAdventurePlan(startGuardianId: GuardianId): AdventurePhaseSpec[] {
  if (startGuardianId === 'kimu') {
    return [
      WORLD_PHASES_BY_GUARDIAN.kimu[0],
      WORLD_PHASES_BY_GUARDIAN.kimu[1],
      ...WORLD_PHASES_BY_GUARDIAN.ku,
      ...WORLD_PHASES_BY_GUARDIAN.doinu,
      ...WORLD_PHASES_BY_GUARDIAN.bira,
      WORLD_PHASES_BY_GUARDIAN.kimu[2],
    ];
  }
  const singleWorlds: GuardianId[] = ['ku', 'doinu', 'bira'];
  const startIdx = singleWorlds.indexOf(startGuardianId);
  const rotated = [
    ...singleWorlds.slice(startIdx),
    ...singleWorlds.slice(0, startIdx),
  ];
  return [
    ...rotated.flatMap((id) => WORLD_PHASES_BY_GUARDIAN[id]),
    WORLD_PHASES_BY_GUARDIAN.kimu[2],
  ];
}

export const DISTRICT_META: Record<
  0 | 1 | 2,
  { name: string; subtitle: string }
> = {
  0: { name: 'Zona 1 · Mañana Radiante', subtitle: 'Avenida Principal' },
  1: { name: 'Zona 2 · Bulevar Dorado', subtitle: 'Atardecer de la Ciudad' },
  2: { name: 'Zona 3 · Horizonte Neón', subtitle: 'Distrito Crepuscular' },
};

export function computeDistrictForDistance(distance: number): 0 | 1 | 2 {
  if (distance >= 580) return 2;
  if (distance >= 260) return 1;
  return 0;
}

const MISSION_TEMPLATES: Array<Omit<RunMission, 'current' | 'completed'>> = [
  { id: 'm_solve_3', label: 'Resuelve 3 retos', kind: 'solve_total', target: 3, xpReward: 90 },
  { id: 'm_coins_12', label: 'Recoge 12 monedas', kind: 'collect_coins', target: 12, xpReward: 70 },
  { id: 'm_plat_2', label: 'Sube a 2 plataformas', kind: 'climb_platforms', target: 2, xpReward: 85 },
  { id: 'm_streak_3', label: 'Racha de 3 aciertos', kind: 'solve_streak', target: 3, xpReward: 110 },
];

export function pickMissionForRun(seedIndex: number = 0): RunMission {
  const t = MISSION_TEMPLATES[Math.abs(seedIndex) % MISSION_TEMPLATES.length];
  return { ...t, current: 0, completed: false };
}

export function computeLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const xpPerLevel = 250;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  return {
    level,
    currentLevelXp: safeXp % xpPerLevel,
    nextLevelXp: xpPerLevel,
  };
}

export function getUnlockedAccessories(totalSolved: number): AccessoryId[] {
  return ACCESSORIES.filter((a) => totalSolved >= a.unlockSolved).map((a) => a.id);
}

export function createInitialRunStats(
  guardianId: GuardianId,
  bestScore: number = 0,
  speedPreset: SpeedPreset = 'normal',
  missionSeed: number = 0,
  playMode: GamePlayMode = 'aventura',
  freeTopicMode: TopicMode = 'mixed',
  freeDifficulty: MathDifficulty = 'medio',
): RunStats {
  const guardian = GUARDIANS[guardianId];
  const initialSpeed =
    speedPreset === 'entrenamiento'
      ? 7.8
      : speedPreset === 'tranquilo'
        ? 9.2
        : speedPreset === 'normal'
          ? 11.4
          : 14.5;
  const plan = buildAdventurePlan(guardianId);
  const firstPhase = plan[0];
  const isAdventure = playMode === 'aventura';

  return {
    score: 0,
    bestScore,
    distance: 0,
    coins: 0,
    solvedCount: 0,
    attemptedCount: 0,
    reviewRecoveredCount: 0,
    platformsClimbed: 0,
    xpEarned: 0,
    streak: 0,
    maxStreak: 0,
    multiplier: 1,
    lives: MAX_LIVES,
    maxLives: MAX_LIVES,
    academicMistakesMeter: 0,
    shields: guardian.startingShields,
    potionCharge: 0,
    potionActiveRemaining: 0,
    hoverboardRemaining: 0,
    hoverboardCooldown: 0,
    magnetRemaining: 0,
    feverRemaining: 0,
    multiplier2xRemaining: 0,
    playMode,
    activeWorldId: isAdventure ? firstPhase.worldId : guardianId,
    activeTopicMode: isAdventure ? firstPhase.topicMode : freeTopicMode,
    activeDifficulty: isAdventure ? firstPhase.difficulty : freeDifficulty,
    phaseIndex: 0,
    phaseTotal: plan.length,
    phaseTargetSolves: firstPhase.targetSolves,
    phaseSolves: 0,
    phasesCompleted: 0,
    activePhaseLabel: isAdventure
      ? `${GUARDIANS[firstPhase.worldId].name}: ${firstPhase.topicLabel}`
      : `${guardian.name} · Libre`,
    districtIndex: 0,
    bossesDefeated: 0,
    speed: initialSpeed,
    trainingMode: speedPreset === 'entrenamiento',
    mission: pickMissionForRun(missionSeed),
    subjectBreakdown: {
      math: { solved: 0, attempted: 0 },
      music: { solved: 0, attempted: 0 },
      euskara: { solved: 0, attempted: 0 },
    },
    missedEquations: [],
  };
}

/** Distances are measured along the road, including the closing speed of trams. */
export function nearPortal(z: number, portalZ: number, spacing: number, margin: number, speed = 1): boolean {
  const crossing = z / speed;
  return Math.abs(crossing - portalZ) < margin ||
    Math.abs(crossing - (portalZ - spacing)) < margin;
}

export function clampLane(lane: number): LaneIndex {
  if (lane <= -1) return -1;
  if (lane >= 1) return 1;
  return 0;
}

export function laneToWorldX(lane: LaneIndex): number {
  return lane * LANE_WIDTH;
}

export function computeStreakMultiplier(
  streak: number,
  guardianId: GuardianId,
): number {
  const step = GUARDIANS[guardianId].streakMultiplierStep;
  return Math.min(1 + Math.floor(streak / step), 5);
}

/**
 * Decoupled Game Pace vs Academic Difficulty:
 * Speed and obstacle frequency depend ONLY on speedPreset & distance,
 * while academic difficulty controls question complexity independently!
 */
export function computeDifficultyParams(
  distance: number,
  solvedCount: number,
  _academicDifficulty: MathDifficulty,
  speedPreset: SpeedPreset = 'normal',
): {
  baseSpeed: number;
  obstacleSpawnChance: number;
  gateIntervalMeters: number;
  droneChance: number;
  tramChance: number;
} {
  const presetTable: Record<
    SpeedPreset,
    {
      start: number;
      max: number;
      obstacleScale: number;
      droneChance: number;
      tramChance: number;
    }
  > = {
    entrenamiento: { start: 8.0, max: 11.2, obstacleScale: 0.48, droneChance: 0.1, tramChance: 0.08 },
    tranquilo: { start: 9.6, max: 16.0, obstacleScale: 0.82, droneChance: 0.18, tramChance: 0.18 },
    normal: { start: 12.2, max: 21.8, obstacleScale: 1.05, droneChance: 0.28, tramChance: 0.28 },
    rapido: { start: 15.4, max: 26.8, obstacleScale: 1.22, droneChance: 0.36, tramChance: 0.38 },
  };
  const preset = presetTable[speedPreset];
  const progress = Math.min(distance / 1100 + solvedCount * 0.03, 1);
  const baseSpeed = Math.min(
    preset.max,
    preset.start + progress * (preset.max - preset.start),
  );
  const obstacleSpawnChance = Math.min(
    0.92,
    (0.42 + progress * 0.42) * preset.obstacleScale,
  );
  // Reserve room for a hazard and a clear approach to each three-lane gate.
  const gateIntervalMeters = speedPreset === 'entrenamiento' ? 56 : 64 + progress * 6;
  return {
    baseSpeed,
    obstacleSpawnChance,
    gateIntervalMeters,
    droneChance: preset.droneChance,
    tramChance: preset.tramChance,
  };
}

function advanceMission(
  stats: RunStats,
  kind: RunMission['kind'],
  value: number,
  isAbsolute: boolean = false,
): { stats: RunStats; missionJustCompleted: boolean } {
  const m = stats.mission;
  if (m.completed || m.kind !== kind) {
    return { stats, missionJustCompleted: false };
  }
  const nextCurrent = isAbsolute
    ? Math.max(m.current, value)
    : m.current + value;
  const completed = nextCurrent >= m.target;
  const nextMission: RunMission = {
    ...m,
    current: Math.min(m.target, nextCurrent),
    completed,
  };
  const xpEarned = stats.xpEarned + (completed ? m.xpReward : 0);
  const score = stats.score + (completed ? 250 : 0);
  return {
    missionJustCompleted: completed,
    stats: {
      ...stats,
      mission: nextMission,
      xpEarned,
      score,
      bestScore: Math.max(stats.bestScore, score),
    },
  };
}

export function applyCoinPickup(stats: RunStats): {
  stats: RunStats;
  missionJustCompleted: boolean;
} {
  const bonus =
    (stats.potionActiveRemaining > 0 ? 2 : 1) *
    (stats.feverRemaining > 0 ? 2 : 1) *
    (stats.multiplier2xRemaining > 0 ? 2 : 1);
  const points = 15 * stats.multiplier * bonus;
  const score = stats.score + points;
  const baseStats: RunStats = {
    ...stats,
    coins: stats.coins + 1,
    xpEarned: stats.xpEarned + (stats.feverRemaining > 0 ? 3 : 2),
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
  return advanceMission(baseStats, 'collect_coins', 1);
}

export function applyMultiplier2xPickup(stats: RunStats): RunStats {
  const score = stats.score + 65 * stats.multiplier;
  return {
    ...stats,
    multiplier2xRemaining: MULTIPLIER_2X_DURATION_SECONDS,
    xpEarned: stats.xpEarned + 15,
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
}

export function applyPlatformClimb(stats: RunStats): {
  stats: RunStats;
  missionJustCompleted: boolean;
} {
  const score = stats.score + 60 * stats.multiplier;
  const baseStats: RunStats = {
    ...stats,
    platformsClimbed: stats.platformsClimbed + 1,
    xpEarned: stats.xpEarned + 12,
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
  return advanceMission(baseStats, 'climb_platforms', 1);
}

export function applyPotionPickup(stats: RunStats): RunStats {
  const potionCharge = Math.min(POTION_MAX_CHARGE, stats.potionCharge + 1);
  const score = stats.score + 40 * stats.multiplier;
  return {
    ...stats,
    potionCharge,
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
}

export function activatePotion(stats: RunStats): {
  stats: RunStats;
  activated: boolean;
} {
  if (stats.potionCharge < POTION_MAX_CHARGE || stats.potionActiveRemaining > 0) {
    return { stats, activated: false };
  }
  return {
    activated: true,
    stats: {
      ...stats,
      potionCharge: 0,
      potionActiveRemaining: POTION_DURATION_SECONDS,
    },
  };
}

export function activateHoverboard(stats: RunStats): {
  stats: RunStats;
  activated: boolean;
} {
  if (stats.hoverboardRemaining > 0 || stats.hoverboardCooldown > 0) {
    return { stats, activated: false };
  }
  return {
    activated: true,
    stats: {
      ...stats,
      hoverboardRemaining: HOVERBOARD_DURATION_SECONDS,
    },
  };
}

export function applyMagnetPickup(stats: RunStats): RunStats {
  const score = stats.score + 50 * stats.multiplier;
  return {
    ...stats,
    magnetRemaining: MAGNET_DURATION_SECONDS,
    xpEarned: stats.xpEarned + 10,
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
}

export function applyBoostPad(stats: RunStats): RunStats {
  const score = stats.score + 85 * stats.multiplier;
  return {
    ...stats,
    xpEarned: stats.xpEarned + 15,
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
}

export function applyBossDefeated(stats: RunStats): RunStats {
  const score = stats.score + 400 * stats.multiplier;
  return {
    ...stats,
    bossesDefeated: stats.bossesDefeated + 1,
    xpEarned: stats.xpEarned + 120,
    feverRemaining: Math.max(stats.feverRemaining, FEVER_DURATION_SECONDS),
    magnetRemaining: Math.max(stats.magnetRemaining, FEVER_DURATION_SECONDS),
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
}

export function applyShieldPickup(stats: RunStats): RunStats {
  const shields = Math.min(MAX_SHIELDS, stats.shields + 1);
  const score = stats.score + 60 * stats.multiplier;
  return {
    ...stats,
    shields,
    xpEarned: stats.xpEarned + 12,
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
}

export function applyMysteryCratePickup(
  stats: RunStats,
  roll: number = Math.random(),
): { stats: RunStats; rewardTitle: string; rewardSubtitle: string } {
  if (roll < 0.25 && stats.shields < MAX_SHIELDS) {
    return {
      stats: applyShieldPickup(stats),
      rewardTitle: '¡CAJA MISTERIOSA!',
      rewardSubtitle: '+1 Escudo protector',
    };
  }
  if (roll < 0.5) {
    return {
      stats: applyMagnetPickup(stats),
      rewardTitle: '¡CAJA MISTERIOSA!',
      rewardSubtitle: '¡Imán de Monedas activado!',
    };
  }
  if (roll < 0.75 && stats.potionCharge < POTION_MAX_CHARGE) {
    return {
      stats: applyPotionPickup(stats),
      rewardTitle: '¡CAJA MISTERIOSA!',
      rewardSubtitle: '+1 Carga de Poción mágica',
    };
  }
  const bonus = 250 * stats.multiplier;
  const score = stats.score + bonus;
  return {
    stats: {
      ...stats,
      score,
      bestScore: Math.max(stats.bestScore, score),
      xpEarned: stats.xpEarned + 35,
    },
    rewardTitle: '¡TESORO MISTERIOSO!',
    rewardSubtitle: `+${bonus} pts · +35 XP`,
  };
}

/**
 * Balanced Mastery & Stakes Rule:
 * - Individual academic mistakes do NOT instantly kill the player; they register
 *   for adaptive spaced-repetition review and add 1 tick to academicMistakesMeter.
 * - Accumulating 4 academic mistakes (outside Training Mode) costs 1 life and
 *   resets the meter to 0, creating real arcade stakes while remaining fair.
 */
export function applyMathGateResult(
  stats: RunStats,
  guardianId: GuardianId,
  isCorrect: boolean,
  equationInfo: MissedEquation,
  isReview: boolean = false,
  adventurePlan?: AdventurePhaseSpec[],
): {
  stats: RunStats;
  pointsAwarded: number;
  shieldConsumed: boolean;
  lifeLostFromMistakes: boolean;
  mistakesCount: number;
  gameOver: boolean;
  missionJustCompleted: boolean;
  feverJustTriggered: boolean;
  phaseAdvanced: boolean;
  worldChanged: boolean;
  nextWorldId?: GuardianId;
  nextPhaseLabel?: string;
} {
  const attemptedCount = stats.attemptedCount + 1;
  const subj: QuestionSubject = equationInfo.subject ?? 'math';
  const prevSubj = stats.subjectBreakdown[subj];
  const nextBreakdown: Record<QuestionSubject, SubjectStats> = {
    ...stats.subjectBreakdown,
    [subj]: {
      solved: prevSubj.solved + (isCorrect ? 1 : 0),
      attempted: prevSubj.attempted + 1,
    },
  };

  if (isCorrect) {
    const streak = stats.streak + 1;
    const maxStreak = Math.max(stats.maxStreak, streak);
    const multiplier = computeStreakMultiplier(streak, guardianId);
    const potionBonus = stats.potionActiveRemaining > 0 ? 2 : 1;
    const feverBonus = stats.feverRemaining > 0 ? 2 : 1;
    const starBonus = stats.multiplier2xRemaining > 0 ? 2 : 1;
    const reviewBonus = isReview ? 50 : 0;
    const pointsAwarded = 150 * multiplier * potionBonus * feverBonus * starBonus + reviewBonus;
    let score = stats.score + pointsAwarded;
    const potionCharge =
      stats.potionActiveRemaining > 0
        ? stats.potionCharge
        : Math.min(POTION_MAX_CHARGE, stats.potionCharge + 1);

    // Knowledge Fever ignites every 3 consecutive correct educational challenges!
    const feverJustTriggered =
      streak > 0 && streak % FEVER_STREAK_TRIGGER === 0;
    const feverRemaining = feverJustTriggered
      ? FEVER_DURATION_SECONDS
      : stats.feverRemaining;
    const magnetRemaining = feverJustTriggered
      ? Math.max(stats.magnetRemaining, FEVER_DURATION_SECONDS)
      : stats.magnetRemaining;

    let xpEarned = stats.xpEarned + (isReview ? 45 : 30) + (feverJustTriggered ? 35 : 0);

    // Progressive Adventure Mode phase & world advancement
    let phaseAdvanced = false;
    let worldChanged = false;
    let nextWorldId: GuardianId | undefined;
    let nextPhaseLabel: string | undefined;
    let activeWorldId = stats.activeWorldId;
    let activeTopicMode = stats.activeTopicMode;
    let activeDifficulty = stats.activeDifficulty;
    let phaseIndex = stats.phaseIndex;
    let phaseTargetSolves = stats.phaseTargetSolves;
    let phaseSolves = stats.phaseSolves;
    let phasesCompleted = stats.phasesCompleted;
    let activePhaseLabel = stats.activePhaseLabel;

    if (stats.playMode === 'aventura') {
      const plan = adventurePlan ?? buildAdventurePlan(guardianId);
      phaseSolves += 1;
      if (phaseSolves >= phaseTargetSolves) {
        phaseAdvanced = true;
        phasesCompleted += 1;
        phaseSolves = 0;
        const nextIdx = Math.min(plan.length - 1, phaseIndex + 1);
        const nextSpec = plan[nextIdx];
        worldChanged = nextSpec.worldId !== activeWorldId;
        phaseIndex = nextIdx;
        activeWorldId = nextSpec.worldId;
        activeTopicMode = nextSpec.topicMode;
        activeDifficulty = nextSpec.difficulty;
        phaseTargetSolves = nextSpec.targetSolves;
        activePhaseLabel = `${GUARDIANS[nextSpec.worldId].name}: ${nextSpec.topicLabel}`;
        nextWorldId = nextSpec.worldId;
        nextPhaseLabel = `${nextSpec.topicLabel} (${nextSpec.difficultyLabel})`;
        score += worldChanged ? 500 : 300;
        xpEarned += worldChanged ? 120 : 80;
      }
    }

    let nextStats: RunStats = {
      ...stats,
      solvedCount: stats.solvedCount + 1,
      attemptedCount,
      reviewRecoveredCount: stats.reviewRecoveredCount + (isReview ? 1 : 0),
      xpEarned,
      streak,
      maxStreak,
      multiplier,
      potionCharge,
      feverRemaining,
      magnetRemaining,
      activeWorldId,
      activeTopicMode,
      activeDifficulty,
      phaseIndex,
      phaseTargetSolves,
      phaseSolves,
      phasesCompleted,
      activePhaseLabel,
      score,
      bestScore: Math.max(stats.bestScore, score),
      subjectBreakdown: nextBreakdown,
    };

    let missionJustCompleted = false;
    const m1 = advanceMission(nextStats, 'solve_total', 1);
    nextStats = m1.stats;
    missionJustCompleted = missionJustCompleted || m1.missionJustCompleted;
    const m2 = advanceMission(nextStats, 'solve_streak', streak, true);
    nextStats = m2.stats;
    missionJustCompleted = missionJustCompleted || m2.missionJustCompleted;

    return {
      pointsAwarded,
      shieldConsumed: false,
      lifeLostFromMistakes: false,
      mistakesCount: nextStats.academicMistakesMeter,
      gameOver: false,
      missionJustCompleted,
      feverJustTriggered,
      phaseAdvanced,
      worldChanged,
      nextWorldId,
      nextPhaseLabel,
      stats: nextStats,
    };
  }

  // Academic mistake: queued for spaced repetition; 4 accumulated mistakes cost 1 life (except Training Mode)
  const missedEquations = [equationInfo, ...stats.missedEquations].slice(0, 6);
  if (stats.trainingMode) {
    return {
      pointsAwarded: 0,
      shieldConsumed: false,
      lifeLostFromMistakes: false,
      mistakesCount: 0,
      gameOver: false,
      missionJustCompleted: false,
      feverJustTriggered: false,
      phaseAdvanced: false,
      worldChanged: false,
      stats: {
        ...stats,
        attemptedCount,
        streak: 0,
        multiplier: 1,
        subjectBreakdown: nextBreakdown,
        missedEquations,
      },
    };
  }

  const nextMeter = stats.academicMistakesMeter + 1;
  const lifeLostFromMistakes = nextMeter >= ACADEMIC_MISTAKES_PER_LIFE;
  const lives = lifeLostFromMistakes ? Math.max(0, stats.lives - 1) : stats.lives;
  const academicMistakesMeter = lifeLostFromMistakes ? 0 : nextMeter;

  return {
    pointsAwarded: 0,
    shieldConsumed: false,
    lifeLostFromMistakes,
    mistakesCount: lifeLostFromMistakes ? ACADEMIC_MISTAKES_PER_LIFE : academicMistakesMeter,
    gameOver: lives <= 0,
    missionJustCompleted: false,
    feverJustTriggered: false,
    phaseAdvanced: false,
    worldChanged: false,
    stats: {
      ...stats,
      attemptedCount,
      lives,
      academicMistakesMeter,
      streak: 0,
      multiplier: 1,
      subjectBreakdown: nextBreakdown,
      missedEquations,
    },
  };
}

export function applyDamage(
  stats: RunStats,
  isObstacle: boolean,
): {
  stats: RunStats;
  shieldConsumed: boolean;
  hoverboardSaved: boolean;
  invincibleBlocked: boolean;
  gameOver: boolean;
} {
  if (stats.potionActiveRemaining > 0 && isObstacle) {
    const score = stats.score + 50;
    return {
      stats: { ...stats, score, bestScore: Math.max(stats.bestScore, score) },
      shieldConsumed: false,
      hoverboardSaved: false,
      invincibleBlocked: true,
      gameOver: false,
    };
  }

  // Subway Surfers signature Hoverboard crash protection! Shatters obstacle & preserves streak.
  if (stats.hoverboardRemaining > 0 && isObstacle) {
    const score = stats.score + 75;
    return {
      stats: {
        ...stats,
        hoverboardRemaining: 0,
        hoverboardCooldown: HOVERBOARD_COOLDOWN_SECONDS,
        score,
        bestScore: Math.max(stats.bestScore, score),
      },
      shieldConsumed: false,
      hoverboardSaved: true,
      invincibleBlocked: true,
      gameOver: false,
    };
  }

  // Training mode: zero-pressure learning — never loses lives or ends run!
  if (stats.trainingMode) {
    return {
      stats: { ...stats, streak: 0, multiplier: 1 },
      shieldConsumed: false,
      hoverboardSaved: false,
      invincibleBlocked: true,
      gameOver: false,
    };
  }

  if (stats.shields > 0) {
    return {
      stats: {
        ...stats,
        shields: stats.shields - 1,
        streak: 0,
        multiplier: 1,
      },
      shieldConsumed: true,
      hoverboardSaved: false,
      invincibleBlocked: false,
      gameOver: false,
    };
  }

  const lives = Math.max(0, stats.lives - 1);
  return {
    stats: {
      ...stats,
      lives,
      streak: 0,
      multiplier: 1,
    },
    shieldConsumed: false,
    hoverboardSaved: false,
    invincibleBlocked: false,
    gameOver: lives <= 0,
  };
}

export function computeAccuracyPercent(
  solvedCount: number,
  attemptedCount: number,
): number {
  if (attemptedCount <= 0) return 100;
  return Math.round((solvedCount / attemptedCount) * 100);
}

const STORAGE_KEY = 'ikasigune_math_run_progress_v2';
const LEGACY_STORAGE_KEY = 'ikasigune_math_run_progress_v1';

const DEFAULT_PROGRESS: PersistedProgress = {
  bestScore: 0,
  totalSolved: 0,
  bestStreak: 0,
  xp: 0,
  level: 1,
  completedMissions: 0,
  selectedAccessory: 'none',
  subjectMastery: {
    math: { solved: 0, attempted: 0 },
    music: { solved: 0, attempted: 0 },
    euskara: { solved: 0, attempted: 0 },
  },
};

export function loadProgress(): PersistedProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const xp = Number.isFinite(parsed.xp) ? Math.max(0, Math.round(parsed.xp!)) : 0;
    const totalSolved = Number.isFinite(parsed.totalSolved)
      ? Math.max(0, Math.round(parsed.totalSolved!))
      : 0;
    const unlocked = getUnlockedAccessories(totalSolved);
    const selectedAccessory: AccessoryId =
      parsed.selectedAccessory && unlocked.includes(parsed.selectedAccessory)
        ? parsed.selectedAccessory
        : 'none';
    const sm = parsed.subjectMastery;
    return {
      bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, Math.round(parsed.bestScore!)) : 0,
      totalSolved,
      bestStreak: Number.isFinite(parsed.bestStreak) ? Math.max(0, Math.round(parsed.bestStreak!)) : 0,
      xp,
      level: computeLevelFromXp(xp).level,
      completedMissions: Number.isFinite(parsed.completedMissions)
        ? Math.max(0, Math.round(parsed.completedMissions!))
        : 0,
      selectedAccessory,
      subjectMastery: {
        math: {
          solved: Math.max(0, Math.round(sm?.math?.solved ?? 0)),
          attempted: Math.max(0, Math.round(sm?.math?.attempted ?? 0)),
        },
        music: {
          solved: Math.max(0, Math.round(sm?.music?.solved ?? 0)),
          attempted: Math.max(0, Math.round(sm?.music?.attempted ?? 0)),
        },
        euskara: {
          solved: Math.max(0, Math.round(sm?.euskara?.solved ?? 0)),
          attempted: Math.max(0, Math.round(sm?.euskara?.attempted ?? 0)),
        },
      },
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveSelectedAccessory(
  accessory: AccessoryId,
  prev: PersistedProgress,
): PersistedProgress {
  const next: PersistedProgress = { ...prev, selectedAccessory: accessory };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function earnedXp(stats: Pick<RunStats, 'xpEarned' | 'distance'>): number {
  return stats.xpEarned + Math.floor(stats.distance / 15);
}

export function saveProgress(
  stats: RunStats,
  prev: PersistedProgress,
): PersistedProgress {
  const xp = prev.xp + earnedXp(stats);
  const totalSolved = prev.totalSolved + stats.solvedCount;
  const next: PersistedProgress = {
    bestScore: Math.max(prev.bestScore, Math.round(stats.score)),
    totalSolved,
    bestStreak: Math.max(prev.bestStreak, stats.maxStreak),
    xp,
    level: computeLevelFromXp(xp).level,
    completedMissions: prev.completedMissions + (stats.mission.completed ? 1 : 0),
    selectedAccessory: prev.selectedAccessory,
    subjectMastery: {
      math: {
        solved: prev.subjectMastery.math.solved + stats.subjectBreakdown.math.solved,
        attempted: prev.subjectMastery.math.attempted + stats.subjectBreakdown.math.attempted,
      },
      music: {
        solved: prev.subjectMastery.music.solved + stats.subjectBreakdown.music.solved,
        attempted: prev.subjectMastery.music.attempted + stats.subjectBreakdown.music.attempted,
      },
      euskara: {
        solved: prev.subjectMastery.euskara.solved + stats.subjectBreakdown.euskara.solved,
        attempted: prev.subjectMastery.euskara.attempted + stats.subjectBreakdown.euskara.attempted,
      },
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota/private-mode errors
    }
  }
  return next;
}

export interface RunConfig {
  guardianId: GuardianId;
  playMode: GamePlayMode;
  topicMode: TopicMode;
  difficulty: MathDifficulty;
  speedPreset: SpeedPreset;
  accessory: AccessoryId;
}
