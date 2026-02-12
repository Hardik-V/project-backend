import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminQuizInfoV1,
  requestClear,
  requestAdminQuizQuestionRemove
} from '../wrappers';
import slync from 'slync';

describe('adminQuizQuestionCreate', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;
    const { session: sessionId2 } =
      requestAdminAuthRegister('tset@gmail.com', '456abc!@#', 'Joh', 'De').body;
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
          answer: 'King George',
          correct: false
        }
      ]
    };
    const { questionId } = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId).body;
    return { sessionId, quizId, questionId, sessionId2 };
  };

  test('invalid session', () => {
    const { sessionId, quizId, questionId } = setup();
    const invalidSession = requestAdminQuizQuestionRemove(quizId, questionId, sessionId + 'a');
    expect(invalidSession.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidSession.statusCode).toBe(401);
  });

  test('invalid quizId', () => {
    const { sessionId, quizId, questionId, sessionId2 } = setup();
    const invalidQuizId = requestAdminQuizQuestionRemove(quizId + 1, questionId, sessionId);
    expect(invalidQuizId.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidQuizId.statusCode).toBe(403);
    const wrongQuizOwner = requestAdminQuizQuestionRemove(quizId, questionId, sessionId2);
    expect(wrongQuizOwner.body).toStrictEqual({ error: expect.any(String) });
    expect(wrongQuizOwner.statusCode).toBe(403);
  });

  test('invalid questionId', () => {
    const { sessionId, quizId, questionId } = setup();
    const invalidQuestionId = requestAdminQuizQuestionRemove(quizId, questionId + 1, sessionId);
    expect(invalidQuestionId.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidQuestionId.statusCode).toBe(400);
  });

  test('valid input', () => {
    const { sessionId, quizId, questionId } = setup();
    slync(1000);
    const validInput = requestAdminQuizQuestionRemove(quizId, questionId, sessionId);
    expect(validInput.body).toStrictEqual({});
    expect(validInput.statusCode).toBe(200);
    const result = requestAdminQuizInfoV1(quizId, sessionId).body;

    expect(result).toHaveProperty('numQuestions', 0);
    expect(result).toHaveProperty('timeLimit', 0);
    expect(result).toHaveProperty('questions', []);
    expect(result.timeCreated).toBeLessThan(result.timeLastEdited);
  });
});
