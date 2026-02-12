import { expect, test } from '@jest/globals';
import {
  requestAdminAuthRegister, requestAdminQuizCreate, requestAdminQuizQuestionSuggestion, requestClear
} from '../wrappers';

describe('adminQuizQuestionSuggestion', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const sessionId1: string = requestAdminAuthRegister('foo@gmail.com', '123abc!@#', 'John', 'Doe')
      .body.session;

    const sessionId2: string = requestAdminAuthRegister('bar@gmail.com', '123abc!@#', 'Jane', 'Doe')
      .body.session;

    const quizId: number = requestAdminQuizCreate('Quiz', 'test', sessionId1)
      .body.quizId;

    return { sessionId1, sessionId2, quizId };
  };

  test('tests for behaviour on empty session', () => {
    const { quizId } = setup();

    const res = requestAdminQuizQuestionSuggestion(quizId, '');
    expect(res.statusCode).toStrictEqual(401);
    expect(res.body).toStrictEqual({ error: expect.any(String) });
  });

  test('tests for behaviour on invalid session', () => {
    const { sessionId1, quizId } = setup();

    const res = requestAdminQuizQuestionSuggestion(quizId, sessionId1 + 'a');
    expect(res.statusCode).toStrictEqual(401);
    expect(res.body).toStrictEqual({ error: expect.any(String) });
  });

  test('tests for behaviour on invalid owner', () => {
    const { sessionId2, quizId } = setup();

    const res = requestAdminQuizQuestionSuggestion(quizId, sessionId2);
    expect(res.statusCode).toStrictEqual(403);
    expect(res.body).toStrictEqual({ error: expect.any(String) });
  });

  test('tests for behaviour on invalid quiz', () => {
    const { sessionId1, quizId } = setup();

    const res = requestAdminQuizQuestionSuggestion(quizId + 1, sessionId1);
    expect(res.statusCode).toStrictEqual(403);
    expect(res.body).toStrictEqual({ error: expect.any(String) });
  });

  test.skip('tests for behaviour on valid parameters', () => {
    const { sessionId1, quizId } = setup();

    const res = requestAdminQuizQuestionSuggestion(quizId, sessionId1);
    expect(res.statusCode).toStrictEqual(200);
    expect(res.body).toStrictEqual({ question: expect.any(String) });
  });
});
