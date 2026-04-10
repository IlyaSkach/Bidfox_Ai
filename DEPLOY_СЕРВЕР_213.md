# BidFox — деплой на 213.155.21.39 (фронт + бэк + бот)

На одном сервере крутятся:
- **bidfox-front** — статика React из `dist` (порт **3000**)
- **bidfox-api** — Express API + Telegram-бот (порт **3003**)

SSH: `ssh -p 22000 skilya@213.155.21.39`  
Сайт в браузере: порт **80** (не 22000).

---

## Часть 1. На Mac

### 1.1 Собрать проект

```bash
cd /Users/ilas/projects/ai_agent_bidfox
npm install
npm run build
```

`npm run build` собирает **фронт** в `dist/`. Бэк — это папка `server/` (Node), она попадает в архив как есть.

### 1.2 Архив без `node_modules` (зависимости поставим на сервере)

```bash
cd /Users/ilas/projects/ai_agent_bidfox
tar --exclude=.git --exclude=node_modules --exclude=*.tar.gz -czf ../bidfox.tar.gz .
```

### 1.3 Загрузить на сервер

```bash
scp -P 22000 ../bidfox.tar.gz skilya@213.155.21.39:~/
```

---

## Часть 2. На сервере (SSH)

Подключение:

```bash
ssh -p 22000 skilya@213.155.21.39
```

### 2.1 Node.js (если ещё нет)

```bash
node -v
```

Если команды нет:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v
```

### 2.2 GNU screen

```bash
sudo apt-get install -y screen
```

### 2.3 Nginx (если ещё нет)

```bash
sudo apt-get update
sudo apt-get install -y nginx
```

### 2.4 Распаковать проект

```bash
mkdir -p ~/Bidfox_Ai
cd ~/Bidfox_Ai
tar -xzf ~/bidfox.tar.gz
npm install --production
```

### 2.5 Файл `.env`

```bash
nano ~/Bidfox_Ai/.env
```

Пример (подставь свой токен и username бота):

```
TELEGRAM_BOT_TOKEN=твой_токен_от_BotFather
VITE_TELEGRAM_BOT_USERNAME=BidfoxAiBot
MANAGER_TELEGRAM_IDS=271823315
BIDFOX_AUTH_URL=https://bidfox.ru/auth
VITE_API_URL=/bidfox-api
```

Сохранить: `Ctrl+O`, `Enter`, выход: `Ctrl+X`.

**Не добавляй** `RUN_BOT=false` — бот должен работать на этом сервере.

### 2.6 Запуск через screen (две сессии)

**Сессия 1 — API + бот (порт 3003):**

```bash
screen -S bidfox-api
cd ~/Bidfox_Ai
node server/index.js
```

Отсоединиться от сессии (процесс продолжит работать): **`Ctrl+A`**, затем **`D`**.

**Сессия 2 — фронт (порт 3000):**

```bash
screen -S bidfox-front
cd ~/Bidfox_Ai
npx serve -s dist -l 3000
```

Снова **`Ctrl+A`**, **`D`**.

Проверить, что сессии есть:

```bash
screen -ls
```

Подключиться к логам API:

```bash
screen -r bidfox-api
```

(выйти обратно без остановки: **`Ctrl+A`**, **`D`**)

Ожидается в логах API: `API BidFox на порту 3003` и `Бот BidFox запущен`.

**После перезагрузки сервера** screen-сессии пропадут — снова зайди по SSH и запусти обе сессии как выше. Автозапуск при желании — `@reboot` в `crontab` с теми же командами.

### 2.7 Проверка без Nginx

```bash
curl -s http://127.0.0.1:3003/api/health
curl -I http://127.0.0.1:3000/bidfox/
```

---

## Часть 3. Nginx

### 3.1 Создать сайт

```bash
sudo nano /etc/nginx/sites-available/bidfox
```

Вставь:

```nginx
server {
    listen 80;
    server_name 213.155.21.39;

    location /bidfox-api/ {
        proxy_pass http://127.0.0.1:3003/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_redirect /admin/ /bidfox-api/admin/;
    }

    location /bidfox/ {
        proxy_pass http://127.0.0.1:3000/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        return 301 /bidfox/;
    }
}
```

### 3.2 Включить и перезагрузить

```bash
sudo ln -sf /etc/nginx/sites-available/bidfox /etc/nginx/sites-enabled/bidfox
sudo nginx -t
sudo systemctl reload nginx
```

Если на сервере уже есть **default** на порту 80 и конфликт — отключи default:

```bash
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

### 3.3 Файрвол (если включён)

```bash
sudo ufw allow 80/tcp
sudo ufw allow 22000/tcp
sudo ufw status
```

---

## Готово — ссылки

| Что | URL |
|-----|-----|
| Форма (фронт) | http://213.155.21.39/bidfox/ |
| Админка | http://213.155.21.39/bidfox-api/admin |

---

## Обновление после правок в коде

**На Mac:**

```bash
cd /Users/ilas/projects/ai_agent_bidfox
npm install
npm run build
tar --exclude=.git --exclude=node_modules --exclude=*.tar.gz -czf ../bidfox.tar.gz .
scp -P 22000 ../bidfox.tar.gz skilya@213.155.21.39:~/
```

**На сервере:**

```bash
cd ~/Bidfox_Ai
tar -xzf ~/bidfox.tar.gz
npm install --production
```

Перезапуск процессов в screen:

```bash
screen -r bidfox-api
# Ctrl+C — остановить node
node server/index.js
# Ctrl+A, D — отсоединиться

screen -r bidfox-front
# Ctrl+C — остановить serve
npx serve -s dist -l 3000
# Ctrl+A, D — отсоединиться
```

Если старые сессии «зависли» без имени — `screen -ls`, затем `screen -X -S PID.имя quit` или зайти в сессию и остановить `Ctrl+C`.

---

## Схема

```
Браузер → :80 Nginx
            ├─ /bidfox/     → 127.0.0.1:3000  (serve, статика dist)
            └─ /bidfox-api/ → 127.0.0.1:3003  (Express + бот + админка)
```

Порт **22000** только для SSH, к веб-приложению не относится.
