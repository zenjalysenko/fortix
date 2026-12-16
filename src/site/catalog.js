// Curated previews only. Visiting a page never changes the player's destination.
export const islands = [
  {
    id: 'home', name: 'Сосновый берег', feature: 'Леса и побережье', resource: 'Дерево и камень',
    description: 'Здесь начинается путешествие. Собери древесину, разведи костёр и обустрой лагерь у воды. Когда построишь лодку, отправляйся к пристани.',
  },
  {
    id: 'snow', name: 'Ледяные вершины', feature: 'Мороз', resource: 'Кристаллы',
    description: 'Между заснеженными скалами блестят кристаллы. Чтобы согреться на морозе, возьми факел или разведи костёр.',
  },
  {
    id: 'swamp', name: 'Туманные топи', feature: 'Вязкая почва', resource: 'Лечебные травы',
    description: 'В затопленных рощах растут ценные травы. Здесь труднее двигаться и быстрее хочется пить. Возьми с собой запас чистой воды.',
  },
  {
    id: 'volcano', name: 'Огненный кратер', feature: 'Жара', resource: 'Сера',
    description: 'У подножия вулкана на поверхность выходит сера. Следи за температурой тела и оставь воду на обратный путь.',
  },
];

export const animals = [
  { id: 'deer', name: 'Олень', feature: 'Пугливый', description: 'Ищи его на тихих полянах между соснами. Как только олень заметит тебя, он сорвётся с места и скроется в лесу.' },
  { id: 'wolf', name: 'Волк', feature: 'Хищник', description: 'Будь начеку на лесных тропах. Волк быстро сокращает дистанцию, поэтому всегда оставляй себе путь к укрытию.' },
  { id: 'boar', name: 'Дикий кабан', feature: 'Опасный', description: 'Кабана легко узнать по коренастому телу и коротким клыкам. Он может броситься на тебя, если подойдёшь слишком близко.' },
  { id: 'bird', name: 'Чайка', feature: 'Морская птица', description: 'Над скалами и открытой водой кружат стаи чаек. Светлые крылья хорошо заметны даже в лучах закатного солнца.' },
];

export function createSite() {
  let page = 'home', island = 0, animal = 0;
  return {
    get page() { return page; },
    get collection() { return page === 'bestiary' ? animals : islands; },
    get index() { return page === 'bestiary' ? animal : island; },
    get entry() { return this.collection[this.index]; },
    visit(section) {
      page = ['world', 'bestiary'].includes(section) ? section : 'home';
    },
    step(direction) {
      const n = this.collection.length;
      const index = (this.index + direction + n) % n;
      if (page === 'bestiary') animal = index;
      else island = index;
    },
  };
}
