import { expect, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizThumbnail,
  requestAdminQuizInfoV2,
  requestClear
} from '../wrappers';
import slync from 'slync';
const url = 'http://google.com/some/image/path.jpg';

describe('adminQuizThumbnail HTTP tests', () => {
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
    const response = requestAdminQuizThumbnail(quizId, url, sessionId);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({});
  });

  test('valid inputs', () => {
    const { sessionId, quizId } = setup();
    slync(1000);
    requestAdminQuizThumbnail(quizId, url, sessionId);
    const response = requestAdminQuizInfoV2(quizId, sessionId);

    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty('thumbnailUrl', url);
    expect(response.body.timeCreated).toBeLessThan(response.body.timeLastEdited);
  });

  test('quizId not valid', () => {
    const { sessionId, quizId } = setup();
    const response = requestAdminQuizThumbnail(quizId + 1, url, sessionId);
    expect(response.statusCode).toBe(403);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('user is not owner', () => {
    const { quizId } = setup();
    const { body: { session: otherSessionId } } = requestAdminAuthRegister(
      'other@gmail.com', 'other123!@#', 'Jane', 'Doe'
    );
    const response = requestAdminQuizThumbnail(quizId, url, otherSessionId);
    expect(response.statusCode).toBe(403);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid url format', () => {
    const { sessionId, quizId } = setup();
    const response1 = requestAdminQuizThumbnail(quizId, 'google.com/image/path.jpg', sessionId);
    expect(response1.statusCode).toBe(400);
    expect(response1.body).toStrictEqual({ error: expect.any(String) });
    const response2 = requestAdminQuizThumbnail(quizId, 'http://google.com/image', sessionId);
    expect(response2.statusCode).toBe(400);
    expect(response2.body).toStrictEqual({ error: expect.any(String) });
  });

  test('test for invalid sessionId', () => {
    const { quizId } = setup();
    const response = requestAdminQuizThumbnail(
      quizId, 'Quiz name new', 'invalid-sessionId'
    );
    expect(response.statusCode).toBe(401);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });
});
