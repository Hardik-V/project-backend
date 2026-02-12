import { Response } from 'express';

// as defined in specs
export class BadRequest extends Error { }
export class Unauthorised extends Error { }
export class Forbidden extends Error { }

/**
 * Wrapper function that automatically handles any errors that happen inside the given callback.
 * Adapted from https://nw-syd-gitlab.cseunsw.tech/z5312085/comp1531-playground/-/blob/main/src/
 * express/errorThrow.ts?ref_type=heads
 * @param { res } - Express response object
 * @param { () => any } - callback function
 */
export function errorHandlerCallback(res: Response, callback: () => any) {
  try {
    // Try to do the default action
    callback();
  } catch (e) {
    // If anything goes wrong, we need to send a response
    if (e instanceof BadRequest) {
      res.status(400).json({ error: e.message });
    } else if (e instanceof Unauthorised) {
      res.status(401).json({ error: e.message });
    } else if (e instanceof Forbidden) {
      res.status(403).json({ error: e.message });
    } else {
      // Otherwise, we re-throw it -- we don't want errors to be inadvertently
      // silenced!
      throw e;
    }
  }
}

// error string constant
export const badSession: string = 'Invalid or inactive session';
export const emptyInvalidSession: string = 'Session is empty or invalid';
export const inactiveSession: string = 'Session is already inactive';
export const mismatchUserSession: string = 'User does not match the session';
export const unauthorisedUser: string = 'Unauthorised user';
export const nonExistentUser: string = 'User does not exist';
export const nonExistentQuiz: string = 'Quiz does not exist';
export const userNotOwner: string = 'User does not own this quiz';
export const descriptionGreaterHundred: string = 'Description must be at most 100 characters long';
export const quizNameExists: string = 'Quiz name already used by this user';

export const emailExists: string = 'Email is already in use';
export const nonExistentEmail: string = 'Email address does not exist';
export const invalidEmail: string = 'Invalid email format';

export const passwordIncorrect: string = 'Password is not correct for the given email';
export const oldPasswordIncorrect: string = 'Old password is incorrect';
export const matchingOldNewPassword: string = 'Old password and new password match exactly';
export const passwordUsedBefore: string = 'New password has already been used before by this user';
export const passwordTooShort: string = 'Password must be at least 8 characters long';
export const passwordInvalid: string = 'Password must contain at least one number and one letter';
export const unauthorisedPasswordUpdate: string = 'Unauthorised: can only update your own password';

export const invalidFirstName: string = 'First name must be 2-20 characters and' +
      ' only contain letters, spaces, hyphens or apostrophes';
export const invalidLastName: string = 'Last name must be 2-20 characters and' +
      ' only contain letters, spaces, hyphens or apostrophes';
export const invalidNameChar: string = 'Name contains invalid characters';
export const invalidNameLength: string = 'Name must be between 3 and 30 characters long';

export const questionLength: string = 'Question must be between 5 and 50 characters long';
export const questionAnswerNumber: string = 'Answer options must be at least 2 and at most 6';
export const questionPositiveTimeLimit: string = 'Time limit must be positive';
export const questionTimeLimitSum: string = 'Sum of time limits in one quiz' +
      ' must not exceeds 3 minutes';
export const questionPoints: string = 'Points awarded must be at least 1 and at most 10';
export const questionAnswerLength: string = 'Answers must between 1 and 30 characters long';
export const questionAnswerDuplicate: string = 'Duplicated answers exist';
export const questionNoCorrectAnswer: string = 'Correct answer needed';
export const questionNotInQuiz: string = 'Question Id does not refer to' +
      ' a valid question within this quiz';
export const wrongPosition: string = 'Position does not exist';
export const positionSame: string = 'New position is same as current position';

export const invalidTarget: string = 'Target user does not exist';
export const targetIsUser: string = 'Cannot transfer the quiz to yourself';
export const targetOwnsQuizSameName: string = 'Target user already owns a quiz with the same name';
export const activeGameExists: string = 'One or more games are still active';
export const failedSuggestion: string = 'Failed to generate quiz suggestion from Hugging face API';

export const thumbnailUrlFormat: string = 'thumbnailUrl must end with jpg, jpeg, png';
export const thumbnailUrlFiletype: string = 'thumbnailUrl must begin with "http://" or "https://"';

export const largeAutoStartNum: string = 'autoStartNum needs to be less than 50';
export const noQuestionExist: string = 'No question exist in quiz';
export const tooManyActive: string = 'Too many active games exist';

export const nonExistentGame: string = 'Game does not exist';
export const invalidGame: string = 'Game is invalid';

export const badAction: string = 'Action is not possible from this state';
export const nonExistentAction: string = 'Action does not exist';

export const invalidPId: string = 'PlayerId does not exist';
export const joinNotLobby: string = 'Joining is not allowed outside of LOBBY';
export const nonUniquePlayerName: string = 'This player name is already in use,' +
      ' choose another name';
export const invalidCharacters: string = 'You may only use spaces and alphanumerics in names';
export const emptyThumbnailUrl: string = 'thumbnailUrl cannot be empty';
export const invalidThumbnailExt: string = 'thumbnailUrl must end with .png, .jpg, .jpeg or .gif';
export const invalidThumbnailProtocol: string = 'thumbnailUrl must start with http:// or https://';
export const invalidPosition: string = 'Question position is invalid';
export const stateNotOpen: string = 'Game state is not QUESTION_OPEN';
export const notHere: string = 'Game is not at this question';
export const invalidAnswerId: string = 'Answer id is invalid';
export const dupAnswerId: string = 'Duplicated answer ids submitted';
export const notEnoughAnswer: string = 'Less than 1 answer id submitted';
