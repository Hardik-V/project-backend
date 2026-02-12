import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminQuizInfoV1,
  requestClear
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

    return { sessionId, quizId, sessionId2 };
  };

  test('invalid session', () => {
    const { quizId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      thumbnailUrl: '',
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

    const invalidSession = requestAdminQuizQuestionCreate(quizId, questionBody, 'invalid-session');
    expect(invalidSession.statusCode).toBe(401);
    expect(invalidSession.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid quizId', () => {
    const { sessionId, quizId, sessionId2 } = setup();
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

    const invalidQuizId = requestAdminQuizQuestionCreate(quizId + 1, questionBody, sessionId);
    expect(invalidQuizId.statusCode).toBe(403);
    expect(invalidQuizId.body).toStrictEqual({ error: expect.any(String) });

    const wrongQuizOwner = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId2);
    expect(wrongQuizOwner.statusCode).toBe(403);
    expect(wrongQuizOwner.body).toStrictEqual({ error: expect.any(String) });
  });

  test('incorrect question length', () => {
    const { sessionId, quizId } = setup();
    const questionBody1 = {
      question: 'W',
      timeLimit: 4,
      thumbnailUrl: '',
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

    const questionBody2 = {
      question: `${'A'.repeat(51)}`,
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

    const questionShort = requestAdminQuizQuestionCreate(quizId, questionBody1, sessionId);
    expect(questionShort.statusCode).toBe(400);
    expect(questionShort.body).toStrictEqual({ error: expect.any(String) });

    const questionLong = requestAdminQuizQuestionCreate(quizId, questionBody2, sessionId);
    expect(questionLong.statusCode).toBe(400);
    expect(questionLong.body).toStrictEqual({ error: expect.any(String) });
  });

  test('question has incorrect number of answer options', () => {
    const { sessionId, quizId } = setup();
    const questionBody1 = {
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
          answer: 'Queen',
          correct: false
        },
        {
          answer: 'Elizabeth',
          correct: false
        },
        {
          answer: 'Q Elizabeth',
          correct: false
        },
        {
          answer: 'QueenElizabeth',
          correct: false
        },
        {
          answer: 'Queen Elizabeth',
          correct: false
        },
        {
          answer: 'King George',
          correct: false
        }
      ]
    };
    const questionBody2 = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: '',
      answerOptions: [
        {
          answer: 'King Charles',
          correct: true
        }
      ]
    };

    const answerTooMany = requestAdminQuizQuestionCreate(quizId, questionBody1, sessionId);
    expect(answerTooMany.statusCode).toBe(400);
    expect(answerTooMany.body).toStrictEqual({ error: expect.any(String) });

    const answerTooLittle = requestAdminQuizQuestionCreate(quizId, questionBody2, sessionId);
    expect(answerTooLittle.statusCode).toBe(400);
    expect(answerTooLittle.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid time limit', () => {
    const { sessionId, quizId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: -1,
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

    const invalidTimeLimit = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    expect(invalidTimeLimit.statusCode).toBe(400);
    expect(invalidTimeLimit.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid points', () => {
    const { sessionId, quizId } = setup();
    const questionBody1 = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 0,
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
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 11,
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

    const smallPoint = requestAdminQuizQuestionCreate(quizId, questionBody1, sessionId);
    expect(smallPoint.statusCode).toBe(400);
    expect(smallPoint.body).toStrictEqual({ error: expect.any(String) });

    const largePoint = requestAdminQuizQuestionCreate(quizId, questionBody2, sessionId);
    expect(largePoint.statusCode).toBe(400);
    expect(largePoint.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid answer length', () => {
    const { sessionId, quizId } = setup();
    const questionBody1 = {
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
          answer: 'Q',
          correct: false
        }
      ]
    };
    const questionBody2 = {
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
          answer: `${'A'.repeat(31)}`,
          correct: false
        }
      ]
    };

    const answerShort = requestAdminQuizQuestionCreate(quizId, questionBody1, sessionId);
    expect(answerShort.statusCode).toBe(400);
    expect(answerShort.body).toStrictEqual({ error: expect.any(String) });

    const answerLong = requestAdminQuizQuestionCreate(quizId, questionBody2, sessionId);
    expect(answerLong.statusCode).toBe(400);
    expect(answerLong.body).toStrictEqual({ error: expect.any(String) });
  });

  test('question without correct answer', () => {
    const { sessionId, quizId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: '',
      answerOptions: [
        {
          answer: 'King Charles',
          correct: false
        },
        {
          answer: 'Queen Elizabeth',
          correct: false
        }
      ]
    };

    const noCorrectAnswer = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    expect(noCorrectAnswer.statusCode).toBe(400);
    expect(noCorrectAnswer.body).toStrictEqual({ error: expect.any(String) });
  });

  test('question time limit too long', () => {
    const { sessionId, quizId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 181,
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

    const sumTimeLimitTooLong = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    expect(sumTimeLimitTooLong.statusCode).toBe(400);
    expect(sumTimeLimitTooLong.body).toStrictEqual({ error: expect.any(String) });
  });

  test('answer duplicated', () => {
    const { sessionId, quizId } = setup();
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
          answer: 'King Charles',
          correct: true
        }
      ]
    };

    const duplicatedAnswer = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);
    expect(duplicatedAnswer.statusCode).toBe(400);
    expect(duplicatedAnswer.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid input', () => {
    const { sessionId, quizId } = setup();
    slync(1000);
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

    const validInput = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId);

    expect(validInput.statusCode).toBe(200);
    expect(validInput.body).toStrictEqual({ questionId: expect.any(Number) });
    const result = requestAdminQuizInfoV1(quizId, sessionId).body;
    expect(result).toHaveProperty('numQuestions', 1);
    expect(result).toHaveProperty('timeLimit', 4);
    expect(result).toHaveProperty('questions',
      [{
        questionId: expect.any(Number),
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
    const colourList = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];
    const answer = result.questions[0].answerOptions;
    for (let i = 0; i < answer.length; i++) {
      expect(colourList).toContain(answer[i].colour);
    }
    expect(result.timeCreated).toBeLessThan(result.timeLastEdited);
  });
});
