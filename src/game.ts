import {
  validateSession,
  getQuiz,
  isOwner,
  getGame,
  getGames,
  isCopy,
  getPlayers,
  getPlayer,
} from './helpers';

import {
  startTimer, cancelTimer,
} from './timer';

// import {
//   getData
// } from './dataStore';

import * as Errors from './error';

import { QuizData, GameData, GameInfo, GameResults } from './interfaces';
import { EmptyObject, State, Action } from './types';

/**
 * Copies quiz to game to play
 *
 * @param {string} sessionId - The sessionId of the user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId  - The unique identifier of the quiz
 * @param {
 * { autoStartNum: number }
 * } autoStartNum - object containing autostartNum which is number of people to autostart the quiz
 *             once that number of people join. If this number is 0, then no auto start will occur.
 *
 * @returns {Object{gameId: number}} - An object of the 'gameId' of the newly created game.
*/
export function adminGameStart(
  sessionId: string,
  userId: number,
  quizId: number,
  autoStartNum: { autoStartNum: number }
): { gameId: number } {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  if (autoStartNum.autoStartNum > 50) {
    throw new Errors.BadRequest(Errors.largeAutoStartNum);
  }

  if (quiz.questions.length === 0) {
    throw new Errors.BadRequest(Errors.noQuestionExist);
  }

  const games = getGames().games;
  const activeGameCount = games.filter(game => game.state !== 'END').length;
  if (activeGameCount >= 10) {
    throw new Errors.BadRequest(Errors.tooManyActive);
  }

  const gameId = games.length;
  const newGame: GameData = {
    gameId,
    state: State.LOBBY,
    autoStartNum: autoStartNum.autoStartNum,
    atQuestion: 0,
    players: [],
    metadata: {
      ...quiz
    }
  };

  games.push(newGame);

  return { gameId };
}

/**
 * Updates the game state
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The ID of the user making the request
 * @param {number} quizId - The ID of the quiz containing the question
 * @param {number} gameId - The ID of the game in current play
 * @param {string} action - An action to change the game state
 *
 * @returns {Object} - Returns an empty object
 */
export function adminGameUpdate(
  sessionId: string,
  userId: number,
  quizId: number,
  gameId: number,
  action: string
): EmptyObject {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const game = getGame(gameId).game;
  if (!game) {
    throw new Errors.BadRequest(Errors.nonExistentGame);
  }

  if (!isCopy(gameId, quizId)) {
    throw new Errors.BadRequest(Errors.invalidGame);
  }

  actionHandler(game, action);

  return { };
}

/**
 * Attempts to run an action from the game state
 *
 * @param {number} gameId - The ID of the game in current play
 * @param {string | Action} action - An action to change the game state
 *
 * @returns {Object} - Returns an empty object
 */
export function actionHandler(game: GameData, action: string | Action): EmptyObject {
  const gameId = game.gameId;
  if (game.state === State.QUESTION_OPEN) {
    game.metadata.questions[game.atQuestion - 1].timeStart = Date.now();
  }

  const validateAction = (states: State[], game: GameData, actionState: State) => {
    if (!states.includes(game.state)) throw new Errors.BadRequest(Errors.badAction);
    game.state = actionState;
  };

  const incrementQuestion = (game: GameData) => {
    game.atQuestion++;
    if (game.metadata.questions.length < game.atQuestion) {
      throw new Errors.BadRequest(Errors.badAction);
    }
  };

  if (action === Action.NEXT_QUESTION) {
    validateAction([State.LOBBY, State.QUESTION_CLOSE, State.ANSWER_SHOW], game,
      State.QUESTION_COUNTDOWN);
    incrementQuestion(game);
    const duration = game.metadata.questions[game.atQuestion - 1].timeLimit * 1000;

    startTimer(gameId, 3000, () => {
      game.state = State.QUESTION_COUNTDOWN;

      startTimer(gameId, duration, () => {
        game.state = State.QUESTION_CLOSE;
      });
    });
  } else if (action === Action.SKIP_COUNTDOWN) {
    validateAction([State.QUESTION_COUNTDOWN], game, State.QUESTION_OPEN);
    cancelTimer(gameId);
    startTimer(gameId, game.metadata.questions[game.atQuestion - 1].timeLimit * 1000, () => {
      game.state = State.QUESTION_CLOSE;
    });
  } else if (action === Action.GO_TO_ANSWER) {
    cancelTimer(gameId);
    validateAction([State.QUESTION_OPEN, State.QUESTION_CLOSE], game, State.ANSWER_SHOW);
  } else if (action === Action.GO_TO_FINAL_RESULTS) {
    validateAction([State.QUESTION_CLOSE, State.ANSWER_SHOW], game, State.FINAL_RESULTS);
    game.atQuestion = 0;
  } else if (action === Action.END) {
    validateAction([State.LOBBY, State.QUESTION_COUNTDOWN, State.QUESTION_OPEN,
      State.QUESTION_CLOSE, State.ANSWER_SHOW, State.FINAL_RESULTS], game, State.END);
    game.atQuestion = 0;
  } else {
    throw new Errors.BadRequest(Errors.nonExistentAction);
  }

  return { };
}

/**
 * Returns active and inactive game IDs for a specific quiz.
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user ID of the requesting user
 * @param {number} quizId - The quiz ID to check for games
 * @returns {{ activeGames: number[], inactiveGames: number[] } | { error: string }}
 */
export function adminViewQuizActiveGames(
  sessionId: string,
  userId: number,
  quizId: number
): { activeGames: number[], inactiveGames: number[] } | { error: string } {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const { games } = getGames();
  const quizGames = games.filter(game => game.metadata.quizId === quizId);

  const activeGames = quizGames
    .filter(game => game.state !== State.END)
    .map(game => game.gameId);

  const inactiveGames = quizGames
    .filter(game => game.state === State.END)
    .map(game => game.gameId);

  return { activeGames, inactiveGames };
}

/**
* Returns the status of a game
*
* @param {string} sessionId - The session ID of the requesting user
* @param {number} userId - The ID of the user making the request
* @param {number} quizId - The ID of the quiz containing the question
* @param {number} gameId - The ID of the game in current play
*
* @returns {GameData} - Returns an object with game data
*/
export function adminGameStatus(
  sessionId: string,
  userId: number,
  quizId: number,
  gameId: number
): GameInfo {
  const result = getGame(gameId).game;
  if (!result) {
    throw new Errors.BadRequest(Errors.nonExistentGame);
  }

  const quiz = getQuiz(quizId).quiz;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isCopy(gameId, quizId)) {
    throw new Errors.BadRequest(Errors.invalidGame);
  }

  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  return {
    state: result.state,
    atQuestion: result.atQuestion,
    players: result.players,
    metadata: {
      quizId: result.metadata.quizId,
      name: result.metadata.name,
      timeCreated: result.metadata.timeCreated,
      timeLastEdited: result.metadata.timeLastEdited,
      description: result.metadata.description,
      numQuestions: result.metadata.numQuestions,
      questions: result.metadata.questions,
      timeLimit: result.metadata.timeLimit,
      thumbnailUrl: result.metadata.thumbnailUrl,
    }
  };
}

/**
* Returns the results of a game
*
* @param {string} sessionId - The session ID of the requesting user
* @param {number} userId - The ID of the user making the request
* @param {number} quizId - The ID of the quiz containing the question
* @param {number} gameId - The ID of the game in current play
*
* @returns {GameResults} - Returns an object with game results
*/
export function adminGetGameResults(
  sessionId: string,
  userId: number,
  quizId: number,
  gameId: number

): GameResults {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const game = getGame(gameId).game;
  if (!game) {
    throw new Errors.BadRequest(Errors.nonExistentGame);
  }

  if (game.state !== 'FINAL_RESULTS') {
    throw new Errors.BadRequest(Errors.badAction);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  if (!isCopy(gameId, quizId)) {
    throw new Errors.BadRequest(Errors.invalidGame);
  }

  const sortedPlayers = getPlayers().players.filter(p => p.gameId === gameId).map(p => ({
    playerName: p.playerName,
    score: p.score,
  })).sort((a, b) => b.score - a.score);

  const questionsArray = [];

  for (let i = 0; i < game.metadata.questions.length; i += 1) {
    const question = game.metadata.questions[i];
    if (question.answerers === undefined) {
      question.answerers = [];
    }
    if (question.averageAnswerTime === undefined) {
      question.averageAnswerTime = 0;
    }
    if (question.percentCorrect === undefined) {
      question.percentCorrect = 0;
    }
    if (question.playersCorrect === undefined) {
      question.playersCorrect = [];
    }

    const toPush = {
      questionId: game.metadata.questions[i].questionId,
      playersCorrect: game.metadata.questions[i].playersCorrect,
      averageAnswerTime: game.metadata.questions[i].averageAnswerTime,
      percentCorrect: game.metadata.questions[i].percentCorrect
    };
    questionsArray.push(toPush);
  }

  return {
    usersRankedByScore: sortedPlayers,
    questionResults: questionsArray,
  };
}

/**
* Returns the results of a game based on playerId
*
* @param {string} playerId - The player ID provided by the user

* @returns {GameResults} - Returns an object with game results
*/
export function adminGetPlayerResults(
  playerId: number

): GameResults {
  const { player } = getPlayer(playerId);

  if (!player || !player) {
    throw new Errors.BadRequest(Errors.nonExistentUser);
  }

  const gameId = player.gameId;

  const game = getGame(gameId).game;
  if (!game) {
    throw new Errors.BadRequest(Errors.nonExistentGame);
  }

  if (game.state !== 'FINAL_RESULTS') {
    throw new Errors.BadRequest(Errors.badAction);
  }

  const sortedPlayers = getPlayers().players.filter(p => p.gameId === gameId).map(p => ({
    playerName: p.playerName,
    score: p.score,
  })).sort((a, b) => b.score - a.score);

  const questionsArray = [];

  for (let i = 0; i < game.metadata.questions.length; i += 1) {
    const question = game.metadata.questions[i];
    if (question.answerers === undefined) {
      question.answerers = [];
    }
    if (question.averageAnswerTime === undefined) {
      question.averageAnswerTime = 0;
    }
    if (question.percentCorrect === undefined) {
      question.percentCorrect = 0;
    }
    if (question.playersCorrect === undefined) {
      question.playersCorrect = [];
    }

    const toPush = {
      questionId: game.metadata.questions[i].questionId,
      playersCorrect: game.metadata.questions[i].playersCorrect,
      averageAnswerTime: game.metadata.questions[i].averageAnswerTime,
      percentCorrect: game.metadata.questions[i].percentCorrect
    };
    questionsArray.push(toPush);
  }

  return {
    usersRankedByScore: sortedPlayers,
    questionResults: questionsArray,
  };
}
