import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminAuthLogin,
  requestAdminUserDetails,
  requestClear
} from '../wrappers';

describe('adminAuthLogin HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const { body: { session: sessionId } } = requestAdminAuthRegister(
      'user@example.com',
      'Password123',
      'firstName',
      'lastName'
    );
    return { sessionId };
  };

  test('returns an error when email does not exist', () => {
    const response = requestAdminAuthLogin('non-existent@example.com', 'Password');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when password is incorrect for the given email', () => {
    setup();
    const response = requestAdminAuthLogin('user@example.com', 'wrongPassword');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns userId on successful login with correct email and password', () => {
    setup();
    const response = requestAdminAuthLogin('user@example.com', 'Password123');
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({ session: expect.any(String) });
  });

  test('successful login increments numSuccessfulLogins', () => {
    setup();
    const loginResponse = requestAdminAuthLogin('user@example.com', 'Password123');

    let userDetailsResponse = requestAdminUserDetails(loginResponse.body.session);
    expect(userDetailsResponse.body.user.numSuccessfulLogins).toBe(2);

    const secondLoginResponse = requestAdminAuthLogin('user@example.com', 'Password123');
    userDetailsResponse = requestAdminUserDetails(secondLoginResponse.body.session);
    expect(userDetailsResponse.body.user.numSuccessfulLogins).toBe(3);
  });

  test('failed login increments numFailedPasswordSinceLogin', () => {
    const { sessionId } = setup();

    requestAdminAuthLogin('user@example.com', 'wrongPassword');
    let userDetailsResponse = requestAdminUserDetails(sessionId);
    expect(userDetailsResponse.body.user.numFailedPasswordsSinceLastLogin).toBe(1);

    requestAdminAuthLogin('user@example.com', 'wrongPassword');
    userDetailsResponse = requestAdminUserDetails(sessionId);
    expect(userDetailsResponse.body.user.numFailedPasswordsSinceLastLogin).toBe(2);
  });

  test('numFailedPasswordSinceLogin resets after successful login', () => {
    const { sessionId } = setup();
    requestAdminAuthLogin('user@example.com', 'wrongPassword');

    let userDetailsResponse = requestAdminUserDetails(sessionId);
    expect(userDetailsResponse.body.user.numFailedPasswordsSinceLastLogin).toBe(1);

    const loginResponse = requestAdminAuthLogin('user@example.com', 'Password123');
    userDetailsResponse = requestAdminUserDetails(loginResponse.body.session);
    expect(userDetailsResponse.body.user.numFailedPasswordsSinceLastLogin).toBe(0);
  });

  test('logs in and creates separate session IDs for same user for different places', () => {
    setup();
    const firstLoginResponse = requestAdminAuthLogin('user@example.com', 'Password123');
    expect(firstLoginResponse.statusCode).toBe(200);
    expect(firstLoginResponse.body).toStrictEqual({ session: expect.any(String) });

    const secondLoginResponse = requestAdminAuthLogin('user@example.com', 'Password123');
    expect(secondLoginResponse.statusCode).toBe(200);
    expect(secondLoginResponse.body).toStrictEqual({ session: expect.any(String) });

    expect(firstLoginResponse.body.session).not.toBe(secondLoginResponse.body.session);
  });
});
