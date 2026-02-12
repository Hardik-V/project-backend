import { expect, test, beforeEach } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizDescriptionUpdate,
  requestClear,
  requestAdminQuizInfoV1
} from '../wrappers';
import slync from 'slync';

describe('adminQuizDescriptionUpdate HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { body: { session: sessionId } } = requestAdminAuthRegister(
      'user1@gmail.com', 'Password1', 'David', 'Smith'
    );
    const { body: { quizId } } = requestAdminQuizCreate(
      'quizTitle', 'test description', sessionId
    );
    return { sessionId, quizId };
  };

  test('quizId is not valid', () => {
    const { sessionId, quizId } = setup();
    const response = requestAdminQuizDescriptionUpdate(quizId + 1, 'newDescription', sessionId);
    expect(response.statusCode).toBe(403);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('user does not own the quiz', () => {
    const { quizId } = setup();
    const { body: { session: otherSessionId } } = requestAdminAuthRegister(
      'otherUser@example.com', 'Password1', 'John', 'Doe'
    );
    const response = requestAdminQuizDescriptionUpdate(quizId, 'New Description', otherSessionId);
    expect(response.statusCode).toBe(403);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('description is more than 100 characters', () => {
    const { sessionId, quizId } = setup();
    const longDescription = 'a'.repeat(101);
    const response = requestAdminQuizDescriptionUpdate(quizId, longDescription, sessionId);
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('Allows an empty description', () => {
    const { sessionId, quizId } = setup();
    slync(1000);
    const response = requestAdminQuizDescriptionUpdate(quizId, '', sessionId);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({});
    const responseInfo = requestAdminQuizInfoV1(quizId, sessionId);
    expect(responseInfo.body).toHaveProperty('description', '');
    expect(responseInfo.body.timeCreated).toBeLessThan(responseInfo.body.timeLastEdited);
  });

  test('Updates the description of the quiz', () => {
    const { sessionId, quizId } = setup();
    slync(1000);
    const response = requestAdminQuizDescriptionUpdate(quizId, 'Updated Description', sessionId);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({});
    const responseInfo = requestAdminQuizInfoV1(quizId, sessionId);
    expect(responseInfo.body).toHaveProperty('description', 'Updated Description');
    expect(responseInfo.body.timeCreated).toBeLessThan(responseInfo.body.timeLastEdited);
  });

  test('invalid sessionId', () => {
    const { quizId } = setup();
    const response = requestAdminQuizDescriptionUpdate(
      quizId, 'New Description', 'invalidSessionId'
    );
    expect(response.statusCode).toBe(401);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });
});
