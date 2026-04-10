# BidFox — деплой на сервер за пределами РФ

На сервере вне РФ Telegram API обычно доступен, бот будет работать без ограничений.

---

## Вариант A: Сервер уже есть (Nginx, Node, PM2)

### ШАГ 1. На Mac — собрать и загрузить

```bash
cd /Users/ilas/projects/ai_agent_bidfox
npm install
npm run build
tar --exclude=.git --exclude=node_modules --exclude=*.tar.gz -czf ../bidfox.tar.gz .
scp ../bidfox.tar.gz USER@IP_СЕРВЕРА:~/
```

Замени `USER` и `IP_СЕРВЕРА` на свои данные.

---

### ШАГ 2. На сервере — подготовка

```bash
# Создать папку (если ещё нет)
mkdir -p ~/Bidfox_Ai
cd ~/Bidfox_Ai

# Распаковать
tar -xzf ~/bidfox.tar.gz

# Установить зависимости (если node_modules не в архиве)
npm install --production
```

---

### ШАГ 3. Настроить .env

```bash
nano ~/Bidfox_Ai/.env
```

Должно быть:

```
TELEGRAM_BOT_TOKEN=твой_токен_от_BotFather
VITE_TELEGRAM_BOT_USERNAME=BidfoxAiBot
MANAGER_TELEGRAM_IDS=271823315
BIDFOX_AUTH_URL=https://bidfox.ru/auth
VITE_API_URL=/bidfox-api
```

**Важно:** на сервере вне РФ не ставь `RUN_BOT=false` — бот должен запускаться на сервере.

---

### ШАГ 4. Запустить PM2

```bash
cd ~/Bidfox_Ai
pm2 delete bidfox-api bidfox-front 2>/dev/null
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Проверка:

```bash
pm2 list
pm2 logs bidfox-api --lines 20
```

В логах должно быть: `API BidFox на порту 3003` и `Бот BidFox запущен`.

---

### ШАГ 5. Nginx

#### Если BidFox — единственный сайт на сервере

Создай конфиг:

```bash
sudo nano /etc/nginx/sites-available/bidfox
```

Вставь (замени `IP_ИЛИ_ДОМЕН` на IP или домен сервера):

```nginx
server {
    listen 80;
    server_name IP_ИЛИ_ДОМЕН;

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

Включить и перезагрузить:

```bash
sudo ln -sf /etc/nginx/sites-available/bidfox /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### Если BidFox рядом с другим сайтом (например, ai-creative)

Добавь в существующий `server { }` блоки:

```nginx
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
```

---

### ШАГ 6. Проверка

- **Фронт:** http://IP_СЕРВЕРА/bidfox/
- **Админка:** http://IP_СЕРВЕРА/bidfox-api/admin

---

## Вариант B: Чистый сервер (Ubuntu/Debian)

### ШАГ 1. Подключись по SSH

```bash
ssh root@IP_СЕРВЕРА
```

---

### ШАГ 2. Установить Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v
```

---

### ШАГ 3. Установить Nginx и PM2

```bash
sudo apt-get update
sudo apt-get install -y nginx
sudo npm install -g pm2
```

---

### ШАГ 4. Создать пользователя (рекомендуется)

```bash
adduser app
usermod -aG sudo app
su - app
```

Дальнейшие шаги — от пользователя `app`.

---

### ШАГ 5. Загрузить проект (с Mac)

```bash
scp ../bidfox.tar.gz app@IP_СЕРВЕРА:~/
```

---

### ШАГ 6. На сервере — развернуть

```bash
mkdir -p ~/Bidfox_Ai
cd ~/Bidfox_Ai
tar -xzf ~/bidfox.tar.gz
npm install --production
```

Создать `.env`:

```bash
nano .env
```

Вставить переменные (см. ШАГ 3 варианта A).

---

### ШАГ 7. PM2 и Nginx

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Nginx — как в варианте A, ШАГ 5.

---

## Обновление

```bash
# На Mac
cd /Users/ilas/projects/ai_agent_bidfox
npm run build
tar --exclude=.git --exclude=*.tar.gz -czf ../bidfox.tar.gz .
scp ../bidfox.tar.gz app@IP_СЕРВЕРА:~/

# На сервере
cd ~/Bidfox_Ai
tar -xzf ~/bidfox.tar.gz
pm2 restart bidfox-api bidfox-front
```

---

## Если что-то не работает

```bash
pm2 logs bidfox-api --lines 50
pm2 logs bidfox-front --lines 20
ss -tlnp | grep -E '3000|3003'
curl -I http://127.0.0.1:3003/api/health
```
