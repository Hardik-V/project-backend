import request from 'sync-request-curl';
import { Options, HttpVerb, Response } from 'sync-request-curl';
import { IncomingHttpHeaders } from 'http';
import { urlWrapper } from './helpers';
import { QuestionBody, ResBody } from './interfaces';

const TIMEOUT_MS: number = 5 * 1000;

/**
  * Returns a Response object generated via sync-request-curl
  *
  * Types are taken from sync-request-curl documentation and its types.ts
  * https://www.npmjs.com/package/sync-request-curl
  *
  * @param {string} method - HTTP method
  * @param {string} url - Url to make a request to
  * @param {IncomingHttpHeaders} headers - headers to make request with
  * @param {any} json - json object
  * @param {{ [key: string]: any }} qs - query string params
  *
  * @returns {Response} - Request response
  */
const requestBuilder = (method: string, url: string, headers?: IncomingHttpHeaders,
  json?: any, qs?: { [key: string]: any }): Response => {
  const opt: Options = { headers, qs, json, timeout: TIMEOUT_MS };
  return request(method as HttpVerb, url, opt);
};

/**
  * Returns a generic as determined appropriate by `JSON.parse`
  *
  * @param {Response} res - Request response
  *
  * @returns {any} - If possible the JSON parsed response, otherwise an empty object
  */
const bodyParse = (res: Response) => JSON.parse(res.body.toString()) ?? { };

/**
  * Returns the sanitised body and status code of a Response object
  *
  * @param {Response} res - Request response
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   If possible the JSON parsed response, otherwise an empty object
  */
const wrapperParse = (res: Response): { body: ResBody; statusCode: number } =>
  ({ body: bodyParse(res), statusCode: res.statusCode });

/**
  * Returns the body and status code of an adminAuthRequest call
  *
  * @param {string} email - The user's email address
  * @param {string} password - The user's password
  * @param {string} nameFirst - The user's first name
  * @param {string} nameLast - The user's last name
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminAuthRegister(email: string, password: string,
  nameFirst: string, nameLast: string) {
  const res: Response =
    requestBuilder('POST', urlWrapper('/auth/register'), undefined,
      { email, password, nameFirst, nameLast });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminAuthLogin call
  *
  * @param {string} email - The user's email address
  * @param {string} password - The user's password
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminAuthLogin(email: string, password: string) {
  const res: Response =
    requestBuilder('POST', urlWrapper('/auth/login'), undefined, { email, password });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminUserDetails call
  *
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminUserDetails(session: string) {
  const res: Response =
  requestBuilder('GET', urlWrapper('/user/details'), { session });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminUserDetailsUpdate call
  *
  * @param {string} email - The user's email address
  * @param {string} nameFirst - The user's first name
  * @param {string} nameLast - The user's last name
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminUserDetailsUpdate(email: string, nameFirst: string, nameLast: string,
  session: string) {
  const res: Response =
    requestBuilder('PUT', urlWrapper('/user/details'), { session },
      { email, nameFirst, nameLast });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminUserPasswordUpdate call
  *
  * @param {string} oldPassword - The user's old password
  * @param {string} newPassword - The user's new password
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminUserPasswordUpdate(oldPassword: string, newPassword: string,
  session: string) {
  const res: Response =
    requestBuilder('PUT', urlWrapper('/user/password'), { session },
      { oldPassword, newPassword });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizList call
  *
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizList(session: string) {
  const res: Response = requestBuilder('GET', urlWrapper('/quiz/list'), { session });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizList call
  *
  * @param {string} name - The name of the quiz
  * @param {string} description - The description of the quiz (max 100 characters)
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizCreate(
  name: string, description: string, session: string
) {
  const res: Response = requestBuilder('POST', urlWrapper('/quiz'), { session },
    { name, description });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizRemoveV1 call
  * Version 1 of adminQuizRemove function
  *
  * @param {number} quizId - The unique identifier of quiz
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizRemoveV1(quizId: number, session: string) {
  const res: Response = requestBuilder('DELETE', urlWrapper(`/quiz/${quizId}`), { session });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizRemoveV2 call
  * Version 2 of adminQuizRemove function
  *
  * @param {number} quizId - The unique identifier of quiz
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizRemoveV2(quizId: number, session: string) {
  const res: Response = requestBuilder('DELETE', urlWrapper(`/quiz/${quizId}`, 2), { session });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizInfoV1 call
  * Version 1 of adminQuizInfo function
  *
  * @param {number} quizId - The unique identifier of quiz
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizInfoV1(quizId: number, session: string) {
  const res: Response = requestBuilder('GET', urlWrapper(`/quiz/${quizId}`), { session });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizInfoV2 call
  * Version 2 of adminQuizInfo function
  *
  * @param {number} quizId - The unique identifier of quiz
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizInfoV2(quizId: number, session: string) {
  const res: Response = requestBuilder('GET', urlWrapper(`/quiz/${quizId}`, 2), { session });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizNameUpdate call
  *
  * @param {number} quizId - The unique identifier of quiz
  * @param {string} name - The new name of the quiz
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizNameUpdate(quizId: number, name: string, session: string) {
  const res: Response = requestBuilder('PUT', urlWrapper(`/quiz/${quizId}/name`), { session },
    { name });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizNameUpdate call
  *
  * @param {number} quizId - The unique identifier of quiz
  * @param {string} description - The new description of the quiz
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizDescriptionUpdate(quizId: number, description: string,
  session: string) {
  const res: Response = requestBuilder('PUT', urlWrapper(`/quiz/${quizId}/description`),
    { session }, { description });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of a clear call
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestClear() {
  const res: Response = requestBuilder('DELETE', urlWrapper('/clear'));

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminAuthLogout call
  *
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminAuthLogout(session: string) {
  const res: Response = requestBuilder('POST', urlWrapper('/auth/logout'), { session });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizTransfer call
  * version 1 of the adminQuizTransfer function
  *
  * @param {number} quizId - The unique identifier of quiz
  * @param {string} userEmail - The email address of the user to transfer the quiz to
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizTransferV1(quizId: number, userEmail: string,
  session: string) {
  const res: Response =
  requestBuilder('POST', urlWrapper(`/quiz/${quizId}/transfer`), { session }, { userEmail });

  return wrapperParse(res);
}

/**
  * Returns the body and status code of an adminQuizTransfer call
  * version 2 of the adminQuizTransfer function
  *
  * @param {number} quizId - The unique identifier of quiz
  * @param {string} userEmail - The email address of the user to transfer the quiz to
  * @param {string} session - The session ID of the requesting user
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   Container with response body and status code
  */
export function requestAdminQuizTransferV2(quizId: number, userEmail: string,
  session: string) {
  const res: Response =
  requestBuilder('POST', urlWrapper(`/quiz/${quizId}/transfer`, 2), { session }, { userEmail });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizQuestionCreate call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {questionbody} questionbody - Container of the question's properties
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminQuizQuestionCreate(quizId: number, questionBody: QuestionBody,
  session: string) {
  const res: Response = requestBuilder('POST', urlWrapper(`/quiz/${quizId}/question`), { session },
    { questionBody });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizQuestionCreate call
  * v2 of the adminQuizQuestionCreate fn
  * The thumbnailUrl is an empty string
  * The thumbnailUrl does not end with one of the following filetypes
  *   (case insensitive): jpg, jpeg, png
  * The thumbnailUrl does not begin with 'http://' or 'https://'
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {questionbody} questionbody - Container of the question's properties
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminQuizQuestionCreateV2(quizId: number, questionBody: QuestionBody,
  session: string) {
  const res: Response = requestBuilder('POST', urlWrapper(`/quiz/${quizId}/question`, 2),
    { session }, { questionBody });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizQuestionSuggestion call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminQuizQuestionSuggestion(quizId: number, session: string) {
  const res: Response = requestBuilder('GET', urlWrapper(`/quiz/${quizId}/question/suggestion`),
    { session });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizQuestionUpdate call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {number} questionId - The unique identifier of the question to update
  * @param {questionbody} questionbody - Container of the question's properties
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminQuizQuestionUpdateV1(quizId: number, questionId: number,
  questionBody: QuestionBody, session: string) {
  const res: Response = requestBuilder('PUT', urlWrapper(`/quiz/${quizId}/question/${questionId}`),
    { session }, { questionBody });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizQuestionUpdate call
  * v2 of the adminQuizQuestionUpdate fn
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {number} questionId - The unique identifier of the question to update
  * @param {questionbody} questionbody - Container of the question's properties
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminQuizQuestionUpdateV2(quizId: number, questionId: number,
  questionBody: QuestionBody, session: string) {
  const res: Response = requestBuilder('PUT',
    urlWrapper(`/quiz/${quizId}/question/${questionId}`, 2),
    { session }, { questionBody });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizQuestionRemove call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {number} questionId - The unique identifier of the question to remove
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminQuizQuestionRemove(quizId: number, questionId: number,
  session: string) {
  const res: Response =
    requestBuilder('DELETE', urlWrapper(`/quiz/${quizId}/question/${questionId}`), { session });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizQuestionMove call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {number} questionId - The unique identifier of the question to move
  * @param {number} newPosition - Index to move the question to
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminQuizQuestionMove(quizId: number, questionId: number,
  newPosition: number, session: string) {
  const res: Response =
    requestBuilder('PUT', urlWrapper(`/quiz/${quizId}/question/${questionId}/move`), { session },
      { newPosition }
    );

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizThumbnail call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {string} thumbnailUrl - address of thumbnail image
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminQuizThumbnail(quizId: number, thumbnailUrl: string, session: string) {
  const res: Response =
    requestBuilder('PUT', urlWrapper(`/quiz/${quizId}/thumbnail`), { session },
      { thumbnailUrl }
    );

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminQuizThumbnail call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {number} autoStartNum - number of players before auto-start, 0 is manual start
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminGameStart(quizId: number, autoStartNum: number, session: string) {
  const res: Response =
    requestBuilder('POST', urlWrapper(`/quiz/${quizId}/game/start`), { session },
      { autoStartNum }
    );

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminGameUpdate call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {number} gameId - The ID of the game in current play
  * @param {string} action - An action to change the game state
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminGameUpdate(quizId: number, gameId: number, action: string,
  session: string) {
  const res: Response =
    requestBuilder('PUT', urlWrapper(`/quiz/${quizId}/game/${gameId}`), { session },
      { action }
    );
  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminViewQuizActiveGames call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminViewQuizActiveGames(quizId: number, session: string) {
  const res: Response =
  requestBuilder('GET', urlWrapper(`/quiz/${quizId}/games`), { session });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an unset route
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestUnsetRoute() {
  const res: Response =
  requestBuilder('DELETE', urlWrapper('unsetRoute'));

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminGameStatus call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {number} gameId - the unique identifier of game
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminGameStatus(quizId: number, gameId: number, session: string) {
  const res: Response =
  requestBuilder('GET', urlWrapper(`/quiz/${quizId}/game/${gameId}`), { session });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an playerGameJoin call
  *
  * @param {number} gameId - The unique identifier of a game
  * @param {string} playerName - The name of the joining player
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestPlayerGameJoin(gameId: number, playerName: string) {
  const res: Response =
  requestBuilder('POST', urlWrapper('/player/join'), undefined, { gameId, playerName });

  return wrapperParse(res);
}

/**
  * returns the body and status code of a player question request
  *
  * @param {number} playerId - the unique identifier of the player
  * @param {number} questionPosition - the position of the question in the game
  *
  * @returns {{ body: ResBody; statusCode: number }} -
  *   container with response body and status code
  */
export function requestGetQuestionInfo(playerId: number, questionPosition: number) {
  const res: Response = requestBuilder('GET',
    urlWrapper(`/player/${playerId}/question/${questionPosition}`, undefined)
  );

  return wrapperParse(res);
}

/**
  * returns the body and status code of an playerAnswerSubmission call
  *
  * @param {number[]} answerIds - The array of the unique identifiers of answers
  * @param {number} playerId - The unique identifier of a player
  * @param {number} questionPosition - The position of current question
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestPlayerAnswerSubmission(
  answerIds: number[], playerId: number, questionPosition: number
) {
  const res: Response =
  requestBuilder('PUT', urlWrapper(`/player/${playerId}/question/${questionPosition}/answer`),
    undefined, { answerIds });

  return wrapperParse(res);
}

/**
 * returns the body and status code of an adminPlayerStatus call
 *
 * @param {number} playerId - The ID of player to get the status
 *
 * @returns {Object: PlayerStatus} - An object containing the status of the player
*/
export function requestPlayerStatus(playerId: number) {
  const res: Response =
  requestBuilder('GET', urlWrapper(`/player/${playerId}`), undefined);

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminGetGameResults call
  *
  * @param {number} quizId - the unique identifier of quiz
  * @param {number} gameId - the unique identifier of game
  * @param {string} session - the session id of the requesting user
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminGetGameResults(quizId: number, gameId: number, session: string) {
  const res: Response =
  requestBuilder('GET', urlWrapper(`/quiz/${quizId}/game/${gameId}/results`), { session });

  return wrapperParse(res);
}

/**
  * returns the body and status code of an adminGetPlayerResults call
  *
  * @param {number} playerId - the unique identifier of player
  *
  * @returns {{ body: resbody; statuscode: number }} -
  *   container with response body and status code
  */
export function requestAdminGetPlayerResults(playerId: number) {
  const res: Response =
  requestBuilder('GET', urlWrapper(`/player/${playerId}/results`), undefined);

  return wrapperParse(res);
}
