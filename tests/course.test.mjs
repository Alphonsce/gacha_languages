import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons, entries} from '../web/course.mjs';
import {battle} from '../web/game.mjs';

test('missions reference bilingual dictionary entries and valid exercise data', () => {
  assert.deepEqual(lessons.map(l => l.id), ['m1','m2','m3']);
  const ids = new Set(entries.map(e => e.id));
  assert.equal(ids.size, entries.length);
  for (const e of entries) for (const key of ['de','ru','en','example']) assert.ok(e[key]?.trim());
  const steps = new Set();
  for (const l of lessons) {
    assert.ok(l.title.ru && l.title.en && l.steps.length >= 4 && l.steps.length <= 8);
    for (const s of l.steps) {
      assert.ok(s.id && !steps.has(s.id)); steps.add(s.id);
      assert.ok(ids.has(s.entry) && s.de && s.prompt.ru && s.prompt.en);
      assert.ok(['learn','choice','tiles','type','speak','listen'].includes(s.kind));
      if (['choice','listen'].includes(s.kind)) {
        assert.ok(s.options.length >= 2 && s.options.every(o => o.ru && o.en));
        assert.ok(Number.isInteger(s.correct) && s.options[s.correct]);
      }
      if (s.kind === 'type') assert.ok(s.answer?.every(a => a.trim()) && s.answer.length);
      if (s.kind === 'tiles') assert.ok(s.tokens?.every(t => t.trim()) && s.tokens.length);
    }
  }
});

test('different parties produce different battle turns without changing lesson order', () => {
  const snapshot = JSON.stringify(lessons);
  const simulate = party => lessons.flatMap(l => l.steps.map((step, i) => [step.id,battle(party,i)]));
  const a = simulate(['hero','teacher']), b = simulate(['welder','radio']);
  assert.deepEqual(a.map(x=>x[0]), b.map(x=>x[0]));
  assert.notDeepEqual(a.map(x=>x[1]), b.map(x=>x[1]));
  assert.equal(JSON.stringify(lessons), snapshot);
});
