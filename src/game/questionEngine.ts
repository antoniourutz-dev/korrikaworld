import { GuardianId } from './guardians';
import {
  generateMathQuestion,
  MathDifficulty,
  MathOperationMode,
  RngFn,
} from './mathEngine';

export type QuestionSubject = 'math' | 'music' | 'euskara';
export type ChallengeMechanic = 'gate' | 'collect' | 'sequence';

export type KuTopicMode = 'mixed' | 'calculo' | 'mul' | 'logica';
export type MusicTopicMode = 'mixed' | 'notas' | 'ritmo' | 'audicion';
export type EuskaraTopicMode = 'mixed' | 'vocabulario' | 'gramatika' | 'esaldiak';
export type TopicMode =
  | MathOperationMode
  | KuTopicMode
  | MusicTopicMode
  | EuskaraTopicMode
  | 'mix_all';

export interface PortalQuestion {
  id: number;
  subject: QuestionSubject;
  subjectLabel: string;
  mechanic: ChallengeMechanic;
  mechanicLabel: string;
  prompt: string;
  fullAnswerText: string;
  correctLabel: string;
  choices: [string, string, string];
  correctLane: -1 | 0 | 1;
  /** Optional single musical pitch (Hz) */
  audioCueHz?: number;
  /** Optional short melodic sequence (Hz[]) for auditory memory / interval challenges */
  audioCueNotes?: number[];
  /** Concise pedagogical micro-hint shown during Adaptive Review or Training Mode */
  hint?: string;
  /** True when re-surfaced by the adaptive spaced-repetition review queue */
  isReview?: boolean;
}

interface TriviaEntry {
  category: string;
  level: MathDifficulty;
  mechanicHint?: ChallengeMechanic;
  prompt: string;
  correct: string;
  distractors: [string, string];
  fullAnswer: string;
  hint?: string;
  audioCueHz?: number;
  audioCueNotes?: number[];
}

export const SUBJECT_LABELS: Record<QuestionSubject, string> = {
  math: 'Matemáticas',
  music: 'Música',
  euskara: 'Euskara',
};

export const SUBJECT_ACCENT_HEX: Record<QuestionSubject, string> = {
  math: '#38e2ff',
  music: '#ffd859',
  euskara: '#5cf2de',
};

export const MECHANIC_LABELS: Record<ChallengeMechanic, string> = {
  gate: 'Portal de Respuesta',
  collect: 'Atrapa el Orbe',
  sequence: 'Completa la Serie',
};

// KU — Expanded 8–13 yrs Mathematics curriculum (Fractions, Decimals, Sequences, Geometry, Coordinates, Combined Ops)
const MATH_LOGIC_BANK: TriviaEntry[] = [
  // SECUENCIAS NUMÉRICAS
  { category: 'logica', level: 'basico', mechanicHint: 'sequence', prompt: 'Serie: 4, 8, 12, ?', correct: '16', distractors: ['14', '18'], fullAnswer: '4, 8, 12, 16 (+4)' },
  { category: 'logica', level: 'basico', mechanicHint: 'sequence', prompt: 'Serie: 5, 10, 15, ?', correct: '20', distractors: ['18', '25'], fullAnswer: '5, 10, 15, 20 (+5)' },
  { category: 'logica', level: 'basico', mechanicHint: 'sequence', prompt: 'Serie: 3, 6, 9, ?', correct: '12', distractors: ['11', '15'], fullAnswer: '3, 6, 9, 12 (+3)' },
  { category: 'logica', level: 'medio', mechanicHint: 'sequence', prompt: 'Serie: 2, 4, 8, ?', correct: '16', distractors: ['12', '14'], fullAnswer: '2, 4, 8, 16 (×2)' },
  { category: 'logica', level: 'medio', mechanicHint: 'sequence', prompt: 'Serie: 7, 14, 21, ?', correct: '28', distractors: ['26', '30'], fullAnswer: '7, 14, 21, 28 (+7)' },
  { category: 'logica', level: 'avanzado', mechanicHint: 'sequence', prompt: 'Serie: 1, 4, 9, 16, ?', correct: '25', distractors: ['20', '24'], fullAnswer: 'Cuadrados: 5² = 25' },
  { category: 'logica', level: 'avanzado', mechanicHint: 'sequence', prompt: 'Serie: 3, 6, 12, 24, ?', correct: '48', distractors: ['36', '42'], fullAnswer: '24 × 2 = 48' },

  // FRACCIONES & DECIMALES
  { category: 'logica', level: 'basico', mechanicHint: 'collect', prompt: 'Mitad (1/2) de 20', correct: '10', distractors: ['8', '12'], fullAnswer: '1/2 de 20 = 10' },
  { category: 'logica', level: 'basico', mechanicHint: 'collect', prompt: '1/2 de 16 = ?', correct: '8', distractors: ['6', '9'], fullAnswer: '1/2 de 16 = 8' },
  { category: 'logica', level: 'medio', mechanicHint: 'gate', prompt: '1/4 de 24 = ?', correct: '6', distractors: ['4', '8'], fullAnswer: '1/4 de 24 = 6' },
  { category: 'logica', level: 'medio', mechanicHint: 'gate', prompt: '2,5 + 1,5 = ?', correct: '4', distractors: ['3,5', '4,5'], fullAnswer: '2,5 + 1,5 = 4' },
  { category: 'logica', level: 'medio', mechanicHint: 'collect', prompt: '3/4 de 20 = ?', correct: '15', distractors: ['12', '16'], fullAnswer: '3/4 de 20 = 15' },
  { category: 'logica', level: 'avanzado', mechanicHint: 'gate', prompt: '4,8 − 1,3 = ?', correct: '3,5', distractors: ['3,3', '3,7'], fullAnswer: '4,8 − 1,3 = 3,5' },
  { category: 'logica', level: 'avanzado', mechanicHint: 'collect', prompt: '2/5 de 30 = ?', correct: '12', distractors: ['10', '15'], fullAnswer: '2/5 de 30 = 12' },

  // GEOMETRÍA, COORDENADAS & OPERACIONES COMBINADAS
  { category: 'logica', level: 'basico', mechanicHint: 'collect', prompt: 'Lados de un hexágono', correct: '6', distractors: ['5', '8'], fullAnswer: 'Hexágono = 6 lados' },
  { category: 'logica', level: 'basico', mechanicHint: 'gate', prompt: 'Lados de un pentágono', correct: '5', distractors: ['4', '6'], fullAnswer: 'Pentágono = 5 lados' },
  { category: 'logica', level: 'medio', mechanicHint: 'gate', prompt: '(4 + 3) × 2 = ?', correct: '14', distractors: ['10', '16'], fullAnswer: '(4 + 3) × 2 = 14' },
  { category: 'logica', level: 'medio', mechanicHint: 'collect', prompt: 'Ángulo recto = ?°', correct: '90°', distractors: ['45°', '180°'], fullAnswer: 'Ángulo recto = 90°' },
  { category: 'logica', level: 'medio', mechanicHint: 'gate', prompt: 'Perímetro cuadrado L=5', correct: '20', distractors: ['15', '25'], fullAnswer: '4 × 5 = 20' },
  { category: 'logica', level: 'avanzado', mechanicHint: 'gate', prompt: '3 + 4 × 5 = ?', correct: '23', distractors: ['35', '19'], fullAnswer: '3 + (4 × 5) = 23' },
  { category: 'logica', level: 'avanzado', mechanicHint: 'collect', prompt: 'Punto (3, 5): eje X = ?', correct: '3', distractors: ['5', '8'], fullAnswer: 'En (3, 5), X = 3' },
  { category: 'logica', level: 'avanzado', mechanicHint: 'gate', prompt: 'Área triángulo b=6 h=4', correct: '12', distractors: ['24', '10'], fullAnswer: '(6 × 4) ÷ 2 = 12' },
];

// DOINU — Expanded Musical City Curriculum (Notes, Staff, Rhythm, Intervals, Auditory Memory, Instruments)
const MUSIC_BANK: TriviaEntry[] = [
  // NOTAS, PENTAGRAMA & INTERVALOS
  { category: 'notas', level: 'basico', mechanicHint: 'sequence', prompt: 'Escala: DO, RE, MI, ?', correct: 'FA', distractors: ['SOL', 'LA'], fullAnswer: 'DO, RE, MI, FA', audioCueNotes: [261.63, 293.66, 329.63, 349.23] },
  { category: 'notas', level: 'basico', mechanicHint: 'sequence', prompt: 'Escala: MI, FA, SOL, ?', correct: 'LA', distractors: ['SI', 'RE'], fullAnswer: 'MI, FA, SOL, LA', audioCueNotes: [329.63, 349.23, 392.0, 440.0] },
  { category: 'notas', level: 'basico', mechanicHint: 'collect', prompt: 'Después de SOL → ?', correct: 'LA', distractors: ['SI', 'FA'], fullAnswer: 'SOL → LA', audioCueHz: 440.0 },
  { category: 'notas', level: 'basico', mechanicHint: 'gate', prompt: 'Antes de MI → ?', correct: 'RE', distractors: ['DO', 'FA'], fullAnswer: 'RE → MI', audioCueHz: 293.66 },
  { category: 'notas', level: 'medio', mechanicHint: 'gate', prompt: 'Cifrado: G = ?', correct: 'SOL', distractors: ['LA', 'FA'], fullAnswer: 'G = SOL', audioCueHz: 392.0 },
  { category: 'notas', level: 'medio', mechanicHint: 'collect', prompt: 'Cifrado: A = ?', correct: 'LA', distractors: ['SI', 'DO'], fullAnswer: 'A = LA', audioCueHz: 440.0 },
  { category: 'notas', level: 'medio', mechanicHint: 'gate', prompt: '2ª línea Clave Sol', correct: 'SOL', distractors: ['MI', 'SI'], fullAnswer: '2ª línea = SOL', audioCueHz: 392.0 },
  { category: 'notas', level: 'medio', mechanicHint: 'collect', prompt: '1ª línea Clave Sol', correct: 'MI', distractors: ['SOL', 'FA'], fullAnswer: '1ª línea = MI', audioCueHz: 329.63 },
  { category: 'notas', level: 'avanzado', mechanicHint: 'gate', prompt: 'Intervalo DO → SOL', correct: '5ª justa', distractors: ['3ª mayor', '4ª justa'], fullAnswer: 'DO → SOL = 5ª justa', audioCueNotes: [261.63, 392.0] },
  { category: 'notas', level: 'avanzado', mechanicHint: 'gate', prompt: 'Intervalo DO → MI', correct: '3ª mayor', distractors: ['2ª mayor', '5ª justa'], fullAnswer: 'DO → MI = 3ª mayor', audioCueNotes: [261.63, 329.63] },
  { category: 'notas', level: 'avanzado', mechanicHint: 'collect', prompt: 'Cifrado: B = ?', correct: 'SI', distractors: ['LA', 'DO'], fullAnswer: 'B = SI', audioCueHz: 493.88 },
  { category: 'notas', level: 'avanzado', mechanicHint: 'sequence', prompt: 'Acorde DO Mayor', correct: 'Do-Mi-Sol', distractors: ['Do-Re-Fa', 'Do-Fa-La'], fullAnswer: 'DO Mayor = Do-Mi-Sol', audioCueNotes: [261.63, 329.63, 392.0] },

  // RITMO & FIGURAS MUSICALES
  { category: 'ritmo', level: 'basico', mechanicHint: 'collect', prompt: 'Negra ♩ = ? pulsos', correct: '1', distractors: ['2', '4'], fullAnswer: 'Negra = 1 pulso' },
  { category: 'ritmo', level: 'basico', mechanicHint: 'gate', prompt: 'Blanca = ? pulsos', correct: '2', distractors: ['1', '4'], fullAnswer: 'Blanca = 2 pulsos' },
  { category: 'ritmo', level: 'basico', mechanicHint: 'gate', prompt: 'Redonda = ? pulsos', correct: '4', distractors: ['2', '3'], fullAnswer: 'Redonda = 4 pulsos' },
  { category: 'ritmo', level: 'basico', mechanicHint: 'sequence', prompt: '♩ + ♩ = ? pulsos', correct: '2', distractors: ['3', '4'], fullAnswer: '♩ + ♩ = 2 pulsos' },
  { category: 'ritmo', level: 'medio', mechanicHint: 'collect', prompt: '2 Corcheas ♪♪ = ?', correct: '1', distractors: ['2', '4'], fullAnswer: '2 corcheas = 1 pulso' },
  { category: 'ritmo', level: 'medio', mechanicHint: 'gate', prompt: 'Blanca + Negra = ?', correct: '3', distractors: ['2', '4'], fullAnswer: '2 + 1 = 3 pulsos' },
  { category: 'ritmo', level: 'medio', mechanicHint: 'sequence', prompt: '4 Corcheas = ? pulsos', correct: '2', distractors: ['4', '1'], fullAnswer: '4 corcheas = 2 pulsos' },
  { category: 'ritmo', level: 'avanzado', mechanicHint: 'gate', prompt: 'Blanca con puntillo', correct: '3', distractors: ['2', '4'], fullAnswer: 'Blanca con puntillo = 3' },
  { category: 'ritmo', level: 'avanzado', mechanicHint: 'collect', prompt: 'Compás 3/4: ? negras', correct: '3', distractors: ['4', '2'], fullAnswer: 'Compás 3/4 = 3 negras' },
  { category: 'ritmo', level: 'avanzado', mechanicHint: 'gate', prompt: '4 Semicorcheas = ?', correct: '1', distractors: ['2', '4'], fullAnswer: '4 semicorcheas = 1 pulso' },

  // AUDICIÓN, INSTRUMENTOS & DINÁMICA
  { category: 'audicion', level: 'basico', mechanicHint: 'gate', prompt: 'Melodía: ¿Sube o baja?', correct: 'Sube', distractors: ['Baja', 'Igual'], fullAnswer: 'DO → MI → SOL sube', audioCueNotes: [261.63, 329.63, 392.0] },
  { category: 'audicion', level: 'basico', mechanicHint: 'gate', prompt: 'Melodía: ¿Sube o baja?', correct: 'Baja', distractors: ['Sube', 'Igual'], fullAnswer: 'SOL → MI → DO baja', audioCueNotes: [392.0, 329.63, 261.63] },
  { category: 'audicion', level: 'basico', mechanicHint: 'collect', prompt: 'Guitarra es de...', correct: 'Cuerda', distractors: ['Viento', 'Percusión'], fullAnswer: 'Guitarra = Cuerda' },
  { category: 'audicion', level: 'basico', mechanicHint: 'collect', prompt: 'Txistu / Flauta es...', correct: 'Viento', distractors: ['Cuerda', 'Percusión'], fullAnswer: 'Flauta = Viento' },
  { category: 'audicion', level: 'basico', mechanicHint: 'gate', prompt: 'Forte (f) suena...', correct: 'Fuerte', distractors: ['Suave', 'Lento'], fullAnswer: 'Forte = Fuerte' },
  { category: 'audicion', level: 'medio', mechanicHint: 'gate', prompt: 'Piano (p) suena...', correct: 'Suave', distractors: ['Fuerte', 'Rápido'], fullAnswer: 'Piano = Suave' },
  { category: 'audicion', level: 'medio', mechanicHint: 'collect', prompt: 'Allegro es tempo...', correct: 'Rápido', distractors: ['Lento', 'Suave'], fullAnswer: 'Allegro = Rápido' },
  { category: 'audicion', level: 'medio', mechanicHint: 'gate', prompt: 'Líneas del pentagrama', correct: '5', distractors: ['4', '6'], fullAnswer: 'Pentagrama = 5 líneas' },
  { category: 'audicion', level: 'medio', mechanicHint: 'collect', prompt: 'Tambor / Atabal es...', correct: 'Percusión', distractors: ['Viento', 'Cuerda'], fullAnswer: 'Tambor = Percusión' },
  { category: 'audicion', level: 'avanzado', mechanicHint: 'gate', prompt: 'Crescendo indica...', correct: 'Más fuerte', distractors: ['Más lento', 'Más suave'], fullAnswer: 'Crescendo = Más fuerte' },
  { category: 'audicion', level: 'avanzado', mechanicHint: 'gate', prompt: 'Sostenido (♯) sube...', correct: 'Semitono', distractors: ['Octava', 'Tono'], fullAnswer: '♯ sube 1 semitono' },
];

// BIRA — Expanded Euskara Curriculum (Vocabulario, Sinónimos/Antónimos, Declinación, Verbos Auxiliares, Expresiones)
const EUSKARA_BANK: TriviaEntry[] = [
  // VOCABULARIO & SINÓNIMOS / ANTÓNIMOS
  { category: 'vocabulario', level: 'basico', mechanicHint: 'collect', prompt: 'Agua en euskera', correct: 'Ura', distractors: ['Sua', 'Lurra'], fullAnswer: 'Agua = Ura' },
  { category: 'vocabulario', level: 'basico', mechanicHint: 'gate', prompt: 'Sol en euskera', correct: 'Eguzkia', distractors: ['Ilargia', 'Izarra'], fullAnswer: 'Sol = Eguzkia' },
  { category: 'vocabulario', level: 'basico', mechanicHint: 'collect', prompt: 'Casa en euskera', correct: 'Etxea', distractors: ['Eskola', 'Kalea'], fullAnswer: 'Casa = Etxea' },
  { category: 'vocabulario', level: 'basico', mechanicHint: 'collect', prompt: 'Rojo en euskera', correct: 'Gorria', distractors: ['Urdina', 'Berdea'], fullAnswer: 'Rojo = Gorria' },
  { category: 'vocabulario', level: 'basico', mechanicHint: 'gate', prompt: 'Perro en euskera', correct: 'Txakurra', distractors: ['Katua', 'Txoria'], fullAnswer: 'Perro = Txakurra' },
  { category: 'vocabulario', level: 'medio', mechanicHint: 'collect', prompt: 'Montaña en euskera', correct: 'Mendia', distractors: ['Itsasoa', 'Ibaia'], fullAnswer: 'Montaña = Mendia' },
  { category: 'vocabulario', level: 'medio', mechanicHint: 'gate', prompt: 'Contrario de Handia', correct: 'Txikia', distractors: ['Berria', 'Zahar'], fullAnswer: 'Handia ↔ Txikia' },
  { category: 'vocabulario', level: 'medio', mechanicHint: 'gate', prompt: 'Contrario de Hotza', correct: 'Beroa', distractors: ['Gogorra', 'Arina'], fullAnswer: 'Hotza ↔ Beroa' },
  { category: 'vocabulario', level: 'medio', mechanicHint: 'collect', prompt: 'Bosque en euskera', correct: 'Basoa', distractors: ['Herria', 'Mendia'], fullAnswer: 'Bosque = Basoa' },
  { category: 'vocabulario', level: 'medio', mechanicHint: 'gate', prompt: 'Río en euskera', correct: 'Ibaia', distractors: ['Itsasoa', 'Zuhaitza'], fullAnswer: 'Río = Ibaia' },
  { category: 'vocabulario', level: 'avanzado', mechanicHint: 'collect', prompt: 'Sinónimo de Polita', correct: 'Ederra', distractors: ['Itsusia', 'Iluna'], fullAnswer: 'Polita = Ederra' },
  { category: 'vocabulario', level: 'avanzado', mechanicHint: 'gate', prompt: 'Contrario de Azkarra', correct: 'Motela', distractors: ['Luzea', 'Alai'], fullAnswer: 'Azkarra ↔ Motela' },
  { category: 'vocabulario', level: 'avanzado', mechanicHint: 'collect', prompt: 'Estrella en euskera', correct: 'Izarra', distractors: ['Hodeia', 'Elurra'], fullAnswer: 'Estrella = Izarra' },

  // GRAMATIKA (Declinación, Verbos Auxiliares & Ortografía)
  { category: 'gramatika', level: 'basico', mechanicHint: 'gate', prompt: 'Ni ikaslea ...', correct: 'naiz', distractors: ['zara', 'da'], fullAnswer: 'Ni ikaslea naiz (soy)' },
  { category: 'gramatika', level: 'basico', mechanicHint: 'gate', prompt: 'Zu laguna ...', correct: 'zara', distractors: ['naiz', 'gara'], fullAnswer: 'Zu laguna zara (eres)' },
  { category: 'gramatika', level: 'basico', mechanicHint: 'collect', prompt: 'Hura handia ...', correct: 'da', distractors: ['naiz', 'dira'], fullAnswer: 'Hura handia da (es)' },
  { category: 'gramatika', level: 'medio', mechanicHint: 'gate', prompt: 'Gu pozik ...', correct: 'gaude', distractors: ['nago', 'daude'], fullAnswer: 'Gu pozik gaude' },
  { category: 'gramatika', level: 'medio', mechanicHint: 'gate', prompt: '«En casa» (Non?)', correct: 'Etxean', distractors: ['Etxera', 'Etxetik'], fullAnswer: 'Etxean = En casa' },
  { category: 'gramatika', level: 'medio', mechanicHint: 'collect', prompt: '«A la escuela» (Nora?)', correct: 'Eskolara', distractors: ['Eskolan', 'Eskolatik'], fullAnswer: 'Eskolara = A la escuela' },
  { category: 'gramatika', level: 'avanzado', mechanicHint: 'gate', prompt: '«Desde el monte» (Nondik?)', correct: 'Menditik', distractors: ['Mendian', 'Mendira'], fullAnswer: 'Menditik = Desde el monte' },
  { category: 'gramatika', level: 'avanzado', mechanicHint: 'gate', prompt: 'Nik liburua irakurtzen ...', correct: 'dut', distractors: ['naiz', 'duzu'], fullAnswer: 'Nik ... dut (yo lo leo)' },
  { category: 'gramatika', level: 'avanzado', mechanicHint: 'collect', prompt: 'Ortografía correcta:', correct: 'Zuhaitza', distractors: ['Zuaitza', 'Zuhaisa'], fullAnswer: 'Correcto: Zuhaitza' },

  // ESALDIAK (Expresiones, Ordenación & Números)
  { category: 'esaldiak', level: 'basico', mechanicHint: 'gate', prompt: '«Hola» en euskera', correct: 'Kaixo', distractors: ['Agur', 'Gabon'], fullAnswer: 'Hola = Kaixo' },
  { category: 'esaldiak', level: 'basico', mechanicHint: 'collect', prompt: '«Buenos días»', correct: 'Egun on', distractors: ['Gabon', 'Agur'], fullAnswer: 'Buenos días = Egun on' },
  { category: 'esaldiak', level: 'basico', mechanicHint: 'sequence', prompt: 'Bat, Bi, Hiru, ?', correct: 'Lau', distractors: ['Bost', 'Sei'], fullAnswer: 'Bat, Bi, Hiru, Lau (4)' },
  { category: 'esaldiak', level: 'medio', mechanicHint: 'gate', prompt: '«Muchas gracias»', correct: 'Eskerrik asko', distractors: ['Mesedez', 'Barkatu'], fullAnswer: 'Gracias = Eskerrik asko' },
  { category: 'esaldiak', level: 'medio', mechanicHint: 'collect', prompt: '«Por favor» en euskera', correct: 'Mesedez', distractors: ['Barkatu', 'Zorionak'], fullAnswer: 'Por favor = Mesedez' },
  { category: 'esaldiak', level: 'medio', mechanicHint: 'sequence', prompt: 'Bost, Sei, Zazpi, ?', correct: 'Zortzi', distractors: ['Bederatzi', 'Hamar'], fullAnswer: '5, 6, 7, Zortzi (8)' },
  { category: 'esaldiak', level: 'avanzado', mechanicHint: 'gate', prompt: '«¿Qué tal?» en euskera', correct: 'Zer moduz?', distractors: ['Nor zara?', 'Non zaude?'], fullAnswer: '¿Qué tal? = Zer moduz?' },
  { category: 'esaldiak', level: 'avanzado', mechanicHint: 'sequence', prompt: '15 en euskera', correct: 'Hamabost', distractors: ['Hamalau', 'Hamar'], fullAnswer: '15 = Hamabost' },
  { category: 'esaldiak', level: 'avanzado', mechanicHint: 'gate', prompt: '«¡Buen viaje!»', correct: 'Bidaia on!', distractors: ['On egin!', 'Gabon!'], fullAnswer: '¡Buen viaje! = Bidaia on!' },
];

export interface TopicOption {
  id: TopicMode;
  label: string;
}

export function getTopicOptionsForGuardian(guardianId: GuardianId): {
  title: string;
  options: TopicOption[];
  defaultTopic: TopicMode;
} {
  if (guardianId === 'ku') {
    return {
      title: 'Matemáticas · Área',
      defaultTopic: 'mixed',
      options: [
        { id: 'mixed', label: 'Mixto' },
        { id: 'calculo', label: 'Cálculo' },
        { id: 'mul', label: 'Tablas ×' },
        { id: 'logica', label: 'Lógica y Geo' },
      ],
    };
  }
  if (guardianId === 'doinu') {
    return {
      title: 'Música · Área',
      defaultTopic: 'mixed',
      options: [
        { id: 'mixed', label: 'Mixto' },
        { id: 'notas', label: 'Notas' },
        { id: 'ritmo', label: 'Ritmo' },
        { id: 'audicion', label: 'Audición' },
      ],
    };
  }
  if (guardianId === 'bira') {
    return {
      title: 'Euskara · Área',
      defaultTopic: 'mixed',
      options: [
        { id: 'mixed', label: 'Mixto' },
        { id: 'vocabulario', label: 'Palabras' },
        { id: 'gramatika', label: 'Gramatika' },
        { id: 'esaldiak', label: 'Frases' },
      ],
    };
  }
  return {
    title: 'Ecoparque de Kimu · Mix',
    defaultTopic: 'mix_all',
    options: [{ id: 'mix_all', label: 'Mates + Música + Euskara' }],
  };
}

let nextPortalId = 1000;

function pickMechanic(
  gateIndex: number,
  hint?: ChallengeMechanic,
): ChallengeMechanic {
  // First gate of a run is always an unmistakable Portal Gate
  if (gateIndex === 0) return 'gate';
  if (hint) return hint;
  const cycle: ChallengeMechanic[] = ['gate', 'collect', 'gate', 'sequence'];
  return cycle[gateIndex % cycle.length];
}

function computeSmartHint(
  subject: QuestionSubject,
  prompt: string,
  category?: string,
  explicitHint?: string,
): string {
  if (explicitHint) return explicitHint;
  if (subject === 'math') {
    if (prompt.includes('Serie:')) return 'Busca cuánto suma o multiplica cada paso';
    if (prompt.includes('/')) return 'Divide primero por el denominador';
    if (prompt.includes('×')) return 'Recuerda la tabla o suma grupos iguales';
    if (prompt.includes('÷')) return 'Piensa qué número multiplicado da el primero';
    if (prompt.includes('(')) return 'Resuelve primero lo que está dentro del paréntesis';
    if (prompt.startsWith('?')) return 'Usa la operación contraria para despejar ?';
    if (prompt.includes('−')) return 'Resta primero las decenas y luego las unidades';
    return 'Calcula paso a paso con calma';
  }
  if (subject === 'music') {
    if (category === 'notas') return 'Orden: DO · RE · MI · FA · SOL · LA · SI';
    if (category === 'ritmo') return 'Negra=1, Blanca=2, Redonda=4, 2 Corcheas=1';
    if (prompt.includes('Melodía')) return 'Compara la primera nota con la última.';
    return 'Distingue entre el instrumento, la intensidad y el tempo.';
  }
  if (category === 'gramatika') {
    if (prompt.includes('Non?')) return 'Non (dónde) termina en -an / -ean';
    if (prompt.includes('Nora?')) return 'Nora (a dónde) termina en -ra / -era';
    if (prompt.includes('Nondik?')) return 'Nondik (desde dónde) termina en -tik';
    if (prompt.includes('pozik')) return 'Usa egon en plural para expresar cómo nos sentimos.';
    if (prompt.startsWith('Nik')) return 'Fíjate en quién lee el libro y usa el auxiliar de ukan.';
    if (prompt.includes('Ortografía')) return 'Busca la palabra que contiene h y tz.';
    return 'Ni naiz · Zu zara · Hura da · Gu gara';
  }
  if (category === 'esaldiak') return 'Piensa en saludos y números en euskera';
  return 'Relaciona la palabra con su raíz en euskera';
}

function pickFromBank(
  bank: TriviaEntry[],
  category: string,
  difficulty: MathDifficulty,
  subject: QuestionSubject,
  gateIndex: number,
  rng: RngFn,
  recentPrompts: string[],
): PortalQuestion {
  const id = nextPortalId++;
  let pool =
    category === 'mixed' || category === 'mix_all'
      ? bank
      : bank.filter((e) => e.category === category);
  if (pool.length === 0) pool = bank;

  const levelFiltered = pool.filter((e) => {
    if (difficulty === 'basico') return e.level === 'basico';
    if (difficulty === 'medio') return e.level === 'basico' || e.level === 'medio';
    return true;
  });
  const candidates = levelFiltered.length > 0 ? levelFiltered : pool;

  const fresh = candidates.filter((e) => !recentPrompts.includes(e.prompt));
  const finalPool = fresh.length > 0 ? fresh : candidates;

  const entry = finalPool[Math.floor(rng() * finalPool.length)];
  const arr = [entry.correct, entry.distractors[0], entry.distractors[1]];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const correctIdx = arr.indexOf(entry.correct);
  const correctLane = (correctIdx - 1) as -1 | 0 | 1;
  const mechanic = pickMechanic(gateIndex, entry.mechanicHint);

  return {
    id,
    subject,
    subjectLabel: SUBJECT_LABELS[subject],
    mechanic,
    mechanicLabel: MECHANIC_LABELS[mechanic],
    prompt: entry.prompt,
    fullAnswerText: entry.fullAnswer,
    correctLabel: entry.correct,
    choices: [arr[0], arr[1], arr[2]],
    correctLane,
    hint: computeSmartHint(subject, entry.prompt, entry.category, entry.hint),
    audioCueHz: entry.audioCueHz,
    audioCueNotes: entry.audioCueNotes,
  };
}

/**
 * Generates the next integrated 3D scenario challenge based on the Guardian,
 * respecting adaptive spaced-repetition review questions when due.
 */
export function generateQuestionForGuardian(
  guardianId: GuardianId,
  topicMode: TopicMode,
  difficulty: MathDifficulty,
  gateIndex: number = 0,
  rng: RngFn = Math.random,
  recentPrompts: string[] = [],
  reviewQueue: PortalQuestion[] = [],
): PortalQuestion {
  // Adaptive spaced repetition: re-surface a missed concept for recovery!
  if (reviewQueue.length > 0 && gateIndex > 0 && gateIndex % 2 === 0) {
    const template = reviewQueue[0];
    // Reshuffle lanes so the learner recalls the concept, not the lane position
    const arr = [...template.choices];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const correctIdx = arr.indexOf(template.correctLabel);
    const correctLane = (correctIdx - 1) as -1 | 0 | 1;
    return {
      ...template,
      id: nextPortalId++,
      choices: [arr[0], arr[1], arr[2]],
      correctLane,
      hint: template.hint ?? computeSmartHint(template.subject, template.prompt),
      isReview: true,
    };
  }

  let subject: QuestionSubject;
  if (guardianId === 'ku') {
    subject = 'math';
  } else if (guardianId === 'doinu') {
    subject = 'music';
  } else if (guardianId === 'bira') {
    subject = 'euskara';
  } else {
    const cycle: QuestionSubject[] = ['math', 'music', 'euskara'];
    subject = cycle[gateIndex % 3];
  }

  if (subject === 'math') {
    // Route logic/fractions/geometry/sequences bank when 'logica' or alternating in 'mixed'
    const useLogicBank =
      topicMode === 'logica' ||
      (topicMode === 'mixed' && gateIndex > 0 && gateIndex % 2 === 1);
    if (useLogicBank) {
      return pickFromBank(
        MATH_LOGIC_BANK,
        'logica',
        difficulty,
        'math',
        gateIndex,
        rng,
        recentPrompts,
      );
    }

    const mathMode: MathOperationMode =
      topicMode === 'calculo' || topicMode === 'add_sub'
        ? 'add_sub'
        : topicMode === 'mul'
          ? 'mul'
          : topicMode === 'div'
            ? 'div'
            : 'mixed';
    const q = generateMathQuestion(mathMode, difficulty, gateIndex, rng);
    const mechanic = pickMechanic(gateIndex);
    return {
      id: q.id,
      subject: 'math',
      subjectLabel: SUBJECT_LABELS.math,
      mechanic,
      mechanicLabel: MECHANIC_LABELS[mechanic],
      prompt: q.prompt,
      fullAnswerText: q.fullEquation,
      correctLabel: String(q.correctAnswer),
      choices: [
        String(q.choices[0]),
        String(q.choices[1]),
        String(q.choices[2]),
      ],
      correctLane: q.correctLane,
      hint: computeSmartHint('math', q.prompt),
    };
  }

  if (subject === 'music') {
    return pickFromBank(
      MUSIC_BANK,
      topicMode,
      difficulty,
      'music',
      gateIndex,
      rng,
      recentPrompts,
    );
  }

  return pickFromBank(
    EUSKARA_BANK,
    topicMode,
    difficulty,
    'euskara',
    gateIndex,
    rng,
    recentPrompts,
  );
}
