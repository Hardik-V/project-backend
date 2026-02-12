import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreateV2,
  requestAdminQuizInfoV2,
  requestClear
} from '../wrappers';
import slync from 'slync';

describe('adminQuizQuestionCreateV2 HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { session: sessionId } =
      requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe').body;
    const { session: sessionId2 } =
      requestAdminAuthRegister('tset@gmail.com', '456abc!@#', 'Joh', 'De').body;
    const quizId = requestAdminQuizCreate('quiz 1', 'description', sessionId).body.quizId;

    return { sessionId, quizId, sessionId2 };
  };

  test('invalid session', () => {
    const { quizId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: 'https://image.png',
      answerOptions: [
        { answer: 'King Charles', correct: true },
        { answer: 'Queen Elizabeth', correct: false }
      ]
    };

    const res = requestAdminQuizQuestionCreateV2(quizId, questionBody, 'invalid-session');
    expect(res.statusCode).toBe(401);
    expect(res.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid quizId and wrong owner', () => {
    const { sessionId, sessionId2, quizId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: 'https://image.png',
      answerOptions: [
        { answer: 'King Charles', correct: true },
        { answer: 'Queen Elizabeth', correct: false }
      ]
    };

    const invalidQuiz = requestAdminQuizQuestionCreateV2(quizId + 1, questionBody, sessionId);
    expect(invalidQuiz.statusCode).toBe(403);
    expect(invalidQuiz.body).toStrictEqual({ error: expect.any(String) });

    const wrongOwner = requestAdminQuizQuestionCreateV2(quizId, questionBody, sessionId2);
    expect(wrongOwner.statusCode).toBe(403);
    expect(wrongOwner.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid thumbnail URLs', () => {
    const { sessionId, quizId } = setup();
    const invalidUrls = ['', 'www.image.com/img.jpg', 'http://site/image.txt'];

    for (const url of invalidUrls) {
      const body = {
        question: 'Who is the Monarch of England?',
        timeLimit: 4,
        points: 5,
        thumbnailUrl: url,
        answerOptions: [
          { answer: 'King Charles', correct: true },
          { answer: 'Queen Elizabeth', correct: false }
        ]
      };

      const res = requestAdminQuizQuestionCreateV2(quizId, body, sessionId);
      expect(res.statusCode).toBe(400);
      expect(res.body).toStrictEqual({ error: expect.any(String) });
    }
  });

  test('valid input with full V2 structure', () => {
    const { sessionId, quizId } = setup();
    slync(1000);

    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: 'https://example.com/image.jpeg',
      answerOptions: [
        { answer: 'King Charles', correct: true },
        { answer: 'Queen Elizabeth', correct: false }
      ]
    };

    const res = requestAdminQuizQuestionCreateV2(quizId, questionBody, sessionId);
    expect(res.statusCode).toBe(200);
    expect(res.body).toStrictEqual({ questionId: expect.any(Number) });

    const quiz = requestAdminQuizInfoV2(quizId, sessionId).body;
    const question = quiz.questions[0];

    expect(quiz.numQuestions).toBe(1);
    expect(quiz.timeLimit).toBe(4);
    expect(question).toMatchObject({
      questionId: expect.any(Number),
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: 'https://example.com/image.jpeg',
    });

    question.answerOptions.forEach(opt => {
      expect(opt.answer).toMatch(/King Charles|Queen Elizabeth/);
      expect(opt.correct).toEqual(opt.answer === 'King Charles');
      expect(opt.colour).toEqual(expect.any(String));
      expect(opt.answerId).toEqual(expect.any(Number));
    });

    expect(quiz.timeCreated).toBeLessThan(quiz.timeLastEdited);
  });
});
