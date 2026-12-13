export type MathOperationMode = 'mixed' | 'add_sub' | 'mul' | 'div';
export type MathDifficulty = 'basico' | 'medio' | 'avanzado';

export interface MathQuestion {
  id: number;
  prompt: string;
  fullEquation: string;
  correctAnswer: number;
  choices: [number, number, number];
  correctLane: -1 | 0 | 1;
  operation: '+' | '−' | '×' | '÷';
}

export type RngFn = () => number;

function randInt(min: number, max: number, rng: RngFn): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pickFrom<T>(items: readonly T[], rng: RngFn): T {
  return items[Math.floor(rng() * items.length)];
}

/**
 * Generates 2 plausible, strictly distinct distractors around the correct answer.
 */
export function buildAnswerChoices(
  correct: number,
  operation: '+' | '−' | '×' | '÷',
  rng: RngFn = Math.random,
): { choices: [number, number, number]; correctLane: -1 | 0 | 1 } {
  const distractors = new Set<number>();
  const offsets =
    operation === '×'
      ? [-1, 1, -2, 2, -3, 3, -5, 5, -10, 10]
      : [-1, 1, -2, 2, -3, 3, -4, 4, 5, 6];

  let guard = 0;
  while (distractors.size < 2 && guard < 40) {
    guard++;
    const delta = pickFrom(offsets, rng);
    const candidate = correct + delta;
    if (candidate >= 0 && candidate !== correct) {
      distractors.add(candidate);
    }
  }

  let fallback = 1;
  while (distractors.size < 2) {
    const candidate = correct + fallback;
    if (candidate !== correct && !distractors.has(candidate)) {
      distractors.add(candidate);
    }
    fallback++;
  }

  const arr = [correct, ...Array.from(distractors)];
  // Fisher-Yates shuffle
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  const correctIndex = arr.indexOf(correct);
  const correctLane = (correctIndex - 1) as -1 | 0 | 1;
  return {
    choices: [arr[0], arr[1], arr[2]],
    correctLane,
  };
}

let nextQuestionId = 1;

/**
 * Generates an engaging Toon-Math style equation adapted to operation mode,
 * chosen difficulty, and current run progress (solvedCount).
 */
export function generateMathQuestion(
  mode: MathOperationMode,
  difficulty: MathDifficulty,
  solvedCount: number = 0,
  rng: RngFn = Math.random,
): MathQuestion {
  const id = nextQuestionId++;
  const rampBoost = Math.min(Math.floor(solvedCount / 4), 4);

  let op: '+' | '−' | '×' | '÷';
  if (mode === 'add_sub') {
    op = rng() < 0.52 ? '+' : '−';
  } else if (mode === 'mul') {
    op = '×';
  } else if (mode === 'div') {
    op = '÷';
  } else {
    // Mixed: early questions lean heavily into iconic multiplication + addition/subtraction
    const pool: Array<'+' | '−' | '×' | '÷'> =
      difficulty === 'basico'
        ? ['+', '−', '+', '×']
        : ['×', '×', '+', '−', '÷'];
    op = pickFrom(pool, rng);
  }

  // Decide whether to ask for missing operand (? × 9 = 72) like the Toon Math reference!
  const missingOperandChance =
    difficulty === 'basico' ? 0.25 : difficulty === 'medio' ? 0.55 : 0.72;
  const useMissingOperand = rng() < missingOperandChance;

  let prompt = '';
  let fullEquation = '';
  let correctAnswer = 0;

  if (op === '+') {
    const maxA = difficulty === 'basico' ? 12 + rampBoost * 2 : difficulty === 'medio' ? 28 + rampBoost * 4 : 55 + rampBoost * 5;
    const minA = difficulty === 'basico' ? 2 : 6;
    const a = randInt(minA, maxA, rng);
    const b = randInt(minA, maxA, rng);
    const sum = a + b;
    fullEquation = `${a} + ${b} = ${sum}`;
    if (useMissingOperand) {
      if (rng() < 0.5) {
        prompt = `? + ${b} = ${sum}`;
        correctAnswer = a;
      } else {
        prompt = `${a} + ? = ${sum}`;
        correctAnswer = b;
      }
    } else {
      prompt = `${a} + ${b} = ?`;
      correctAnswer = sum;
    }
  } else if (op === '−') {
    const maxVal = difficulty === 'basico' ? 16 + rampBoost * 2 : difficulty === 'medio' ? 35 + rampBoost * 4 : 70 + rampBoost * 5;
    const b = randInt(2, Math.max(5, Math.floor(maxVal * 0.6)), rng);
    const diff = randInt(2, Math.max(6, Math.floor(maxVal * 0.55)), rng);
    const a = b + diff;
    fullEquation = `${a} − ${b} = ${diff}`;
    if (useMissingOperand) {
      if (rng() < 0.5) {
        prompt = `${a} − ? = ${diff}`;
        correctAnswer = b;
      } else {
        prompt = `? − ${b} = ${diff}`;
        correctAnswer = a;
      }
    } else {
      prompt = `${a} − ${b} = ?`;
      correctAnswer = diff;
    }
  } else if (op === '×') {
    const minFactor = difficulty === 'basico' ? 2 : 3;
    const maxFactor =
      difficulty === 'basico'
        ? Math.min(7 + Math.floor(rampBoost / 2), 9)
        : difficulty === 'medio'
          ? Math.min(10 + Math.floor(rampBoost / 2), 12)
          : 12 + Math.min(rampBoost, 3);
    const a = randInt(minFactor, maxFactor, rng);
    const b = randInt(minFactor, Math.min(maxFactor, 12), rng);
    const product = a * b;
    fullEquation = `${a} × ${b} = ${product}`;
    if (useMissingOperand) {
      if (rng() < 0.65) {
        prompt = `? × ${b} = ${product}`;
        correctAnswer = a;
      } else {
        prompt = `${a} × ? = ${product}`;
        correctAnswer = b;
      }
    } else {
      prompt = `${a} × ${b} = ?`;
      correctAnswer = product;
    }
  } else {
    // Clean integer division
    const maxDivisor = difficulty === 'basico' ? 6 : difficulty === 'medio' ? 10 : 12;
    const maxQuotient = difficulty === 'basico' ? 8 : difficulty === 'medio' ? 11 : 13;
    const divisor = randInt(2, maxDivisor, rng);
    const quotient = randInt(2, maxQuotient, rng);
    const dividend = divisor * quotient;
    fullEquation = `${dividend} ÷ ${divisor} = ${quotient}`;
    if (useMissingOperand) {
      prompt = `${dividend} ÷ ? = ${quotient}`;
      correctAnswer = divisor;
    } else {
      prompt = `${dividend} ÷ ${divisor} = ?`;
      correctAnswer = quotient;
    }
  }

  const { choices, correctLane } = buildAnswerChoices(correctAnswer, op, rng);
  return {
    id,
    prompt,
    fullEquation,
    correctAnswer,
    choices,
    correctLane,
    operation: op,
  };
}
