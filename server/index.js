/**
 * API BidFox + запуск бота
 */
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { fileURLToPath } from 'url';
import {
  createBrief,
  getBrief,
  getBriefs,
  deleteBrief,
  createDialog,
  getDialog,
  getDialogByBriefId,
  getDialogs,
  addMessage,
  getMessages,
  updateDialog,
  getDialogsForReminder,
} from './db.js';
import { startBot } from './bot.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors({ origin: true, credentials: false }));
app.use(express.json({ limit: '1mb' }));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const PORT = process.env.API_PORT || 3003;
const BOT_USERNAME = process.env.VITE_TELEGRAM_BOT_USERNAME || 'BidFox_bot';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const ADMIN_API_TOKEN = process.env.ADMIN_API_TOKEN || '';
const ADMIN_SESSION_COOKIE = 'bf_admin_session';
const ADMIN_SESSION_VALUE = crypto
  .createHash('sha256')
  .update(`${ADMIN_USERNAME}:${ADMIN_PASSWORD}:bidfox-admin-session`)
  .digest('hex');

let botInstance = null;
function setBotInstance(bot) {
  botInstance = bot;
}

if (!ADMIN_PASSWORD) {
  console.warn('⚠️ ADMIN_PASSWORD не задан — доступ к админке НЕ защищён');
}
if (!ADMIN_API_TOKEN) {
  console.warn('⚠️ ADMIN_API_TOKEN не задан — админ API не защищён токеном');
}

app.use(express.urlencoded({ extended: false }));

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  raw.split(';').forEach((part) => {
    const [key, ...rest] = part.trim().split('=');
    if (!key) return;
    out[key] = decodeURIComponent(rest.join('=') || '');
  });
  return out;
}

function hasAdminSession(req) {
  if (!ADMIN_PASSWORD) return true;
  const cookies = parseCookies(req);
  return cookies[ADMIN_SESSION_COOKIE] === ADMIN_SESSION_VALUE;
}

function requireAdminPageAuth(req, res, next) {
  if (hasAdminSession(req)) return next();
  if (req.path === '/login' || req.path === '/login/') return next();
  return res.redirect('login');
}

function requireAdminApiToken(req, res, next) {
  if (!ADMIN_API_TOKEN) return next();
  const token = req.headers['x-admin-api-token'];
  if (token === ADMIN_API_TOKEN) return next();
  return res.status(401).json({ error: 'Unauthorized' });
}

function serveAdminIndex(req, res) {
  const filePath = path.join(__dirname, 'admin', 'index.html');
  const html = fs
    .readFileSync(filePath, 'utf8')
    .replace('__ADMIN_API_TOKEN__', ADMIN_API_TOKEN || '');
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.type('html').send(html);
}

function adminLoginPage(error = '') {
  const msg = error ? '<p style="color:#b42318;margin:0 0 12px;">Неверный логин или пароль</p>' : '';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>BidFox Admin Login</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f5f7fb;font-family:system-ui,sans-serif}.card{width:100%;max-width:380px;background:#fff;padding:24px;border-radius:12px;box-shadow:0 8px 24px rgba(16,24,40,.08)}h1{font-size:18px;margin:0 0 16px;color:#101828}label{font-size:13px;font-weight:600;color:#344054;display:block;margin:10px 0 6px}input{width:100%;padding:10px;border:1px solid #d0d5dd;border-radius:8px;font-size:14px}button{width:100%;margin-top:14px;padding:10px 12px;border:none;border-radius:8px;background:#4b5be0;color:#fff;font-weight:600;cursor:pointer}button:hover{background:#3a4acf}</style></head><body><form class="card" method="post" action="login"><h1>Вход в админку BidFox</h1>${msg}<label>Логин</label><input name="username" autocomplete="username" required /><label>Пароль</label><input name="password" type="password" autocomplete="current-password" required /><button type="submit">Войти</button></form></body></html>`;
}

app.get('/admin/login', (req, res) => {
  if (hasAdminSession(req)) return res.redirect('./');
  res.type('html').send(adminLoginPage(req.query?.error));
});

app.post('/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    res.setHeader(
      'Set-Cookie',
      `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(ADMIN_SESSION_VALUE)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`
    );
    return res.redirect('./');
  }
  return res.redirect('./login?error=1');
});

app.post('/admin/logout', (req, res) => {
  res.setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  res.redirect('login');
});

app.get('/api/health', (req, res) => res.json({ ok: true, bot: !!botInstance }));

// POST /api/brief
app.post('/api/brief', (req, res) => {
  const { url, desc, budget, idrk } = req.body || {};
  if (!url || !desc || !budget) {
    return res.status(400).json({ error: 'url, desc, budget обязательны' });
  }
  const brief = createBrief({ url, desc, budget, idrk: idrk?.trim() || undefined });
  const botLink = `https://t.me/${BOT_USERNAME}?start=${brief.id}`;
  res.json({ requestId: brief.id, botLink });
});

app.get('/api/brief/:id', (req, res) => {
  const brief = getBrief(req.params.id);
  if (!brief) return res.status(404).json({ error: 'Бриф не найден' });
  res.json(brief);
});

app.get('/api/config', requireAdminApiToken, (req, res) => {
  res.json({ botUsername: BOT_USERNAME });
});

app.get('/api/briefs', requireAdminApiToken, (req, res) => {
  const briefs = getBriefs();
  const dialogs = getDialogs();
  const dialogByBrief = Object.fromEntries(dialogs.map((d) => [d.briefId, d]));
  const hasUnreadClientMessageByDialog = Object.fromEntries(dialogs.map((d) => {
    const lastUserMsg = getMessages(d.id)
      .filter((m) => m.role === 'user')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    if (!lastUserMsg) return [d.id, false];
    const seenAt = d.adminSeenUserMessageAt ? new Date(d.adminSeenUserMessageAt).getTime() : 0;
    const userAt = new Date(lastUserMsg.createdAt).getTime();
    return [d.id, userAt > seenAt];
  }));
  const result = briefs.map((b) => ({
    ...b,
    hasDialog: !!dialogByBrief[b.id],
    dialog: dialogByBrief[b.id] || null,
    hasClientMessage: dialogByBrief[b.id] ? !!hasUnreadClientMessageByDialog[dialogByBrief[b.id].id] : false,
  }));
  res.json(result);
});

function handleDeleteBrief(req, res) {
  try {
    const ok = deleteBrief(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Бриф не найден' });
    res.json({ ok: true });
  } catch (err) {
    console.error('delete brief:', err);
    res.status(500).json({ error: err.message || 'Не удалось удалить бриф' });
  }
}

// DELETE — для скриптов; в браузере за Nginx часто режутся не-GET/POST запросы
app.delete('/api/briefs/:id', requireAdminApiToken, handleDeleteBrief);
// POST — то же действие, надёжнее для админки в проде
app.post('/api/briefs/:id/delete', requireAdminApiToken, handleDeleteBrief);

app.get('/api/dialogs', requireAdminApiToken, (req, res) => {
  res.json(getDialogs());
});

app.get('/api/dialogs/:id', requireAdminApiToken, (req, res) => {
  const dialog = getDialog(req.params.id);
  if (!dialog) return res.status(404).json({ error: 'Диалог не найден' });
  const brief = getBrief(dialog.briefId);
  const messages = getMessages(dialog.id);
  res.json({ ...dialog, brief, messages });
});

app.post('/api/dialogs/:id/mark-client-read', requireAdminApiToken, (req, res) => {
  const dialog = getDialog(req.params.id);
  if (!dialog) return res.status(404).json({ error: 'Диалог не найден' });
  updateDialog(dialog.id, { adminSeenUserMessageAt: new Date().toISOString() });
  res.json({ ok: true });
});

const TELEGRAM_CAPTION_MAX = 1024;

async function sendToUser(chatId, dialogId, text, photoBuffer, photoFileOptions = null) {
  const keyboard = {
    inline_keyboard: [
      [
        { text: '✅ Отлично, как запустить?', callback_data: 'result_ok' },
        { text: '🔄 Пересобрать', callback_data: 'result_rebuild' },
      ],
    ],
  };

  if (photoBuffer) {
    let caption = text;
    if (caption.length > TELEGRAM_CAPTION_MAX) {
      caption = `${caption.slice(0, TELEGRAM_CAPTION_MAX - 3)}...`;
    }
    const fileOpts = photoFileOptions || { filename: 'photo.jpg', contentType: 'image/jpeg' };
    await botInstance.sendPhoto(chatId, photoBuffer, { caption, reply_markup: keyboard }, fileOpts);
  } else {
    await botInstance.sendMessage(chatId, text, { reply_markup: keyboard });
  }
  addMessage(dialogId, 'bot', text);
  updateDialog(dialogId, { status: 'received', receivedAt: new Date().toISOString() });
}

app.post('/api/dialogs/:id/send-result', requireAdminApiToken, async (req, res) => {
  const { mediaPlan, creative } = req.body || {};
  const dialog = getDialog(req.params.id);
  if (!dialog) return res.status(404).json({ error: 'Диалог не найден' });
  if (!botInstance) return res.status(500).json({ error: 'Бот не подключён' });

  const text = `Ваша подборка готова!\n\n${mediaPlan || ''}\n\n---\n\n${creative || ''}\n\nКак вам результат?`;
  try {
    await sendToUser(dialog.chatId, dialog.id, text, null);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/briefs/:id/send-result', requireAdminApiToken, upload.single('photo'), async (req, res) => {
  try {
    const briefId = req.params.id;
    const mediaPlan = req.body?.mediaPlan || '';
    const creative = req.body?.creative || '';
    const text = [mediaPlan, creative].filter(Boolean).join('\n\n---\n\n') || 'Ваша подборка готова!';
    const fullText = `${text}\n\nКак вам результат?`;
    const photoBuffer = req.file?.buffer;
    const photoFileOptions = req.file
      ? {
          filename: req.file.originalname || 'photo.jpg',
          contentType: req.file.mimetype || 'image/jpeg',
        }
      : null;

    const brief = getBrief(briefId);
    if (!brief) return res.status(404).json({ error: 'Бриф не найден' });
    const dialog = getDialogByBriefId(briefId);
    if (!dialog) return res.status(400).json({ error: 'Пользователь ещё не открыл бота. Он должен нажать «Получить подборку в боте» на сайте и перейти по ссылке (t.me/бот?start=ID). Важно: бот и API должны работать на одном сервере — иначе диалог не появится.' });
    if (!botInstance) return res.status(500).json({ error: 'Бот не подключён' });

    await sendToUser(dialog.chatId, dialog.id, fullText, photoBuffer, photoFileOptions);
    res.json({ ok: true });
  } catch (err) {
    console.error('send-result error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.use('/admin', requireAdminPageAuth);
app.get('/admin', serveAdminIndex);
app.get('/admin/', serveAdminIndex);

app.listen(PORT, () => {
  console.log(`📡 API BidFox на порту ${PORT}`);
  if (process.env.RUN_BOT !== 'false') {
    startBot({ setBotInstance });
  } else {
    console.log('🤖 Бот отключён (RUN_BOT=false)');
  }
});
