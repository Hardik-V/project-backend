import { expect, test, beforeEach, describe } from '@jest/globals';
import {
  requestClear,
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminGameStart,
  requestAdminGameUpdate,
  requestPlayerGameJoin,
  requestGetQuestionInfo
} from '../wrappers';
import slync from 'slync';

describe('/v1/player/:playerid/question/:questionposition HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { session: sessionId } = requestAdminAuthRegister(
      'host@test.com', 'Password123', 'Host', 'User'
    ).body;

    const { quizId } = requestAdminQuizCreate(
      'Trivia Test', 'Quiz about geography', sessionId
    ).body;

    const questionBody = {
      question: 'What is the capital of Germany?',
      timeLimit: 10,
      points: 5,
      answerOptions: [
        { answer: 'Berlin', correct: true },
        { answer: 'Hamburg', correct: false }
      ]
    };

    const { questionId } = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId).body;

    const { gameId } = requestAdminGameStart(quizId, 1, sessionId).body;

    const playerId = requestPlayerGameJoin(gameId, 'PlayerOne').body.playerId;

    return { sessionId, quizId, gameId, playerId, questionId };
  };

  test('invalid playerId returns 400', () => {
    const { playerId } = setup();
    const result = requestGetQuestionInfo(playerId + 9999, 1);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid question position returns 400', () => {
    const { sessionId, quizId, gameId, playerId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'NEXT_QUESTION', sessionId);
    slync(300);

    const result = requestGetQuestionInfo(playerId, 999);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('not current question returns 400', () => {
    const { playerId } = setup(); // no NEXT_QUESTION yet
    const result = requestGetQuestionInfo(playerId, 1);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('disallowed game state returns 400', () => {
    const { playerId } = setup(); // game still in LOBBY
    const result = requestGetQuestionInfo(playerId, 1);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });
});
