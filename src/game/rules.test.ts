import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateMathQuestion,
  MathDifficulty,
  MathOperationMode,
} from './mathEngine';
import { generateQuestionForGuardian, PortalQuestion } from './questionEngine';
import {
  ACADEMIC_MISTAKES_PER_LIFE,
  activateHoverboard,
  activatePotion,
  applyBoostPad,
  applyBossDefeated,
  applyCoinPickup,
  applyDamage,
  applyMagnetPickup,
  applyMathGateResult,
  applyMultiplier2xPickup,
  applyMysteryCratePickup,
  applyPlatformClimb,
  applyShieldPickup,
  buildAdventurePlan,
  clampLane,
  computeDifficultyParams,
  computeDistrictForDistance,
  computeLevelFromXp,
  createInitialRunStats,
  getUnlockedAccessories,
  nearPortal,
  earnedXp,
  saveProgress,
  loadProgress,
  PHASE_TARGET_SOLVES,
  POTION_MAX_CHARGE,
} from './rules';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('mathEngine generates valid equations with 3 unique choices across all modes and levels', () => {
  const rng = makeSeededRng(101);
  const modes: MathOperationMode[] = ['mixed', 'add_sub', 'mul', 'div'];
  const diffs: MathDifficulty[] = ['basico', 'medio', 'avanzado'];

  for (const mode of modes) {
    for (const diff of diffs) {
      for (let i = 0; i < 10; i++) {
        const q = generateMathQuestion(mode, diff, i, rng);
        assert.equal(q.choices.length, 3);
        const unique = new Set(q.choices);
        assert.equal(unique.size, 3, `Duplicate choices in ${q.prompt}`);
        assert.equal(
          q.choices[q.correctLane + 1],
          q.correctAnswer,
          `Correct lane mismatch for ${q.prompt}`,
        );
        assert.ok(q.choices.every((c) => c >= 0));
      }
    }
  }
});

test('Ku starts with 1 extra shield while Kimu starts with 0', () => {
  const kuStats = createInitialRunStats('ku', 0);
  const kimuStats = createInitialRunStats('kimu', 0);
  assert.equal(kuStats.shields, 1);
  assert.equal(kimuStats.shields, 0);
  assert.equal(kuStats.lives, 3);
});

test('Doinu increases streak multiplier every 2 solved gates', () => {
  let stats = createInitialRunStats('doinu', 0);
  const eq = {
    subject: 'music' as const,
    prompt: 'Negra = ?',
    fullEquation: 'Negra = 1 pulso',
    chosen: '1',
    correct: '1',
  };
  stats = applyMathGateResult(stats, 'doinu', true, eq).stats;
  assert.equal(stats.multiplier, 1);
  stats = applyMathGateResult(stats, 'doinu', true, eq).stats;
  assert.equal(stats.multiplier, 2);
});

test('solving 3 gates charges potion and allows activation', () => {
  let stats = createInitialRunStats('kimu', 0);
  const eq = {
    subject: 'math' as const,
    prompt: '3 + 4 = ?',
    fullEquation: '3 + 4 = 7',
    chosen: '7',
    correct: '7',
  };
  for (let i = 0; i < POTION_MAX_CHARGE; i++) {
    stats = applyMathGateResult(stats, 'kimu', true, eq).stats;
  }
  assert.equal(stats.potionCharge, POTION_MAX_CHARGE);
  const res = activatePotion(stats);
  assert.equal(res.activated, true);
  assert.equal(res.stats.potionCharge, 0);
  assert.ok(res.stats.potionActiveRemaining > 0);
});

test('4 accumulated academic mistakes lose 1 life in normal modes, while Training Mode remains safe', () => {
  let stats = createInitialRunStats('bira', 0, 'normal');
  const startLives = stats.lives;
  const wrongEq = {
    subject: 'euskara' as const,
    prompt: '«Hola» en euskera',
    fullEquation: 'Hola = Kaixo',
    chosen: 'Agur',
    correct: 'Kaixo',
  };
  // Mistakes 1, 2, 3 increment meter without losing a life yet
  for (let i = 1; i < ACADEMIC_MISTAKES_PER_LIFE; i++) {
    const res = applyMathGateResult(stats, 'bira', false, wrongEq);
    stats = res.stats;
    assert.equal(res.lifeLostFromMistakes, false);
    assert.equal(stats.academicMistakesMeter, i);
    assert.equal(stats.lives, startLives);
    assert.equal(res.gameOver, false);
  }
  // 4th mistake deducts 1 life and resets meter to 0!
  const fourth = applyMathGateResult(stats, 'bira', false, wrongEq);
  stats = fourth.stats;
  assert.equal(fourth.lifeLostFromMistakes, true);
  assert.equal(stats.lives, startLives - 1);
  assert.equal(stats.academicMistakesMeter, 0);
  assert.equal(stats.missedEquations.length, 4);

  // Training mode still protects lives even after 5 academic mistakes
  let trainStats = createInitialRunStats('bira', 0, 'entrenamiento');
  for (let i = 0; i < 5; i++) {
    const res = applyMathGateResult(trainStats, 'bira', false, wrongEq);
    trainStats = res.stats;
    assert.equal(res.lifeLostFromMistakes, false);
    assert.equal(trainStats.lives, 3);
  }
});

test('Shield orb and Mystery Crate pickups award shields and surprise power-ups', () => {
  let stats = createInitialRunStats('kimu', 0);
  assert.equal(stats.shields, 0);
  stats = applyShieldPickup(stats);
  assert.equal(stats.shields, 1);
  const crate = applyMysteryCratePickup(stats, 0.4); // Magnet roll
  assert.ok(crate.stats.magnetRemaining > 0);
  assert.ok(crate.rewardTitle.length > 0);
});

test('physical obstacle damage consumes shield first, then lives, reaching gameOver at 0 lives', () => {
  let stats = createInitialRunStats('ku', 0);
  const hit1 = applyDamage(stats, true);
  assert.equal(hit1.shieldConsumed, true);
  assert.equal(hit1.gameOver, false);
  assert.equal(hit1.stats.lives, 3);

  stats = hit1.stats;
  stats = applyDamage(stats, true).stats;
  stats = applyDamage(stats, true).stats;
  const finalHit = applyDamage(stats, true);
  assert.equal(finalHit.gameOver, true);
  assert.equal(finalHit.stats.lives, 0);
});

test('Training mode protects players from losing lives on physical obstacles', () => {
  let stats = createInitialRunStats('ku', 0, 'entrenamiento');
  assert.equal(stats.trainingMode, true);
  for (let i = 0; i < 6; i++) {
    const hit = applyDamage(stats, true);
    stats = hit.stats;
    assert.equal(hit.gameOver, false);
    assert.equal(stats.lives, 3);
  }
});

test('game pace is decoupled from academic difficulty', () => {
  const easyAcademicFastRun = computeDifficultyParams(200, 4, 'basico', 'rapido');
  const hardAcademicCalmRun = computeDifficultyParams(200, 4, 'avanzado', 'tranquilo');
  assert.ok(easyAcademicFastRun.baseSpeed > hardAcademicCalmRun.baseSpeed);
  assert.ok(easyAcademicFastRun.obstacleSpawnChance > hardAcademicCalmRun.obstacleSpawnChance);
});

test('adaptive review queue re-surfaces missed questions with isReview flag', () => {
  const rng = makeSeededRng(77);
  const missed: PortalQuestion = {
    id: 99,
    subject: 'math',
    subjectLabel: 'Matemáticas',
    mechanic: 'gate',
    mechanicLabel: 'Portal de Respuesta',
    prompt: '1/4 de 24 = ?',
    fullAnswerText: '1/4 de 24 = 6',
    correctLabel: '6',
    choices: ['4', '6', '8'],
    correctLane: 0,
  };
  const reviewQ = generateQuestionForGuardian('ku', 'mixed', 'medio', 2, rng, [], [missed]);
  assert.equal(reviewQ.isReview, true);
  assert.equal(reviewQ.prompt, missed.prompt);
  assert.equal(reviewQ.choices[reviewQ.correctLane + 1], '6');
});

test('XP, levels, missions, platforms, and accessories unlock cleanly', () => {
  assert.equal(computeLevelFromXp(0).level, 1);
  assert.equal(computeLevelFromXp(520).level, 3);
  assert.deepEqual(getUnlockedAccessories(0), ['none']);
  assert.deepEqual(getUnlockedAccessories(10), ['none', 'goggles', 'cape']);
  assert.deepEqual(getUnlockedAccessories(20), ['none', 'goggles', 'cape', 'crown']);

  let stats = createInitialRunStats('ku', 0, 'normal', 2); // climb_platforms mission
  stats = applyCoinPickup(stats).stats;
  assert.equal(stats.coins, 1);
  const p1 = applyPlatformClimb(stats);
  const p2 = applyPlatformClimb(p1.stats);
  assert.equal(p2.missionJustCompleted, true);
  assert.equal(p2.stats.mission.completed, true);
  assert.equal(clampLane(-5), -1);
  assert.equal(clampLane(5), 1);
});

test('each guardian routes to its dedicated IkasiGune subject (Ku=Math, Doinu=Music, Bira=Euskara, Kimu=Mix)', () => {
  const rng = makeSeededRng(55);
  const kuQ = generateQuestionForGuardian('ku', 'logica', 'medio', 1, rng);
  assert.equal(kuQ.subject, 'math');
  assert.equal(kuQ.choices[kuQ.correctLane + 1], kuQ.correctLabel);

  const doinuQ = generateQuestionForGuardian('doinu', 'audicion', 'medio', 1, rng);
  assert.equal(doinuQ.subject, 'music');
  assert.equal(doinuQ.choices[doinuQ.correctLane + 1], doinuQ.correctLabel);

  const biraQ = generateQuestionForGuardian('bira', 'gramatika', 'medio', 1, rng);
  assert.equal(biraQ.subject, 'euskara');
  assert.equal(biraQ.choices[biraQ.correctLane + 1], biraQ.correctLabel);

  const kimuSubjects = [0, 1, 2].map(
    (idx) => generateQuestionForGuardian('kimu', 'mix_all', 'medio', idx, rng).subject,
  );
  assert.deepEqual(kimuSubjects, ['math', 'music', 'euskara']);
});

test('Hoverboard protects against obstacle crash, preserves streak, and enters cooldown', () => {
  let stats = createInitialRunStats('kimu', 0);
  stats = { ...stats, streak: 2, multiplier: 2 };
  const act = activateHoverboard(stats);
  assert.equal(act.activated, true);
  assert.ok(act.stats.hoverboardRemaining > 0);

  const crash = applyDamage(act.stats, true);
  assert.equal(crash.hoverboardSaved, true);
  assert.equal(crash.gameOver, false);
  assert.equal(crash.stats.lives, 3);
  assert.equal(crash.stats.streak, 2); // Streak preserved!
  assert.equal(crash.stats.hoverboardRemaining, 0);
  assert.ok(crash.stats.hoverboardCooldown > 0);
});

test('Knowledge Fever ignites on 3-streak and doubles coin & challenge rewards', () => {
  let stats = createInitialRunStats('ku', 0);
  const eq = {
    subject: 'math' as const,
    prompt: '4 × 5 = ?',
    fullEquation: '4 × 5 = 20',
    chosen: '20',
    correct: '20',
  };
  stats = applyMathGateResult(stats, 'ku', true, eq).stats;
  stats = applyMathGateResult(stats, 'ku', true, eq).stats;
  const third = applyMathGateResult(stats, 'ku', true, eq);
  assert.equal(third.feverJustTriggered, true);
  assert.ok(third.stats.feverRemaining > 0);
  assert.ok(third.stats.magnetRemaining > 0);
});

test('Magnet, BoostPad, Boss defeat, District zones, and Smart Hints work cleanly', () => {
  let stats = createInitialRunStats('doinu', 0);
  stats = applyMagnetPickup(stats);
  assert.ok(stats.magnetRemaining > 0);
  stats = applyBoostPad(stats);
  assert.ok(stats.xpEarned >= 25);
  stats = applyBossDefeated(stats);
  assert.equal(stats.bossesDefeated, 1);
  assert.ok(stats.feverRemaining > 0);

  assert.equal(computeDistrictForDistance(100), 0);
  assert.equal(computeDistrictForDistance(300), 1);
  assert.equal(computeDistrictForDistance(650), 2);

  const rng = makeSeededRng(12);
  const q = generateQuestionForGuardian('bira', 'gramatika', 'medio', 1, rng);
  assert.ok(q.hint && q.hint.length > 5);
});

test('Adventure Mode progresses logically from easy topics to harder ones and crosses worlds', () => {
  const plan = buildAdventurePlan('ku');
  assert.equal(plan.length, 10);
  assert.equal(plan[0].worldId, 'ku');
  assert.equal(plan[0].topicMode, 'calculo');
  assert.equal(plan[0].difficulty, 'basico');
  assert.equal(plan[1].topicMode, 'mul');
  assert.equal(plan[1].difficulty, 'medio');
  assert.equal(plan[2].topicMode, 'logica');
  assert.equal(plan[2].difficulty, 'avanzado');
  assert.equal(plan[3].worldId, 'doinu');
  assert.equal(plan[3].topicMode, 'notas');
  assert.equal(plan[plan.length - 1].worldId, 'kimu');

  let stats = createInitialRunStats('ku', 0, 'normal', 0, 'aventura');
  assert.equal(stats.activeWorldId, 'ku');
  assert.equal(stats.activeTopicMode, 'calculo');
  assert.equal(stats.activeDifficulty, 'basico');

  const eq = {
    subject: 'math' as const,
    prompt: '4 + 5 = ?',
    fullEquation: '4 + 5 = 9',
    chosen: '9',
    correct: '9',
  };

  // Solve 3 gates in Ku Cálculo -> advances to Ku Tablas x (same world)
  for (let i = 0; i < PHASE_TARGET_SOLVES - 1; i++) {
    const step = applyMathGateResult(stats, 'ku', true, eq, false, plan);
    stats = step.stats;
    assert.equal(step.phaseAdvanced, false);
    assert.equal(stats.phaseSolves, i + 1);
  }
  const adv1 = applyMathGateResult(stats, 'ku', true, eq, false, plan);
  stats = adv1.stats;
  assert.equal(adv1.phaseAdvanced, true);
  assert.equal(adv1.worldChanged, false);
  assert.equal(stats.phaseIndex, 1);
  assert.equal(stats.activeTopicMode, 'mul');
  assert.equal(stats.activeDifficulty, 'medio');
  assert.equal(stats.phaseSolves, 0);
  assert.equal(stats.phasesCompleted, 1);

  // Advance through Tablas x and Lógica -> crosses into Doinu (Musical City!)
  for (let p = 0; p < 2 * PHASE_TARGET_SOLVES - 1; p++) {
    stats = applyMathGateResult(stats, 'ku', true, eq, false, plan).stats;
  }
  const worldCross = applyMathGateResult(stats, 'ku', true, eq, false, plan);
  stats = worldCross.stats;
  assert.equal(worldCross.phaseAdvanced, true);
  assert.equal(worldCross.worldChanged, true);
  assert.equal(worldCross.nextWorldId, 'doinu');
  assert.equal(stats.activeWorldId, 'doinu');
  assert.equal(stats.activeTopicMode, 'notas');
  assert.equal(stats.activeDifficulty, 'basico');
  assert.equal(stats.phasesCompleted, 3);
});

test('2x Multiplier Star doubles gate & coin score rewards while active', () => {
  let stats = createInitialRunStats('doinu', 0, 'normal', 0, 'libre', 'notas', 'medio');
  const coinNormal = applyCoinPickup(stats).stats.score;
  let boosted = applyMultiplier2xPickup(stats);
  assert.ok(boosted.multiplier2xRemaining > 0);
  const beforeCoin = boosted.score;
  const afterCoin = applyCoinPickup(boosted).stats.score;
  assert.equal(afterCoin - beforeCoin, coinNormal * 2);
});



test('hazards leave the current and next portal clear, including moving trains', () => {
  assert.ok(nearPortal(-58, -52, 64, 18));
  assert.ok(nearPortal(-120, -52, 64, 18));
  assert.ok(!nearPortal(-80, -52, 64, 18));
  assert.ok(nearPortal(-90, -52, 64, 21, 1.48));
  assert.ok(!nearPortal(-214, -52, 64, 21, 1.48));
});

test('the summary includes exactly the distance XP deposited in the profile', () => {
  const initial = loadProgress();
  const stats = { ...createInitialRunStats('ku', 0), xpEarned: 32, distance: 59.9 };
  assert.equal(earnedXp(stats), 35);
  assert.equal(saveProgress(stats, initial).xp - initial.xp, earnedXp(stats));
  assert.equal(earnedXp({ ...stats, distance: 60 }), 36);
});

test('missed questions retain their choices for practice and do not award points', () => {
  const stats = createInitialRunStats('bira', 0, 'entrenamiento');
  const question = generateQuestionForGuardian('bira', 'gramatika', 'medio', 1, makeSeededRng(1));
  const result = applyMathGateResult(stats, 'bira', false, {
    question, prompt: question.prompt, subject: question.subject,
    chosen: question.choices.find(label => label !== question.correctLabel)!,
    correct: question.correctLabel, fullEquation: question.fullAnswerText,
  });
  assert.equal(result.stats.missedEquations[0].question, question);
  assert.equal(result.stats.score, stats.score);
  assert.equal(result.stats.lives, stats.lives);
  assert.equal(stats.missedEquations.length, 0);
});
