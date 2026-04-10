/**
 * Telegram бот BidFox
 * Этап 1: приветствие после /start из поп-апа
 * Требует: echo "149.154.167.220 api.telegram.org" | sudo tee -a /etc/hosts
 */

import TelegramBot from 'node-telegram-bot-api';
import { config } from 'dotenv';

config();

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token || token === 'your_bot_token_here') {
  console.error('❌ Добавьте TELEGRAM_BOT_TOKEN в .env (получить у @BotFather)');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

const WELCOME_MESSAGE = `Привет! Ваш запрос в процессе обработки — вы получите готовую подборку каналов и креатив в течение нескольких минут. Мы уже работаем над этим 🚀`;

// /start или кнопка "Запустить" в Telegram
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, WELCOME_MESSAGE);
});

console.log('🤖 Бот BidFox запущен. Ожидаю /start...');
