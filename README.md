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
