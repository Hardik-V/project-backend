import validator from 'validator';
import { validateSession, getUser, getUsers, getUserFromEmail, hashPassword } from './helpers';
import { v4 as uuidv4 } from 'uuid';
import { getData } from './dataStore';

import * as Errors from './error';

import {
  authNameValidRegex, authPasswordRegex
} from './const';

import { EmptyObject } from './types';
import {
  AuthResponse, UserData, PublicUserDetails, UserDetailsResponse
} from './interfaces';

/**
 * Creates a new session for a given user by generating a unique session ID
 *
 * @param {number} userId - The unique identifier of the user creating the session
 *
 * @returns {string} - the newly generated session ID
 */
function createSession(userId: number): string {
  const data = getData();
  const sessionId = uuidv4();
  data.sessions.push({ userId, sessionId, isActive: true });
  return sessionId;
}

/**
 * Registers a user with an email, password, and names, returning their unique user ID
 *
 * @param {string} email - The user's email address
 * @param {string} password - The user's password
 *  (must be at least 8 characters, contain at least one letter and one number)
 * @param {string} nameFirst - The user's first name
 * (2-20 characters, only letters, spaces, hyphens, or apostrophes)
 * @param {string} nameLast - The user's last name
 * (2-20 characters, only letters, spaces, hyphens, or apostrophes)
 *
 * @returns {AuthResponse}  - An object containing the 'userId' on success or
 */
export function adminAuthRegister(
  email: string,
  password: string,
  nameFirst: string,
  nameLast: string
): AuthResponse {
  const users = getUsers().users;

  if (users.some(user => user.email === email)) {
    throw new Errors.BadRequest(Errors.emailExists);
  }

  if (!validator.isEmail(email)) {
    throw new Errors.BadRequest(Errors.invalidEmail);
  }

  const nameValid = authNameValidRegex;
  if (!nameValid.test(nameFirst) || nameFirst.length < 2 || nameFirst.length > 20) {
    throw new Errors.BadRequest(Errors.invalidFirstName);
  }

  if (!nameValid.test(nameLast) || nameLast.length < 2 || nameLast.length > 20) {
    throw new Errors.BadRequest(Errors.invalidLastName);
  }

  if (password.length < 8) {
    throw new Errors.BadRequest(Errors.passwordTooShort);
  }

  if (!authPasswordRegex.test(password)) {
    throw new Errors.BadRequest(Errors.passwordInvalid);
  }

  const userId = users.length;
  const newUser: UserData = {
    userId: userId,
    email,
    nameFirst,
    nameLast,
    password: hashPassword(password),
    numSuccessfulLogins: 1,
    numFailedPasswordsSinceLastLogin: 0,
    passwordHistory: [] as string[],
  };

  users.push(newUser);
  const sessionId = createSession(userId);
  return { userId, sessionId, email };
}

/**
 * Authenticates a registered user by email and password, retuning their unique User ID
 *
 * @param {string} email - The user's email address
 * @param {string} password - The user's password
 *
 * @returns {AuthResponse} - returns an object containing 'userId' on success
 */
export function adminAuthLogin(email: string, password: string): AuthResponse {
  const user = getUserFromEmail(email).user;

  if (!user) {
    throw new Errors.BadRequest(Errors.nonExistentEmail);
  }

  const hashedInput = hashPassword(password);
  if (user.password !== hashedInput) {
    user.numFailedPasswordsSinceLastLogin += 1;
    throw new Errors.BadRequest(Errors.passwordIncorrect);
  }

  user.numSuccessfulLogins += 1;
  user.numFailedPasswordsSinceLastLogin = 0;

  const sessionId = createSession(user.userId);
  return { userId: user.userId, sessionId };
}

/**
 * Logs out a registered user by invalidating their session
 *
 * @param {string} sessionId - The session ID of the user attempting to log out
 *
 * @returns {EmptyObject} - Returns an empty object '{}' on success
 */
export function adminAuthLogout(sessionId: string): EmptyObject {
  const session = getData().sessions.find(s => s.sessionId === sessionId);

  if (!session) {
    throw new Errors.Unauthorised(Errors.emptyInvalidSession);
  }

  if (!session.isActive) {
    throw new Errors.Unauthorised(Errors.inactiveSession);
  }

  session.isActive = false;
  return { };
}

/**
 * Given an admin user's userId, return details about the user.
 * "`name`" is the first and last name concatenated with a single space between them.
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - unique identifier of user
 * @returns {UserDetailsResponse} - returns an object containing details of the user
*/
export function adminUserDetails(sessionId: string, userId: number): UserDetailsResponse {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const user = getUser(userId).user as UserData;
  const userDetails: PublicUserDetails = {
    userId: user.userId,
    name: user.nameFirst.concat(' ', user.nameLast),
    email: user.email,
    numSuccessfulLogins: user.numSuccessfulLogins,
    numFailedPasswordsSinceLastLogin: user.numFailedPasswordsSinceLastLogin,
  };

  return { user: userDetails };
}

/**
 * Given details relating to a password change, update the password of a logged in user.
 *
 * @param {string} sessionId - The session ID of the requesting user
 * @param {number} userId - unique identifier of user
 * @param {string} oldPassword - The user's old password
 * @param {string} newPassword - The user's new password
 *
 * @returns {EmptyObject} returns an empty object '{}'
 */
export function adminUserPasswordUpdate(
  sessionId: string,
  userId: number,
  oldPassword: string,
  newPassword: string
): EmptyObject {
  const sessionUserId = validateSession(sessionId);

  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const user = getUser(userId).user as UserData;

  const hashedOldPassword = hashPassword(oldPassword);
  const hashedNewPassword = hashPassword(newPassword);

  if (hashedOldPassword !== user.password) {
    throw new Errors.BadRequest(Errors.oldPasswordIncorrect);
  }

  if (hashedOldPassword === hashedNewPassword) {
    throw new Errors.BadRequest(Errors.matchingOldNewPassword);
  }

  if (user.passwordHistory.includes(hashedNewPassword)) {
    throw new Errors.BadRequest(Errors.passwordUsedBefore);
  }

  if (newPassword.length < 8) {
    throw new Errors.BadRequest(Errors.passwordTooShort);
  }

  if (!authPasswordRegex.test(newPassword)) {
    throw new Errors.BadRequest(Errors.passwordInvalid);
  }

  user.passwordHistory.push(user.password);
  user.password = hashedNewPassword;
  return {};
}

/**
  * Given an admin user's userId and a set of properties,
  * update the properties of this logged in admin user.
  *
  * @param {string} sessionId - The session ID of the requesting user
  * @param {number} userId - The user's unique identifier
  * @param {string} email - The user's email used for register
  * @param {string} nameFirst - The user's First name
  * @param {string} nameLast - The user's last name
  *
  * @returns {EmptyObject} - An empty object
*/
export function adminUserDetailsUpdate(
  sessionId: string,
  userId: number,
  email: string,
  nameFirst: string,
  nameLast: string
): EmptyObject {
  const sessionUserId = validateSession(sessionId);
  if (sessionUserId === undefined) {
    throw new Errors.Unauthorised(Errors.badSession);
  }

  const user = getUser(userId).user as UserData;

  if ((email !== user.email) && getUserFromEmail(email).user) {
    throw new Errors.BadRequest(Errors.emailExists);
  }

  if (!validator.isEmail(email)) {
    throw new Errors.BadRequest(Errors.invalidEmail);
  }

  const nameValid = authNameValidRegex;
  if (!nameValid.test(nameFirst) || nameFirst.length < 2 || nameFirst.length > 20) {
    throw new Errors.BadRequest(Errors.invalidFirstName);
  }

  if (!nameValid.test(nameLast) || nameLast.length < 2 || nameLast.length > 20) {
    throw new Errors.BadRequest(Errors.invalidLastName);
  }

  user.email = email;
  user.nameFirst = nameFirst;
  user.nameLast = nameLast;

  return {};
}
