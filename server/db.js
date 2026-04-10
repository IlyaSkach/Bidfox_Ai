/**
 * Простое хранилище на JSON-файле
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'data.json');

function read() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return { briefs: [], dialogs: [], messages: [] };
  }
}

function write(data) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export function createBrief({ url, desc, budget, idrk }) {
  const data = read();
  const id = `br_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const brief = { id, url, desc, budget, ...(idrk ? { idrk } : {}), createdAt: new Date().toISOString() };
  data.briefs.push(brief);
  write(data);
  return brief;
}

export function getBrief(requestId) {
  const data = read();
  return data.briefs.find((b) => b.id === requestId);
}

export function getBriefs() {
  const data = read();
  return [...data.briefs].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

/** Удаляет бриф и все связанные диалоги и сообщения. Возвращает false, если бриф не найден. */
export function deleteBrief(briefId) {
  const data = read();
  const briefIdx = data.briefs.findIndex((b) => b.id === briefId);
  if (briefIdx === -1) return false;
  const dialogIds = new Set(data.dialogs.filter((d) => d.briefId === briefId).map((d) => d.id));
  data.briefs.splice(briefIdx, 1);
  data.dialogs = data.dialogs.filter((d) => d.briefId !== briefId);
  data.messages = data.messages.filter((m) => !dialogIds.has(m.dialogId));
  write(data);
  return true;
}

export function createDialog({ briefId, telegramUserId, chatId, userName }) {
  const data = read();
  const id = `dl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const dialog = {
    id,
    briefId,
    telegramUserId,
    chatId,
    userName: userName || '',
    status: 'waiting', // waiting | received | replied | silent | rebuild_requested
    createdAt: new Date().toISOString(),
    receivedAt: null,
    reminderSentAt: null,
    rebuildComment: null,
    adminSeenUserMessageAt: null,
  };
  data.dialogs.push(dialog);
  write(data);
  return dialog;
}

export function getDialog(id) {
  const data = read();
  return data.dialogs.find((d) => d.id === id);
}

export function getDialogByBriefId(briefId) {
  const data = read();
  return data.dialogs.find((d) => d.briefId === briefId);
}

export function getDialogs() {
  const data = read();
  return data.dialogs
    .map((d) => {
      const brief = data.briefs.find((b) => b.id === d.briefId);
      return { ...d, brief };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function addMessage(dialogId, role, content) {
  const data = read();
  const msg = {
    id: `msg_${Date.now()}`,
    dialogId,
    role,
    content,
    createdAt: new Date().toISOString(),
  };
  data.messages.push(msg);
  write(data);
  return msg;
}

export function getMessages(dialogId) {
  const data = read();
  return data.messages.filter((m) => m.dialogId === dialogId);
}

export function updateDialog(id, updates) {
  const data = read();
  const idx = data.dialogs.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  data.dialogs[idx] = { ...data.dialogs[idx], ...updates };
  write(data);
  return data.dialogs[idx];
}

export function getDialogsForReminder() {
  const data = read();
  const hourAgo = Date.now() - 60 * 60 * 1000;
  return data.dialogs.filter(
    (d) =>
      d.status === 'received' &&
      d.receivedAt &&
      new Date(d.receivedAt).getTime() < hourAgo &&
      !d.reminderSentAt
  );
}
