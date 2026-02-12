import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizTransferV1,
  requestAdminQuizInfoV1, requestClear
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
    const result = requestAdminQuizTransferV1(quizId, targetEmail, 'invalid-session');
    expect(result.statusCode).toBe(401);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when quiz does not exist', () => {
    const { quizId, targetEmail, sessionId } = setup();
    const invalidQuizId = quizId + 1;
    const result = requestAdminQuizTransferV1(invalidQuizId, targetEmail, sessionId);
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when the user does not own the quiz', () => {
    const { quizId, userEmail, targetSessionId } = setup();
    const result = requestAdminQuizTransferV1(quizId, userEmail, targetSessionId);
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when the target user does not exist', () => {
    const { quizId, sessionId } = setup();
    const result = requestAdminQuizTransferV1(quizId, 'nonexistent@email.com', sessionId);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an eror when transferring quiz to yourself', () => {
    const { quizId, userEmail, sessionId } = setup();
    const result = requestAdminQuizTransferV1(quizId, userEmail, sessionId);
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
    const result = requestAdminQuizTransferV1(quizId, targetEmail, sessionId);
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

    const beforeTransfer = requestAdminQuizInfoV1(quizId, sessionId).body;
    slync(1000);
    const result = requestAdminQuizTransferV1(quizId, targetEmail, sessionId);
    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({});

    const afterTransfer = requestAdminQuizInfoV1(quizId, targetSessionId).body;

    expect(afterTransfer.timeLastEdited).toBeGreaterThan(beforeTransfer.timeLastEdited);
  });
});
