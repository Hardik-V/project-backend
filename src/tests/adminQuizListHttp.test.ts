import { expect, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizList,
  requestClear
} from '../wrappers';

describe('adminQuizList HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { body: { session: sessionId } } = requestAdminAuthRegister(
      'test@gmail.com',
      '123abc!@#',
      'John',
      'Doe'
    );
    const { body: { quizId: quizId1 } } = requestAdminQuizCreate(
      'Quiz test1',
      'A test quiz',
      sessionId
    );
    const { body: { quizId: quizId2 } } = requestAdminQuizCreate(
      'Quiz test2',
      'A test quiz',
      sessionId
    );
    const { body: { quizId: quizId3 } } = requestAdminQuizCreate(
      'Quiz test3',
      'A test quiz',
      sessionId
    );
    return { sessionId, quizId1, quizId2, quizId3 };
  };

  test('List multiple created quizzes owned by one user', () => {
    const { sessionId, quizId1, quizId2, quizId3 } = setup();
    const response = requestAdminQuizList(sessionId);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({
      quizzes: [
        { quizId: quizId1, name: 'Quiz test1' },
        { quizId: quizId2, name: 'Quiz test2' },
        { quizId: quizId3, name: 'Quiz test3' }
      ]
    });
  });

  test('List quizzes owned by multiple users', () => {
    const { sessionId, quizId1, quizId2, quizId3 } = setup();
    const { body: { session: sessionId2 } } = requestAdminAuthRegister(
      'test2@gmail.com',
      '123abc!@#',
      'Dohn',
      'Joe'
    );
    const { body: { quizId: quizId4 } } = requestAdminQuizCreate(
      'Quiz test4',
      'A test quiz',
      sessionId2
    );
    const { body: { quizId: quizId5 } } = requestAdminQuizCreate(
      'Quiz test5',
      'A test quiz',
      sessionId2
    );
    const { body: { quizId: quizId6 } } = requestAdminQuizCreate(
      'Quiz test6',
      'A test quiz',
      sessionId2
    );

    const response1 = requestAdminQuizList(sessionId);
    const response2 = requestAdminQuizList(sessionId2);

    expect(response1.statusCode).toBe(200);
    expect(response1.body).toStrictEqual({
      quizzes: [
        { quizId: quizId1, name: 'Quiz test1' },
        { quizId: quizId2, name: 'Quiz test2' },
        { quizId: quizId3, name: 'Quiz test3' }
      ]
    });
    expect(response2.statusCode).toBe(200);
    expect(response2.body).toStrictEqual({
      quizzes: [
        { quizId: quizId4, name: 'Quiz test4' },
        { quizId: quizId5, name: 'Quiz test5' },
        { quizId: quizId6, name: 'Quiz test6' }
      ]
    });
  });

  test('List empty quizzes', () => {
    const { body: { session: sessionId } } = requestAdminAuthRegister(
      'test@gmail.com',
      '123abc!@#',
      'John',
      'Doe'
    );
    const response = requestAdminQuizList(sessionId);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({ quizzes: [] });
  });

  test('returns an error when sessionId is invalid', () => {
    const response = requestAdminQuizList('invalidSessionId');
    expect(response.statusCode).toBe(401);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });
});
