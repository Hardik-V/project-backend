import { expect, beforeEach, test, describe } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminGameStart,
  requestAdminViewQuizActiveGames,
  requestAdminQuizQuestionCreate,
  requestClear,
  requestAdminGameUpdate
} from '../wrappers';

describe('adminViewQuizActiveGames http', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const userEmail = 'user1@example.com';
    const { session: sessionId } =
            requestAdminAuthRegister(userEmail, 'Password1', 'firstName', 'lastName').body;

    const { quizId } = requestAdminQuizCreate('Test Quiz', 'A quiz for testing', sessionId).body;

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

    return {
      sessionId,
      userEmail,
      quizId,
    };
  };

  test('returns error for invalid session', () => {
    const { quizId } = setup();
    const result = requestAdminViewQuizActiveGames(quizId, 'invalid-session');
    expect(result.statusCode).toBe(401);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns error for non-existent quiz', () => {
    const { sessionId, quizId } = setup();
    const result = requestAdminViewQuizActiveGames(quizId + 100, sessionId);
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns error if user is not the owner', () => {
    const { quizId } = setup();
    const { session: otherSessionId } =
            requestAdminAuthRegister('other@example.com', 'Password2', 'Other', 'User').body;

    const result = requestAdminViewQuizActiveGames(quizId, otherSessionId);
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns empty arrays when no games exist', () => {
    const { sessionId, quizId } = setup();
    const result = requestAdminViewQuizActiveGames(quizId, sessionId);

    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({
      activeGames: [],
      inactiveGames: []
    });
  });

  test('returns active games only', () => {
    const { sessionId, quizId } = setup();

    const game1 = requestAdminGameStart(quizId, 0, sessionId).body.gameId;
    const game2 = requestAdminGameStart(quizId, 0, sessionId).body.gameId;

    const result = requestAdminViewQuizActiveGames(quizId, sessionId);
    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({
      activeGames: [game1, game2],
      inactiveGames: []
    });
  });

  test('returns inactive games only', () => {
    const { sessionId, quizId } = setup();

    const game1 = requestAdminGameStart(quizId, 0, sessionId).body.gameId;
    const game2 = requestAdminGameStart(quizId, 0, sessionId).body.gameId;

    requestAdminGameUpdate(quizId, game1, 'END', sessionId);
    requestAdminGameUpdate(quizId, game2, 'END', sessionId);

    const result = requestAdminViewQuizActiveGames(quizId, sessionId);
    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({
      activeGames: [],
      inactiveGames: [game1, game2]
    });
  });

  test('returns mixed active and ianctive games', () => {
    const { sessionId, quizId } = setup();

    const game1 = requestAdminGameStart(quizId, 0, sessionId).body.gameId;
    const game2 = requestAdminGameStart(quizId, 0, sessionId).body.gameId;

    requestAdminGameUpdate(quizId, game2, 'END', sessionId);

    const result = requestAdminViewQuizActiveGames(quizId, sessionId);

    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({
      activeGames: [game1],
      inactiveGames: [game2]
    });
  });
});
