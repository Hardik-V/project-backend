import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestAdminQuizInfoV1,
  requestClear,
  requestAdminQuizQuestionUpdateV2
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
      thumbnailUrl: '',
      timeLimit: 4,
      points: 5,
      answerOptions: [
        {
          answer: 'King Charles',
          correct: true
        },
        {
          answer: 'King George',
          correct: false
        }
      ]
    };
    const { questionId } = requestAdminQuizQuestionCreate(quizId, questionBody, sessionId).body;
    return { sessionId, quizId, questionId, sessionId2 };
  };

  test('invalid session', () => {
    const { sessionId, quizId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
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
    const invalidSession =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId + 'a');
    expect(invalidSession.statusCode).toBe(401);
    expect(invalidSession.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid quizId', () => {
    const { quizId, sessionId, questionId, sessionId2 } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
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
    const invalidQuizId =
      requestAdminQuizQuestionUpdateV2(quizId + 1, questionId, questionBody, sessionId);
    expect(invalidQuizId.statusCode).toBe(403);
    expect(invalidQuizId.body).toStrictEqual({ error: expect.any(String) });

    const wrongQuizOwner =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId2);
    expect(wrongQuizOwner.statusCode).toBe(403);
    expect(wrongQuizOwner.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid questionId', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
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
    const invalidQuestionId =
      requestAdminQuizQuestionUpdateV2(quizId, questionId + 1, questionBody, sessionId);
    expect(invalidQuestionId.statusCode).toBe(400);
    expect(invalidQuestionId.body).toStrictEqual({ error: expect.any(String) });
  });

  test('question length wrong', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody1 = {
      question: 'W',
      thumbnailUrl: '',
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
    const questionShort =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody1, sessionId);
    const questionBody2 = {
      question: `${'A'.repeat(51)}`,
      thumbnailUrl: '',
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
    const questionLong =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody2, sessionId);
    expect(questionShort.body).toStrictEqual({ error: expect.any(String) });
    expect(questionShort.statusCode).toBe(400);
    expect(questionLong.body).toStrictEqual({ error: expect.any(String) });
    expect(questionLong.statusCode).toBe(400);
  });

  test('question has incorrect number of answer options', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody1 = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
      timeLimit: 4,
      points: 5,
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
      thumbnailUrl: '',
      timeLimit: 4,
      points: 5,
      answerOptions: [
        {
          answer: 'King Charles',
          correct: true
        }
      ]
    };
    const answerTooMany =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody1, sessionId);
    const answerTooLittle =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody2, sessionId);
    expect(answerTooMany.body).toStrictEqual({ error: expect.any(String) });
    expect(answerTooMany.statusCode).toBe(400);
    expect(answerTooLittle.body).toStrictEqual({ error: expect.any(String) });
    expect(answerTooLittle.statusCode).toBe(400);
  });

  test('invalid time limit', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
      timeLimit: -1,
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
    const invalidTimeLimit =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId);
    expect(invalidTimeLimit.body).toStrictEqual({ error: expect.any(String) });
    expect(invalidTimeLimit.statusCode).toBe(400);
  });

  test('invalid points', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody1 = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
      timeLimit: 4,
      points: 0,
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
      thumbnailUrl: '',
      timeLimit: 4,
      points: 11,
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
    const smallPoint = requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody1,
      sessionId);
    const largePoint = requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody2,
      sessionId);
    expect(smallPoint.body).toStrictEqual({ error: expect.any(String) });
    expect(smallPoint.statusCode).toBe(400);
    expect(largePoint.body).toStrictEqual({ error: expect.any(String) });
    expect(largePoint.statusCode).toBe(400);
  });

  test('invalid answer length', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody1 = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
      timeLimit: 4,
      points: 5,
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
      thumbnailUrl: '',
      timeLimit: 4,
      points: 5,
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
    const answerShort =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody1, sessionId);
    const answerLong = requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody2,
      sessionId);
    expect(answerShort.body).toStrictEqual({ error: expect.any(String) });
    expect(answerShort.statusCode).toBe(400);
    expect(answerLong.body).toStrictEqual({ error: expect.any(String) });
    expect(answerLong.statusCode).toBe(400);
  });

  test('question without correct answer', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
      timeLimit: 4,
      points: 5,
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
    const noCorrectAnswer =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId);
    expect(noCorrectAnswer.body).toStrictEqual({ error: expect.any(String) });
    expect(noCorrectAnswer.statusCode).toBe(400);
  });

  test('question time limit too long', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      thumbnailUrl: '',
      timeLimit: 160,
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
    const sumTimeLimitTooLong =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId);
    expect(sumTimeLimitTooLong.body).toStrictEqual({ error: expect.any(String) });
    expect(sumTimeLimitTooLong.statusCode).toBe(400);
  });

  test('answer duplicated', () => {
    const { quizId, sessionId, questionId } = setup();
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
          answer: 'King Charles',
          correct: true
        }
      ]
    };
    const duplicatedAnswer =
      requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId);
    expect(duplicatedAnswer.body).toStrictEqual({ error: expect.any(String) });
    expect(duplicatedAnswer.statusCode).toBe(400);
  });

  test('invalid thumbnail url without http', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: 'ftp://example.com/image.jpg',
      answerOptions: [
        { answer: 'King Charles', correct: true },
        { answer: 'Queen Elizabeth', correct: false }
      ]
    };
    const res = requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId);
    expect(res.statusCode).toBe(400);
    expect(res.body).toStrictEqual({ error: expect.any(String) });
  });

  test('invalid thumbnail url without correct extension', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: 'https://example.com/image.txt',
      answerOptions: [
        { answer: 'King Charles', correct: true },
        { answer: 'Queen Elizabeth', correct: false }
      ]
    };
    const res = requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId);
    expect(res.statusCode).toBe(400);
    expect(res.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid thumbnail url with http and correct extension', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: 'http://example.com/image.jpeg',
      answerOptions: [
        { answer: 'King Charles', correct: true },
        { answer: 'Queen Elizabeth', correct: false }
      ]
    };
    const res = requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId);
    expect(res.statusCode).toBe(200);
    expect(res.body).toStrictEqual({});
  });

  test('valid thumbnail url with https and extension in uppercase', () => {
    const { quizId, sessionId, questionId } = setup();
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 4,
      points: 5,
      thumbnailUrl: 'https://example.com/image.PNG',
      answerOptions: [
        { answer: 'King Charles', correct: true },
        { answer: 'Queen Elizabeth', correct: false }
      ]
    };
    const res = requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody, sessionId);
    expect(res.statusCode).toBe(200);
    expect(res.body).toStrictEqual({});
  });

  test('valid input', () => {
    const { quizId, sessionId, questionId } = setup();
    slync(1000);
    const questionBody = {
      question: 'Who is the Monarch of England?',
      timeLimit: 5,
      points: 5,
      thumbnailUrl: 'https://example.com/thumbnail.jpg',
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
    const validInput = requestAdminQuizQuestionUpdateV2(quizId, questionId, questionBody,
      sessionId);
    expect(validInput.body).toStrictEqual({});
    expect(validInput.statusCode).toBe(200);
    const result = requestAdminQuizInfoV1(quizId, sessionId).body;

    expect(result).toHaveProperty('timeLimit', 5);
    expect(result).toHaveProperty('questions',
      [{
        questionId: expect.any(Number),
        question: 'Who is the Monarch of England?',
        timeLimit: 5,
        thumbnailUrl: 'https://example.com/thumbnail.jpg',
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
