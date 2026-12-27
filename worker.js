const APP_URL = "https://cekletsovaleksandr505-cloud.github.io/telegram-flower-miniapp/";

async function telegram(env, method, body) {
  const response = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!data.ok) throw new Error(data.description || "Telegram API error");
  return data.result;
}

function openKeyboard() {
  return {
    inline_keyboard: [[{
      text: "Открыть 🌸",
      web_app: { url: APP_URL }
    }]]
  };
}

async function handleUpdate(update, env) {
  const message = update?.message;
  const chatId = message?.chat?.id;
  if (!chatId || message?.chat?.type !== "private") return;

  const text = (message.text || "").trim().toLowerCase();
  if (!text) return;

  const greeting = text.startsWith("/start")
    ? "Для тебя 🌸"
    : "Твоя роза 🌹";

  await telegram(env, "sendMessage", {
    chat_id: chatId,
    text: greeting,
    reply_markup: openKeyboard(),
    disable_web_page_preview: true
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json({ ok: true, service: "telegram-flower-miniapp" });
    }

    // One-time setup endpoint: registers this Worker as the Telegram webhook
    // and installs the persistent Mini App menu button.
    if (request.method === "GET" && url.pathname === "/setup") {
      const key = url.searchParams.get("key");
      if (!env.SETUP_SECRET || key !== env.SETUP_SECRET) {
        return new Response("Forbidden", { status: 403 });
      }
      const webhookUrl = `${url.origin}/webhook`;
      const webhook = await telegram(env, "setWebhook", {
        url: webhookUrl,
        secret_token: env.WEBHOOK_SECRET,
        allowed_updates: ["message"],
        drop_pending_updates: true
      });
      await telegram(env, "setChatMenuButton", {
        menu_button: {
          type: "web_app",
          text: "Открыть",
          web_app: { url: APP_URL }
        }
      });
      return Response.json({ ok: true, webhook, webhook_url: webhookUrl, mini_app: APP_URL });
    }

    if (request.method === "POST" && url.pathname === "/webhook") {
      const supplied = request.headers.get("x-telegram-bot-api-secret-token") || "";
      if (!env.WEBHOOK_SECRET || supplied !== env.WEBHOOK_SECRET) {
        return new Response("Forbidden", { status: 403 });
      }
      let update;
      try {
        update = await request.json();
      } catch {
        return new Response("Bad JSON", { status: 400 });
      }
      try {
        await handleUpdate(update, env);
        return new Response("ok");
      } catch (error) {
        console.error("Telegram update failed", error);
        return new Response("Telegram API failure", { status: 502 });
      }
    }

    return new Response("Not found", { status: 404 });
  }
};
