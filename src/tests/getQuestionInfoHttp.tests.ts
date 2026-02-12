import { expect, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestClear,
  requestAdminQuizCreate,
  requestAdminQuizQuestionCreate,
  requestPlayerStart,
  requestGetQuestionInfo,
  requestAdminQuizQuestionStart
} from '../wrappers';

describe('getQuestionInfo HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { body: { session } } = requestAdminAuthRegister(
      'test@gmail.com', 'password123', 'Alice', 'Smith'
    );

    const { body: { quizId } } = requestAdminQuizCreate(
      'Sample Quiz', 'Just a test', session
    );

    const question = {
      question: 'What is 2 + 2?',
      answers: ['1', '2', '3', '4'],
      correctAnswer: 3,
      duration: 10,
      points: 5,
      thumbnailUrl: 'http://example.com/image.jpg'
    };

    const { body: { questionId } } = requestAdminQuizQuestionCreate(quizId, question, session);

    const { body: { playerId } } = requestPlayerStart(quizId, 'Test Player');

    return { playerId, quizId, questionId, session };
  };

  test('Valid player retrieves question info successfully', () => {
    const { playerId, quizId, questionId, session } = setup();

    // Start the question before the player tries to access it
    requestAdminQuizQuestionStart(quizId, questionId, session);

    const result = requestGetQuestionInfo(playerId);

    expect(result.statusCode).toBe(200);
    expect(result.body).toEqual({
      question: 'What is 2 + 2?',
      answers: ['1', '2', '3', '4'],
      thumbnailUrl: 'http://example.com/image.jpg',
      duration: 10
    });
  });

  test('Invalid playerId returns error', () => {
    const result = requestGetQuestionInfo('invalid-id');
    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('No active question returns an error', () => {
    const { playerId } = setup();
    // No call to start the question here
    const result = requestGetQuestionInfo(playerId);

    expect(result.statusCode).toBe(403);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });
});
