import { getData } from './dataStore';
import { UserData, QuizData, GameData, PlayerData } from './interfaces';
import JsSHA from 'jssha';
import config from './config.json';

const PORT: number = parseInt(process.env.PORT || config.port);
const HOST: string = process.env.IP || '127.0.0.1';
const SERVER_URL: string = `${HOST}:${PORT}`;

/**
  * Validates whether a given session ID is active and returns the associated user ID
  *
  * @param {string} sessionId - The session ID to validate
  *
  * @returns {number | undefined} - The user ID associated with the session if valid,
  * otherwise 'undefined'
  */
export function validateSession(sessionId: string): number | undefined {
  const session = getData().sessions.find(s =>
    s.sessionId === sessionId && s.isActive
  );

  return session?.userId;
}

/**
  * Returns an object containing the user matching a userId, otherwise it contains false
  *
  * @param {number} userId - The user's unique identifier
  *
  * @returns {{ user: UserData | false }} - Container of either UserData or false
  */
export function getUser(userId: number): { user: UserData | false } {
  return { user: getUsers().users?.[userId] ?? false };
}

/**
  * Returns an object containing the user matching an email, otherwise it contains false
  *
  * @param {string} email - The user's unique email
  *
  * @returns {{ user: UserData | false }} - Container of either UserData or false
  */
export function getUserFromEmail(email: string): { user: UserData | false } {
  const user = getUsers().users.find(user => user.email.toLowerCase() === email.toLowerCase()) ??
    false;

  return { user };
}

/**
  * Returns an object containing the quiz matching a quizId, otherwise it contains false
  *
  * @param {number} quizId - The quiz's unique identifier
  *
  * @returns {{ quiz: QuizData | false }} - Container of either QuizData or false
  */
export function getQuiz(quizId: number): { quiz: QuizData | false } {
  return { quiz: getQuizzes().quizzes.find(q => q.quizId === quizId) ?? false };
}

/**
  * Returns an object containing an array of UserData from data
  *
  * @returns {{ users: UserData[] }} - Container of an array of UserData
  */
export function getUsers(): { users: UserData[] } {
  const data = getData();

  return { users: data.users };
}

/**
  * Returns an object containing an array of QuizData from data
  *
  * @returns {{ quizzes: QuizData[] }} - Container of an array of QuizData
  */
export function getQuizzes(): { quizzes: QuizData[] } {
  const data = getData();

  return { quizzes: data.quizzes };
}

/**
  * Returns true if the quiz is owned by the user, returns false otherwise
  *
  * @param {number} userId - The user's unique identifier
  * @param {number} quizId - The quiz's unique identifier
  *
  * @returns {boolean} - Whether quiz is owned by user
  */
export function isOwner(quizId: number, userId: number): boolean {
  const quiz = getQuiz(quizId).quiz as QuizData;

  return quiz?.owner === userId;
}

/**
  * Returns an object containing an array of Games from data
  *
  * @returns {{ games: GameData[] }} - Container of an array of GameData
  */
export function getGames(): { games: GameData[] } {
  const data = getData();

  return { games: data.games };
}

/**
  * Returns an object containing the game matching a gameId, otherwise it contains false
  *
  * @param {number} gameId - The game's unique identifier
  *
  * @returns {{ game: GameData | false }} - Container of either GameData or false
  */
export function getGame(gameId: number): { game: GameData | false } {
  return { game: getGames().games.find(g => g.gameId === gameId) ?? false };
}

/**
  * Returns an object containing an array of Players from data
  *
  * @returns {{ players: PlayerData[] }} - Container of an array of PlayerData
  */
export function getPlayers(): { players: PlayerData[] } {
  const data = getData();

  return { players: data.players };
}

/**
  * Returns an object containing the player matching a playerId, otherwise it contains false
  *
  * @param {number} playerId - The game's unique identifier
  *
  * @returns {{ player: PlayerData | false }} - Container of either PlayerData or false
  */
export function getPlayer(playerId: number): { player: PlayerData | false } {
  return { player: getPlayers().players.find(p => p.playerId === playerId) ?? false };
}

/**
  * Returns true if the gameId has the same member quizId as the quizId parameter
  *
  * @param {number} gameId - The game's unique identifier
  * @param {number} quizId - The quiz's unique identifier
  *
  * @returns {boolean} - Whether the member quizId matches quizId
  */
export function isCopy(gameId: number, quizId: number): boolean {
  const game = getGame(gameId).game as GameData;

  return game?.metadata.quizId === quizId;
}

/**
  * Returns a sanitised string for routes
  *
  * @param {string} url - String to be sanitised
  *
  * @returns {string} - sanitised string
  */
export const urlSanitiser = (url: string): string => {
  const exceptions = ['/clear', '/player'];
  const sanitised = exceptions.some(s => url.startsWith(s));

  return sanitised ? url : `/admin${url}`;
};

/**
  * Returns a string used to set a route
  *
  * @param {string} url - Location of the route often excluding boilerplate
  * @param {number} version - Optional number used to state API version
  *
  * @returns {string} - route to be set
  */
export const urlBuilder = (url: string, version: number = 1): string =>
  `/v${version}${urlSanitiser(url)}`;

/**
  * Returns a string used to call a route
  *
  * @param {string} url - Location of the route often excluding boilerplate
  * @param {number} version - Optional number used to state API version
  *
  * @returns {boolean} - route to be called
  */
export const urlWrapper = (url: string, version: number = 1): string =>
  SERVER_URL + urlBuilder(url, version);

/**
  * Returns a hash of a string
  *
  * @param {string} password - Plain text to hash
  *
  * @returns {string} - SHA-256 hashed text of password
  */
export const hashPassword = (password: string): string => {
  const shaObj = new JsSHA('SHA-256', 'TEXT', { encoding: 'UTF8' });
  shaObj.update(password);
  return shaObj.getHash('HEX');
};
