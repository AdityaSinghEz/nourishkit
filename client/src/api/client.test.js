import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request, toQueryString } from './client.js';

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe('toQueryString', () => {
  it('returns an empty string for no params', () => {
    expect(toQueryString({})).toBe('');
  });

  it('repeats the key for arrays', () => {
    expect(toQueryString({ tag: ['quick', 'budget'], page: 2 })).toBe('?tag=quick&tag=budget&page=2');
  });
});

describe('request', () => {
  it('sends the login token and returns parsed JSON', async () => {
    window.localStorage.setItem('nourishkit.token', 'abc123');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ hello: 'world' }) });
    vi.stubGlobal('fetch', fetchMock);

    const result = await request('/api/auth/me');

    expect(result).toEqual({ hello: 'world' });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc123');
  });

  it('turns an error response into an ApiError with the server message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ error: { message: 'Email taken', details: { email: 'Email taken' } } }),
      }),
    );

    await expect(request('/api/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 409,
      message: 'Email taken',
      details: { email: 'Email taken' },
    });
  });

  it('explains network failures in plain words', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = await request('/api/recipes').catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toMatch(/cannot reach the server/i);
  });
});
