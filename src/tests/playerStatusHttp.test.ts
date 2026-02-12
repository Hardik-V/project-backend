import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminGameStart,
  requestClear,
  requestPlayerGameJoin,
  requestPlayerStatus
} from '../wrappers';
import { State } from '../types';

describe('player status', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;
    const quizId = requestAdminQuizCreate('quiz 1', 'description', sessionId).body.quizId;
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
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
    const gameId = requestAdminGameStart(quizId, 0, sessionId).body.gameId;
    const { playerId } = requestPlayerGameJoin(gameId, 'John Doe').body;

    return { playerId };
  };

  test('invalid id', () => {
    const { playerId } = setup();
    const invalidPlayerId = requestPlayerStatus(playerId + 1);
    expect(invalidPlayerId.statusCode).toBe(400);
    expect(invalidPlayerId.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid id', () => {
    const { playerId } = setup();
    const valid = requestPlayerStatus(playerId);
    expect(valid.statusCode).toBe(200);
    expect(valid.body).toHaveProperty('status', {
      state: State.LOBBY,
      numQuestions: 1,
      atQuestion: 0
    });
  });
});
