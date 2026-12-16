# FORTINEX

Three.js island survival game with procedural 3D models, a third-person camera, animated wildlife and a day/night cycle. Fonts and materials are served locally.

![Fortinex interactive website](assets/menu.jpg)

[World explorer](assets/world.jpg) · [Bestiary](assets/bestiary.jpg) · [In-game view](assets/gameplay.jpg) · [3D model sheet](assets/models/preview.png)

The Ukrainian home page is an interactive 3D preview. Drag the scene to rotate the island or animal. Use the on-screen arrows or the left and right arrow keys to browse. The `#world` and `#bestiary` links open the two collections directly. Browsing the islands does not change the active game or advance its clock.

Choose “Почати гру” or “Продовжити” to play. Open “Як грати” to see the current bindings and “Збереження” to manage slots, backups and new islands. From the pause menu, choose “Зберегти й вийти на головну” to return without reloading the game.

- `src/site/` contains navigation, copy, dialogs and procedural models for the four islands and the camp.
- `src/title-scene.js` handles the preview camera, animation, lighting, shadows and disposal when play starts.
- `src/game/touch.js` provides a left thumbstick and camera drag, plus buttons for jumping, interacting, gathering, crafting, building, inventory and pause. Drag the thumbstick to its edge to sprint. The full keyboard bindings remain available on desktop.
- `src/game/follow-camera.js` handles the trailing camera, obstacle checks and first-person transitions.
- `src/models/atmosphere.js`, `landscape.js`, `biomes.js` and `src/animations/particles.js` handle the sky, sea, terrain details, rain and embers.
- New saves have a grove close to spawn. Legacy saves keep the previous clearing so existing buildings remain accessible. Harvest IDs on the original island are unchanged.

- [Texture assets and surface mapping](assets/textures/README.md)
- [Animations and integration](src/animations/README.md)
- [3D model catalogue and GLB files](assets/models/README.md)

The game uses the editable Three.js generators in `src/models`. Run `npm run models:export` to regenerate the 24 GLB models. Keep `assets/models` next to `assets/textures` when importing the exported models elsewhere.

Run `npm install` and `npm run dev` to play. Use `npm test` for animation and asset checks, and `npm run build` for a production bundle.

## Survival guide

The interface is in Ukrainian, including for older saves. The objectives guide you through gathering wood and stone, crafting an axe, building an enclosed shelter, surviving a night and exploring the cave. One island day lasts 18 real minutes while the game is running; menus pause the simulation.

| Controls | Action |
| --- | --- |
| WASD / Shift / Space | Walk / run / jump |
| Mouse / left click | Look / attack or place a building |
| E | Gather, open doors/chests, activate a bed, use a fire or water source |
| 1–8 / X | Select a hotbar slot / consume or equip the selected item |
| Q / I | Crafting / inventory |
| B / R | Building menu or cancel preview / rotate preview 90° |
| M / P | Map / mark current position (up to 20 markers) |
| F / Esc | Toggle a crafted torch / pause |

- **Food and water:** craft a flask in Q, find the marked spring or reach the shore, then press E to fill it with untreated water. The flask holds four servings. At the starting camp or a placed campfire, press E to cook raw meat or purify water; each serving costs one wood. Use cooked meat, berries and clean water through the hotbar. Chests accept food, water, materials and arrows; taking water back requires room in the flask.
- **Building:** craft kits in Q, select a part in B, rotate with R and left-click a green preview. Red previews explain the obstruction. Floors use a 4 m grid; walls and doors snap to its edges. Roofs, beds and chests require a floor. Enclose one floor with three walls, a door and a roof to complete the shelter objective. Uneven terrain, trees, rocks and existing structures can block placement.
- **Base:** E toggles doors, opens chests and sets a respawn point beside a bed. Leave room at the side of the bed. Death resets health, food and water and returns you to your activated bed, or the island center if no bed was activated. Inventory and buildings remain. Dying during the night objective resets that night's progress.
- **Equipment:** X equips a crafted axe, pickaxe, spear or bow. Axes harvest trees faster, pickaxes harvest stone faster and yield more ore, spears have longer melee reach and bows consume crafted arrows. Armor reduces incoming enemy damage by 40%. Iron axe/pickaxe upgrades require the original tool, ore and a nearby workbench. A crafted torch can be toggled with F.
- **Enemies:** patrols roam and pursue, skittish wanderers flee, nocturnal enemies are aggressive at night, and guards defend nearby ore caches. Defeat a guard and press E at its cache to collect ore. Enemies collide with buildings and resources and respawn after five minutes of active play.
- **Exploration:** the compass and map show the camp, spring, ruins, cave, base and custom markers. Enter the cave with E, travel west to its inner deposits and press E to explore; return east and use E to leave.
- **Sound and settings:** procedural footsteps, impacts, bow shots and sea ambience start after a user gesture. Volume, mouse sensitivity and low/medium/high graphics quality are available from the start/pause menu. Low quality disables shadows and lowers rendering resolution.

Progress saves automatically every 20 seconds of active play and on page exit; the pause menu also has a save button. Saves include a deterministic world seed, harvested resources, enemy state, buildings, chest contents, respawn point, quest progress, markers and settings. Saves stay in this browser in three independent slots (`fortinex-slot-1` through `fortinex-slot-3`); the active slot is stored in `fortinex-active-slot`. The old `fortinex-save` is read as slot 1 until migrated by the next save. Existing inventory/position saves are migrated; corrupted saves fall back to a new game. “Новий острів” clears the active save after confirmation.

The game rules, building placement, save validation and equipment checks live in `src/game/*.test.js` and run with `npm test`. New building/equipment models are generated at runtime; the GLB catalogue includes the four wildlife models.

Browser textures use the checked-in WebP copies in `assets/textures/runtime`; original PNG sources remain available for GLB exports. Regenerate them with `python scripts/optimize-textures.py` using Pillow. Ocean displacement and analytic normals run on the GPU, and the hotbar DOM is replaced only when its contents or selection change. The simulation checks the HUD at most ten times per second.

## Рыбалка, огород и спасение

- **Рыбалка:** изготовьте удочку (4 дерева, 1 камень) и наживку (1 ягода → 3 наживки). У морского берега нажмите клавишу действия, выберите «Закинути вудку» и оставайтесь у воды 6 секунд активной игры. Каждый заброс расходует одну наживку. Отход от моря прерывает рыбалку. На берегу также можно набрать воду.
- **Еда:** у костра приготовьте сырую рыбу с одной единицей дерева. Жареную рыбу (+40 сытости) и овощи (+28) можно съесть кнопками в инвентаре. Сырая рыба не употребляется.
- **Огород:** изготовьте грядку (4 дерева, 2 камня) и установите её на ровной земле через меню строительства. Семена изготавливаются из ягод. Клавиша действия у грядки последовательно сажает семена, поливает и собирает урожай. Полив расходует одну порцию воды из фляги; подходит и неочищенная вода. Через две минуты роста получите 3 овоща и 2 семени. Меню приостанавливают рост; состояние посевов сохраняется.
- **Продолжение заданий:** после обучения исследуйте руины и найдите плату радио. В пещере из западной части поверните в северный проход, затем на восток к артефакту. После его нахождения следующим ночным боссом станет Древний Голем, если другого босса ещё нет на острове. Победа над ним нужна для восстановления радио.
- **Новые места:** корабль у восточного берега даёт антенну, заброшенный лагерь в северо-восточной части острова — аккумулятор и семена. Места подписаны на карте; взаимодействуйте рядом с метками. Находки можно собирать до соответствующего задания, повторное исследование не выдаёт награду снова.
- **Финал:** соберите плату, антенну, аккумулятор и артефакт, исследуйте руины и победите Древнего Голема. Активируйте радиостанцию у начального лагеря. Через 60 секунд активной игры вернитесь к ней и нажмите клавишу действия, чтобы покинуть остров. После финала доступно свободное выживание.
- **Управление и язык:** интерфейс игры на украинском языке. В настройках можно переназначить движение, бег, прыжок и все клавиатурные действия. Нажмите кнопку действия, затем нужную клавишу; занятые клавиши меняются местами. Цифры 1–8, атака мышью и колесо камеры остаются фиксированными. Подсказки учитывают новые клавиши. Есть кнопка сброса управления. Esc также освобождает курсор по правилам браузера.

Новые правила и модели находятся в `src/game/adventure.js`, `adventure-models.js` и `controls.js`. `npm test` проверяет ловлю и приготовление рыбы, огород, сюжет, финал, переназначение клавиш и перенос сохранений. Старые сохранения сохраняют инвентарь и прогресс обучения; новые сюжетные события начинаются с неисследованного состояния. Для старых сохранений также используется украинский интерфейс.


## Расширение выживания

Все новые таймеры работают только во время активной игры; меню ставят игру на паузу.

1. **Верстак и плавильня.** Изготовьте комплекты в Q и установите через B. Плавильня превращает 2 руды и 1 дерево в слиток. Верстак нужен для сложного оружия, металлических построек, лодки, кристального топора и экзо-брони. Патроны теперь делаются из слитка и серы. Лечебные травы для аптечек можно выменять у выживших или найти на болотном острове.
2. **Улучшение базы.** Каменные стены имеют 90 прочности, металлические — 180, укреплённые двери — 130. Можно изготовить новые комплекты или улучшить существующую стену через E. Для двери подойдите к ней и выберите «Улучшить ближайшую стену / дверь» в B. Металлическое улучшение требует верстак в радиусе 5 м.
3. **Ловушки.** Колья наносят 5 урона раз в 2 секунды; капкан — 12 и задерживает цель на 4 секунды; растяжка — 24. Капкан и растяжка автоматически перезаряжаются за 30 секунд. Ловушки действуют на врагов и животных, не блокируют игрока и сохраняют время перезарядки.
4. **Лодка и архипелаг.** Изготовьте лодку и идите на рыбацкую пристань на западе. E у лодки открывает выбор острова. Переход через меню стоит 5 сытости и переводит часы на 2 часа вперёд; свободного управления лодкой нет. На каждом острове есть обратная лодка на западном берегу и костёр неподалёку.
5. **Биомы.** Болото замедляет движение и усиливает жажду, снежные горы охлаждают без костра или факела, вулкан усиливает жажду и обжигает в центре кратера. Месторождение восточнее центра каждого острова даёт травы, кристаллы или серу по E и восстанавливается за 180 секунд. Острова и события показаны на карте M.
6. **Полювання.** Олени, кабаны и волки получили отдельные модели; добавлены дикие птицы. Животные оставляют следы, которые видны около минуты. Птицы дают мясо, наземная дичь — мясо и шкуры.
7. **Выжившие.** Мира находится рядом с начальным лагерем, Лев — у пристани. E открывает обмен, задание на дерево, поставку урожая и найм помощника за 3 шкуры. Задания выдают награду один раз. Помощник каждые 60 секунд приносит 2 дерева и восстанавливает по 5 прочности повреждённым постройкам.
8. **Навыки.** Добыча, строительство, охота и земледелие растут от соответствующих действий до уровня 5. Они увеличивают добычу, ускоряют крафт, усиливают урон животным и увеличивают урожай. Статистика доступна через инвентарь или паузу.
9. **Износ и ремонт.** Оружие и инструменты расходуют 1% прочности за применение. На 20% появляется предупреждение в HUD; сломанный предмет нельзя использовать. В I у верстака ремонт стоит 2 дерева и 1 руду.
10. **Фермерство.** E у грядки открывает выбор овощей (120 с), моркови (90 с) или кукурузы (180 с), полив, удобрение и сбор. Удобрение ускоряет рост в 1,5 раза и добавляет 2 к урожаю. Сборщик дождя накапливает до 12 порций чистой воды, одну порцию за 10 секунд осадков; забирайте её по E во флягу.
11. **Инвентарь.** Поиск и категории доступны в I. В сундуке есть кнопка переноса всех ресурсов; еда, вода и снаряжение остаются при игроке.
12. **Очередь крафта.** В Q выбирайте 1, 5 или 10 изготовлений; уникальные предметы всегда создаются по одному. Очередь вмещает 20 работ. Материалы списываются сразу, отмена полностью возвращает их. Для работы станции оставайтесь рядом с ней. Список показывает точное количество недостающих материалов; очередь и её прогресс сохраняются.
13. **События.** На карте появляются выброшенный груз, сигнал бедствия или торговец. Доберитесь до метки и нажмите E. Событие доступно 3 минуты; следующее появляется через 3–4 минуты после предыдущего.
14. **Сохранения.** «Збереження» в стартовом меню и паузе открывает три независимых слота, экспорт JSON и импорт в текущий слот. Переключение сначала сохраняет текущую игру. «Новий острів» в меню «Збереження» очищает только текущий слот после подтверждения. Старые сохранения читаются как первый слот. Импорт проверяет и нормализует содержимое перед записью.
15. **Сложность.** В настройках доступны спокойное строительство (нет урона, больше добычи, медленный расход еды и воды), обычное выживание и хардкор (урон ×1,65, базовый расход еды и воды ×1,6). Настройка сохраняется отдельно для каждого острова.

`npm test` включает проверки новых правил, очереди, экономики, таймеров, геометрии, анимаций и переноса сохранений. `scripts/browser-expansion-check.mjs` проверяет пользовательские сценарии через Chrome DevTools: запустите Vite на 127.0.0.1:5173 и отдельный тестовый Chrome с `--headless=new --enable-unsafe-swiftshader --remote-debugging-port=9225 --user-data-dir=<temporary-test-profile>`, затем `node scripts/browser-expansion-check.mjs`. Скрипт использует только этот профиль и перезаписывает в нём тестовые сохранения localhost.
