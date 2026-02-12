import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminAuthLogin,
  requestAdminAuthLogout,
  requestClear
} from '../wrappers';

const setup = () => {
  return requestAdminAuthRegister('user@example.com', 'Password123', 'firstName', 'lastName')
    .body.session;
};

beforeEach(() => {
  requestClear();
});

describe('adminAuthLogout HTTP tests', () => {
  test('logs out succesfully when given a valid session ID', () => {
    setup();
    const loginResult = requestAdminAuthLogin('user@example.com', 'Password123').body;

    expect(loginResult).toStrictEqual({
      session: expect.any(String),
    });

    const logoutResult = requestAdminAuthLogout(loginResult.session).body;
    expect(logoutResult).toStrictEqual({ });

    const secondLogoutResult = requestAdminAuthLogout(loginResult.session);
    expect(secondLogoutResult.statusCode).toBe(401);
    expect(secondLogoutResult.body).toStrictEqual({ error: expect.any(String) });
  });

  test('logout with an invalid session returning errors', () => {
    const result = requestAdminAuthLogout('invalid-session-id');
    expect(result.statusCode).toBe(401);
    expect(result.body).toStrictEqual({ error: expect.any(String) });
  });

  test('logging in again after logout returns new session ID', () => {
    setup();
    const loginResult = requestAdminAuthLogin('user@example.com', 'Password123');
    const firstSessionId = loginResult.body.session;

    requestAdminAuthLogout(firstSessionId);

    const newLoginResult = requestAdminAuthLogin('user@example.com', 'Password123');
    expect(newLoginResult.body.session).not.toBe(firstSessionId);
  });
});
