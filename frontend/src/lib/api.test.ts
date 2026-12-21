import axios from 'axios';
import { describe, expect, it } from 'vitest';
import { errorMessage, fieldErrors, isUnauthorized } from './api';

/** Builds an object that axios recognises as one of its own errors. */
function axiosError(data: unknown, status = 400) {
  return Object.assign(new Error('request failed'), {
    isAxiosError: true,
    response: { status, data },
  });
}

describe('errorMessage', () => {
  it('prefers the first field validation message', () => {
    const error = axiosError({
      message: 'Validation failed',
      fieldErrors: { startDate: 'Start date is required', guests: 'At least one guest' },
    });
    expect(errorMessage(error)).toBe('Start date is required');
  });

  it('falls back to the envelope message', () => {
    expect(errorMessage(axiosError({ message: 'This booking is already fully paid' }))).toBe(
      'This booking is already fully paid',
    );
  });

  it('reports an unreachable server distinctly', () => {
    const error = Object.assign(new Error('network'), {
      isAxiosError: true,
      code: 'ERR_NETWORK',
      response: undefined,
    });
    expect(errorMessage(error)).toBe('Cannot reach the server. Please check your connection.');
  });

  it('maps status codes when the body carries no message', () => {
    expect(errorMessage(axiosError({}, 401))).toBe('Please sign in to continue.');
    expect(errorMessage(axiosError({}, 403))).toBe('You do not have permission to do that.');
  });

  it('stays generic for anything unexpected', () => {
    expect(errorMessage(new Error('boom'))).toBe('Something went wrong. Please try again.');
    expect(errorMessage(undefined)).toBe('Something went wrong. Please try again.');
  });
});

describe('fieldErrors', () => {
  it('extracts the field map', () => {
    expect(fieldErrors(axiosError({ fieldErrors: { slug: 'Already taken' } }))).toEqual({
      slug: 'Already taken',
    });
  });

  it('returns an empty object when there is nothing to extract', () => {
    expect(fieldErrors(new Error('boom'))).toEqual({});
    expect(fieldErrors(axiosError({ message: 'no fields' }))).toEqual({});
  });
});

describe('isUnauthorized', () => {
  it('recognises only 401 responses', () => {
    expect(isUnauthorized(axiosError({}, 401))).toBe(true);
    expect(isUnauthorized(axiosError({}, 403))).toBe(false);
    expect(isUnauthorized(new Error('boom'))).toBe(false);
  });

  it('never claims axios errors are ours when they are not', () => {
    expect(axios.isAxiosError(new Error('plain'))).toBe(false);
  });
});
