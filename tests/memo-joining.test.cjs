const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../application-status.html'), 'utf8');
const start = html.indexOf('        function getMemoJoiningText(');
const end = html.indexOf('        function sanitizeFileName', start);
const ctx = { MEMO_CONFIG: { joiningFrom: '05.08.2026', joiningTo: '10.08.2026' } };
vm.createContext(ctx);
vm.runInContext(html.slice(start, end), ctx);

test('memo uses preset dates when API dates are absent and omits empty deadline', () => {
  for (const form of [{}, { joining_from: null, joining_to: '', joining_deadline_time: null }]) {
    assert.equal(ctx.getMemoJoiningText(form), 'Date of Joining: from 05.08.2026 TO 10.08.2026');
  }
});

test('memo uses saved dates and formats the deadline as by 4 PM', () => {
  assert.equal(ctx.getMemoJoiningText({ joining_from: '2026-12-20', joining_to: '2026-12-22', joining_deadline_time: '16:00:00' }),
    'Date of Joining: from 20.12.2026 TO 22.12.2026 by 4 PM');
  assert.ok(ctx.getMemoJoiningText({ joining_deadline_time: '09:30' }).endsWith(' by 9:30 AM'));
  assert.ok(ctx.getMemoJoiningText({ joining_deadline_time: '00:00' }).endsWith(' by 12 AM'));
});

test('memo shows only the API from date when the to date is absent', () => {
  for (const to of [undefined, null, '']) {
    assert.equal(ctx.getMemoJoiningText({ joining_from: '2026-08-06', joining_to: to, joining_deadline_time: '25:00' }),
      'Date of Joining: 06.08.2026');
  }
});

test('memo shows equal API dates once and preserves the deadline', () => {
  assert.equal(ctx.getMemoJoiningText({ joining_from: '2026-12-20', joining_to: '2026-12-20', joining_deadline_time: '16:00' }),
    'Date of Joining: 20.12.2026 by 4 PM');
});

test('memo shows only the API to date as the latest joining date', () => {
  for (const from of [undefined, null, '']) {
    assert.equal(ctx.getMemoJoiningText({ joining_from: from, joining_to: '2026-12-22' }),
      'Date of Joining: on or before 22.12.2026');
  }
});
