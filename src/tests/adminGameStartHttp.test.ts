import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminGameStart,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestClear,
} from '../wrappers';

describe('adminGameUpdate', () => {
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

    return { sessionId, quizId };
  };

  test('invalid session', () => {
    const { sessionId, quizId } = setup();
    const invalidSession = requestAdminGameStart(quizId, 3, sessionId + 'a');
    expect(invalidSession.statusCode).toBe(401);
    expect(invalidSession.body).toStrictEqual({ error: expect.any(String) });
  });

  test('quiz does not exist', () => {
    const { quizId, sessionId } = setup();
    const invalidQuizId = requestAdminGameStart(quizId + 1, 3, sessionId);
    expect(invalidQuizId.statusCode).toBe(403);
    expect(invalidQuizId.body).toStrictEqual({ error: expect.any(String) });
  });

  test('user does not own the quiz', () => {
    const { quizId } = setup();
    const { session: sessionId2 } =
      requestAdminAuthRegister('tset@gmail.com', '456abc!@#', 'Joh', 'De').body;
    const invalidQuizId = requestAdminGameStart(quizId, 3, sessionId2);
    expect(invalidQuizId.statusCode).toBe(403);
    expect(invalidQuizId.body).toStrictEqual({ error: expect.any(String) });
  });

  test('autoStartNum is too large', () => {
    const { quizId, sessionId } = setup();
    const largeAutoStartNum = requestAdminGameStart(quizId, 51, sessionId);
    expect(largeAutoStartNum.statusCode).toBe(400);
    expect(largeAutoStartNum.body).toStrictEqual({ error: expect.any(String) });
  });

  test('question does not exist', () => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;
    const quizId = requestAdminQuizCreate('quiz 1', 'description', sessionId).body.quizId;
    const noQuestion = requestAdminGameStart(quizId, 3, sessionId);
    expect(noQuestion.statusCode).toBe(400);
    expect(noQuestion.body).toStrictEqual({ error: expect.any(String) });
  });

  test('too many active games', () => {
    const { quizId, sessionId } = setup();
    for (let i = 0; i < 10; i++) {
      requestAdminGameStart(quizId, 3, sessionId);
    }
    const tooManyActive = requestAdminGameStart(quizId, 3, sessionId);
    expect(tooManyActive.statusCode).toBe(400);
    expect(tooManyActive.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid input', () => {
    const { quizId, sessionId } = setup();
    const valid = requestAdminGameStart(quizId, 3, sessionId);
    expect(valid.statusCode).toBe(200);
    expect(valid.body).toStrictEqual({ gameId: expect.any(Number) });
  });
});
