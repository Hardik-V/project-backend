import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizTransferV2,
  requestAdminQuizInfoV2, requestClear, requestAdminQuizQuestionCreate,
  requestAdminGameStart
} from '../wrappers';

import slync from 'slync';
beforeEach(() => {
  requestClear();
});

const setup = () => {
  const userEmail = 'user1@example.com';
  const { session: sessionId } =
    requestAdminAuthRegister(userEmail, 'Password1', 'firstName', 'lastName').body;

  const targetEmail = 'user2@example.com';
  const { session: targetSessionId } =
    requestAdminAuthRegister(targetEmail, 'Password2', 'Second', 'User').body;
  const { quizId } = requestAdminQuizCreate('My Quiz', 'Description', sessionId).body;

  return {
    sessionId,
    userEmail,
    targetSessionId,
    targetEmail,
    quizId,
  };
};

describe('adminQuizTransfer http', () => {
  test('returns an error for invalid session', () => {
    const { quizId, targetEmail } = setup();
    const result = requestAdminQuizTransferV2(quizId, targetEmail, 'invalid-session');
    expect(result.statusCode).toBe(401);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when quiz does not exist', () => {
    const { quizId, targetEmail, sessionId } = setup();
    const invalidQuizId = quizId + 1;
    const result = requestAdminQuizTransferV2(invalidQuizId, targetEmail, sessionId);
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when the user does not own the quiz', () => {
    const { quizId, userEmail, targetSessionId } = setup();
    const result = requestAdminQuizTransferV2(quizId, userEmail, targetSessionId);
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when the target user does not exist', () => {
    const { quizId, sessionId } = setup();
    const result = requestAdminQuizTransferV2(quizId, 'nonexistent@email.com', sessionId);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an eror when transferring quiz to yourself', () => {
    const { quizId, userEmail, sessionId } = setup();
    const result = requestAdminQuizTransferV2(quizId, userEmail, sessionId);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when target user has a quiz with the same name', () => {
    const {
      quizId,
      targetEmail,
      sessionId,
      targetSessionId,
    } = setup();

    requestAdminQuizCreate('My Quiz', 'Quiz Description', targetSessionId);
    const result = requestAdminQuizTransferV2(quizId, targetEmail, sessionId);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when there are still active games for the quiz', () => {
    const { quizId, sessionId, targetEmail } = setup();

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
    requestAdminGameStart(quizId, 0, sessionId);

    const result = requestAdminQuizTransferV2(quizId, targetEmail, sessionId);

    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('Tests if quiz has been succesfully transferred', () => {
    const {
      quizId,
      targetEmail,
      sessionId,
      targetSessionId,
    } = setup();

    const beforeTransfer = requestAdminQuizInfoV2(quizId, sessionId).body;
    slync(1000);
    const result = requestAdminQuizTransferV2(quizId, targetEmail, sessionId);
    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({});

    const afterTransfer = requestAdminQuizInfoV2(quizId, targetSessionId).body;

    expect(afterTransfer.timeLastEdited).toBeGreaterThan(beforeTransfer.timeLastEdited);
  });
});
