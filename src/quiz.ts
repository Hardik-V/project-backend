import {
  validateSession,
  getQuiz,
  isOwner,
  getQuizzes,
  getUserFromEmail,
  getGames
} from './helpers';

import { EmptyObject, State } from './types';
import {
  QuizData, QuizList, QuizInfo
} from './interfaces';

import * as Errors from './error';

import {
  quizNameValidRegex,
  urlFiletypeValidRegex,
  urlFormatValidRegex
} from './const';

/**
 * Updates the description of a quiz if the requesting user is its owner
 *
 * @param {string} sessionId - The sessionId of the user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId  - The unique identifier of the quiz to be updated
 * @param {string} description - The new description of the quiz (max 100 characters)
 *
 * @returns {EmptyObject} An empty object
 */
export function adminQuizDescriptionUpdate(
  sessionId: string,
  userId: number,
  quizId: number,
  description: string
): EmptyObject {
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

  if (description && description.length > 100) {
    throw new Errors.BadRequest(Errors.descriptionGreaterHundred);
  }

  quiz.description = description;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);
  return {};
}

/**
 *
 * Provide a list of all quizzes that are owned by the currently logged in user.
 * Returns an object which is an array of objects with the properties quizId
 * and name (name of the quiz)
 *
 * @param {string} sessionId - The session ID associated with the user
 * @param {number} userId - The user's unique identifier
 * @returns {quizzes: QuizList []} An object containing an array of quiz objects.

*/
export function adminQuizList(
  sessionId: string,
  userId: number
): { quizzes: QuizList[] } | { error: string } {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quizzes = getQuizzes().quizzes;
  const quizList: QuizList[] = [];

  for (const i in quizzes) {
    if (quizzes[i].owner === userId) {
      quizList.push({
        quizId: quizzes[i].quizId,
        name: quizzes[i].name
      });
    }
  }

  return { quizzes: quizList };
}

/**
 * Creates a new quiz for the user
 *
 * @param {string} sessionId - The sessionId associated with the user
 * @param {number} userId - The user's unique identifier
 * @param {string} name  - The name of the quiz
 * @param {string} description - The description of the quiz (max 100 characters)
 *
 * @returns {Object{quizId: number}} - An object containing the 'quizId' of the newly created quiz
 *                                     of success, or an error object if an error occurs.
 */
export function adminQuizCreate(
  sessionId: string,
  userId: number,
  name: string,
  description: string
): {
      quizId?: number;
      error?: string;
 } {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quizzes = getQuizzes().quizzes;

  if (!quizNameValidRegex.test(name)) {
    throw new Errors.BadRequest(Errors.invalidNameChar);
  }

  if (name.length < 3 || name.length > 30) {
    throw new Errors.BadRequest(Errors.invalidNameLength);
  }

  for (const i in quizzes) {
    if (quizzes[i].owner === userId && quizzes[i].name === name) {
      throw new Errors.BadRequest(Errors.quizNameExists);
    }
  }

  if (description && description.length > 100) {
    throw new Errors.BadRequest(Errors.descriptionGreaterHundred);
  }

  const quizId = quizzes.length;
  const newQuiz: QuizData = {
    name: name,
    description: description,
    quizId: quizId,
    owner: userId,
    timeCreated: Math.floor(Date.now() / 1000),
    timeLastEdited: Math.floor(Date.now() / 1000),
    numQuestions: 0,
    questions: [],
    timeLimit: 0,
    participants: []
  };

  quizzes.push(newQuiz);

  return { quizId: quizId };
}

/**
 * Permanently removes a specified quiz
 * Version 1 of adminQuizRemove function
 *
 * @param {string} sessionId - The sessionId associated with the user
 * @param {number} userId - The unique identifier of user
 * @param {number} quizId - The unique identifier of quiz
 *
 * @returns {Object} An empty object
 */
export function adminQuizRemoveV1(
  sessionId: string,
  userId: number,
  quizId: number
): EmptyObject {
  const sessionUserId = validateSession(sessionId);

  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quizzes = getQuizzes().quizzes;

  if (!getQuiz(quizId).quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  quizzes[quizId].owner = NaN;
  quizzes[quizId].quizId = NaN;

  return {};
}

/**
 * Permanently removes a specified quiz
 * Version 2 of adminQuizRemove function
 *
 * @param {string} sessionId - The sessionId associated with the user
 * @param {number} userId - The unique identifier of user
 * @param {number} quizId - The unique identifier of quiz
 *
 * @returns {Object} An empty object
 */
export function adminQuizRemoveV2(
  sessionId: string,
  userId: number,
  quizId: number
): EmptyObject {
  const sessionUserId = validateSession(sessionId);

  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const quizzes = getQuizzes().quizzes;

  if (!getQuiz(quizId).quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const { games } = getGames();
  const hasActiveGame = games.some(game =>
    game.metadata.quizId === quizId &&
    game.state !== State.END
  );

  if (hasActiveGame) {
    throw new Errors.BadRequest(Errors.activeGameExists);
  }

  quizzes[quizId].owner = NaN;
  quizzes[quizId].quizId = NaN;

  return {};
}

/**
 * Update the name of a quiz
 *
 * @param {string} sessionId - The sessionId associated with the user
 * @param {number} userId - The unique identifier of user
 * @param {number} quizId - The unique identifier of quiz
 * @param {string} name - The new name of the quiz
 *
 * @returns {EmptyObject} returns empty object
 */
export function adminQuizNameUpdate(
  sessionId: string,
  userId: number,
  quizId: number,
  name: string
): EmptyObject {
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

  if (!quizNameValidRegex.test(name)) {
    throw new Errors.BadRequest(Errors.invalidNameChar);
  }

  if (name.length < 3 || name.length > 30) {
    throw new Errors.BadRequest(Errors.invalidNameLength);
  }

  const existingQuiz = getQuizzes().quizzes.find(q => q.owner === userId && q.name === name);
  if (existingQuiz) {
    throw new Errors.BadRequest(Errors.quizNameExists);
  }

  quiz.name = name;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);
  return {};
}

/**
  * Get all of the relevant information about the current quiz.
  * Version 1 of adminQuizInfo function
  *
  * @param {string} sessionId - The sessionId associated with the user
  * @param {number} userId - The user's unique identifier
  * @param {number} quizId - The quiz's unique identifier
  *
  * @returns {Quiz} - An object containing the information of the quiz:
*/
export function adminQuizInfoV1(
  sessionId: string,
  userId: number,
  quizId: number
): QuizInfo {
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

  return {
    quizId: quiz.quizId,
    name: quiz.name,
    timeCreated: quiz.timeCreated,
    timeLastEdited: quiz.timeLastEdited,
    description: quiz.description,
    numQuestions: quiz.numQuestions,
    questions: quiz.questions,
    timeLimit: quiz.timeLimit,
  };
}

/**
  * Get all of the relevant information about the current quiz.
  * Version 2 of adminQuizInfo function
  *
  * @param {string} sessionId - The sessionId associated with the user
  * @param {number} userId - The user's unique identifier
  * @param {number} quizId - The quiz's unique identifier
  *
  * @returns {Quiz} - An object containing the information of the quiz:
*/
export function adminQuizInfoV2(
  sessionId: string,
  userId: number,
  quizId: number
): QuizInfo {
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

  return {
    quizId: quiz.quizId,
    name: quiz.name,
    timeCreated: quiz.timeCreated,
    timeLastEdited: quiz.timeLastEdited,
    description: quiz.description,
    numQuestions: quiz.numQuestions,
    questions: quiz.questions,
    timeLimit: quiz.timeLimit,
    thumbnailUrl: quiz.thumbnailUrl ?? '',
  };
}

/**
 * Transfers ownership of a quiz to another user via their email
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId - The unique identifier of the quiz to be transferred
 * @param {string} targetEmail - The email address of the user to transfer the quiz to
 *
 * @returns {Object} An empty object '{}' on success, or an error object if an error occurs
 * @returns {string} error - An error message if something goes wrong
 */
export function adminQuizTransferV1(
  sessionId: string,
  userId: number,
  quizId: number,
  targetEmail: string
): { error?: string } {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const { quiz } = getQuiz(quizId);
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const transferTarget = getUserFromEmail(targetEmail).user;
  if (!transferTarget) {
    throw new Errors.BadRequest(Errors.invalidTarget);
  }
  if (transferTarget.userId === userId) {
    throw new Errors.BadRequest(Errors.targetIsUser);
  }

  const nameConflict = getQuizzes().quizzes.some(q =>
    q.owner === transferTarget.userId && q.name === quiz.name
  );

  if (nameConflict) {
    throw new Errors.BadRequest(Errors.targetOwnsQuizSameName);
  }

  quiz.owner = transferTarget.userId;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 * Transfers ownership of a quiz to another user via their email
 * V2 checks for activeGames before transfer
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The user's unique identifier
 * @param {number} quizId - The unique identifier of the quiz to be transferred
 * @param {string} targetEmail - The email address of the user to transfer the quiz to
 *
 * @returns {EmptyObject} An empty object
 */
export function adminQuizTransferV2(
  sessionId: string,
  userId: number,
  quizId: number,
  targetEmail: string
): EmptyObject {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const { quiz } = getQuiz(quizId);
  if (!quiz) {
    throw new Errors.Forbidden(Errors.nonExistentQuiz);
  }

  if (!isOwner(quizId, userId)) {
    throw new Errors.Forbidden(Errors.userNotOwner);
  }

  const transferTarget = getUserFromEmail(targetEmail).user;
  if (!transferTarget) {
    throw new Errors.BadRequest(Errors.invalidTarget);
  }
  if (transferTarget.userId === userId) {
    throw new Errors.BadRequest(Errors.targetIsUser);
  }

  const nameConflict = getQuizzes().quizzes.some(q =>
    q.owner === transferTarget.userId && q.name === quiz.name
  );

  if (nameConflict) {
    throw new Errors.BadRequest(Errors.targetOwnsQuizSameName);
  }

  const { games } = getGames();
  const hasActiveGame = games.some(game =>
    game.metadata.quizId === quizId &&
    game.state !== State.END
  );

  if (hasActiveGame) {
    throw new Errors.BadRequest(Errors.activeGameExists);
  }

  quiz.owner = transferTarget.userId;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);

  return {};
}

/**
 *  Updates thumbnail image of quiz
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - The ID of the user making the request
 * @param {number} quizId - The ID of the quiz containing the question
 * @param {
* { thumbnailUrl: string }
* } thumbnailUrl - object containing the address of thumbnail image
*
* @returns {EmptyObject} - Returns an empty object
*/
export function adminQuizThumbnail(
  sessionId: string,
  userId: number,
  quizId: number,
  thumbnailUrl: { thumbnailUrl: string }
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

  const thumbnail = thumbnailUrl.thumbnailUrl;
  if (!urlFormatValidRegex.test(thumbnail)) {
    throw new Errors.BadRequest(Errors.thumbnailUrlFormat);
  }
  if (!urlFiletypeValidRegex.test(thumbnail)) {
    throw new Errors.BadRequest(Errors.thumbnailUrlFiletype);
  }

  quiz.thumbnailUrl = thumbnail;
  quiz.timeLastEdited = Math.floor(Date.now() / 1000);
  return { };
}
