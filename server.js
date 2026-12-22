const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { db, tx } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_DAYS = 30;

app.set('trust proxy', 1);
app.use(express.json());
app.use(express.text({ type: 'text/plain' }));
app.use((req, res, next) => { if (typeof req.body === 'string') { try { req.body = JSON.parse(req.body); } catch { req.body = {}; } } next(); });
app.get(['/', '/index.html'], (req, res) => {
  const host = String(req.headers.host || ''), proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol;
  const page = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
  res.type('html').send(page.replaceAll('__HOST__', /^[\w.:-]+$/.test(host) ? `${proto}://${host}` : ''));
});
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

const PERKS = {
  vitality: { title: 'Закалка',      desc: '+15 к здоровью героя',        max: 5 },
  mana:     { title: 'Источник',     desc: '+15 к запасу маны',           max: 5 },
  supplies: { title: 'Запасы',       desc: '+25 монет на старте обороны', max: 5 },
  walls:    { title: 'Фундамент',    desc: '+40 к прочности базы',        max: 5 },
  power:    { title: 'Сила магии',   desc: '+8% к урону заклинаний',      max: 5 },
};
const perkCost = lvl => 50 * (lvl + 1);

function readCookie(req, name) {
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}
function createSession(res, userId, req) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,?)')
    .run(token, userId, Date.now() + SESSION_DAYS * 864e5);
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}` +
    (req && req.secure ? '; Secure' : ''));
}
function auth(req, res, next) {
  const token = readCookie(req, 'sid');
  const s = token && db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?').get(token);
  if (!s || s.expires_at < Date.now()) return res.status(401).json({ error: 'Нужно войти в аккаунт' });
  req.userId = s.user_id;
  next();
}
const wrap = fn => (req, res) => {
  try { fn(req, res); }
  catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    console.error(e); res.status(500).json({ error: 'Ошибка сервера' });
  }
};
const fail = (status, message) => Object.assign(new Error(message), { status });

function getProfile(userId) {
  const p = db.prepare(`SELECT p.*, u.username, c.name AS char_name, c.nickname AS char_nickname, c.role AS char_role, c.hero_bonus
                        FROM profiles p JOIN users u ON u.id = p.user_id JOIN characters c ON c.key = p.character
                        WHERE p.user_id = ?`).get(userId);
  if (!p) throw fail(404, 'Профиль не найден');
  const rows = db.prepare('SELECT perk, level FROM perks WHERE user_id = ?').all(userId);
  const levels = Object.fromEntries(rows.map(r => [r.perk, r.level]));
  p.perks = Object.entries(PERKS).map(([key, v]) => {
    const level = levels[key] || 0;
    return { key, ...v, level, cost: level < v.max ? perkCost(level) : null };
  });
  return p;
}
const isPlayable = key => !!db.prepare('SELECT 1 FROM characters WHERE key = ? AND playable = 1').get(key || '');

app.post('/api/register', wrap((req, res) => {
  const { username, password, character } = req.body || {};
  if (!/^[a-zA-Z0-9_а-яА-ЯёЁ]{3,20}$/.test(username || '')) throw fail(400, 'Логин: 3–20 символов, буквы, цифры или _');
  if ((password || '').length < 6) throw fail(400, 'Пароль: минимум 6 символов');
  if (!isPlayable(character)) throw fail(400, 'Выбери персонажа');
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) throw fail(409, 'Такой логин уже занят');
  const hash = bcrypt.hashSync(password, 10);
  const userId = tx(() => {
    const { lastInsertRowid } = db.prepare('INSERT INTO users (username, password_hash) VALUES (?,?)').run(username, hash);
    db.prepare('INSERT INTO profiles (user_id, character) VALUES (?,?)').run(lastInsertRowid, character);
    return Number(lastInsertRowid);
  });
  createSession(res, userId, req);
  res.json({ ok: true, profile: getProfile(userId) });
}));

app.post('/api/login', wrap((req, res) => {
  const { username, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE username = ?').get(username || '');
  if (!u || !bcrypt.compareSync(password || '', u.password_hash)) throw fail(401, 'Неверный логин или пароль');
  createSession(res, u.id, req);
  res.json({ ok: true, profile: getProfile(u.id) });
}));

app.post('/api/logout', (req, res) => {
  const token = readCookie(req, 'sid');
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/me', auth, wrap((req, res) => { finishStale(req.userId); res.json({ profile: getProfile(req.userId) }); }));

app.post('/api/profile/character', auth, wrap((req, res) => {
  if (!isPlayable(req.body?.character)) throw fail(400, 'Нет такого персонажа');
  db.prepare('UPDATE profiles SET character = ? WHERE user_id = ?').run(req.body.character, req.userId);
  res.json({ profile: getProfile(req.userId) });
}));

app.get('/api/config', wrap((req, res) => {
  res.json({
    characters: db.prepare('SELECT * FROM characters ORDER BY playable DESC, price').all(),
    enemies: db.prepare('SELECT * FROM enemies ORDER BY from_wave').all(),
  });
}));

app.post('/api/perks/buy', auth, wrap((req, res) => {
  const key = req.body?.perk;
  const def = PERKS[key];
  if (!def) throw fail(404, 'Нет такого улучшения');
  const p = getProfile(req.userId);
  const cur = p.perks.find(x => x.key === key);
  if (cur.level >= def.max) throw fail(400, 'Уже максимальный уровень');
  if (p.trophies < cur.cost) throw fail(400, 'Не хватает трофеев');
  tx(() => {
    db.prepare('UPDATE profiles SET trophies = trophies - ? WHERE user_id = ?').run(cur.cost, req.userId);
    db.prepare(`INSERT INTO perks (user_id, perk, level) VALUES (?,?,1)
                ON CONFLICT(user_id, perk) DO UPDATE SET level = level + 1`).run(req.userId, key);
  });
  res.json({ profile: getProfile(req.userId), message: `${def.title}: уровень ${cur.level + 1}` });
}));

const STALE_MS = 90 * 1000;
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
function readStats(b = {}) {
  return { wave: int(b.wave, 500), kills: int(b.kills, 100000), bossKills: int(b.bossKills, 100),
           coins: int(b.coins, 1e7), helpers: int(b.helpers, 10), duration: int(b.duration, 86400), upgrades: int(b.upgrades, 500),
           built: int(b.built, 20000), chests: int(b.chests, 2000) };
}
const moscowDay = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Moscow' });
const MODES = ['defense', 'survival', 'challenge'];

function moscowWeek() {
  const [y, m, d] = moscowDay().split('-').map(Number);
  const day = Date.UTC(y, m - 1, d), wd = (new Date(day).getUTCDay() + 6) % 7;
  const monday = day - wd * 864e5;
  return {
    id: new Date(monday).toISOString().slice(0, 10),
    index: Math.floor((monday - Date.UTC(2024, 0, 1)) / (7 * 864e5)),
    endsAt: monday + 7 * 864e5 - 3 * 3600e3,
  };
}
function currentChallenge() {
  const list = db.prepare('SELECT * FROM challenges ORDER BY sort').all();
  const w = moscowWeek(), c = list[((w.index % list.length) + list.length) % list.length];
  return { key: c.key, title: c.title, descr: c.descr, icon: c.icon, rules: JSON.parse(c.rules), week: w.id, endsAt: w.endsAt, tag: `${c.key}@${w.id}` };
}
function trophiesFor(r) {
  const base = Math.floor(r.kills / 2) + r.boss_kills * 50 + (r.chests || 0) * 5;
  if (r.mode === 'survival') return r.wave * 35 + base + Math.floor((r.built || 0) / 4);
  const t = r.wave * 10 + base;
  return r.mode === 'challenge' ? Math.round(t * 1.5) : t;
}

function ensureDaily(userId) {
  const day = moscowDay();
  const have = db.prepare('SELECT COUNT(*) AS n FROM user_quests WHERE user_id = ? AND day = ?').get(userId, day).n;
  if (!have) {
    const pool = db.prepare('SELECT key, stat FROM quests ORDER BY RANDOM()').all();
    const picked = [], stats = new Set();
    for (const q of pool) { if (stats.has(q.stat)) continue; picked.push(q.key); stats.add(q.stat); if (picked.length === 3) break; }
    const ins = db.prepare('INSERT OR IGNORE INTO user_quests (user_id, day, quest_key) VALUES (?,?,?)');
    picked.forEach(k => ins.run(userId, day, k));
  }
  return day;
}
function getDaily(userId) {
  const day = ensureDaily(userId);
  return db.prepare(`SELECT q.key, q.title, q.icon, q.stat, q.goal, q.reward, uq.progress, uq.claimed,
                            (uq.progress >= q.goal) AS done
                     FROM user_quests uq JOIN quests q ON q.key = uq.quest_key
                     WHERE uq.user_id = ? AND uq.day = ? ORDER BY q.reward`).all(userId, day);
}
function addQuestProgress(userId, delta) {
  const day = ensureDaily(userId), done = [];
  const rows = db.prepare(`SELECT uq.quest_key, uq.progress, q.goal, q.stat, q.title FROM user_quests uq JOIN quests q ON q.key = uq.quest_key
                           WHERE uq.user_id = ? AND uq.day = ?`).all(userId, day);
  for (const r of rows) {
    const add = delta[r.stat] || 0; if (!add) continue;
    const np = r.progress + add;
    db.prepare('UPDATE user_quests SET progress = ? WHERE user_id = ? AND day = ? AND quest_key = ?').run(np, userId, day, r.quest_key);
    if (r.progress < r.goal && np >= r.goal) done.push({ title: r.title });
  }
  return done;
}

function checkAchievements(userId) {
  const p = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
  const fresh = db.prepare(`SELECT a.* FROM achievements a
                            WHERE NOT EXISTS (SELECT 1 FROM user_achievements ua WHERE ua.user_id = ? AND ua.achievement_key = a.key)`).all(userId)
    .filter(a => (p[a.stat] || 0) >= a.goal);
  if (fresh.length) tx(() => {
    for (const a of fresh) {
      db.prepare('INSERT OR IGNORE INTO user_achievements (user_id, achievement_key) VALUES (?,?)').run(userId, a.key);
      db.prepare('UPDATE profiles SET trophies = trophies + ? WHERE user_id = ?').run(a.reward, userId);
    }
  });
  return fresh.map(a => ({ key: a.key, title: a.title, descr: a.descr, icon: a.icon, reward: a.reward }));
}

function saveProgress(runId, st) {
  return tx(() => {
    const r = db.prepare("SELECT * FROM runs WHERE id = ? AND status = 'active'").get(runId);
    if (!r) return null;
    const nw = { wave: Math.max(r.wave, st.wave), kills: Math.max(r.kills, st.kills), boss: Math.max(r.boss_kills, st.bossKills),
                 coins: Math.max(r.coins, st.coins), helpers: Math.max(r.helpers, st.helpers), upgrades: Math.max(r.upgrades, st.upgrades),
                 built: Math.max(r.built, st.built), chests: Math.max(r.chests, st.chests) };
    const d = { waves: nw.wave - r.wave, kills: nw.kills - r.kills, boss: nw.boss - r.boss_kills,
                coins: nw.coins - r.coins, helpers: nw.helpers - r.helpers, upgrades: nw.upgrades - r.upgrades,
                built: nw.built - r.built, chests: nw.chests - r.chests };
    db.prepare(`UPDATE runs SET wave = ?, kills = ?, boss_kills = ?, coins = ?, helpers = ?, upgrades = ?, built = ?, chests = ?,
                duration = MAX(duration, ?), updated_at = ? WHERE id = ?`)
      .run(nw.wave, nw.kills, nw.boss, nw.coins, nw.helpers, nw.upgrades, nw.built, nw.chests, st.duration, Date.now(), runId);
    db.prepare(`UPDATE profiles SET total_kills = total_kills + ?, boss_kills = boss_kills + ?, total_coins = total_coins + ?,
                upgrades_taken = upgrades_taken + ?, max_helpers = MAX(max_helpers, ?), total_built = total_built + ?, total_chests = total_chests + ?
                WHERE user_id = ?`).run(d.kills, d.boss, d.coins, d.upgrades, nw.helpers, d.built, d.chests, r.user_id);
    const quest = { kills: d.kills, boss: d.boss, coins: d.coins, helpers: d.helpers, upgrades: d.upgrades, built: d.built, chests: d.chests };
    if (r.mode === 'survival') {
      db.prepare('UPDATE profiles SET total_nights = total_nights + ?, best_nights = MAX(best_nights, ?) WHERE user_id = ?').run(d.waves, nw.wave, r.user_id);
      quest.nights = d.waves;
    } else {
      db.prepare('UPDATE profiles SET total_waves = total_waves + ? WHERE user_id = ?').run(d.waves, r.user_id);
      if (r.mode === 'defense') db.prepare('UPDATE profiles SET best_wave = MAX(best_wave, ?) WHERE user_id = ?').run(nw.wave, r.user_id);
      if (r.mode === 'challenge' && r.wave < 5 && nw.wave >= 5) db.prepare('UPDATE profiles SET challenges_done = challenges_done + 1 WHERE user_id = ?').run(r.user_id);
      quest.waves = d.waves;
    }
    return { userId: r.user_id, delta: quest };
  });
}
function afterSave(userId, saved) {
  const questsDone = saved ? addQuestProgress(userId, saved.delta) : [];
  return { unlocked: checkAchievements(userId), questsDone };
}
function finishRun(runId) {
  const res = tx(() => {
    const r = db.prepare("SELECT * FROM runs WHERE id = ? AND status = 'active'").get(runId);
    if (!r) return null;
    const trophies = trophiesFor(r);
    const prevBest = db.prepare(`SELECT MAX(wave) AS w FROM runs WHERE user_id = ? AND status = 'finished' AND mode = ? AND (mode <> 'challenge' OR challenge = ?)`)
      .get(r.user_id, r.mode, r.challenge).w || 0;
    db.prepare("UPDATE runs SET status = 'finished', trophies = ?, updated_at = ? WHERE id = ?").run(trophies, Date.now(), runId);
    db.prepare('UPDATE profiles SET trophies = trophies + ?, runs = runs + 1 WHERE user_id = ?').run(trophies, r.user_id);
    return { trophies, newRecord: r.wave > prevBest && r.wave > 0, userId: r.user_id, mode: r.mode };
  });
  if (res) {
    res.questsDone = addQuestProgress(res.userId, res.mode === 'challenge' ? { runs: 1, challenge: 1 } : { runs: 1 });
    res.unlocked = checkAchievements(res.userId);
  }
  return res;
}
function finishStale(userId, all = false) {
  const rows = db.prepare("SELECT id, updated_at FROM runs WHERE user_id = ? AND status = 'active'").all(userId);
  rows.filter(r => all || Date.now() - r.updated_at > STALE_MS).forEach(r => finishRun(r.id));
}
function ownRun(req) {
  const r = db.prepare('SELECT * FROM runs WHERE id = ? AND user_id = ?').get(Number(req.params.id), req.userId);
  if (!r) throw fail(404, 'Оборона не найдена');
  return r;
}

app.post('/api/runs/start', auth, wrap((req, res) => {
  finishStale(req.userId, true);
  const p = getProfile(req.userId);
  const mode = MODES.includes(req.body?.mode) ? req.body.mode : 'defense';
  const ch = mode === 'challenge' ? currentChallenge() : null;
  const { lastInsertRowid } = db.prepare(`INSERT INTO runs (user_id, character, wave, kills, boss_kills, coins, helpers, duration, trophies, status, updated_at, mode, challenge)
                                          VALUES (?,?,0,0,0,0,0,0,0,'active',?,?,?)`).run(req.userId, p.character, Date.now(), mode, ch ? ch.tag : '');
  res.json({ runId: Number(lastInsertRowid), profile: p, daily: getDaily(req.userId), mode, challenge: ch });
}));

app.post('/api/runs/:id/progress', auth, wrap((req, res) => {
  const r = ownRun(req);
  if (r.status !== 'active') return res.json({ ok: false, finished: true });
  const saved = saveProgress(r.id, readStats(req.body));
  res.json({ ok: true, ...afterSave(req.userId, saved) });
}));

app.post('/api/runs/:id/finish', auth, wrap((req, res) => {
  const r = ownRun(req);
  let extra = { unlocked: [], questsDone: [] };
  if (r.status === 'active') extra = afterSave(req.userId, saveProgress(r.id, readStats(req.body)));
  const result = finishRun(r.id) || { trophies: r.trophies, newRecord: false, unlocked: [], questsDone: [] };
  res.json({ ...result, unlocked: [...extra.unlocked, ...(result.unlocked || [])], questsDone: [...extra.questsDone, ...(result.questsDone || [])], profile: getProfile(req.userId) });
}));

function challengeTop(tag, limit = 10) {
  return db.prepare(`SELECT u.username, p.character, c.name AS char_name, MAX(r.wave) AS score, SUM(r.kills) AS total_kills
                     FROM runs r JOIN users u ON u.id = r.user_id JOIN profiles p ON p.user_id = r.user_id JOIN characters c ON c.key = p.character
                     WHERE r.mode = 'challenge' AND r.challenge = ? AND r.wave > 0
                     GROUP BY r.user_id ORDER BY score DESC, total_kills DESC LIMIT ?`).all(tag, limit);
}
app.get('/api/challenge', wrap((req, res) => {
  const ch = currentChallenge();
  const token = readCookie(req, 'sid');
  const s = token && db.prepare('SELECT user_id FROM sessions WHERE token = ? AND expires_at > ?').get(token, Date.now());
  const my = s ? db.prepare(`SELECT MAX(wave) AS w, COUNT(*) AS n FROM runs WHERE user_id = ? AND mode = 'challenge' AND challenge = ?`).get(s.user_id, ch.tag) : null;
  res.json({ challenge: ch, top: challengeTop(ch.tag, 5), myBest: my ? my.w || 0 : 0, myRuns: my ? my.n : 0, now: Date.now() });
}));

app.post('/api/tutorial', auth, wrap((req, res) => {
  const mode = req.body?.mode;
  if (!['defense', 'survival'].includes(mode)) throw fail(400, 'Нет такого обучения');
  const cur = db.prepare('SELECT tutorial FROM profiles WHERE user_id = ?').get(req.userId).tutorial || '';
  const set = new Set(cur.split(',').filter(Boolean)); set.add(mode);
  db.prepare('UPDATE profiles SET tutorial = ? WHERE user_id = ?').run([...set].join(','), req.userId);
  res.json({ ok: true, tutorial: [...set].join(',') });
}));

app.get('/api/achievements', auth, wrap((req, res) => {
  const p = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.userId);
  const list = db.prepare(`SELECT a.*, ua.unlocked_at FROM achievements a
                           LEFT JOIN user_achievements ua ON ua.achievement_key = a.key AND ua.user_id = ?
                           ORDER BY a.sort`).all(req.userId)
    .map(a => ({ ...a, value: Math.min(p[a.stat] || 0, a.goal), unlocked: !!a.unlocked_at }));
  res.json({ achievements: list });
}));
app.get('/api/daily', auth, wrap((req, res) => res.json({ quests: getDaily(req.userId), day: moscowDay() })));
app.post('/api/daily/claim', auth, wrap((req, res) => {
  const day = ensureDaily(req.userId);
  const q = db.prepare(`SELECT uq.*, q.goal, q.reward, q.title FROM user_quests uq JOIN quests q ON q.key = uq.quest_key
                        WHERE uq.user_id = ? AND uq.day = ? AND uq.quest_key = ?`).get(req.userId, day, req.body?.key || '');
  if (!q) throw fail(404, 'Нет такого задания на сегодня');
  if (q.claimed) throw fail(400, 'Награда уже получена');
  if (q.progress < q.goal) throw fail(400, 'Задание ещё не выполнено');
  tx(() => {
    db.prepare('UPDATE user_quests SET claimed = 1 WHERE user_id = ? AND day = ? AND quest_key = ?').run(req.userId, day, q.quest_key);
    db.prepare('UPDATE profiles SET trophies = trophies + ? WHERE user_id = ?').run(q.reward, req.userId);
  });
  res.json({ message: `+${q.reward} трофеев за «${q.title}»`, profile: getProfile(req.userId), quests: getDaily(req.userId) });
}));

app.post('/api/runs/close-open', auth, wrap((req, res) => {
  finishStale(req.userId, true);
  checkAchievements(req.userId);
  res.json({ profile: getProfile(req.userId) });
}));

app.get('/api/settings', auth, wrap((req, res) => {
  const row = db.prepare('SELECT data FROM settings WHERE user_id = ?').get(req.userId);
  res.json({ settings: row ? JSON.parse(row.data) : null });
}));
app.post('/api/settings', auth, wrap((req, res) => {
  const s = req.body?.settings;
  if (!s || typeof s !== 'object') throw fail(400, 'Нет настроек');
  const data = JSON.stringify(s).slice(0, 4000);
  db.prepare(`INSERT INTO settings (user_id, data, updated_at) VALUES (?,?,datetime('now'))
              ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).run(req.userId, data);
  res.json({ ok: true });
}));

app.get('/api/leaderboard', wrap((req, res) => {
  const mode = MODES.includes(req.query.mode) ? req.query.mode : 'defense';
  let players;
  if (mode === 'challenge') players = challengeTop(currentChallenge().tag, 20);
  else {
    const col = mode === 'survival' ? 'best_nights' : 'best_wave';
    players = db.prepare(`SELECT u.username, p.character, c.name AS char_name, p.${col} AS score, p.total_kills, p.boss_kills
                          FROM profiles p JOIN users u ON u.id = p.user_id JOIN characters c ON c.key = p.character
                          WHERE p.${col} > 0 ORDER BY p.${col} DESC, p.total_kills DESC LIMIT 20`).all();
  }
  res.json({ mode, players });
}));

app.get('/api/history', auth, wrap((req, res) => {
  res.json({
    runs: db.prepare(`SELECT r.*, c.name AS char_name FROM runs r JOIN characters c ON c.key = r.character
                      WHERE r.user_id = ? AND r.status = 'finished' ORDER BY r.id DESC LIMIT 10`).all(req.userId),
  });
}));

app.get('/api/stats', wrap((req, res) => {
  const s = db.prepare('SELECT COUNT(*) AS players FROM users').get();
  const r = db.prepare(`SELECT COALESCE(SUM(kills),0) AS kills, COALESCE(MAX(CASE WHEN mode = 'defense' THEN wave END),0) AS best,
                        COALESCE(MAX(CASE WHEN mode = 'survival' THEN wave END),0) AS nights, COALESCE(SUM(boss_kills),0) AS bosses
                        FROM runs WHERE status = 'finished'`).get();
  res.json({ players: s.players, kills: r.kills, bestWave: r.best, bestNights: r.nights, bosses: r.bosses });
}));

app.listen(PORT, () => console.log(`🔥 Последний костёр запущен: http://localhost:${PORT}`));
