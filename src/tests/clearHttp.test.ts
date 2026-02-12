import { expect, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminUserDetails,
  requestAdminQuizCreate,
  requestAdminQuizInfoV1,
  requestClear
} from '../wrappers';

describe('Clear HTTP tests', () => {
  const setup = () => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;
    const { quizId } = requestAdminQuizCreate('Quiz 1', 'A test quiz', sessionId).body;
    return { sessionId, quizId };
  };

  test('Check everything is cleared after creating a quiz', () => {
    const { sessionId, quizId } = setup();
    requestClear();
    expect(requestAdminQuizInfoV1(quizId, sessionId).body).toStrictEqual(
      { error: expect.any(String) }
    );
    expect(requestAdminUserDetails(sessionId).body).toStrictEqual({ error: expect.any(String) });
  });

  test('Check new data is not affected by clear', () => {
    const { sessionId, quizId } = setup();
    requestClear();
    expect(requestAdminQuizInfoV1(quizId, sessionId).body).toStrictEqual(
      { error: expect.any(String) }
    );
    expect(requestAdminUserDetails(sessionId).body).toStrictEqual({ error: expect.any(String) });
    requestClear();
    const { body: { session: sessionId2 } } = requestAdminAuthRegister(
      'test2@gmail.com', '123abc!@#', 'Dohn', 'Joe'
    );
    const { body: { quizId: quizId2 } } = requestAdminQuizCreate(
      'Quiz1', 'A test quiz', sessionId2
    );

    expect(requestAdminQuizInfoV1(quizId2, sessionId2).body).toStrictEqual({
      quizId: quizId2,
      name: 'Quiz1',
      timeCreated: expect.any(Number),
      timeLastEdited: expect.any(Number),
      description: 'A test quiz',
      numQuestions: 0,
      questions: [],
      timeLimit: 0
    });
  });

  test('Correct return type', () => {
    expect(requestClear().statusCode).toStrictEqual(200);
    expect(requestClear().body).toStrictEqual({});
  });
});
