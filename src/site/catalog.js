// Curated previews only. Visiting a page never changes the player's destination.
export const islands = [
  {
    id: 'home', name: 'Сосновий берег', feature: 'Ліси й узбережжя', resource: 'Дерево та камінь',
    description: 'Тут починається подорож. Збери деревину, розпали багаття й облаштуй табір біля води. Коли збудуєш човен, вирушай до пристані.',
  },
  {
    id: 'snow', name: 'Крижані вершини', feature: 'Мороз', resource: 'Кристали',
    description: 'Між засніженими скелями блищать кристали. Щоб зігрітися на морозі, візьми смолоскип або розпали багаття.',
  },
  {
    id: 'swamp', name: 'Туманні плавні', feature: 'В’язкий ґрунт', resource: 'Лікувальні трави',
    description: 'У затоплених гаях ростуть цінні трави. Тут важче рухатися й швидше хочеться пити. Візьми з собою запас чистої води.',
  },
  {
    id: 'volcano', name: 'Вогняний кратер', feature: 'Спека', resource: 'Сірка',
    description: 'Біля підніжжя вулкана на поверхню виходить сірка. Стеж за температурою тіла й залиш собі воду на зворотний шлях.',
  },
];

export const animals = [
  { id: 'deer', name: 'Олень', feature: 'Полохливий', description: 'Шукай його на тихих галявинах між соснами. Щойно олень помітить тебе, він зірветься з місця й зникне в лісі.' },
  { id: 'wolf', name: 'Вовк', feature: 'Хижак', description: 'Пильнуй на лісових стежках. Вовк швидко скорочує відстань, тож завжди залишай собі шлях до укриття.' },
  { id: 'boar', name: 'Дикий кабан', feature: 'Небезпечний', description: 'Кабана легко впізнати за кремезною статурою й короткими іклами. Він може кинутися на тебе, якщо підійдеш надто близько.' },
  { id: 'bird', name: 'Мартин', feature: 'Морський птах', description: 'Над скелями й відкритою водою кружляють зграї мартинів. Світлі крила добре помітні навіть у променях призахідного сонця.' },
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
