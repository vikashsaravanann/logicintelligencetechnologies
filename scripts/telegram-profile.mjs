// Applies the bot profile from src/lib/omnichannel/telegram-profile.ts to Telegram.
// Usage: node --import tsx scripts/telegram-profile.mjs   (reads TELEGRAM_BOT_TOKEN from .env.local; never prints it)
import fs from "node:fs";
import { TELEGRAM_COMMANDS, TELEGRAM_PROFILE } from "../src/lib/omnichannel/telegram-profile.ts";

const line = fs.readFileSync(".env.local", "utf8").split("\n").find((l) => l.startsWith("TELEGRAM_BOT_TOKEN="));
const token = line?.slice("TELEGRAM_BOT_TOKEN=".length).trim().replace(/^"|"$/g, "");
if (!token) throw new Error("TELEGRAM_BOT_TOKEN missing in .env.local");

async function call(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await res.json();
  console.log(`${method}: ${j.ok ? "OK" : `ERROR ${j.error_code} ${j.description}`}`);
}

await call("setMyName", { name: TELEGRAM_PROFILE.name });
await call("setMyShortDescription", { short_description: TELEGRAM_PROFILE.shortDescription });
await call("setMyDescription", { description: TELEGRAM_PROFILE.description });
await call("setMyCommands", { commands: TELEGRAM_COMMANDS.map(({ command, description }) => ({ command, description })) });
await call("setChatMenuButton", { menu_button: { type: "commands" } });
