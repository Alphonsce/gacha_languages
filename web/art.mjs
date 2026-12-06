// Fixed keys keep saved or unknown character IDs inside the bundled roster.
const roster = new Set(['teacher', 'welder', 'courier', 'radio', 'hero-f', 'hero-m']);
function key(id, avatar) {
  return roster.has(id) ? id : avatar === 'm' ? 'hero-m' : 'hero-f';
}
export const portrait = (id, avatar = 'f') => './art/cards/' + key(id, avatar) + '.webp';
export const sprite = (id, avatar = 'f') => './art/patrol/' + key(id, avatar) + '.webp';

const foes = {
  hound: ['Пепельная гончая', 'Ash hound'],
  wraith: ['Ночной вестник', 'Night herald'],
  alpha: ['Страж разлома', 'Rift guardian'],
};
// Presentation only. Encounter selection must not affect the lesson or combat rewards.
export function enemyArt(mission, wave) {
  const id = wave >= 3 || (mission === 'm3' && wave >= 2) ? 'alpha'
    : (mission === 'm2' || wave === 2) ? 'wraith' : 'hound';
  const [ru, en] = foes[id];
  return {id, ru, en, url: './art/patrol/' + id + '.webp'};
}
