import { expect, beforeEach, test } from '@jest/globals';
import { randomPlayerNameRegex } from '../const';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminGameStart,
  requestAdminGameStatus,
  requestAdminGameUpdate,
  requestPlayerGameJoin,
  requestClear,
} from '../wrappers';

describe('playerGameJoin', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;
    const quizId = requestAdminQuizCreate('quiz 1', 'description', sessionId).body.quizId;

    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 1,
      points: 5,
      answerOptions: [
        {
          answer: 'King Charles',
          correct: true
        },
        {
          answer: 'Queen Elizabeth',
          correct: false
        }
      ]
    };

    requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    const gameId1 = requestAdminGameStart(quizId, 0, sessionId).body.gameId;
    const gameId2 = requestAdminGameStart(quizId, 2, sessionId).body.gameId;

    return { quizId, gameId1, gameId2, sessionId };
  };

  test('gameId1 does not exist', () => {
    const { gameId1, gameId2 } = setup();

    const result = requestPlayerGameJoin(Math.max(gameId1, gameId2) + 1, 'John Doe');
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('game state not LOBBY', () => {
    const { quizId, gameId1, sessionId } = setup();

    requestAdminGameUpdate(quizId, gameId1, 'NEXT_QUESTION', sessionId);
    const result = requestPlayerGameJoin(gameId1, 'John Doe');
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('`playerName` uses special characters', () => {
    const { gameId1 } = setup();

    const result = requestPlayerGameJoin(gameId1, '$#!+');
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('`playerName` not unique', () => {
    const { gameId1 } = setup();

    requestPlayerGameJoin(gameId1, 'John Doe');

    const result = requestPlayerGameJoin(gameId1, 'John Doe');
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid conditions', () => {
    const { gameId1 } = setup();

    const result = requestPlayerGameJoin(gameId1, 'John Doe123');
    expect(result.statusCode).toStrictEqual(200);
    expect(result.body).toStrictEqual({ playerId: expect.any(Number) });
  });

  test('`playerName` is empty string', () => {
    const { quizId, gameId1, sessionId } = setup();

    // we should be able to generate multiple random players without exception
    expect(requestPlayerGameJoin(gameId1, '').statusCode).toStrictEqual(200);
    expect(requestPlayerGameJoin(gameId1, '').statusCode).toStrictEqual(200);

    const expected = [expect.stringMatching(randomPlayerNameRegex)];
    const { players } = requestAdminGameStatus(quizId, gameId1, sessionId).body;
    expect(players).toEqual(expect.arrayContaining(expected));
  });

  test('`playerName` is the same on different games', () => {
    const { gameId1, gameId2 } = setup();

    const result1 = requestPlayerGameJoin(gameId1, 'John Doe');
    expect(result1.statusCode).toStrictEqual(200);
    expect(result1.body).toStrictEqual({ playerId: expect.any(Number) });

    const result2 = requestPlayerGameJoin(gameId2, 'John Doe');
    expect(result2.statusCode).toStrictEqual(200);
    expect(result2.body).toStrictEqual({ playerId: expect.any(Number) });
  });

  test('game auto-starts when `autoStartNum` is met', () => {
    const { quizId, gameId2, sessionId } = setup();
    const status = () => requestAdminGameStatus(quizId, gameId2, sessionId).body;

    requestPlayerGameJoin(gameId2, '');
    expect(status()).toHaveProperty('state', 'LOBBY');
    requestPlayerGameJoin(gameId2, '');
    expect(status()).toHaveProperty('state', 'QUESTION_COUNTDOWN');
  });
});
