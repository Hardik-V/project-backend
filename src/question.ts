import {
  validateSession,
  getQuiz,
  isOwner
} from './helpers';

import { getData } from './dataStore';
import { requestLlmSuggestion } from './server';

import {
  QuizData, QuestionBody, Question,
} from './interfaces';

import { Colour, State, EmptyObject } from './types';

import { validExtensionRegex, validProtocolRegex } from './const';

import * as Errors from './error';

/**
 * Creates a new question for a specific quiz
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId - The unique identifier of the quiz to update the question in
 * @param {number} questionId - The unique identifier of the question to update
 * @param {Object} questionBody - The updated question body
 * @param {string} questionBody.question - The new question text
 * @param {Object[]} questionBody.answerOptions - The new list of answer options
 * @param {number} questionBody.timeLimit - The new time limit for the question
 * @param {number} questionBody.points - The new points for the question
 *
 * @returns {Object{questionId: number}} - An object containing the 'questionId' of the newly
 *                            created question of success
 *
 */
export function adminQuizQuestionCreate(
  sessionId: string,
  userId: number,
  quizId: number,
  questionBody: QuestionBody
): { questionId: number } {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }
  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  if (questionBody.question.length < 5 || questionBody.question.length > 50) {
    throw new Errors.BadRequest(Errors.questionLength);
  }
  if (questionBody.answerOptions.length < 2 || questionBody.answerOptions.length > 6) {
    throw new Errors.BadRequest(Errors.questionAnswerNumber);
  }
  if (questionBody.timeLimit <= 0) {
    throw new Errors.BadRequest(Errors.questionPositiveTimeLimit);
  }
  if (questionBody.points < 1 || questionBody.points > 10) {
    throw new Errors.BadRequest(Errors.questionPoints);
  }
  const invalidAnswers = questionBody.answerOptions.filter(opt =>
    opt.answer.length <= 1 || opt.answer.length >= 30
  );
  if (invalidAnswers.length > 0) {
    throw new Errors.BadRequest(Errors.questionAnswerLength);
  }
  const hasCorrectAnswer = questionBody.answerOptions.some(option => option.correct);
  if (!hasCorrectAnswer) {
    throw new Errors.BadRequest(Errors.questionNoCorrectAnswer);
  }
  const totalTime = quiz.timeLimit + questionBody.timeLimit;
  if (totalTime > 180) {
    throw new Errors.BadRequest(Errors.questionTimeLimitSum);
  }
  const answers = questionBody.answerOptions.map(opt => opt.answer);
  const uniqueAnswers = new Set(answers);
  if (uniqueAnswers.size !== answers.length) {
    throw new Errors.BadRequest(Errors.questionAnswerDuplicate);
  }

  const answer = questionBody.answerOptions;
  for (let i = 0; i < answer.length; i++) {
    const colourList = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];
    const colour = colourList[Math.floor(Math.random() * 7)];
    answer[i].colour = colour as Colour;
    answer[i].answerId = i;
  }

  const questionId = quiz.questions.length;
  const newQuestion: Question = {
    questionId: questionId,
    question: questionBody.question,
    timeLimit: questionBody.timeLimit,
    points: questionBody.points,
    answerOptions: questionBody.answerOptions,
    thumbnailUrl: ''
  };

  quiz.questions.push(newQuestion);
  quiz.numQuestions++;
  quiz.timeLimit = quiz.timeLimit + questionBody.timeLimit;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return { questionId };
}

/**
 * Creates a new question for a specific quiz
 * v2 of the fn
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId - The unique identifier of the quiz
 * @param {QuestionBody} questionBody - Object containing question details
 *
 * @returns {{ questionId: number }} - ID of newly created question
 */
export function adminQuizQuestionCreateV2(
  sessionId: string,
  userId: number,
  quizId: number,
  questionBody: QuestionBody
): { questionId: number } {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }
  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const { question, answerOptions, timeLimit, points, thumbnailUrl } = questionBody;

  if (question.length < 5 || question.length > 50) {
    throw new Errors.BadRequest(Errors.questionLength);
  }
  if (answerOptions.length < 2 || answerOptions.length > 6) {
    throw new Errors.BadRequest(Errors.questionAnswerNumber);
  }
  if (timeLimit <= 0) {
    throw new Errors.BadRequest(Errors.questionPositiveTimeLimit);
  }
  if (points < 1 || points > 10) {
    throw new Errors.BadRequest(Errors.questionPoints);
  }

  const invalidAnswers = answerOptions.filter(opt =>
    opt.answer.length <= 1 || opt.answer.length >= 30
  );
  if (invalidAnswers.length > 0) {
    throw new Errors.BadRequest(Errors.questionAnswerLength);
  }

  const hasCorrectAnswer = answerOptions.some(option => option.correct);
  if (!hasCorrectAnswer) {
    throw new Errors.BadRequest(Errors.questionNoCorrectAnswer);
  }

  const totalTime = quiz.timeLimit + timeLimit;
  if (totalTime > 180) {
    throw new Errors.BadRequest(Errors.questionTimeLimitSum);
  }

  const answers = answerOptions.map(opt => opt.answer);
  const uniqueAnswers = new Set(answers);
  if (uniqueAnswers.size !== answers.length) {
    throw new Errors.BadRequest(Errors.questionAnswerDuplicate);
  }

  if (thumbnailUrl === '') {
    throw new Errors.BadRequest(Errors.emptyThumbnailUrl);
  }
  if (!validExtensionRegex.test(thumbnailUrl)) {
    throw new Errors.BadRequest(Errors.invalidThumbnailExt);
  }
  if (!validProtocolRegex.test(thumbnailUrl)) {
    throw new Errors.BadRequest(Errors.invalidThumbnailProtocol);
  }

  const colourList = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];
  for (let i = 0; i < answerOptions.length; i++) {
    answerOptions[i].colour = colourList[Math.floor(Math.random() * colourList.length)] as Colour;
    answerOptions[i].answerId = i;
  }

  const questionId = quiz.questions.length;
  const newQuestion: Question = {
    questionId,
    question,
    timeLimit,
    points,
    thumbnailUrl,
    answerOptions
  };

  quiz.questions.push(newQuestion);
  quiz.numQuestions++;
  quiz.timeLimit += timeLimit;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return { questionId };
}

/**
 * Suggests a new question for a quiz using a Google's GEMMA 3 AI LLM
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId - The unique identifier of the quiz
 *
 * @returns {string} question - The suggested question text
 */
export function adminQuizQuestionSuggestion(
  sessionId: string,
  userId: number,
  quizId: number
): { question: string} {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz;

  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  try {
    return requestLlmSuggestion(quiz.name, quiz.description);
  } catch (error) {
    throw new Errors.Forbidden(Errors.failedSuggestion);
  }
}

/**
 * Updates an existing question in a quiz
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId - The unique identifier of the quiz to update the question in
 * @param {number} questionId - The unique identifier of the question to update
 * @param {Object} questionBody - The updated question body
 * @param {string} questionBody.question - The new question text
 * @param {Object[]} questionBody.answerOptions - The new list of answer options
 * @param {number} questionBody.timeLimit - The new time limit for the question
 * @param {number} questionBody.points - The new points for the question
 *
 * @returns {EmptyObject} An empty object '{}'
 */
export function adminQuizQuestionUpdateV1(
  sessionId: string,
  userId: number,
  quizId: number,
  questionId: number,
  questionBody: QuestionBody
): EmptyObject {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }
  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const hasQuestion = quiz.questions.some(q => q.questionId === questionId);
  if (!hasQuestion) {
    throw new Errors.BadRequest(Errors.questionNotInQuiz);
  }
  if (questionBody.question.length < 5 || questionBody.question.length > 50) {
    throw new Errors.BadRequest(Errors.questionLength);
  }
  if (questionBody.answerOptions.length < 2 || questionBody.answerOptions.length > 6) {
    throw new Errors.BadRequest(Errors.questionAnswerNumber);
  }
  if (questionBody.timeLimit <= 0) {
    throw new Errors.BadRequest(Errors.questionPositiveTimeLimit);
  }
  if (questionBody.points < 1 || questionBody.points > 10) {
    throw new Errors.BadRequest(Errors.questionPoints);
  }
  const invalidAnswers = questionBody.answerOptions.filter(opt =>
    opt.answer.length <= 1 || opt.answer.length >= 30
  );
  if (invalidAnswers.length > 0) {
    throw new Errors.BadRequest(Errors.questionAnswerLength);
  }
  const hasCorrectAnswer = questionBody.answerOptions.some(option => option.correct);
  if (!hasCorrectAnswer) {
    throw new Errors.BadRequest(Errors.questionNoCorrectAnswer);
  }
  const totalTime = quiz.timeLimit + questionBody.timeLimit;
  if (totalTime > 180) {
    throw new Errors.BadRequest(Errors.questionTimeLimitSum);
  }
  const answers = questionBody.answerOptions.map(opt => opt.answer);
  const uniqueAnswers = new Set(answers);
  if (uniqueAnswers.size !== answers.length) {
    throw new Errors.BadRequest(Errors.questionAnswerDuplicate);
  }

  const answer = questionBody.answerOptions;
  for (let i = 0; i < answer.length; i++) {
    const colourList = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];
    const colour = colourList[Math.floor(Math.random() * 7)];
    answer[i].colour = colour as Colour;
    answer[i].answerId = i;
  }

  const oldQuestion = quiz.questions.find(q => q.questionId === questionId);
  const oldTimeLimit = oldQuestion.timeLimit;
  oldQuestion.answerOptions = questionBody.answerOptions;
  oldQuestion.points = questionBody.points;
  oldQuestion.question = questionBody.question;
  oldQuestion.timeLimit = questionBody.timeLimit;
  quiz.timeLimit = quiz.timeLimit - oldTimeLimit + questionBody.timeLimit;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 * Updates an existing question in a quiz
 * v2 has added implementation
 * The thumbnailUrl is an empty string
 * The thumbnailUrl ends with not one of the following filetypes (case insensitive): jpg, jpeg, png
 * The thumbnailUrl does not begin with 'http://' or 'https://'
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId - The unique identifier of the quiz to update the question in
 * @param {number} questionId - The unique identifier of the question to update
 * @param {Object} questionBody - The updated question body
 * @param {string} questionBody.question - The new question text
 * @param {Object[]} questionBody.answerOptions - The new list of answer options
 * @param {number} questionBody.timeLimit - The new time limit for the question
 * @param {number} questionBody.points - The new points for the question
 * @param {string} [questionBody.thumbnailUrl] - The URL of the question thumbnail (optional)
 *
 * @returns {Object} An empty object '{}' on success, or an error object if an error occurs
 * @returns {string} error - An error message if something goes wrong
 */
export function adminQuizQuestionUpdateV2(
  sessionId: string,
  userId: number,
  quizId: number,
  questionId: number,
  questionBody: QuestionBody
) {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }
  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const hasQuestion = quiz.questions.some(q => q.questionId === questionId);
  if (!hasQuestion) {
    throw new Errors.BadRequest(Errors.questionNotInQuiz);
  }
  if (questionBody.question.length < 5 || questionBody.question.length > 50) {
    throw new Errors.BadRequest(Errors.questionLength);
  }
  if (questionBody.answerOptions.length < 2 || questionBody.answerOptions.length > 6) {
    throw new Errors.BadRequest(Errors.questionAnswerNumber);
  }
  if (questionBody.timeLimit <= 0) {
    throw new Errors.BadRequest(Errors.questionPositiveTimeLimit);
  }
  if (questionBody.points < 1 || questionBody.points > 10) {
    throw new Errors.BadRequest(Errors.questionPoints);
  }
  const invalidAnswers = questionBody.answerOptions.filter(opt =>
    opt.answer.length <= 1 || opt.answer.length >= 30
  );
  if (invalidAnswers.length > 0) {
    throw new Errors.BadRequest(Errors.questionAnswerLength);
  }
  const hasCorrectAnswer = questionBody.answerOptions.some(option => option.correct);
  if (!hasCorrectAnswer) {
    throw new Errors.BadRequest(Errors.questionNoCorrectAnswer);
  }
  const totalTime = quiz.timeLimit + questionBody.timeLimit;
  if (totalTime > 180) {
    throw new Errors.BadRequest(Errors.questionTimeLimitSum);
  }
  const answers = questionBody.answerOptions.map(opt => opt.answer);
  const uniqueAnswers = new Set(answers);
  if (uniqueAnswers.size !== answers.length) {
    throw new Errors.BadRequest(Errors.questionAnswerDuplicate);
  }

  const url = questionBody.thumbnailUrl;
  if (url !== undefined) {
    if (url === '') {
      throw new Errors.BadRequest(Errors.emptyThumbnailUrl);
    }
    const validExtensions = validExtensionRegex;
    if (!validExtensions.test(url)) {
      throw new Errors.BadRequest(Errors.invalidThumbnailExt);
    }
    if (!validProtocolRegex.test(url)) {
      throw new Errors.BadRequest(Errors.invalidThumbnailProtocol);
    }
  }

  const answer = questionBody.answerOptions;
  for (let i = 0; i < answer.length; i++) {
    const colourList = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];
    const colour = colourList[Math.floor(Math.random() * 7)];
    answer[i].colour = colour as Colour;
    answer[i].answerId = i;
  }

  const oldQuestion = quiz.questions.find(q => q.questionId === questionId);
  const oldTimeLimit = oldQuestion.timeLimit;
  oldQuestion.answerOptions = questionBody.answerOptions;
  oldQuestion.points = questionBody.points;
  oldQuestion.question = questionBody.question;
  oldQuestion.timeLimit = questionBody.timeLimit;

  if (url !== undefined) {
    oldQuestion.thumbnailUrl = url;
  }

  quiz.timeLimit = quiz.timeLimit - oldTimeLimit + questionBody.timeLimit;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 * Removes a specific question from a quiz
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId - The unique identifier of the quiz to remove the question from
 * @param {number} questionId - The unique identifier of the question to be removed
 *
 * @returns {EmptyObject} An empty object
 */
export function adminQuizQuestionRemove(
  sessionId: string,
  userId: number,
  quizId: number,
  questionId: number
): EmptyObject {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const hasQuestion = quiz.questions.some(q => q.questionId === questionId);
  if (!hasQuestion) {
    throw new Errors.BadRequest(Errors.questionNotInQuiz);
  }

  const questionDelete = quiz.questions.find(q => q.questionId === questionId);
  quiz.questions = quiz.questions.filter(q => q.questionId !== questionId);
  quiz.numQuestions--;
  quiz.timeLimit -= questionDelete.timeLimit;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 *  Moves a question within a quiz to a new position.
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The ID of the user making the request
 * @param {number} quizId - The ID of the quiz containing the question
 * @param {number} questionId - The ID of the question to move
 * @param { number } newPosition - object containing the new index to move the question to
 *
 * @returns {EmptyObject} - An empty object
 */
export function adminQuizQuestionMove(
  sessionId: string,
  userId: number,
  quizId: number,
  questionId: number,
  newPosition: number
): EmptyObject {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quiz = getQuiz(quizId).quiz as QuizData;
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }
  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const hasQuestion = quiz.questions.some(q => q.questionId === questionId);
  if (!hasQuestion) {
    throw new Errors.BadRequest(Errors.questionNotInQuiz);
  }

  const current = quiz.questions.findIndex(q => q.questionId === questionId);
  if (newPosition < 0 || newPosition > quiz.numQuestions - 1) {
    throw new Errors.BadRequest(Errors.wrongPosition);
  }
  if (current === newPosition) {
    throw new Errors.BadRequest(Errors.positionSame);
  }

  const [movedQuestion] = quiz.questions.splice(current, 1);
  quiz.questions.splice(newPosition, 0, movedQuestion);
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 * Returns the question data for a guest player at a specific position
 *
 * @param {number} playerId - The ID of the guest player
 * @param {number} questionPosition - The question index (1-based)
 *
 * @returns {Question} - The public question information
 * @throws {BadRequest} - If player, game, position, or state are invalid
 */
export function getQuestionInfo(playerId: number, questionPosition: number) {
  const data = getData();

  const player = data.players.find(p => p.playerId === playerId);
  if (!player) throw new Errors.BadRequest('Player ID does not exist');

  const game = data.games.find(g => g.gameId === player.gameId);
  if (!game) throw new Errors.BadRequest('Game does not exist for this player');

  const quiz = game.metadata;
  if (!quiz || !quiz.questions || quiz.questions.length === 0) {
    throw new Errors.BadRequest('Quiz does not exist or has no questions');
  }

  const index = questionPosition - 1;

  if (index < 0 || index >= quiz.questions.length) {
    throw new Errors.BadRequest('Question position is not valid for the game this player is in');
  }

  if (game.atQuestion !== index) {
    throw new Errors.BadRequest('Game is not currently on this question');
  }

  const disallowedStates = [
    State.LOBBY,
    State.QUESTION_COUNTDOWN,
    State.FINAL_RESULTS,
    State.END,
  ];

  if (disallowedStates.includes(game.state)) {
    throw new Errors.BadRequest('Game is in LOBBY, QUESTION_COUNTDOWN, FINAL_RESULTS or END state');
  }

  const q = quiz.questions[index];

  return {
    question: q.question,
    timeLimit: q.timeLimit,
    points: q.points,
    answerOptions: q.answerOptions,
    thumbnailUrl: q.thumbnailUrl ?? ''
  };
}
