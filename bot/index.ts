import * as dotenv from 'dotenv';
import {
  callTelegramApi,
  getTelegramBotToken,
  getTelegramBotUsername,
  handleTelegramUpdate,
  type TelegramUpdate,
} from '../src/server/telegram-bot.ts';

dotenv.config();

async function main() {
  const token = getTelegramBotToken();
  if (!token) {
    console.error('Missing TELEGRAM_BOT_TOKEN in environment variables.');
    process.exit(1);
  }

  const me = await callTelegramApi<{ username?: string }>('getMe', {});
  console.log(`Connected to Telegram Bot @${me.result?.username || getTelegramBotUsername()}`);

  // Remove any webhook before starting standalone long polling
  await callTelegramApi('deleteWebhook', { drop_pending_updates: false });

  let offset = 0;
  console.log('Listening for Telegram Stars (XTR) payments and /start deep links...');

  while (true) {
    try {
      const updates = await callTelegramApi<TelegramUpdate[]>('getUpdates', {
        offset,
        timeout: 30,
        allowed_updates: ['message', 'pre_checkout_query', 'callback_query'],
      });
      if (updates.ok && Array.isArray(updates.result)) {
        for (const update of updates.result) {
          offset = update.update_id + 1;
          await handleTelegramUpdate(update);
        }
      }
    } catch (err) {
      console.error('Standalone bot polling error:', err);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

void main();
