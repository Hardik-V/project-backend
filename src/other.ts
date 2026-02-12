import { getData } from './dataStore';
import { EmptyObject } from './types';

/**
 * Reset the state of the application back to the start
 *
 * @returns {EmptyObject} returns an empty object
 */
export function clear(): EmptyObject {
  const data = getData();
  data.users = [];
  data.quizzes = [];
  data.sessions = [];
  data.games = [];
  data.players = [];

  return { };
}

/**
 * Reset non-persistent database properties
 *
 * @returns {EmptyObject} returns an empty object
 */
export function clearServer(): EmptyObject {
  const data = getData();
  data.sessions = [];
  data.games = [];
  data.players = [];

  return { };
}
