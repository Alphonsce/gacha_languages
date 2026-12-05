// Original night-shift dialogues. Goals and editorial checks: docs/curriculum.md.
const bi = (ru, en) => ({ ru, en });
const vocabulary = [
  ['hello', 'Hallo!', 'Привет!', 'Hello!', 'Hallo, Mira!'],
  ['bye', 'Tschüss!', 'Пока!', 'Bye!', 'Tschüss, Leo!'],
  ['my-name', 'Ich heiße {name}.', 'Меня зовут {name}.', 'My name is {name}.', 'Ich heiße Mira.'],
  ['i-am', 'Ich bin {name}.', 'Я — {name}.', 'I’m {name}.', 'Hallo! Ich bin Leo.'],
  ['name-du', 'Wie heißt du?', 'Как тебя зовут?', 'What’s your name? (informal)', 'Hallo! Wie heißt du?'],
  ['name-sie', 'Wie heißen Sie?', 'Как Вас зовут?', 'What’s your name? (formal)', 'Ich heiße Mira. Wie heißen Sie?'],
  ['ich', 'ich', 'я', 'I', 'Ich bin Mira.'],
  ['du', 'du', 'ты', 'you (informal singular)', 'Wie heißt du?'],
  ['sie', 'Sie', 'Вы (вежливо)', 'you (formal)', 'Wie heißen Sie?'],
  ['heissen', 'heißen', 'называться', 'to be called', 'Ich heiße Leo.'],
];
export const entries = vocabulary.map(([id, de, ru, en, example]) => ({ id, de, ru, en, example }));
const entryById = Object.fromEntries(entries.map(e => [e.id, e]));
function step(id, kind, entry, ru, en, extra = {}) {
  return { id, kind, entry, de: entryById[entry].de, prompt: bi(ru, en), ...extra };
}

export const lessons = [
  { id: 'm1', title: bi('Встреча у ворот', 'At the gate'), steps: [
    step('m1-1', 'learn', 'hello', 'Мира подходит к воротам. Послушайте, как она здоровается.', 'Mira arrives at the gate. Listen to her greeting.'),
    step('m1-2', 'learn', 'bye', 'Лео закончил смену. Вот как он прощается.', 'Leo has finished his shift. Listen to him say goodbye.', { voice: 1 }),
    step('m1-3', 'listen', 'bye', 'Послушайте дежурную. Она пришла или уходит?', 'Listen to the guard. Is she arriving or leaving?', {
      options: [bi('Пришла и здоровается', 'Arriving and saying hello'), bi('Уходит и прощается', 'Leaving and saying goodbye')], correct: 1 }),
    step('m1-4', 'choice', 'hello', 'К воротам подошёл друг. Как его поприветствовать?', 'A friend arrives at the gate. How do you greet him?', {
      options: [bi('Hallo!', 'Hallo!'), bi('Tschüss!', 'Tschüss!')], correct: 0 }),
    step('m1-5', 'type', 'bye', 'Друг уходит домой. Напишите короткое «пока».', 'Your friend is going home. Write a short “bye”.', {
      answer: ['Tschüss!', 'Tschüss', 'Tschüs', 'Tschues', 'Tschuess'] }),
  ] },
  { id: 'm2', title: bi('Имя в журнале', 'A name in the journal'), steps: [
    step('m2-1', 'learn', 'my-name', 'Назовите своё имя по образцу. Ich heiße означает «меня зовут».', 'Give your name using the model. Ich heiße means “my name is”.'),
    step('m2-2', 'learn', 'i-am', 'Можно короче: «Я — …». В немецком после ich нужен глагол bin, а затем имя.', 'A shorter introduction: ich bin means “I am”. Add your name.', { voice: 1 }),
    step('m2-3', 'listen', 'my-name', 'Послушайте нового напарника. Что он делает?', 'Listen to your new partner. What is he doing?', {
      de: 'Ich heiße Leo.', voice: 1, options: [bi('Представляется', 'Introducing himself'), bi('Прощается', 'Saying goodbye')], correct: 0 }),
    step('m2-4', 'tiles', 'my-name', 'Соберите фразу «Меня зовут…».', 'Build “My name is…”.', { tokens: ['Ich', 'heiße', '{name}'] }),
    step('m2-5', 'type', 'i-am', 'Вы у стойки регистрации. Представьтесь полным предложением.', 'You are at the registration desk. Introduce yourself in a full sentence.', {
      answer: ['Ich bin {name}', 'Ich heiße {name}', 'Ich heisse {name}'] }),
    step('m2-6', 'speak', 'my-name', 'По желанию запишите, как вы представляетесь, и сравните с образцом.', 'Optionally record your introduction and compare it with the model.'),
  ] },
  { id: 'm3', title: bi('Новый собеседник', 'A new partner'), steps: [
    step('m3-1', 'learn', 'name-du', 'В команде все на «ты». Послушайте вопрос с du.', 'The team uses informal du. Listen to the question.'),
    step('m3-2', 'learn', 'name-sie', 'К новому посетителю здесь обращаются на «Вы»: Sie с большой буквы, глагол heißen.', 'Here the team uses formal Sie with a new visitor. Capitalize Sie and use heißen.', { voice: 1 }),
    step('m3-3', 'listen', 'name-sie', 'Как к вам сейчас обратились?', 'Which form of address did you hear?', {
      options: [bi('На «ты»', 'Informal'), bi('На «Вы»', 'Formal')], correct: 1 }),
    step('m3-4', 'tiles', 'name-du', 'Вы с курьером на «ты». Спросите имя.', 'You and the courier use du. Ask their name.', { tokens: ['Wie', 'heißt', 'du?'] }),
    step('m3-5', 'type', 'name-sie', 'Спросите имя нового посетителя на «Вы».', 'Ask a new visitor their name using the formal address.', {
      answer: ['Wie heißen Sie?', 'Wie heissen Sie?'] }),
    step('m3-6', 'listen', 'name-du', 'Вы в роли Миры. Послушайте другого дежурного и выберите ответ.', 'You are playing Mira. Listen to another guard and choose your reply.', {
      voice: 1, options: [bi('Tschüss!', 'Tschüss!'), bi('Ich bin Mira.', 'Ich bin Mira.')], correct: 1 }),
    step('m3-7', 'type', 'my-name', 'Теперь ответьте дежурному своим именем, полным предложением.', 'Now answer the guard in a full sentence with your own name.', {
      answer: ['Ich heiße {name}', 'Ich heisse {name}', 'Ich bin {name}'] }),
  ] },
];
