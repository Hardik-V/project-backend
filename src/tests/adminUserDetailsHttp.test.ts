import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminUserDetails,
  requestClear
} from '../wrappers';

describe('adminUserDetails HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const response = requestAdminAuthRegister('test@gmail.com', '123abc!@#', 'John', 'Doe');
    return { sessionId: response.body.session };
  };

  test('returns an error when session is invalid', () => {
    const response = requestAdminUserDetails('');
    expect(response.statusCode).toBe(401);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns correct user details for valid session and userId', () => {
    const { sessionId } = setup();
    const response = requestAdminUserDetails(sessionId);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({
      user: {
        userId: expect.any(Number),
        name: 'John Doe',
        email: 'test@gmail.com',
        numSuccessfulLogins: expect.any(Number),
        numFailedPasswordsSinceLastLogin: expect.any(Number),
      }
    });
  });
});
