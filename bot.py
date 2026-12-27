#!/usr/bin/env python3
"""Telegram bot launcher for the animated rose Mini App. Uses only Python stdlib."""
from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "config.json"
API_BASE = "https://api.telegram.org/bot{token}/{method}"


def load_config() -> dict:
    config = {}
    if CONFIG_PATH.exists():
        try:
            config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            print("Не удалось прочитать config.json. Настроим бота заново.")

    token = (os.getenv("BOT_TOKEN") or config.get("bot_token") or "").strip()
    app_url = (os.getenv("WEB_APP_URL") or config.get("web_app_url") or "").strip()

    if not token:
        print("\nТокен бота берётся у @BotFather. Вставь его сюда (не отправляй никому):")
        token = input("BOT TOKEN: ").strip()
    if not app_url:
        print("\nВставь HTTPS-адрес опубликованного Mini App, например:")
        print("https://username.github.io/telegram-flower-miniapp/")
        app_url = input("MINI APP URL: ").strip()

    parsed = urllib.parse.urlparse(app_url)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ValueError("Адрес Mini App должен начинаться с https:// и быть опубликован в интернете.")
    if not token or ":" not in token:
        raise ValueError("Токен выглядит неверно. Получи новый у @BotFather.")

    saved = {"bot_token": token, "web_app_url": app_url}
    CONFIG_PATH.write_text(json.dumps(saved, ensure_ascii=False, indent=2), encoding="utf-8")
    try:
        os.chmod(CONFIG_PATH, 0o600)
    except OSError:
        pass
    return saved


class TelegramAPI:
    def __init__(self, token: str):
        self.token = token

    def call(self, method: str, payload: dict | None = None) -> dict:
        url = API_BASE.format(token=self.token, method=method)
        body = json.dumps(payload or {}, ensure_ascii=False).encode("utf-8")
        request = urllib.request.Request(
            url, data=body,
            headers={"Content-Type": "application/json; charset=utf-8"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=55) as response:
                result = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"Telegram API вернул HTTP {exc.code}: {detail}") from exc
        except (urllib.error.URLError, TimeoutError) as exc:
            raise RuntimeError(f"Не удалось связаться с Telegram: {exc}") from exc
        if not result.get("ok"):
            raise RuntimeError(result.get("description", "Неизвестная ошибка Telegram API"))
        return result.get("result", {})


def open_markup(app_url: str) -> dict:
    return {"inline_keyboard": [[{"text": "Открыть", "web_app": {"url": app_url}}]]}


def send_open_message(api: TelegramAPI, chat_id: int, app_url: str, first: bool = False) -> None:
    text = "Смотри, что есть для тебя 🌸" if first else "Твоя роза 🌸"
    api.call("sendMessage", {
        "chat_id": chat_id,
        "text": text,
        "reply_markup": open_markup(app_url),
        "disable_web_page_preview": True,
    })


def main() -> int:
    try:
        config = load_config()
        api = TelegramAPI(config["bot_token"])
        app_url = config["web_app_url"]
        me = api.call("getMe")
        print(f"\nБот @{me.get('username', 'unknown')} подключён.")

        try:
            api.call("setChatMenuButton", {
                "menu_button": {
                    "type": "web_app",
                    "text": "Открыть",
                    "web_app": {"url": app_url},
                }
            })
            print("Кнопка Mini App добавлена в меню чата.")
        except RuntimeError as exc:
            print(f"Не удалось установить кнопку меню (кнопка «Открыть» в сообщении всё равно будет): {exc}")

        try:
            api.call("deleteWebhook", {"drop_pending_updates": False})
        except RuntimeError:
            pass

        print("\nБот работает. Открой его в Telegram и нажми /start.")
        print("Для остановки нажми Ctrl+C.\n")
        offset = None
        while True:
            payload = {"timeout": 30, "allowed_updates": ["message"]}
            if offset is not None:
                payload["offset"] = offset
            try:
                updates = api.call("getUpdates", payload)
                for update in updates:
                    offset = update["update_id"] + 1
                    message = update.get("message") or {}
                    chat = message.get("chat") or {}
                    chat_id = chat.get("id")
                    if not chat_id:
                        continue
                    if chat.get("type") != "private":
                        api.call("sendMessage", {
                            "chat_id": chat_id,
                            "text": "Открой личный чат со мной, чтобы запустить Mini App 🌸",
                        })
                        continue
                    text = (message.get("text") or "").strip().lower()
                    if text.startswith("/start"):
                        send_open_message(api, chat_id, app_url, first=True)
                    elif text.startswith(("/flower", "/open", "/rose", "цветок", "роза")):
                        send_open_message(api, chat_id, app_url)
                    elif text:
                        send_open_message(api, chat_id, app_url)
            except KeyboardInterrupt:
                print("\nБот остановлен.")
                return 0
            except RuntimeError as exc:
                print(f"Ошибка: {exc}\nПовторная попытка через 4 секунды...")
                time.sleep(4)
    except (ValueError, RuntimeError) as exc:
        print(f"\nОШИБКА: {exc}")
        return 1
    except KeyboardInterrupt:
        print("\nОтменено пользователем.")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
