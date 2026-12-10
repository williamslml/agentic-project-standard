import { expect, test } from 'vitest';

test('una fecha válida', () => {
  expect(Number.isNaN(new Date('2026-01-01').getTime())).toBe(false);
});
