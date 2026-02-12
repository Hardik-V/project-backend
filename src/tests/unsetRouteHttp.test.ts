import { expect, test } from '@jest/globals';
import { requestClear, requestUnsetRoute } from '../wrappers';

describe('test 404 route', () => {
  beforeEach(() => {
    requestClear();
  });

  test('for 404', () => {
    const response = requestUnsetRoute();

    expect(response.statusCode).toBe(404);
    expect(response.body).toStrictEqual({ error: expect.any(String) });
  });
});
