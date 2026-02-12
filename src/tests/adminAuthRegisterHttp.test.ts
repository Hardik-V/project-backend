import { expect, beforeEach, test } from '@jest/globals';
import {
  requestAdminAuthRegister,
  requestClear
} from '../wrappers';

describe('adminAuthRegister HTTP tests', () => {
  beforeEach(() => {
    requestClear();
  });

  test('returns an error when email is already registered', () => {
    requestAdminAuthRegister('user@example.com', 'Password1', 'David', 'Smith');
    const response = requestAdminAuthRegister('user@example.com', 'Password1', 'David', 'Smith');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when email is in an invalid format', () => {
    const response = requestAdminAuthRegister('invalid-email', 'Password1', 'David', 'Smith');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when password is less than 8 characters', () => {
    const response = requestAdminAuthRegister('user@example.com', 'P', 'David', 'Smith');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when password does not have at least one number', () => {
    const response = requestAdminAuthRegister('user@example.com', 'Password', 'David', 'Smith');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when password does not have at least one letter', () => {
    const response = requestAdminAuthRegister('user@example.com', '123456789', 'David', 'Smith');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when first name is too short', () => {
    const response = requestAdminAuthRegister('user@example.com', 'Password1', 'D', 'Smith');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when first name is too long', () => {
    const response = requestAdminAuthRegister(
      'user@example.com', 'Password1', 'DavidDavidDavidDavidD', 'Smith'
    );
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when first name contains invalid characters', () => {
    const response = requestAdminAuthRegister('user@example.com', 'Password1', '@David', 'Smith');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when last name is too short', () => {
    const response = requestAdminAuthRegister('user@example.com', 'Password1', 'David', 'S');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when last name is too long', () => {
    const response = requestAdminAuthRegister(
      'user@example.com', 'Password1', 'David', 'SmithSmithSmithSmithS'
    );
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns an error when last name contains invalid characters', () => {
    const response = requestAdminAuthRegister('user@example.com', 'Password1', 'David', '@Smith');
    expect(response.statusCode).toBe(400);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });

  test('returns userId and sessionId on successful registration with valid inputs', () => {
    const response = requestAdminAuthRegister('user@example.com', 'Password123', 'David', 'Smith');
    expect(response.statusCode).toBe(200);
    expect(response.body).toStrictEqual({
      session: expect.any(String)
    });
  });
});
