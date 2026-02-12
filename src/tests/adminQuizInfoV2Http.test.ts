import { expect, test, beforeEach, describe } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizInfoV2,
  requestClear
} from '../wrappers';

describe('adminQuizInfoV2 HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { body: { session: sessionId1 } } = requestAdminAuthRegister(
      'test1@gmail.com', 'password1', 'John', 'Smith'
    );
    const { body: { session: sessionId2 } } = requestAdminAuthRegister(
      'test2@gmail.com', 'password1', 'Jane', 'Doe'
    );

    const { body: { quizId } } = requestAdminQuizCreate(
      'Quiz test1', 'The first test quiz', sessionId1
    );

    return { sessionId1, sessionId2, quizId };
  };

  test('invalid quizId', () => {
    const { sessionId1, quizId } = setup();
    const response = requestAdminQuizInfoV2(quizId + 1, sessionId1);
    expect(response.statusCode).toBe(403);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('quiz accessed by someone else', () => {
    const { sessionId2, quizId } = setup();
    const response = requestAdminQuizInfoV2(quizId, sessionId2);
    expect(response.statusCode).toBe(403);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid ids return quiz info with thumbnailUrl', () => {
    const timeBefore = Math.floor(Date.now() / 1000);
    const { sessionId1, quizId } = setup();

    const response = requestAdminQuizInfoV2(quizId, sessionId1);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({
      quizId: quizId,
      name: 'Quiz test1',
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: 'The first test quiz',
      numQuestions: 0,
      questions: [],
      timeLimit: 0,
      thumbnailUrl: '' // default if unset
    });

    const timeCreated = response.body.timeCreated;
    expect(timeCreated === timeBefore || timeCreated + 1 === timeBefore).toBe(true);
  });

  test('invalid sessionId', () => {
    const { quizId } = setup();
    const response = requestAdminQuizInfoV2(quizId, 'invalidSessionId');
    expect(response.statusCode).toBe(401);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });
});
