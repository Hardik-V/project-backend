import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestAdminUserDetailsUpdate,
  requestAdminUserDetails,
  requestClear
} from '../wrappers';

describe('adminUserDetailsUpdate HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const user1 = requestAdminAuthRegister('test1@gmail.com', 'password1', 'John', 'Smith');
    const user2 = requestAdminAuthRegister('test2@gmail.com', 'password1', 'Jane', 'Doe');
    return {
      sessionId1: user1.body.session,
      sessionId2: user2.body.session
    };
  };

  test('returns empty response for valid update', () => {
    const { sessionId1 } = setup();
    const response = requestAdminUserDetailsUpdate('valid@gmail.com', 'Joe', 'Public', sessionId1);
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({});
  });

  test('returns an error when email is already in use', () => {
    const { sessionId1, sessionId2 } = setup();
    const user2Details = requestAdminUserDetails(sessionId2).body.user;
    const response = requestAdminUserDetailsUpdate(user2Details.email, 'Joe', 'Public', sessionId1);
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error for invalid email format', () => {
    const { sessionId1 } = setup();
    const response = requestAdminUserDetailsUpdate('Invalid Email', 'Joe', 'Public', sessionId1);
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error for invalid first name', () => {
    const { sessionId1 } = setup();
    const invalidNames = ['Joe!', 'J', 'JoeJoeJoeJoeJoeJoeJoe'];
    invalidNames.forEach(nameFirst => {
      const response = requestAdminUserDetailsUpdate(
        'valid@gmail.com', nameFirst, 'Public', sessionId1
      );
      expect(response.statusCode).toBe(400);
      expect(response.body).toStrictEqual({ error: expect.any(String) });
    });
  });

  test('returns an error for invalid last name', () => {
    const { sessionId1 } = setup();
    const invalidNames = ['Public!', 'P', 'PublicPublicPublicPublic'];
    invalidNames.forEach(nameLast => {
      const response = requestAdminUserDetailsUpdate(
        'valid@gmail.com', 'Joe', nameLast, sessionId1
      );
      expect(response.statusCode).toBe(400);
      expect(response.body).toStrictEqual({ error: expect.any(String) });
    });
  });

  test('returns updated user details after valid update', () => {
    const { sessionId1 } = setup();
    requestAdminUserDetailsUpdate('valid@gmail.com', 'Joe', 'Public', sessionId1);
    const response = requestAdminUserDetails(sessionId1);

    expect(response.statusCode).toBe(200);
    expect(response.body.user).toHaveProperty('name', 'Joe Public');
    expect(response.body.user).toHaveProperty('email', 'valid@gmail.com');
  });

  test('returns an error when session is invalid', () => {
    const response = requestAdminUserDetailsUpdate('valid@gmail.com', 'Joe', 'Public', '');
    expect(response.statusCode).toBe(401);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });
});
