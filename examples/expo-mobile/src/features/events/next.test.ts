import { nextEvent } from './next';

test('sin eventos no hay próximo', () => {
  expect(nextEvent([])).toBeUndefined();
});
