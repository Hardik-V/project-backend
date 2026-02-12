import { expect, beforeEach, test } from '@jest/globals';
import sleepSync from 'slync';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminGameStart,
  requestAdminGameUpdate,
  requestAdminGameStatus,
  requestClear,
} from '../wrappers';

describe('adminGameUpdate', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = (stateSetup?: { actions: string[], waits: boolean }) => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;
    const quizId = requestAdminQuizCreate('quiz 1', 'description', sessionId).body.quizId;

    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 1,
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

    requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    const gameId = requestAdminGameStart(quizId, 0, sessionId).body.gameId;

    if (stateSetup !== undefined) {
      stateSetup.actions.forEach((action) => {
        requestAdminGameUpdate(quizId, gameId, action, sessionId);
      });

      // For QUESTION_CLOSE
      if (stateSetup.waits) sleepSync(1100);
    }

    return { quizId, gameId, sessionId };
  };

  test('invalid session', () => {
    const { quizId, gameId, sessionId } = setup();

    const result = requestAdminGameUpdate(quizId, gameId, 'END', sessionId + 'a');
    expect(result.statusCode).toStrictEqual(401);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('gameId does not exist', () => {
    const { quizId, gameId, sessionId } = setup();

    const result = requestAdminGameUpdate(quizId, gameId + 1, 'END', sessionId);
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('gameId does not match quizId', () => {
    const { gameId, sessionId } = setup();

    const quizId2 = requestAdminQuizCreate('quiz 2', 'description', sessionId).body.quizId;
    const result = requestAdminGameUpdate(quizId2, gameId, 'END', sessionId);
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('action does not exist', () => {
    const { quizId, gameId, sessionId } = setup();

    const result = requestAdminGameUpdate(quizId, gameId, 'non_existent_action', sessionId);
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('quiz does not exist', () => {
    const { quizId, gameId, sessionId } = setup();

    const result = requestAdminGameUpdate(quizId + 1, gameId, 'END', sessionId);
    expect(result.statusCode).toStrictEqual(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('user does not own the quiz', () => {
    const { quizId, gameId } = setup();

    const { session: sessionId2 } =
      requestAdminAuthRegister('test2@gmail.com', '123abc!@#', 'Jane', 'Doe').body;

    const result = requestAdminGameUpdate(quizId, gameId, 'END', sessionId2);
    expect(result.statusCode).toStrictEqual(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test.each([
    { action: 'NEXT_QUESTION' },
    { action: 'SKIP_COUNTDOWN' },
    { action: 'GO_TO_ANSWER' },
    { action: 'GO_TO_FINAL_RESULTS' },
    { action: 'END' },
  ])('action \'$action\' cannot continue from this state', ({ action }) => {
    const { quizId, gameId, sessionId } = setup();

    requestAdminGameUpdate(quizId, gameId, 'END', sessionId);
    const result = requestAdminGameUpdate(quizId, gameId, action, sessionId);
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('\'NEXT_QUESTION\' on last question', () => {
    const stateSetup = {
      actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN', 'GO_TO_ANSWER',
        'NEXT_QUESTION', 'SKIP_COUNTDOWN', 'GO_TO_ANSWER'],
      waits: false
    };
    const { quizId, gameId, sessionId } = setup(stateSetup);

    const result = requestAdminGameUpdate(quizId, gameId, 'NEXT_QUESTION', sessionId);
    expect(result.statusCode).toStrictEqual(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test.each([
    { actions: [], waits: false },
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN'], waits: true },
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN', 'GO_TO_ANSWER'], waits: false },
  ])('action \'NEXT_QUESTION\' is valid', ({ actions, waits }) => {
    const { quizId, gameId, sessionId } = setup({ actions, waits });

    const result = requestAdminGameUpdate(quizId, gameId, 'NEXT_QUESTION', sessionId);
    expect(result.body).toStrictEqual({ });
  });

  test('action \'SKIP_COUNTDOWN\' is valid', () => {
    const { quizId, gameId, sessionId } = setup();
    requestAdminGameUpdate(quizId, gameId, 'NEXT_QUESTION', sessionId);

    const result = requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    expect(result.body).toStrictEqual({ });
  });

  test.each([
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN'], waits: false },
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN'], waits: true },
  ])('action \'GO_TO_ANSWER\' is valid', ({ actions, waits }) => {
    const { quizId, gameId, sessionId } = setup({ actions, waits });

    const result = requestAdminGameUpdate(quizId, gameId, 'GO_TO_ANSWER', sessionId);
    expect(result.body).toStrictEqual({ });
  });

  test.each([
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN', 'GO_TO_ANSWER'], waits: false },
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN'], waits: true },
  ])('action \'GO_TO_FINAL_RESULTS\' is valid', ({ actions, waits }) => {
    const { quizId, gameId, sessionId } = setup({ actions, waits });

    const result = requestAdminGameUpdate(quizId, gameId, 'GO_TO_FINAL_RESULTS', sessionId);
    expect(result.body).toStrictEqual({ });
  });

  test.each([
    { actions: [], waits: false },
    { actions: ['NEXT_QUESTION'], waits: false },
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN'], waits: false },
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN'], waits: true },
    { actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN', 'GO_TO_ANSWER'], waits: false },
    {
      actions: ['NEXT_QUESTION', 'SKIP_COUNTDOWN', 'GO_TO_ANSWER', 'GO_TO_FINAL_RESULTS'],
      waits: false
    },
  ])('action \'END\' is valid', ({ actions, waits }) => {
    const { quizId, gameId, sessionId } = setup({ actions, waits });

    const result = requestAdminGameUpdate(quizId, gameId, 'END', sessionId);
    expect(result.body).toStrictEqual({ });
  });

  test('`atPosition` changes according specs', () => {
    const { quizId, gameId, sessionId } = setup();

    expect(requestAdminGameStatus(quizId, gameId, sessionId).body).toHaveProperty('atQuestion', 0);

    requestAdminGameUpdate(quizId, gameId, 'NEXT_QUESTION', sessionId);
    expect(requestAdminGameStatus(quizId, gameId, sessionId).body).toHaveProperty('atQuestion', 1);

    requestAdminGameUpdate(quizId, gameId, 'SKIP_COUNTDOWN', sessionId);
    requestAdminGameUpdate(quizId, gameId, 'GO_TO_ANSWER', sessionId);
    expect(requestAdminGameStatus(quizId, gameId, sessionId).body).toHaveProperty('atQuestion', 1);

    requestAdminGameUpdate(quizId, gameId, 'NEXT_QUESTION', sessionId);
    expect(requestAdminGameStatus(quizId, gameId, sessionId).body).toHaveProperty('atQuestion', 2);

    requestAdminGameUpdate(quizId, gameId, 'END', sessionId);
    expect(requestAdminGameStatus(quizId, gameId, sessionId).body).toHaveProperty('atQuestion', 0);
  });
});
