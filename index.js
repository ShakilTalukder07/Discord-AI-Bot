const cron = require('node-cron');
const config = require('./config');
const { createDiscordClient } = require('./src/discordClient');
const { SheetsClient } = require('./src/sheetsClient');
const { buildStructureSnapshot } = require('./src/sync/structureSync');
const { createMessageBuffer } = require('./src/sync/messageSync');

async function main() {
  const sheets = new SheetsClient();
  await sheets.init();
  console.log(`[sheets] Connected. Writing to tab "${config.google.tabName}".`);

  const client = createDiscordClient();
  const messageBuffer = createMessageBuffer(client);

  async function runStructureSync() {
    try {
      console.log('[structure] Syncing servers / channels / members...');
      const rows = await buildStructureSnapshot(client);
      await sheets.writeStructureSnapshot(rows);
      console.log(`[structure] Wrote ${rows.length} structure rows.`);
    } catch (err) {
      console.error('[structure] Sync failed:', err.message);
    }
  }

  async function runMessageFlush() {
    const pending = messageBuffer.drain();
    if (pending.length === 0) return;
    try {
      await sheets.appendMessages(pending);
      console.log(`[messages] Flushed ${pending.length} messages to sheet.`);
    } catch (err) {
      console.error('[messages] Flush failed:', err.message);
      // Put the messages back so we don't lose them on next attempt.
      messageBuffer.restore(pending);
    }
  }

  client.once('clientReady', async () => {
    console.log(`[discord] Logged in as ${client.user.tag}`);
    console.log(`[discord] In ${client.guilds.cache.size} server(s).`);

    // Initial snapshot right away, then on the cron schedule.
    await runStructureSync();
    cron.schedule(config.sync.structureCron, runStructureSync);
    console.log(`[structure] Scheduled with cron "${config.sync.structureCron}".`);

    setInterval(runMessageFlush, config.sync.messageFlushIntervalMs);
    console.log(
      `[messages] Flushing every ${config.sync.messageFlushIntervalMs / 1000}s.`
    );
  });

  process.on('SIGINT', async () => {
    console.log('\n[shutdown] Flushing remaining messages before exit...');
    await runMessageFlush();
    process.exit(0);
  });

  await client.login(config.discord.token);
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
