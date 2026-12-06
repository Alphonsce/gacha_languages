import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh, finishMission, pull, spendExp, review, finishDaily, battle} from '../web/game.mjs';

test('new profiles share no mutable state and survive JSON round trips', () => {
  const state = fresh();
  assert.equal(state.lang, 'ru');
  assert.deepEqual(state.owned, ['hero','teacher']);
  assert.deepEqual(state.party, state.owned);
  state.party.pop();
  assert.equal(fresh().party.length, 2);
  assert.equal(state.owned.length, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(state)), state);
});

for (const [roll, id] of [[0,'radio'], [0.4999,'radio'], [0.5,'courier'], [0.9999,'courier']]) {
  test('full mission and banner path: roll ' + roll, () => {
    const s = fresh();
    assert.equal(pull(s), null);
    assert.equal(finishMission(s,'m2'), false);
    assert.equal(finishMission(s,'invalid'), false);
    assert.equal(finishMission(s,'m1'), true);
    assert.equal(finishMission(s,'m1'), false);
    assert.deepEqual(s.owned, ['hero','teacher','welder']);
    assert.equal(s.tickets, 0);
    finishMission(s,'m2');
    finishMission(s,'m2');
    assert.equal(s.tickets, 1);
    assert.equal(pull(s, () => roll), id);
    assert.equal(pull(s), null);
    s.party = ['welder', id];
    finishMission(s,'m3');
    assert.deepEqual(s.completed, ['m1','m2','m3']);
    assert.equal(s.exp, 3);
    assert.equal(spendExp(s,'missing'), false);
    for (const hero of ['teacher','welder',id]) {
      assert.equal(spendExp(s,hero), true);
      assert.equal(s.levels[hero], 2);
    }
    assert.equal(spendExp(s,id), false);
    assert.equal(s.exp, 0);
  });
}

test('spaced reviews count recognition and mistakes without changing combat or granting rewards', () => {
  const s = fresh(), t = 5000, day = 86400000;
  review(s,'hallo',true,t);
  assert.deepEqual(s.reviews.hallo, {correct:1, wrong:0, streak:1, due:t+day});
  review(s,'hallo',true,t+day);
  assert.equal(s.reviews.hallo.due, t+4*day);
  review(s,'hallo',false,t+4*day);
  assert.deepEqual(s.reviews.hallo, {correct:2, wrong:1, streak:0, due:t+4*day});
  review(s,'hallo',true,t+4*day);
  assert.equal(s.reviews.hallo.due, t+5*day);
  assert.deepEqual(s.seen,['hallo']);
  assert.equal(review(s,'__proto__',true),false);
  assert.equal(s.exp,0);
});

test('daily reward is once per local date, including reload and clock rollback', () => {
  let s = fresh();
  for (const bad of ['', '2026-02-31', undefined]) assert.equal(finishDaily(s,bad),false);
  assert.equal(finishDaily(s,'2026-12-05'),true);
  s = JSON.parse(JSON.stringify(s));
  assert.equal(finishDaily(s,'2026-12-05'),false);
  assert.equal(finishDaily(s,'2026-12-04'),false);
  assert.equal(finishDaily(s,'2026-12-06'),true);
  assert.equal(s.exp,2);
});

test('battle rotates party members independently of learning state', () => {
  const party = Object.freeze(['welder','radio']);
  assert.deepEqual(battle(party,0),{actor:'welder',action:'slash',wave:1});
  assert.deepEqual(battle(party,3),{actor:'radio',action:'signal',wave:2});
  assert.deepEqual(battle([],0),battle(['hero'],0));
});

test('EXP levels and attackers improve combat distance only', ()=>{
  const weak=battle(['hero'],4,{hero:1}), strong=battle(['hero'],4,{hero:4});
  assert.ok(strong.wave>weak.wave);
  assert.ok(battle(['welder'],4,{welder:1}).wave>weak.wave);
});
