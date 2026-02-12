import { expect, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizInfoV1,
  requestClear
} from '../wrappers';

describe('adminQuizCreate', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;

    return { sessionId };
  };

  test('Create valid quizzes', () => {
    const { sessionId } = setup();
    const { session: sessionId2 } =
      requestAdminAuthRegister('test2@gmail.com', '123abc!@#', 'Dohn', 'Joe').body;
    const q1 = requestAdminQuizCreate('Quiz 1', 'A test Quiz', sessionId);
    const q2 = requestAdminQuizCreate('Quiz 2', '', sessionId);
    const q3 = requestAdminQuizCreate('Quiz 1', 'A test Quiz', sessionId2);

    expect(q1.statusCode).toBe(200);
    expect(q2.statusCode).toBe(200);
    expect(q3.statusCode).toBe(200);
    expect(requestAdminQuizInfoV1(q1.body.quizId, sessionId).body).toStrictEqual({
      quizId: q1.body.quizId,
      name: 'Quiz 1',
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: 'A test Quiz',
      numQuestions: 0,
      questions: [],
      timeLimit: 0
    });
    expect(requestAdminQuizInfoV1(q2.body.quizId, sessionId).body).toStrictEqual({
      quizId: q2.body.quizId,
      name: 'Quiz 2',
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: '',
      numQuestions: 0,
      questions: [],
      timeLimit: 0
    });
    expect(requestAdminQuizInfoV1(q3.body.quizId, sessionId2).body).toStrictEqual({
      quizId: q3.body.quizId,
      name: 'Quiz 1',
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: 'A test Quiz',
      numQuestions: 0,
      questions: [],
      timeLimit: 0
    });
  });

  test('Correct return type', () => {
    const { sessionId } = setup();
    const res = requestAdminQuizCreate('Quiz 1', 'A test quiz', sessionId);
    expect(res.body)
      .toStrictEqual({ quizId: expect.any(Number) });
    expect(res.statusCode)
      .toStrictEqual(200);
  });

  test('Invalid sessionId', () => {
    expect(requestAdminQuizCreate('Quiz 1', 'A test Quiz', '').statusCode)
      .toStrictEqual(401);
    expect(requestAdminQuizCreate('Quiz 1', 'A test Quiz', '').body)
      .toStrictEqual({ error: expect.any(String) });
  });

  test('Invalid characters in quiz name', () => {
    const { sessionId } = setup();
    expect(requestAdminQuizCreate('Quiz,{}1', 'A test Quiz', sessionId).body)
      .toStrictEqual({ error: expect.any(String) });
    expect(requestAdminQuizCreate('Quiz,{}1', 'A test Quiz', sessionId).statusCode)
      .toStrictEqual(400);
  });

  test('Invalid quiz name length', () => {
    const { sessionId } = setup();
    expect(requestAdminQuizCreate('Q1', 'A test Quiz', sessionId).body)
      .toStrictEqual({ error: expect.any(String) });
    expect(requestAdminQuizCreate('A'.repeat(31), 'A test Quiz', sessionId).body)
      .toStrictEqual({ error: expect.any(String) });
    expect(requestAdminQuizCreate('Q1', 'A test Quiz', sessionId).statusCode)
      .toStrictEqual(400);
    expect(requestAdminQuizCreate('A'.repeat(31), 'A test Quiz', sessionId).statusCode)
      .toStrictEqual(400);
  });

  test('Create quizzes with same name and userId', () => {
    const { sessionId } = setup();
    requestAdminQuizCreate('Quiz 1', 'A test Quiz', sessionId);
    expect(requestAdminQuizCreate('Quiz 1', 'A test Quiz2', sessionId).body)
      .toStrictEqual({ error: expect.any(String) });
    expect(requestAdminQuizCreate('Quiz 1', 'A test Quiz2', sessionId).statusCode)
      .toStrictEqual(400);
  });

  test('Invalid description length', () => {
    const { sessionId } = setup();
    expect(requestAdminQuizCreate('Quiz 1', 'A'.repeat(101), sessionId).body)
      .toStrictEqual({ error: expect.any(String) });
    expect(requestAdminQuizCreate('Quiz 1', 'A'.repeat(101), sessionId).statusCode)
      .toStrictEqual(400);
  });
});
