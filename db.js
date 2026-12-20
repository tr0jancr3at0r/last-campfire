const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'camp.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT    PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS characters (
  key            TEXT    PRIMARY KEY,
  name           TEXT    NOT NULL,
  nickname       TEXT    NOT NULL,
  role           TEXT    NOT NULL,
  playable       INTEGER NOT NULL DEFAULT 1,
  hero_bonus     TEXT    NOT NULL,
  helper_attack  TEXT    NOT NULL,
  helper_skill   TEXT    NOT NULL,
  price          INTEGER NOT NULL,
  hp             INTEGER NOT NULL,
  damage         INTEGER NOT NULL,
  range          INTEGER NOT NULL,
  attack_rate    REAL    NOT NULL,
  speed          INTEGER NOT NULL,
  skill_cd       REAL    NOT NULL
);

CREATE TABLE IF NOT EXISTS enemies (
  key       TEXT    PRIMARY KEY,
  name      TEXT    NOT NULL,
  hp        INTEGER NOT NULL,
  speed     INTEGER NOT NULL,
  damage    INTEGER NOT NULL,
  range     INTEGER NOT NULL,
  coins     INTEGER NOT NULL,
  from_wave INTEGER NOT NULL,
  is_boss   INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  character   TEXT    NOT NULL REFERENCES characters(key),
  trophies    INTEGER NOT NULL DEFAULT 0,
  best_wave   INTEGER NOT NULL DEFAULT 0,
  total_kills INTEGER NOT NULL DEFAULT 0,
  boss_kills  INTEGER NOT NULL DEFAULT 0,
  runs        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS perks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  perk    TEXT    NOT NULL,
  level   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, perk)
);

CREATE TABLE IF NOT EXISTS runs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  character   TEXT    NOT NULL,
  wave        INTEGER NOT NULL,
  kills       INTEGER NOT NULL,
  boss_kills  INTEGER NOT NULL,
  coins       INTEGER NOT NULL,
  helpers     INTEGER NOT NULL DEFAULT 0,
  duration    INTEGER NOT NULL,
  trophies    INTEGER NOT NULL,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
`);

db.exec(`CREATE TABLE IF NOT EXISTS settings (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT    NOT NULL,
  updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
);`);

const runCols = db.prepare('PRAGMA table_info(runs)').all().map(c => c.name);
if (!runCols.includes('status')) db.exec("ALTER TABLE runs ADD COLUMN status TEXT NOT NULL DEFAULT 'finished'");
if (!runCols.includes('upgrades')) db.exec("ALTER TABLE runs ADD COLUMN upgrades INTEGER NOT NULL DEFAULT 0");
if (!runCols.includes('updated_at')) db.exec("ALTER TABLE runs ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0");
db.exec("CREATE INDEX IF NOT EXISTS runs_user_status ON runs(user_id, status)");

db.exec(`

CREATE TABLE IF NOT EXISTS achievements (
  key     TEXT    PRIMARY KEY,
  title   TEXT    NOT NULL,
  descr   TEXT    NOT NULL,
  icon    TEXT    NOT NULL,
  stat    TEXT    NOT NULL,
  goal    INTEGER NOT NULL,
  reward  INTEGER NOT NULL,
  sort    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS user_achievements (
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_key TEXT    NOT NULL REFERENCES achievements(key),
  unlocked_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, achievement_key)
);

CREATE TABLE IF NOT EXISTS quests (
  key    TEXT    PRIMARY KEY,
  title  TEXT    NOT NULL,
  icon   TEXT    NOT NULL,
  stat   TEXT    NOT NULL,
  goal   INTEGER NOT NULL,
  reward INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_quests (
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day       TEXT    NOT NULL,
  quest_key TEXT    NOT NULL REFERENCES quests(key),
  progress  INTEGER NOT NULL DEFAULT 0,
  claimed   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, quest_key)
);
`);
const profCols = db.prepare('PRAGMA table_info(profiles)').all().map(c => c.name);
for (const col of ['total_coins', 'total_waves', 'max_helpers', 'upgrades_taken',
                   'best_nights', 'total_nights', 'total_built', 'total_chests', 'challenges_done'])
  if (!profCols.includes(col)) db.exec(`ALTER TABLE profiles ADD COLUMN ${col} INTEGER NOT NULL DEFAULT 0`);
if (!profCols.includes('tutorial')) db.exec("ALTER TABLE profiles ADD COLUMN tutorial TEXT NOT NULL DEFAULT ''");

const runCols2 = db.prepare('PRAGMA table_info(runs)').all().map(c => c.name);
if (!runCols2.includes('mode')) db.exec("ALTER TABLE runs ADD COLUMN mode TEXT NOT NULL DEFAULT 'defense'");
if (!runCols2.includes('challenge')) db.exec("ALTER TABLE runs ADD COLUMN challenge TEXT NOT NULL DEFAULT ''");
if (!runCols2.includes('built')) db.exec('ALTER TABLE runs ADD COLUMN built INTEGER NOT NULL DEFAULT 0');
if (!runCols2.includes('chests')) db.exec('ALTER TABLE runs ADD COLUMN chests INTEGER NOT NULL DEFAULT 0');
db.exec('CREATE INDEX IF NOT EXISTS runs_mode_challenge ON runs(mode, challenge)');

db.exec(`CREATE TABLE IF NOT EXISTS challenges (
  key   TEXT    PRIMARY KEY,
  title TEXT    NOT NULL,
  descr TEXT    NOT NULL,
  icon  TEXT    NOT NULL,
  rules TEXT    NOT NULL,
  sort  INTEGER NOT NULL DEFAULT 0
);`);
const CHALLENGES = [
  ['magic_only',   'Только магия',     'Обычной атаки нет. Мана копится в 2,5 раза быстрее, заклинания дешевле на 30%.', 'fire',  { noBasic: true, manaRegen: 2.5, spellCost: 0.7 }, 1],
  ['boss_rush',    'Нашествие боссов', 'Босс приходит каждую третью волну, а не каждую пятую.',                         'skull', { bossEvery: 3 }, 2],
  ['eternal_fog',  'Вечный туман',     'Всю ночь густой туман: видно мало, зато монет на 30% больше.',                  'smoke', { weather: 'fog', coinMul: 1.3 }, 3],
  ['glass_cannon', 'Стеклянная пушка', 'Урон героя ×2, но здоровья вдвое меньше, а лагерь слабее на 30%.',               'bolt',  { heroDmg: 2, heroHp: 0.5, baseHp: 0.7 }, 4],
  ['fast_dead',    'Быстрые мертвецы', 'Все заражённые бегают на 40% быстрее. Монет с них на 30% больше.',              'wave',  { enemySpeed: 1.4, coinMul: 1.3 }, 5],
  ['horde',        'Орда',             'Врагов в 1,8 раза больше, но каждый слабее на 40%.',                             'users', { enemyCount: 1.8, enemyHp: 0.6 }, 6],
  ['lone_wolf',    'Одиночка',         'Отряд нанять нельзя. Башни вдвое дешевле, урон героя +25%.',                     'tower', { noHelpers: true, towerCost: 0.5, heroDmg: 1.25 }, 7],
  ['blood_moon',   'Кровавая луна',    'Всё время гроза, враги бьют на 30% сильнее, и каждый четвёртый — элитный.',       'heart', { weather: 'storm', enemyDmg: 1.3, eliteChance: 0.25 }, 8],
];
const upCh = db.prepare(`INSERT INTO challenges VALUES (?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET
  title=excluded.title, descr=excluded.descr, icon=excluded.icon, rules=excluded.rules, sort=excluded.sort`);
CHALLENGES.forEach(([k, t, d, i, r, s]) => upCh.run(k, t, d, i, JSON.stringify(r), s));

const ACHIEVEMENTS = [
  ['first_blood', 'Первая кровь',        'Убей первого заражённого',           'skull',    'total_kills', 1,    10,  1],
  ['kills_100',   'Сотня',               'Убей 100 заражённых',                'skull',    'total_kills', 100,  30,  2],
  ['kills_500',   'Чистильщик',          'Убей 500 заражённых',                'sword',    'total_kills', 500,  80,  3],
  ['kills_2000',  'Гроза леса',          'Убей 2000 заражённых',               'sword',    'total_kills', 2000, 200, 4],
  ['boss_1',      'Охотник на чудовищ',  'Победи босса',                       'star',     'boss_kills',  1,    50,  5],
  ['boss_5',      'Легенда костра',      'Победи 5 боссов',                    'trophy',   'boss_kills',  5,    150, 6],
  ['wave_5',      'Первая ночь',         'Продержись 5 волн',                  'wave',     'best_wave',   5,    20,  7],
  ['wave_10',     'Вторая ночь',         'Продержись 10 волн',                 'wave',     'best_wave',   10,   60,  8],
  ['wave_15',     'Неломаемый',          'Продержись 15 волн',                 'shield',   'best_wave',   15,   120, 9],
  ['wave_20',     'Последний костёр',    'Продержись 20 волн',                 'campfire', 'best_wave',   20,   250, 10],
  ['coins_2000',  'Казначей',            'Собери 2000 монет за все обороны',   'coin',     'total_coins', 2000, 40,  11],
  ['squad_full',  'Полный отряд',        'Собери 4 помощников за одну оборону', 'users',   'max_helpers', 4,    50,  12],
  ['runs_10',     'Ветеран',             'Сыграй 10 оборон',                   'clock',    'runs',        10,   40,  13],
  ['upgrades_25', 'Мастер улучшений',    'Выбери 25 улучшений после волн',     'bolt',     'upgrades_taken', 25, 40, 14],
  ['night_1',     'Рассвет',             'Переживи первую ночь в выживании',   'star',     'best_nights', 1,    20,  15],
  ['night_7',     'Неделя в лесу',       'Переживи 7 ночей за одно выживание', 'campfire', 'best_nights', 7,    120, 16],
  ['night_15',    'Хозяин леса',         'Переживи 15 ночей за одно выживание','trophy',   'best_nights', 15,   250, 17],
  ['build_50',    'Строитель',           'Построй 50 сооружений',              'wall',     'total_built', 50,   40,  18],
  ['build_300',   'Архитектор',          'Построй 300 сооружений',             'tower',    'total_built', 300,  120, 19],
  ['chest_10',    'Кладоискатель',       'Открой 10 сундуков и ящиков',        'coin',     'total_chests', 10,  40,  20],
  ['chest_50',    'Охотник за сокровищами','Открой 50 сундуков и ящиков',      'trophy',   'total_chests', 50,  120, 21],
  ['challenge_1', 'Испытатель',          'Продержись 5 волн в испытании недели','shield',  'challenges_done', 1, 60, 22],
  ['challenge_5', 'Мастер испытаний',    'Пройди 5 испытаний недели',          'star',     'challenges_done', 5, 150, 23],
];
const upAch = db.prepare(`INSERT INTO achievements VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET
  title=excluded.title, descr=excluded.descr, icon=excluded.icon, stat=excluded.stat, goal=excluded.goal, reward=excluded.reward, sort=excluded.sort`);
ACHIEVEMENTS.forEach(r => upAch.run(...r));

const QUESTS = [
  ['q_kills_150', 'Убей 150 заражённых',          'skull',  'kills',   150, 30],
  ['q_kills_300', 'Убей 300 заражённых',          'sword',  'kills',   300, 50],
  ['q_boss_1',    'Победи босса',                 'star',   'boss',    1,   60],
  ['q_waves_12',  'Отбей 12 волн за день',        'wave',   'waves',   12,  40],
  ['q_waves_25',  'Отбей 25 волн за день',        'wave',   'waves',   25,  70],
  ['q_coins_600', 'Собери 600 монет',             'coin',   'coins',   600, 30],
  ['q_runs_2',    'Сыграй 2 обороны',             'campfire','runs',   2,   25],
  ['q_helpers_5', 'Найми 5 помощников за день',   'users',  'helpers', 5,   30],
  ['q_upg_8',     'Выбери 8 улучшений после волн','bolt',   'upgrades', 8,  30],
  ['q_build_15',  'Построй 15 сооружений',        'wall',   'built',   15,  30],
  ['q_chests_3',  'Открой 3 сундука или ящика',   'coin',   'chests',  3,   30],
  ['q_nights_3',  'Переживи 3 ночи в выживании',  'campfire','nights', 3,   45],
  ['q_challenge', 'Сыграй испытание недели',      'shield', 'challenge', 1, 35],
];
const upQ = db.prepare(`INSERT INTO quests VALUES (?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET
  title=excluded.title, icon=excluded.icon, stat=excluded.stat, goal=excluded.goal, reward=excluded.reward`);
QUESTS.forEach(r => upQ.run(...r));

const CHARACTERS = [
  ['kirill', 'Кирилл', 'Курящий', 'Разведчик · стрелок', 1,
    '+20% к скорости бега и 15% шанс крита',
    'Стреляет из лука издалека, выбирает дальние цели',
    'Дымовая завеса: облако дыма замедляет и травит врагов', 90, 90, 14, 210, 0.7, 70, 9],
  ['deni', 'Дени', 'Оператор', 'Связь · маг', 1,
    '+40% к восстановлению маны',
    'Бьёт электроразрядом по ближайшему врагу',
    'Авиаудар: вызывает удар по самой плотной толпе', 140, 80, 11, 170, 0.9, 60, 11],
  ['andrey', 'Андрей', 'Горничная', 'Медик · кулинар', 1,
    'Герой сам лечится по 2 HP в секунду',
    'Кидается сковородкой в ближайшего врага',
    'Обед у костра: лечит отряд и базу, +30% к скорости атаки на 6 с', 110, 100, 9, 140, 1.0, 65, 12],
  ['maksim', 'Максим', 'Техник', 'Техник · инженер', 1,
    '+80 HP базе и +25% урона башням',
    'Стреляет из самодельного пистолета, чинит базу 4 HP/с',
    'Турель: ставит автоматическую турель на 15 секунд', 120, 110, 10, 160, 0.8, 60, 14],
  ['pes', 'Пёс', 'Компаньон', 'Компаньон · NPC', 0,
    '—',
    'Бросается на врагов и кусает, подбирает монеты',
    'Рывок: прыгает на врага и оглушает всех рядом на 1.5 с', 60, 120, 13, 20, 0.6, 95, 8],
];
const ENEMIES = [
  ['walker',  'Заражённый', 32,  24, 6,  16, 4,  1, 0, 'Медленный, но их много'],
  ['runner',  'Бегун',      20,  52, 4,  14, 4,  2, 0, 'Очень быстрый, лезет первым'],
  ['spitter', 'Плевун',     40,  22, 7,  120, 6, 3, 0, 'Плюётся кислотой издалека'],
  ['brute',   'Громила',    150, 15, 18, 20, 15, 4, 0, 'Толстый и больно бьёт по стенам'],
  ['bat',     'Летучая мышь', 16,  72, 4,  14, 3,  2, 0, 'Летает над частоколом и петляет'],
  ['exploder','Бомбер',       34,  40, 45, 16, 6,  3, 0, 'Добегает до цели и взрывается'],
  ['shielder','Щитоносец',    95,  20, 11, 18, 10, 6, 0, 'Щит спереди гасит 70% урона — бей сбоку'],
  ['monster', 'Монстр «Заражённый»', 900, 18, 30, 34, 150, 5, 1, 'Босс 5-й волны: щупальца и призыв заражённых'],
  ['brood',   'Матка',        1300, 14, 16, 210, 220, 10, 1, 'Босс 10-й волны: плюётся кислотой веером и рожает летучих мышей'],
  ['titan',   'Чумной великан', 2100, 12, 42, 40, 320, 15, 1, 'Босс 15-й волны: ударные волны и ядовитые лужи'],
];
const upChar = db.prepare(`INSERT INTO characters VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(key) DO UPDATE SET name=excluded.name, nickname=excluded.nickname, role=excluded.role, playable=excluded.playable,
  hero_bonus=excluded.hero_bonus, helper_attack=excluded.helper_attack, helper_skill=excluded.helper_skill, price=excluded.price,
  hp=excluded.hp, damage=excluded.damage, range=excluded.range, attack_rate=excluded.attack_rate, speed=excluded.speed, skill_cd=excluded.skill_cd`);
CHARACTERS.forEach(r => upChar.run(...r));
const upEnemy = db.prepare(`INSERT INTO enemies VALUES (?,?,?,?,?,?,?,?,?,?)
  ON CONFLICT(key) DO UPDATE SET name=excluded.name, hp=excluded.hp, speed=excluded.speed, damage=excluded.damage, range=excluded.range,
  coins=excluded.coins, from_wave=excluded.from_wave, is_boss=excluded.is_boss, description=excluded.description`);
ENEMIES.forEach(r => upEnemy.run(...r));

const OLD_DB = path.join(DATA_DIR, 'game.db');
if (fs.existsSync(OLD_DB)) {
  try {
    const old = new DatabaseSync(OLD_DB, { readOnly: true });
    const users = old.prepare('SELECT username, password_hash, created_at FROM users').all();
    old.close();
    let moved = 0;
    for (const u of users) {
      if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(u.username)) continue;
      const { lastInsertRowid } = db.prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?,?,?)')
        .run(u.username, u.password_hash, u.created_at);
      db.prepare("INSERT INTO profiles (user_id, character) VALUES (?, 'kirill')").run(lastInsertRowid);
      moved++;
    }
    if (moved) console.log(`Перенесено аккаунтов из старой базы: ${moved}`);
  } catch (e) { console.warn('Старую базу перенести не удалось:', e.message); }
}

function tx(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

module.exports = { db, tx };
