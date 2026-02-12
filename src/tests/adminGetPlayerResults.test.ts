import { expect, beforeEach, test, describe } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminQuizCreate,
  requestAdminGameStart,
  requestAdminQuizQuestionCreate,
  requestClear,
  requestAdminGetPlayerResults,
  requestAdminGameUpdate,
  requestPlayerGameJoin,
} from '../wrappers';

describe('adminGetPlayerResults http', () => {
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
    const playerId = requestPlayerGameJoin(gameId, 'firstName').body.playerId;
    requestAdminGameUpdate(quizId1, gameId, 'NEXT_QUESTION', sessionId);
    requestAdminGameUpdate(quizId1, gameId, 'SKIP_COUNTDOWN', sessionId);
    requestAdminGameUpdate(quizId1, gameId, 'GO_TO_ANSWER', sessionId);
    requestAdminGameUpdate(quizId1, gameId, 'GO_TO_FINAL_RESULTS', sessionId);
    return {
      sessionId,
      userEmail,
      quizId1,
      quizId2,
      gameId,
      questionId,
      playerId
    };
  };

  test('returns error for game state not FINAL_RESULTS', () => {
    const { quizId1, sessionId } = setup();
    const gameId2 = requestAdminGameStart(quizId1, 0, sessionId).body.gameId;
    const playerId2 = requestPlayerGameJoin(gameId2, 'firstName').body.playerId;
    const result = requestAdminGetPlayerResults(playerId2);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns error for invalid playerId', () => {
    const { playerId } = setup();
    const result = requestAdminGetPlayerResults(playerId + 1);
    expect(result.statusCode).toBe(400);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('valid game return', () => {
    const { questionId, playerId } = setup();
    const result = requestAdminGetPlayerResults(playerId);
    expect(result.statusCode).toBe(200);
    expect(result.body).toStrictEqual({
      usersRankedByScore: [
        {
          playerName: 'firstName',
          score: 0,
        }
      ],
      questionResults: [
        {
          questionId: questionId,
          playersCorrect: [],
          averageAnswerTime: 0,
          percentCorrect: 0,
        }
      ]
    });
  });
});
