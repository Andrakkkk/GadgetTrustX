import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateEmail, validateName } from '../../src/utils/validation.js';

for (const [id, size, valid] of [
  ['01', 1, false], ['02', 2, true], ['03', 70, true], ['04', 71, false],
]) {
  test('F02-' + id + ' trimmed name length ' + size, () => {
    const name = 'A'.repeat(size);
    const result = validateName(' ' + name + ' ');
    assert.equal(result.isValid, valid);
    if (valid) assert.equal(result.sanitized, name);
    else assert.match(result.error, size === 1 ? /minimal 2/ : /maksimal 70/);
  });
}

for (const [id, size, valid] of [['06', 100, true], ['07', 101, false]]) {
  test('F03-' + id + ' email length ' + size, () => {
    const suffix = '@' + 'b'.repeat(40) + '.test';
    const email = 'a'.repeat(size - suffix.length) + suffix;
    const result = validateEmail(email);
    assert.equal(result.isValid, valid);
    if (valid) assert.equal(result.sanitized, email);
    else assert.match(result.error, /maksimal 100/);
  });
}
