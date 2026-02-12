// Implementation based on lab08_snapnews

import { TimeoutStore } from './interfaces';
import { EmptyObject } from './types';

const timeoutStore: TimeoutStore = {
  timeouts: [],
};

/**
 * Access to timeStore database, similar to getData
 *
 * @returns {TimeoutStore} - Returns timeStore database
*/
const getTimeouts = () => timeoutStore;

/**
 * Updates the description of a quiz if the requesting user is its owner
 * If multiple startTimer are called in a nested fashion, it removes like a stack
 *
 * @param {number} gameId - The ID of the game in current play
 * @param {number} duration - Time in milliseconds to set the timeout
 * @param {() => any} callback  - function to run during timeout
 *
 * @returns {Object} - Returns an empty object
*/
export function startTimer(gameId: number, duration: number, callback: () => any): EmptyObject {
  const timeouts = getTimeouts().timeouts;

  const timeoutId = setTimeout(() => {
    callback();
    cancelTimer(gameId);
  }, duration);
  timeouts.unshift({ timeoutId, gameId });

  return { };
}

/**
 * Cancels a timer based on the gameId. If one doesn't exist, it does nothing
 *
 * @param {number} gameId - The ID of the game in current play
 *
 * @returns {Object} - Returns an empty object
*/
export function cancelTimer(gameId: number): EmptyObject {
  const timeouts = getTimeouts().timeouts;

  // if the timeout doesn't already exist we skip it
  if (timeouts.some((t) => t.gameId === gameId)) {
    const timeout = timeouts.find(t => t.gameId === gameId) as any;
    clearTimeout(timeout.timeoutid);
    timeouts.splice(timeouts.findIndex(t => t.gameId === gameId), 1);
  }

  return { };
}
