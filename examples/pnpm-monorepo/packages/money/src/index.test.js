import { test } from 'node:test';
import assert from 'node:assert/strict';
import { format } from './index.js';

test('formatea céntimos', () => assert.equal(format(1999), '19.99 EUR'));
