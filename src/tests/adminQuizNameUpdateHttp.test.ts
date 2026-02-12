import { expect, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizNameUpdate,
  requestAdminQuizInfoV1,
  requestClear
} from '../wrappers';
import slync from 'slync';

describe('adminQuizNameUpdate HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { body: { session: sessionId } } = requestAdminAuthRegister(
      'test@gmail.com', 'abc!@#123', 'John', 'Doe'
    );
    const { body: { quizId } } = requestAdminQuizCreate(
      'Test quiz 1', 'A test quiz', sessionId
    );
    return { sessionId, quizId };
  };

  test('Check correct return type', () => {
    const { sessionId, quizId } = setup();
    const response = requestAdminQuizNameUpdate(quizId, 'QuizNameNew', sessionId);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({});
  });

  test('valid inputs', () => {
    const { sessionId, quizId } = setup();
    slync(1000);
    requestAdminQuizNameUpdate(quizId, 'QuizNameNew', sessionId);
    const response = requestAdminQuizInfoV1(quizId, sessionId);
    expect(response.body).toHaveProperty('name', 'QuizNameNew');
    expect(response.body.timeCreated).toBeLessThan(response.body.timeLastEdited);
  });

  test('quizId not valid', () => {
    const { sessionId, quizId } = setup();
    const response = requestAdminQuizNameUpdate(quizId + 1, 'QuizNameNew', sessionId);
    expect(response.statusCode).toBe(403);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('user is not owner', () => {
    const { quizId } = setup();
    const { body: { session: otherSessionId } } = requestAdminAuthRegister(
      'other@gmail.com', 'other123!@#', 'Jane', 'Doe'
    );
    const response = requestAdminQuizNameUpdate(quizId, 'QuizNameNew', otherSessionId);
    expect(response.statusCode).toBe(403);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('quiz name contains invalid characters', () => {
    const { sessionId, quizId } = setup();
    const response = requestAdminQuizNameUpdate(quizId, '!@#$%^&*(', sessionId);
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('quiz name too short', () => {
    const { sessionId, quizId } = setup();
    const response = requestAdminQuizNameUpdate(quizId, 'aa', sessionId);
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('quiz name too long', () => {
    const { sessionId, quizId } = setup();
    const response = requestAdminQuizNameUpdate(
      quizId, 'a'.repeat(50), sessionId
    );
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('quiz name already used by this user', () => {
    const { sessionId } = setup();
    requestAdminQuizCreate('QuizOne', 'First quiz', sessionId);
    const { body: { quizId: quizTwo } } = requestAdminQuizCreate(
      'QuizTwo', 'Second quiz', sessionId
    );
    const response = requestAdminQuizNameUpdate(quizTwo, 'QuizOne', sessionId);
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('test for invalid sessionId', () => {
    const { quizId } = setup();
    const response = requestAdminQuizNameUpdate(
      quizId, 'Quiz name new', 'invalid-sessionId'
    );
    expect(response.statusCode).toBe(401);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });
});
