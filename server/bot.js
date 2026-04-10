/**
 * Логика Telegram-бота BidFox (этап 2)
 */
import TelegramBot from 'node-telegram-bot-api';
import { config } from 'dotenv';
import * as db from './db.js';

config();

const token = process.env.TELEGRAM_BOT_TOKEN;
const MANAGER_IDS = (process.env.MANAGER_TELEGRAM_IDS || '271823315').split(',').map(Number);
const LAUNCH_BOT_USERNAME = (process.env.BIDFOX_LAUNCH_BOT_USERNAME || 'BidFoxBot').replace(/^@/, '');

let bot = null;

const WELCOME = `Привет! Ваш запрос в процессе обработки — вы получите готовую подборку каналов и креатив в течение нескольких минут. Мы уже работаем над этим 🚀`;

const RESULT_OK = `Отлично! Нажмите кнопку ниже — откроется бот @${LAUNCH_BOT_USERNAME}, там можно запустить кампанию 👇`;

const REBUILD_ASK = `Расскажите о своём продукте и маркетинговых задачах в свободной форме или укажите на ошибки умного алгоритма — мы учтём их и направим вам скорректированную подборку.`;

const REBUILD_THANKS = `Спасибо! Скоро пришлём обновлённую подборку.`;

const REMINDER = `Напоминаем — ваша подборка каналов и креатив готовы и ждут вас. Если остались вопросы или что-то не устроило — напишите нам, всё поправим 👇`;

const resultKeyboard = {
  inline_keyboard: [
    [
      { text: '✅ Отлично, как запустить?', callback_data: 'result_ok' },
      { text: '🔄 Пересобрать', callback_data: 'result_rebuild' },
    ],
  ],
};

const TG_MSG_MAX = 3900;

function formatTelegramUser(from) {
  if (!from) return '👤 Не удалось определить пользователя';
  const id = from.id;
  const username = from.username ? `@${from.username}` : 'нет @username';
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ').trim();
  const nameLine = name ? `\n👤 Имя в Telegram: ${name}` : '';
  return `👤 Telegram ID: ${id}\n👤 Ник: ${username}${nameLine}`;
}

function userMessagesSnippet(dialogId) {
  const msgs = db
    .getMessages(dialogId)
    .filter((m) => m.role === 'user')
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  if (!msgs.length) return null;
  const text = msgs
    .map((m) => m.content?.trim())
    .filter(Boolean)
    .join('\n---\n');
  return text || null;
}

function truncateForTelegram(s, max = TG_MSG_MAX) {
  if (!s || s.length <= max) return s;
  return `${s.slice(0, max - 20)}\n… (обрезано)`;
}

/**
 * @param {object} opts
 * @param {string} opts.title — заголовок (эмодзи + краткий текст)
 * @param {import('node-telegram-bot-api').User | undefined} opts.from — sender из update
 * @param {'new'|'returning'|'rebuild'|'launch'} opts.kind
 * @param {string} [opts.userNote] — свежий текст (для пересборки)
 */
function notifyManager(bot, dialog, brief, opts) {
  const title = typeof opts === 'string' ? opts : opts.title;
  const kind = typeof opts === 'string' ? 'new' : opts.kind || 'new';
  const from = typeof opts === 'string' ? undefined : opts.from;
  const userNote = typeof opts === 'string' ? undefined : opts.userNote;

  let statusLine = '';
  if (kind === 'new') statusLine = '📌 Диалог: новый (первый заход по брифу)';
  else if (kind === 'returning') statusLine = '📌 Диалог: уже был (повторный /start по той же заявке)';
  else if (kind === 'rebuild') statusLine = '📌 Диалог: существующий — комментарий к пересборке';
  else if (kind === 'launch') statusLine = '📌 Клиент подтвердил результат и нажал «Отлично, как запустить?»';

  let userTextBlock = '';
  if (kind === 'rebuild' && userNote) {
    userTextBlock = `\n\n💬 Написал пользователь:\n${userNote}`;
  } else if (kind === 'returning') {
    const hist = userMessagesSnippet(dialog.id);
    userTextBlock = hist
      ? `\n\n💬 Ранее от пользователя:\n${hist}`
      : '\n\n💬 Ранее от пользователя: (сообщений в чате ещё не было)';
  }

  const head = `${title}\n\n${statusLine}\n${formatTelegramUser(from)}\n\n📋 Бриф:\n• Ссылка: ${brief?.url || '-'}\n• Описание: ${brief?.desc || '-'}\n• Бюджет: ${brief?.budget || '-'}`;
  const text = truncateForTelegram(`${head}${userTextBlock}`);

  MANAGER_IDS.forEach((id) => {
    bot.sendMessage(id, text).catch(() => {});
  });
}

export function startBot({ setBotInstance }) {
  if (!token || token === 'your_bot_token_here') {
    console.error('❌ TELEGRAM_BOT_TOKEN не задан');
    return;
  }

  bot = new TelegramBot(token, { polling: true });
  setBotInstance(bot);

  // /start
  bot.onText(/\/start(?:\s+(.+))?/, (msg, match) => {
    const chatId = msg.chat.id;
    const payload = match?.[1]?.trim();
    const userName = msg.from?.username || msg.from?.first_name || '';

    if (payload) {
      const brief = db.getBrief(payload);
      if (brief) {
        const dialogs = db.getDialogs();
        let dialog = dialogs.find((d) => d.briefId === payload && d.telegramUserId === msg.from.id);
        if (!dialog) {
          dialog = db.createDialog({
            briefId: payload,
            telegramUserId: msg.from.id,
            chatId,
            userName,
          });
          notifyManager(bot, dialog, brief, {
            title: '🆕 Новый диалог',
            from: msg.from,
            kind: 'new',
          });
        } else {
          db.updateDialog(dialog.id, { chatId, userName });
          notifyManager(bot, dialog, brief, {
            title: '🔁 Повторный заход в бота',
            from: msg.from,
            kind: 'returning',
          });
        }
      }
    }

    bot.sendMessage(chatId, WELCOME);
  });

  // Кнопки
  bot.on('callback_query', async (query) => {
    const chatId = query.message.chat.id;
    const data = query.data;
    const dialogs = db.getDialogs();
    const dialog = dialogs.find((d) => d.chatId === chatId);

    if (data === 'result_ok') {
      const launchUrl = `https://t.me/${LAUNCH_BOT_USERNAME}`;
      await bot.sendMessage(chatId, RESULT_OK, {
        reply_markup: {
          inline_keyboard: [[{ text: '▶️ Открыть @' + LAUNCH_BOT_USERNAME, url: launchUrl }]],
        },
      });
      if (dialog) {
        db.updateDialog(dialog.id, { status: 'replied' });
        const brief = db.getBrief(dialog.briefId);
        notifyManager(bot, dialog, brief, {
          title: '✅ Клиент запускается',
          from: query.from,
          kind: 'launch',
        });
      }
    } else if (data === 'result_rebuild') {
      await bot.sendMessage(chatId, REBUILD_ASK);
      if (dialog) db.updateDialog(dialog.id, { status: 'rebuild_requested' });
    }

    bot.answerCallbackQuery(query.id);
  });

  // Текст после "Пересобрать"
  bot.on('message', (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text?.trim();
    if (!text || msg.text?.startsWith('/')) return;

    const dialogs = db.getDialogs();
    const dialog = dialogs.find((d) => d.chatId === chatId && d.status === 'rebuild_requested');
    if (dialog) {
      db.updateDialog(dialog.id, { status: 'waiting', rebuildComment: text });
      db.addMessage(dialog.id, 'user', text);
      bot.sendMessage(chatId, REBUILD_THANKS);
      const brief = db.getBrief(dialog.briefId);
      notifyManager(bot, dialog, brief, {
        title: '🔄 Пересборка: пользователь оставил комментарий',
        from: msg.from,
        kind: 'rebuild',
        userNote: text,
      });
    }
  });

  // Напоминание через 1 час
  setInterval(() => {
    const toRemind = db.getDialogsForReminder();
    toRemind.forEach((d) => {
      bot.sendMessage(d.chatId, REMINDER, { reply_markup: resultKeyboard });
      db.updateDialog(d.id, { reminderSentAt: new Date().toISOString() });
    });
  }, 10 * 60 * 1000); // каждые 10 мин

  console.log('🤖 Бот BidFox запущен');
}
