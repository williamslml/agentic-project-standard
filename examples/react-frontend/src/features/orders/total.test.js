import { expect, test } from 'vitest';
import { total } from './total.js';

test('suma los pedidos', () => {
  expect(total([{ total: 2 }, { total: 3 }])).toBe(5);
});
