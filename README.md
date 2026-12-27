# Telegram Flower Mini App 🌸

Telegram-бот открывает анимированную розу прямо внутри Telegram через Mini App.

## Публикация через GitHub Pages

1. Репозиторий должен быть **Public** (или аккаунт должен поддерживать Pages для Private-репозиториев).
2. Открой **Settings → Pages**.
3. В разделе **Build and deployment** выбери **Deploy from a branch**.
4. Выбери ветку `main`, папку `/docs`, нажми **Save**.
5. Дождись публикации. Адрес будет:
   `https://cekletsovaleksandr505-cloud.github.io/telegram-flower-miniapp/`

## Запуск Telegram-бота в Windows

1. Установи Python 3.10+ и отметь **Add Python to PATH** при установке.
2. Запусти `start_windows.bat`.
3. Введи токен, полученный у [@BotFather](https://t.me/BotFather).
4. Введи опубликованный HTTPS-адрес Mini App.
5. Не закрывай окно, пока бот должен работать.

Настройки сохраняются локально в `config.json`. Этот файл исключён из Git и его нельзя публиковать или отправлять кому-либо.

## Использование

- `/start` — приветствие и кнопка открытия Mini App.
- `/flower` или `/open` — повторно отправить кнопку.
- Постоянная кнопка **Открыть** добавляется в меню чата бота.

Бот работает через Telegram Bot API long polling и должен быть запущен на включённом компьютере. Для круглосуточной работы перенеси его на VPS.

## Бесплатный 24/7 запуск через Cloudflare Workers

Этот вариант заменяет локальный `bot.py`: бот обрабатывает сообщения через Telegram webhook, поэтому компьютер пользователя не нужен.

### Настройка в Cloudflare

1. Создай бесплатный аккаунт на https://dash.cloudflare.com/ и подтверди почту.
2. Открой **Workers & Pages → Create → Create Worker**.
3. Назови Worker `telegram-flower-miniapp`.
4. Замени содержимое Worker кодом из файла `worker.js` в этом репозитории и нажми Deploy.
5. Открой **Settings → Variables and Secrets** и добавь три переменные типа Secret:
   - `BOT_TOKEN` — токен от @BotFather.
   - `WEBHOOK_SECRET` — случайная строка из латинских букв и цифр, 20–50 символов.
   - `SETUP_SECRET` — другая отдельная случайная строка, 20–50 символов.
6. Сохрани секреты и дождись повторного Deployment.
7. Открой адрес Worker: `https://ИМЯ.WORKERS.DEV/health`. Должен вернуться JSON с `"ok":true`.
8. Один раз открой в браузере `https://ИМЯ.WORKERS.DEV/setup?key=ТВОЙ_SETUP_SECRET`. При успехе ответ покажет `"ok":true` и webhook_url.
9. Удали или замени `SETUP_SECRET` после настройки, чтобы никто не мог повторно вызвать setup.

**Важно:** не добавляй токен бота в GitHub, код Worker или обычные Variables. Используй только Cloudflare Secrets. Не присылай секреты в чат.

После успешной настройки Telegram сам будет доставлять сообщения Worker. Локальный `bot.py` запускать больше не нужно. Если ранее работал старый polling-бот, останови его, чтобы он не конфликтовал с webhook.

### Проверка

Открой бота в Telegram и отправь `/start`. Он должен прислать кнопку **Открыть 🌸**, а постоянная кнопка Mini App появится в меню чата.

Бесплатные лимиты и условия Cloudflare могут меняться; проверяй актуальные лимиты в Cloudflare Dashboard.
