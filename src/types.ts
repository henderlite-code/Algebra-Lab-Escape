export type ChallengeId = 1 | 2 | 3 | 4 | 5 | 6;

export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export interface VocabChallengeData {
  kind: 'vocab';
  expression: string;
  prompt: string;
  chips: string[];
  answers: {
    variable: string;
    coefficient: string;
    constant: string;
    expression: string;
  };
  hint: string;
  revealAnswer: string;
}

export interface TileSide {
  posX: number;
  negX: number;
  posOne: number;
  negOne: number;
}

export interface TileModelOption {
  id: string;
  label: string;
  left: TileSide;
  right: TileSide;
}

export interface TilesChallengeData {
  kind: 'tiles';
  equation: string;
  prompt: string;
  options: TileModelOption[];
  correctOptionId: string;
  hint: string;
  revealAnswer: string;
}

export interface OneStepChallengeData {
  kind: 'onestep';
  story: string;
  equation: string;
  variable: string;
  answer: number;
  quickChoices: number[];
  hint: string;
  revealAnswer: string;
}

export interface MistakeStep {
  stepNumber: number;
  label: string;
  math: string;
}

export interface MistakeChallengeData {
  kind: 'mistake';
  equation: string;
  studentName: string;
  steps: MistakeStep[];
  wrongStepNumber: number;
  explanations: { id: string; text: string }[];
  correctExplanationId: string;
  hint: string;
  revealAnswer: string;
}

export interface NumberLineChallengeData {
  kind: 'numberline';
  min: number;
  max: number;
  boundary: number;
  closedCircle: boolean;
  direction: 'left' | 'right';
  options: { id: string; text: string }[];
  correctOptionId: string;
  hint: string;
  revealAnswer: string;
}

export interface SolutionSetChallengeData {
  kind: 'solutionset';
  inequality: string;
  prompt: string;
  candidates: number[];
  correctValues: number[];
  hint: string;
  revealAnswer: string;
}

export interface InequalityRule {
  op: '>' | '>=' | '<' | '<=';
  boundary: number;
  integerOnly?: boolean;
}

export interface TypeInChallengeData {
  kind: 'typein';
  prompt: string;
  displayMath?: string;
  inputPrefix?: string;
  placeholder?: string;
  inputMode?: 'text' | 'numeric';
  acceptedAnswers?: string[];
  inequalityRule?: InequalityRule;
  hint: string;
  revealAnswer: string;
}

export interface MultipleChoiceChallengeData {
  kind: 'mcq';
  prompt: string;
  displayMath?: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  hint: string;
  revealAnswer: string;
}

export type ChallengePayload =
  | VocabChallengeData
  | TilesChallengeData
  | OneStepChallengeData
  | MistakeChallengeData
  | NumberLineChallengeData
  | SolutionSetChallengeData
  | TypeInChallengeData
  | MultipleChoiceChallengeData;

export interface BonusTrivia {
  question: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  funFact: string;
}

export interface ChallengeDefinition {
  id: ChallengeId;
  shortTitle: string;
  fullTitle: string;
  solTag: string;
  boardPreview: string;
  codeChar: string;
  stickyColor: string;
  questions: ChallengePayload[];
  bonusTrivia: BonusTrivia;
}

export interface ChallengeProgress {
  id: ChallengeId;
  solved: boolean;
  currentQuestionIndex: number;
  mistakes: number;
  honorRoll: boolean;
  codeChar: string;
  solvedOrder: number; // 1..6 when solved, 0 otherwise
  triviaAnswered: boolean;
  triviaCorrect: boolean;
}

export interface SaveRecord {
  bestTimeRemaining: number;
  bestHonorStars: number;
  escapesCount: number;
}

export interface GameHandleState {
  screen: ScreenState;
  score: number;
  lives: number;
  timeRemaining: number;
  solvedCount: number;
  honorCount: number;
  triviaBonusCount: number;
  powerOutage: boolean;
  doorUnlocked: boolean;
  activeModal: string | null;
  escapeCode: string;
  player: {
    x: number;
    y: number;
    flashlightActive: boolean;
  };
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  openChallenge(id: ChallengeId): void;
  openKeypad(): void;
  openNotebook(): void;
  closeModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        getItem?(key: string): Promise<string | null> | string | null;
        setItem?(key: string, value: string): Promise<void> | void;
      };
      gamepad?: {
        setControls?(config: unknown): void;
      };
    };
  }
}
