const { test } = require('node:test');
const assert = require('node:assert/strict');
const { dateKey, parseDate, shiftDate } = require('../.test-build/utils/dateUtils.js');
const { emptyEntry, hasContent, validEntry } = require('../.test-build/models/DiaryEntry.js');

test('an entry just after midnight keeps its local calendar day', () => {
  assert.equal(dateKey(new Date(2026, 0, 1, 0, 5)), '2026-01-01');
  assert.equal(dateKey(new Date(2026, 0, 1, 23, 55)), '2026-01-01');
});

test('date navigation crosses leap days and year boundaries', () => {
  assert.equal(shiftDate('2024-03-01', -1), '2024-02-29');
  assert.equal(shiftDate('2025-02-28', 1), '2025-03-01');
  assert.equal(shiftDate('2025-12-31', 1), '2026-01-01');
});

test('local date navigation survives daylight saving transitions', () => {
  for (const day of ['2026-03-08', '2026-11-01']) {
    assert.equal(shiftDate(shiftDate(day, 1), -1), day);
    assert.equal(parseDate(day).getHours(), 12);
  }
});

test('invalid dates are rejected instead of silently rolling over', () => {
  for (const key of ['2026-02-29', '2026-04-31', '2026-13-01', '2026-1-01', '']) {
    assert.throws(() => parseDate(key), /Invalid date/);
    assert.equal(validEntry(emptyEntry(key)), false);
  }
});

test('blank entries and whitespace stay out of history', () => {
  const entry = emptyEntry('2026-05-01');
  assert.equal(validEntry(entry), true);
  assert.equal(hasContent(entry), false);
  assert.equal(hasContent({...entry, whatsGoingOn: '  ', positiveThings: [' ', ''], manifestation: '\n'}), false);
});

test('each journal section counts independently', () => {
  const entry = emptyEntry('2026-05-01');
  for (const section of [{whatsGoingOn: 'Today'}, {positiveThings: ['', 'Kindness']}, {manifestation: 'Tomorrow'}]) {
    assert.equal(hasContent({...entry, ...section}), true);
  }
});

test('malformed imported entries fail validation', () => {
  const entry = emptyEntry('2026-05-01');
  for (const override of [{positiveThings: [42]}, {positiveThings: null}, {updatedAt: 123}, {whatsGoingOn: undefined}]) {
    assert.equal(validEntry({...entry, ...override}), false);
  }
  assert.equal(validEntry(null), false);
});

test('editing one day does not mutate another day', () => {
  const first = emptyEntry('2026-05-01');
  const next = emptyEntry('2026-05-02');
  first.positiveThings.push('A walk');
  assert.deepEqual(next.positiveThings, []);
});
