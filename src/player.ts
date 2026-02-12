import { getGame, getPlayers, getPlayer } from './helpers';
import { actionHandler } from './game';

const RandExp = require('randexp');

import { GameData, PlayerStatus } from './interfaces';

import { playerNameRegex, randomPlayerNameRegex } from './const';

import * as Errors from './error';
import { State, Action } from './types';

/**
 * Allows a player to join a game
 *
 * @param {number} gameId - unique identifier of game to join
 * @param {string} playerName - name of player to join game
 *
 * @returns {{playerId: number}}
 */
export function playerGameJoin(gameId: number, playerName: string): { playerId: number } {
  const game = getGame(gameId).game;
  if (!game) {
    throw new Errors.BadRequest(Errors.nonExistentGame);
  }

  if (game.state !== State.LOBBY) {
    throw new Errors.BadRequest(Errors.joinNotLobby);
  }

  let newPlayerName = '';

  if (!playerName) {
    newPlayerName = generatePlayerName(game);
  } else if (!playerNameRegex.test(playerName)) {
    throw new Errors.BadRequest(Errors.invalidCharacters);
  } else if (isPlayerNameUnique(game, playerName)) {
    newPlayerName = playerName;
  } else {
    throw new Errors.BadRequest(Errors.nonUniquePlayerName);
  }

  const { players } = getPlayers();
  const playerId = players.length;

  players.push({
    playerId, playerName: newPlayerName, gameId: game.gameId, score: 0, timeSpent: 0
  });
  game.players.push(newPlayerName);

  if (game.autoStartNum && game.players.length >= game.autoStartNum) {
    actionHandler(game, Action.NEXT_QUESTION);
  }

  return { playerId };
}

/**
 * Check if a player name is already in the game
 *
 * @param {GameData} game - game to check
 * @param {string} playerName - name of player to check
 *
 * @returns {boolean}
 */
const isPlayerNameUnique = (game: GameData, playerName: string): boolean => {
  return !game.players.includes(playerName);
};

/**
 * Randomly generates names until one is unique for the game
 *
 * @param {number} gameId - unique identifier of game to join
 *
 * @returns {string} playerName - unique name of player to join game
 */
const generatePlayerName = (game: GameData): string => {
  let playerName = '';
  const randexp = new RandExp(randomPlayerNameRegex);

  while (!playerName || !isPlayerNameUnique(game, playerName)) {
    playerName = randexp.gen();
  }

  return playerName;
};

/**
 * Get the status of a guest player that has already joined a game
 *
 * @param {number} playerId - The ID of player to get the status
 *
 * @returns {Object{ status: PlayerStatus }} - An object containing the status of the player
 *
*/
export function playerStatus(playerId: number): { status: PlayerStatus } {
  const player = getPlayer(playerId).player;
  if (!player) {
    throw new Errors.BadRequest(Errors.invalidPId);
  }

  const game = getGame(player.gameId).game as GameData;

  const newPlayerStatus: PlayerStatus = {
    state: game.state,
    numQuestions: game.metadata.numQuestions,
    atQuestion: game.atQuestion,
  };
  return { status: newPlayerStatus };
}

/**
 * Allow the current player to submit answer(s) to the currently active question
 *
 * @param {number[]} answerIds - The ID of answer to submit
 * @param {number} playerId - The ID of player to get the status
 * @param {number} questionPosition - The position of current question
 *
 * @returns {Object: PlayerStatus} - An object containing the status of the player
 *
*/
export function playerAnswerSubmission(
  answerIds: number[],
  playerId: number,
  questionPosition: number
) {
  const player = getPlayer(playerId).player;
  if (!player) {
    throw new Errors.BadRequest(Errors.invalidPId);
  }

  const game = getGame(player.gameId).game as GameData;
  if (questionPosition <= 0 || questionPosition > game.metadata.numQuestions) {
    throw new Errors.BadRequest(Errors.invalidPosition);
  }
  if (game.state !== State.QUESTION_OPEN) {
    throw new Errors.BadRequest(Errors.stateNotOpen);
  }
  if (game.atQuestion !== questionPosition) {
    throw new Errors.BadRequest(Errors.notHere);
  }
  if (answerIds.length < 1) {
    throw new Errors.BadRequest(Errors.notEnoughAnswer);
  }
  if (new Set(answerIds).size !== answerIds.length) {
    throw new Errors.BadRequest(Errors.dupAnswerId);
  }
  const question = game.metadata.questions[questionPosition - 1];
  const answers = question.answerOptions;
  const isValid = answerIds.every(id => answers.some(option => option.answerId === id));
  if (!isValid) {
    throw new Errors.BadRequest(Errors.invalidAnswerId);
  }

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

  const correctIds = answers.filter(opt => opt.correct).map(
    opt => opt.answerId).sort((a, b) => a - b);
  answerIds.sort((a, b) => a - b);
  const isCorrect = correctIds.length === answerIds.length &&
    correctIds.every((id, i) => id === answerIds[i]);
  if (question.playersCorrect.includes(player.playerName)) {
    const index = question.playersCorrect.indexOf(player.playerName);
    question.playersCorrect.splice(index);
    player.score -= Math.round(question.points / (index + 1));
  }
  if (isCorrect) {
    question.playersCorrect.push(player.playerName);
    player.score += Math.round(question.points / question.playersCorrect.length);
  }
  question.playersCorrect.sort((a, b) => a.localeCompare(b));

  if (player.timeSpent !== 0) question.totalTime -= player.timeSpent;
  player.timeSpent = Date.now() - question.timeStart;
  question.totalTime += player.timeSpent;
  player.timeSpent = 0;
  if (!question.answerers.includes(playerId)) {
    question.answerers.push(playerId);
  }
  if (question.answerers.length === 0) question.averageAnswerTime = 0;
  else {
    question.averageAnswerTime = Math.round(
      question.totalTime / question.answerers.length / 1000
    );
  }
  question.percentCorrect = Math.round(question.playersCorrect.length / game.players.length);

  return {};
}
