import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminUserPasswordUpdate,
  requestAdminAuthRegister,
  requestClear
} from '../wrappers';

describe('adminUserPasswordUpdate', () => {
  beforeEach(() => {
    requestClear();
  });

  const setup = () => {
    const user = requestAdminAuthRegister('test@gmail.com', 'abc12345', 'John', 'Doe');
    return { sessionId: user.body.session };
  };

  test('Check correct return type', () => {
    const { sessionId } = setup();
    const response = requestAdminUserPasswordUpdate('abc12345', 'newPass123', sessionId);

    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({});
  });

  test('valid inputs', () => {
    const { sessionId } = setup();
    const response = requestAdminUserPasswordUpdate('abc12345', 'newPass123', sessionId);

    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({});
  });

  test('old password incorrect', () => {
    const { sessionId } = setup();
    const response = requestAdminUserPasswordUpdate('wrongPass', 'newPass123', sessionId);

    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('old password and new password match exactly', () => {
    const { sessionId } = setup();
    const response = requestAdminUserPasswordUpdate('abc12345', 'abc12345', sessionId);

    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('new password already used before', () => {
    const { sessionId } = setup();
    requestAdminUserPasswordUpdate('abc12345', 'newPass123', sessionId);
    const response = requestAdminUserPasswordUpdate('newPass123', 'abc12345', sessionId);

    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('new password too short', () => {
    const { sessionId } = setup();
    const response = requestAdminUserPasswordUpdate('abc12345', 'short', sessionId);

    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('new password missing number', () => {
    const { sessionId } = setup();
    const response = requestAdminUserPasswordUpdate('abc12345', 'OnlyLetters', sessionId);

    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('new password missing letter', () => {
    const { sessionId } = setup();
    const response = requestAdminUserPasswordUpdate('abc12345', '12345678', sessionId);

    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('test for invalid session', () => {
    const response = requestAdminUserPasswordUpdate('abc12345', 'newPass123', '');

    expect(response.statusCode).toBe(401);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });
});
