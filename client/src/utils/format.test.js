import { describe, expect, it } from 'vitest';
import { categoryLabel, compactParams, formatMinutes, tagLabel } from './format.js';

describe('tagLabel', () => {
  it('uses the friendly name for known goals', () => {
    expect(tagLabel('high-protein')).toBe('High Protein');
    expect(tagLabel('quick')).toBe('Quick Meals');
  });

  it('title-cases unknown tags', () => {
    expect(tagLabel('gluten-free')).toBe('Gluten Free');
  });
});

describe('categoryLabel', () => {
  it('capitalises known categories and passes unknown ones through', () => {
    expect(categoryLabel('smoothie')).toBe('Smoothie');
    expect(categoryLabel('brunch')).toBe('brunch');
  });
});

describe('formatMinutes', () => {
  it.each([
    [5, '5 min'],
    [59, '59 min'],
    [60, '1 h'],
    [65, '1 h 5 min'],
    [120, '2 h'],
  ])('formats %i minutes as "%s"', (minutes, expected) => {
    expect(formatMinutes(minutes)).toBe(expected);
  });
});

describe('compactParams', () => {
  it('drops empty values but keeps zero and non-empty arrays', () => {
    expect(
      compactParams({ q: '', tag: [], category: undefined, page: 0, sort: 'protein', ids: [1] }),
    ).toEqual({ page: 0, sort: 'protein', ids: [1] });
  });
});
