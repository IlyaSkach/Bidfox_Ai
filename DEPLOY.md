# Деплой BidFox на сервер

Инструкция по развёртыванию фронта и бота через Git и PM2.

---

## 1. Подготовка репозитория (локально)

Убедись, что проект готов к push:

```bash
cd /Users/ilas/projects/ai_agent_bidfox

# Инициализация git (если ещё нет)
git init

# Добавить всё, кроме node_modules и .env
git add .
git status   # проверь, что .env не в списке

# Коммит
git commit -m "BidFox: front + bot"

# Добавить remote (замени на свой репозиторий)
git remote add origin https://github.com/YOUR_USER/ai_agent_bidfox.git
git push -u origin main
```

---

## 2. На сервере: клонирование и настройка

Подключись к серверу и выполни:

```bash
# Перейти в домашнюю директорию
cd ~

# Клонировать репозиторий (замени URL на свой)
git clone https://github.com/YOUR_USER/ai_agent_bidfox.git
cd ai_agent_bidfox
```

---

## 3. Установка зависимостей

```bash
# Установить зависимости (включая dev для сборки)
npm install

# Собрать фронт (Vite)
npm run build
```

---

## 4. Создание .env на сервере

```bash
# Создать .env из примера
cp .env.example .env

# Отредактировать .env (nano, vim или другой редактор)
nano .env
```

Заполни переменные:

```
TELEGRAM_BOT_TOKEN=твой_токен_от_BotFather
VITE_TELEGRAM_BOT_USERNAME=твой_бот_username
```

**Важно:** `VITE_*` нужны только на этапе `npm run build`. Если меняешь их — пересобери: `npm run build`.

---

## 5. Запуск через PM2

```bash
# Запустить оба процесса (бот + фронт)
pm2 start ecosystem.config.cjs

# Проверить статус
pm2 list

# Логи
pm2 logs bidfox-bot
pm2 logs bidfox-front

# Сохранить конфиг PM2 (автозапуск после перезагрузки)
pm2 save
pm2 startup
```

Фронт будет доступен на порту **3000** (http://IP_СЕРВЕРА:3000).

---

## 6. Обновление после изменений

```bash
cd ~/ai_agent_bidfox

# Подтянуть изменения
git pull

# Установить новые зависимости (если были)
npm install

# Пересобрать фронт
npm run build

# Перезапустить PM2
pm2 restart ecosystem.config.cjs
```

---

## 7. Вариант с Nginx (опционально)

Если нужен домен и SSL (у тебя уже есть cert.pem и cert_key.pem):

```bash
# Установить nginx (если ещё нет)
sudo apt update
sudo apt install nginx -y
```

Создай конфиг:

```bash
sudo nano /etc/nginx/sites-available/bidfox
```

Содержимое (замени `your-domain.com` на свой домен):

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl;
    server_name your-domain.com;

    ssl_certificate /home/app/cert.pem;
    ssl_certificate_key /home/app/cert_key.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Активация:

```bash
sudo ln -s /etc/nginx/sites-available/bidfox /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 8. Полезные команды PM2

| Команда | Описание |
|---------|----------|
| `pm2 list` | Список процессов |
| `pm2 logs` | Все логи |
| `pm2 logs bidfox-bot` | Логи бота |
| `pm2 restart bidfox-bot` | Перезапуск бота |
| `pm2 restart all` | Перезапуск всех |
| `pm2 stop bidfox-bot` | Остановить бота |
| `pm2 delete bidfox-bot` | Удалить из PM2 |

---

## 9. Структура после деплоя

```
~/ai_agent_bidfox/
├── bot/           # Telegram бот
├── dist/          # Собранный фронт (после npm run build)
├── src/            # Исходники фронта
├── .env            # Секреты (не в git!)
├── ecosystem.config.cjs
└── package.json
```
