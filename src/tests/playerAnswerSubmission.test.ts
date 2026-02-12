import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminGameStart,
  requestClear,
  requestPlayerAnswerSubmission,
  requestPlayerGameJoin,
  requestAdminGameStatus,
  requestAdminGameUpdate
} from '../wrappers';

describe('player answer submission', () => {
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
    requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    const gameId = requestAdminGameStart(quizId, 1, sessionId).body.gameId;
    const playerId = requestPlayerGameJoin(gameId, 'Jane Doe').body.playerId;
    const answerId = requestAdminGameStatus(quizId, gameId, sessionId).body.metadata.questions[0]
      .answerOptions[0].answerId;
    const answerId2 = requestAdminGameStatus(quizId, gameId, sessionId).body.metadata.questions[0]
      .answerOptions[1].answerId;

    return { playerId, answerId, answerId2, quizId, gameId, sessionId };
  };

  test('player ID does not exist', () => {
    const { playerId, answerId, quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    const result = requestPlayerAnswerSubmission([answerId], playerId + 1, 1);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('question position is not valid for the game this player is in', () => {
    const { playerId, answerId, quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    const result = requestPlayerAnswerSubmission([answerId], playerId, 5);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('Game is not in QUESTION_OPEN state', () => {
    const { playerId, answerId, quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'END', sessionId);
    const result = requestPlayerAnswerSubmission([answerId], playerId, 1);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('game is not currently on this question', () => {
    const { playerId, answerId, quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    const result = requestPlayerAnswerSubmission([answerId], playerId, 2);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('Answer IDs are not valid for this particular question', () => {
    const { playerId, answerId, quizId, gameId, sessionId, answerId2 } = setup();
    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    const result = requestPlayerAnswerSubmission([Math.max(answerId, answerId2) + 1],
      playerId, 1
    );
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('There are duplicate answer IDs provided', () => {
    const { playerId, answerId, quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    const result = requestPlayerAnswerSubmission([answerId, answerId], playerId, 1);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('Less than 1 answer ID was submitted', () => {
    const { playerId, quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    const result = requestPlayerAnswerSubmission([], playerId, 1);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid id and submitting once', () => {
    const { playerId, answerId, quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    const result = requestPlayerAnswerSubmission([answerId], playerId, 1);
    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({});
  });

  test('valid id and submitting twice', () => {
    const { playerId, answerId, quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    requestPlayerAnswerSubmission([answerId], playerId, 1);
    const result = requestPlayerAnswerSubmission([answerId], playerId, 1);
    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({});
  });
});
