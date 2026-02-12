import { expect, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizList,
  requestAdminQuizCreate,
  requestAdminQuizRemoveV2,
  requestAdminQuizQuestionCreate,
  requestAdminGameStart,
  requestClear
} from '../wrappers';

describe('adminQuizRemove HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { body: { session: sessionId1 } } = requestAdminAuthRegister(
      'foo@gmail.com', '123abc!@#', 'John', 'Doe'
    );
    const { body: { session: sessionId2 } } = requestAdminAuthRegister(
      'bar@gmail.com', '123abc!@#', 'Jane', 'Doe'
    );

    const { body: { quizId: quiz1 } } = requestAdminQuizCreate(
      'Quiz test', 'Test A', sessionId1
    );
    const { body: { quizId: quiz2 } } = requestAdminQuizCreate(
      'Quiz test', 'Test B', sessionId2
    );

    return { sessionId1, sessionId2, quiz1, quiz2 };
  };

  test('Invalid quizId should not remove any quiz', () => {
    const { quiz1, quiz2, sessionId1 } = setup();
    const { body: quizListBefore } = requestAdminQuizList(sessionId1);
    const result = requestAdminQuizRemoveV2(Math.max(quiz1, quiz2) + 1, sessionId1);
    const { body: quizListAfter } = requestAdminQuizList(sessionId1);
    expect(result.statusCode).toStrictEqual(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
    expect(quizListAfter).toStrictEqual(quizListBefore);
  });

  test('Removing another user’s quiz should fail', () => {
    const { sessionId1, sessionId2, quiz1 } = setup();
    const { body: quizListBefore } = requestAdminQuizList(sessionId1);
    const result = requestAdminQuizRemoveV2(quiz1, sessionId2);
    const { body: quizListAfter } = requestAdminQuizList(sessionId1);
    expect(result.statusCode).toStrictEqual(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
    expect(quizListAfter).toStrictEqual(quizListBefore);
  });

  test('Valid quiz removal should work', () => {
    const { sessionId1, quiz1 } = setup();
    const result = requestAdminQuizRemoveV2(quiz1, sessionId1);
    const { body: quizListAfter } = requestAdminQuizList(sessionId1);
    expect(result.statusCode).toStrictEqual(200);
    expect(result.body).toStrictEqual({});
    expect(quizListAfter).toStrictEqual({ quizzes: [] });
  });

  test('Removing multiple quizzes works independently', () => {
    const { sessionId1, sessionId2, quiz1, quiz2 } = setup();
    requestAdminQuizRemoveV2(quiz1, sessionId1);
    const { body: quizList1 } = requestAdminQuizList(sessionId1);
    expect(quizList1).toStrictEqual({ quizzes: [] });

    const { body: quizList2Before } = requestAdminQuizList(sessionId2);
    requestAdminQuizRemoveV2(quiz2, sessionId2);
    const { body: quizList2After } = requestAdminQuizList(sessionId2);
    expect(quizList2After).not.toStrictEqual(quizList2Before);
    expect(quizList2After).toStrictEqual({ quizzes: [] });
  });

  test('Invalid sessionId should fail to remove quiz', () => {
    const { quiz1 } = setup();
    const result = requestAdminQuizRemoveV2(quiz1, '');
    expect(result.statusCode).toStrictEqual(401);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an erorr when there are still active games for the quiz', () => {
    const { sessionId1, quiz1 } = setup();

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
    requestAdminQuizQuestionCreate(quiz1, questionBody, sessionId1);
    requestAdminGameStart(quiz1, 0, sessionId1);

    const result = requestAdminQuizRemoveV2(quiz1, sessionId1);

    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });
});
