const missions = ['m1', 'm2', 'm3'];
const banner = ['radio', 'courier'];
const actions = {hero:'support', teacher:'guard', welder:'slash', radio:'signal', courier:'dash'};
const day = 86_400_000;

export function fresh() {
  return {name:'', avatar:'f', lang:'ru', completed:[], owned:['hero','teacher'],
    party:['hero','teacher'], tickets:0, exp:0, levels:{hero:1, teacher:1}, seen:[], reviews:{}, daily:''};
}

function recruit(state, id) {
  state.owned.push(id);
  state.levels[id] = 1;
}

export function finishMission(state, lessonId) {
  if (lessonId !== missions[state.completed.length] || !missions.includes(lessonId)) return false;
  state.completed.push(lessonId);
  state.exp++;
  if (lessonId === 'm1') recruit(state, 'welder');
  if (lessonId === 'm2') state.tickets++;
  return true;
}

export function pull(state, rng = Math.random) {
  const available = banner.filter(id => !state.owned.includes(id));
  if (state.tickets < 1 || !available.length) return null;
  const id = available[Math.floor(rng() * available.length)];
  if (!id) return null;
  state.tickets--;
  recruit(state, id);
  return id;
}

export function spendExp(state, heroId) {
  if (state.exp < 1 || !state.owned.includes(heroId)) return false;
  state.exp--;
  state.levels[heroId]++;
  return true;
}

// UI contract: correct/wrong count attempts, streak counts consecutive correct
// attempts; due is the next review time in epoch milliseconds (inclusive).
export function review(state, entryId, correct, now = Date.now()) {
  if (typeof entryId !== 'string' || !entryId || entryId in Object.prototype ||
      typeof correct !== 'boolean' || !Number.isFinite(now)) return false;
  const record = state.reviews[entryId] ??= {correct:0, wrong:0, streak:0, due:now};
  if (!state.seen.includes(entryId)) state.seen.push(entryId);
  if (correct) {
    record.correct++;
    record.streak++;
    record.due = now + [1,3,7,14,30][Math.min(record.streak - 1, 4)] * day;
  } else {
    record.wrong++;
    record.streak = 0;
    record.due = now;
  }
  return true;
}

// dateKey is the local calendar day, YYYY-MM-DD. A clock rollback cannot
// grant another reward for a previously completed day.
export function finishDaily(state, dateKey) {
  if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || dateKey <= state.daily) return false;
  const time = Date.parse(dateKey + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== dateKey) return false;
  state.daily = dateKey;
  state.exp++;
  return true;
}

export function battle(party, stepIndex, levels) {
  const members = party.filter(id => Object.hasOwn(actions, id));
  const step = Number.isSafeInteger(stepIndex) && stepIndex >= 0 ? stepIndex : 0;
  const actor = members[step % members.length] ?? 'hero';
  let wave = 1 + Math.floor(step / 3);
  if (levels) {
    // Abstract cleared distance: recruited attackers and EXP advance combat only.
    const strength = {hero:1, teacher:1, welder:3, radio:2, courier:2};
    let distance = 0;
    for (let turn=0; turn<=step; turn++) {
      const unit=members[turn % members.length] ?? 'hero';
      distance += strength[unit] + Math.max(0,(levels[unit] || 1)-1);
    }
    wave = 1 + Math.floor(distance/5);
  }
  return {actor, wave, action:actions[actor]};
}
