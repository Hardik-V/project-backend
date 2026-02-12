import { Colour, State } from './types';

export interface AuthResponse {
  userId: number;
  sessionId: string;
  email: string;
}

export interface UserData {
  userId: number;
  email: string;
  nameFirst: string;
  nameLast: string;
  password: string;
  numSuccessfulLogins: number;
  numFailedPasswordsSinceLastLogin: number;
  passwordHistory: string[];
}

export interface PublicUserDetails {
  userId: number;
  name: string;
  email: string;
  numSuccessfulLogins: number;
  numFailedPasswordsSinceLastLogin: number;
}

export interface UserDetailsResponse {
  user?: PublicUserDetails;
  error?: string;
}

export interface QuizData {
  quizId: number;
  name: string;
  description: string;
  owner: number;
  timeCreated: number;
  timeLastEdited: number;
  numQuestions: number;
  questions: Question[];
  timeLimit: number;
  thumbnailUrl?: string;
  participants: number[];
}

export interface QuizList {
  quizId: number;
  name: string;
}

export interface QuizInfo {
  quizId: number;
  name: string;
  timeCreated: number;
  timeLastEdited: number;
  description: string;
  numQuestions: number;
  questions: Question[];
  timeLimit: number;
  thumbnailUrl?: string;
}

export interface QuestionBody {
  question: string;
  timeLimit: number;
  points: number;
  thumbnailUrl?: string;
  answerOptions: AnswerOption[];
}

export interface Question {
  questionId: number;
  question: string;
  timeLimit: number;
  thumbnailUrl?: string,
  points: number;
  answerOptions: AnswerOption[];
  timeStart?: number;
  averageAnswerTime?: number;
  totalTime?: number;
  playersCorrect?: string[];
  answerers?: number[];
  percentCorrect?: number;
}

export interface AnswerOption {
  answerId?: number;
  answer: string;
  colour?: Colour;
  correct: boolean;
}

export interface ResBody {
  session?: string;
  quizId?: number;
  error?: string;
  name?: string;
  timeCreated?: number;
  timeLastEdited?: number;
  description?: string;
  userId?: number;
  user?: PublicUserDetails;
  questionId?: number;
  numQuestions?: number;
  questions?: Question[];
  timeLimit?: number;
  thumbnailUrl?: string | undefined;
  newPosition?: number;
  gameId?: number;
  players?: string[];
  playerId?: number
  metadata: QuizInfo;
}

export interface SessionData {
  userId: number;
  sessionId: string;
  isActive: boolean;
}

export interface GameData {
  gameId: number;
  state: State;
  autoStartNum: number;
  atQuestion: number;
  players: string[];
  metadata: QuizInfo;
}

export interface GameInfo {
  state: State;
  atQuestion: number;
  players: string[];
  metadata: QuizInfo;
}

export interface PlayerData {
  gameId: number;
  playerId: number;
  playerName: string;
  score: number;
  timeSpent: number;
}

export interface DataStore {
  users: UserData[];
  quizzes: QuizData[];
  sessions: SessionData[];
  games: GameData[];
  players: PlayerData[];
}

export interface Timeout {
  timeoutId: ReturnType<typeof setTimeout>;
  gameId: number;
}

export interface TimeoutStore {
  timeouts: Timeout[];
}

export interface GameResults {
  usersRankedByScore: PlayerResult[];
  questionResults: QuestionResult[];
}

export interface PlayerResult {
  playerName: string;
  score: number;
}
export interface QuestionResult {
  questionId: number;
  playersCorrect: string[];
  averageAnswerTime: number;
  percentCorrect: number;
}

export interface PlayerStatus {
  state: State;
  numQuestions: number;
  atQuestion: number;
}
