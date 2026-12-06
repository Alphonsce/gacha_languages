// Fixed keys keep saved or unknown character IDs inside the bundled roster.
const roster = new Set(['teacher', 'welder', 'courier', 'radio', 'hero-f', 'hero-m']);
function key(id, avatar) {
  return roster.has(id) ? id : avatar === 'm' ? 'hero-m' : 'hero-f';
}
export const portrait = (id, avatar = 'f') => './art/cards/' + key(id, avatar) + '.webp';
export const sprite = (id, avatar = 'f') => './art/' + key(id, avatar) + '.svg';
