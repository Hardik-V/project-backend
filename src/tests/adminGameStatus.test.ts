import { expect, beforeEach, test, describe } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminGameStart,
  requestAdminQuizQuestionCreate,
  requestClear,
  requestAdminGameStatus
} from '../wrappers';

describe('adminGameStatus http', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const userEmail = 'user1@example.com';
    const { session: sessionId } =
            requestAdminAuthRegister(userEmail, 'Password1', 'firstName', 'lastName').body;

    const { quizId: quizId1 } =
      requestAdminQuizCreate('Test QuizA', 'A quiz for testing', sessionId).body;
    const { quizId: quizId2 } =
      requestAdminQuizCreate('Test QuizB', 'A quiz for testing', sessionId).body;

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
    const questionId = requestAdminQuizQuestionCreate(
      quizId1,
      questionBody,
      sessionId).body.questionId;

    const { gameId } = requestAdminGameStart(quizId1, 0, sessionId).body;
    return {
      sessionId,
      userEmail,
      quizId1,
      quizId2,
      gameId,
      questionId
    };
  };

  test('returns error for invalid session', () => {
    const { quizId1, gameId } = setup();
    const result = requestAdminGameStatus(quizId1, gameId, '');
    expect(result.statusCode).toBe(401);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns error if user is not the owner', () => {
    const { quizId1, gameId } = setup();
    const session2 = requestAdminAuthRegister(
      'test@gmail.com',
      'Password2',
      'Dohn',
      'Joe').body.session;
    const result = requestAdminGameStatus(quizId1, gameId, session2);
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns error if gameId does not refer to a game', () => {
    const { quizId1, sessionId, gameId } = setup();
    const result = requestAdminGameStatus(quizId1, gameId + 1, sessionId);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns error if quizId does not refer to a valid quiz', () => {
    const { quizId1, quizId2, sessionId, gameId } = setup();
    const result = requestAdminGameStatus(Math.max(quizId1, quizId2) + 1, gameId, sessionId);
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns error if gameId does not refer to a valid game within the quiz', () => {
    const { quizId2, sessionId, gameId } = setup();
    const result = requestAdminGameStatus(quizId2, gameId, sessionId);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid game return', () => {
    const { quizId1, gameId, sessionId, questionId } = setup();
    const result = requestAdminGameStatus(quizId1, gameId, sessionId);
    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({
      state: 'LOBBY',
      atQuestion: 0,
      players: [],
      metadata: {
        quizId: quizId1,
        name: 'Test QuizA',
        timeCreated: expect.any(Number),
        timeLastEdited: expect.any(Number),
        description: 'A quiz for testing',
        numQuestions: 1,
        questions: [{
          questionId: questionId,
          question: 'Who is the Monarch of England?',
          timeLimit: 4,
          thumbnailUrl: '',
          points: 5,
          answerOptions: [
            {
              answer: 'King Charles',
              correct: true,
              answerId: expect.any(Number),
              colour: expect.any(String),
            },
            {
              answer: 'Queen Elizabeth',
              correct: false,
              answerId: expect.any(Number),
              colour: expect.any(String),
            }
          ]
        }],
        timeLimit: 4,
      }
    });
  });
});
