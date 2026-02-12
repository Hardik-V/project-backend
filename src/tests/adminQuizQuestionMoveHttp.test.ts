import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminQuizInfoV1,
  requestClear,
  requestAdminQuizQuestionMove
} from '../wrappers';
import slync from 'slync';

describe('adminQuizQuestionCreate', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;
    const { session: sessionId2 } =
      requestAdminAuthRegister('tset@gmail.com', '456abc!@#', 'Joh', 'De').body;
    const quizId = requestAdminQuizCreate('quiz 1', 'description', sessionId).body.quizId;

    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: '',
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

    const questionBody2 = {
      question: 'Which country has the most population?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: '',
      answerOptions: [
        {
          answer: 'India',
          correct: true
        },
        {
          answer: 'China',
          correct: false
        }
      ]
    };

    const { questionId } = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId).body;

    const { questionId: questionId2 } =
      requestAdminQuizQuestionCreate(quizId, questionBody2, sessionId).body;

    return { sessionId, quizId, questionId, questionId2, sessionId2 };
  };

  test('invalid session', () => {
    const { quizId, questionId, sessionId } = setup();
    const invalidSession = requestAdminQuizQuestionMove(quizId, questionId, 1, sessionId + 'a');
    expect(invalidSession.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidSession.statusCode).toBe(401);
  });

  test('invalid quizId', () => {
    const { quizId, sessionId, questionId, sessionId2 } = setup();
    const invalidQuizId = requestAdminQuizQuestionMove(quizId + 1, questionId, 1, sessionId);
    expect(invalidQuizId.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidQuizId.statusCode).toBe(403);
    const wrongQuizOwner = requestAdminQuizQuestionMove(quizId, questionId, 1, sessionId2);
    expect(wrongQuizOwner.body).toStrictEqual({ error: expect.any(String) });
    expect(wrongQuizOwner.statusCode).toBe(403);
  });

  test('invalid questionId', () => {
    const { quizId, sessionId, questionId, questionId2 } = setup();
    const invalidQuestionId =
      requestAdminQuizQuestionMove(quizId, Math.max(questionId, questionId2) + 1, 0, sessionId);
    expect(invalidQuestionId.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidQuestionId.statusCode).toBe(400);
  });

  test('invalid new position', () => {
    const { quizId, sessionId, questionId } = setup();
    const samePosition = requestAdminQuizQuestionMove(quizId, questionId, 0, sessionId);
    expect(samePosition.body).toStrictEqual({ error: expect.any(String) });
    expect(samePosition.statusCode).toBe(400);
    const invalidPosition1 = requestAdminQuizQuestionMove(quizId, questionId, -1, sessionId);
    expect(invalidPosition1.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidPosition1.statusCode).toBe(400);
    const invalidPosition2 = requestAdminQuizQuestionMove(quizId, questionId, 2, sessionId);
    expect(invalidPosition2.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidPosition2.statusCode).toBe(400);
  });

  test('valid input', () => {
    const { quizId, sessionId, questionId, questionId2 } = setup();
    slync(1000);
    const validInput = requestAdminQuizQuestionMove(quizId, questionId, 1, sessionId);
    expect(validInput.body).toStrictEqual({ });
    expect(validInput.statusCode).toBe(200);
    const result = requestAdminQuizInfoV1(quizId, sessionId).body;

    expect(result).toHaveProperty('numQuestions', 2);
    expect(result).toHaveProperty('timeLimit', 8);
    expect(result).toHaveProperty('questions',
      [{
        questionId: questionId2,
        question: 'Which country has the most population?',
        timeLimit: 4,
        points: 5,
        thumbnailUrl: '',
        answerOptions: [
          {
            answer: 'India',
            correct: true,
            answerId: expect.any(Number),
            colour: expect.any(String),
          },
          {
            answer: 'China',
            correct: false,
            answerId: expect.any(Number),
            colour: expect.any(String),
          }
        ]
      }, {
        questionId: questionId,
        question: 'Who is the Monarch of England?',
        timeLimit: 4,
        points: 5,
        thumbnailUrl: '',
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
      }]
    );
    expect(result.timeCreated).toBeLessThan(result.timeLastEdited);
  });
});
