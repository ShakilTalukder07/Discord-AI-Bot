require('dotenv').config();

function required(name) {
  const val = process.env[name];
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

module.exports = {
  discord: {
    token: required('DISCORD_BOT_TOKEN'),
  },
  google: {
    clientEmail: required('GOOGLE_SERVICE_ACCOUNT_EMAIL'),
    // Private keys from .env come with literal \n sequences - convert to real newlines.
    privateKey: required('GOOGLE_PRIVATE_KEY').replace(/\\n/g, '\n'),
    sheetId: required('GOOGLE_SHEET_ID'),
    tabName: process.env.GOOGLE_SHEET_TAB_NAME || 'DiscordData',
  },
  // Optional channel filter. If the Set is empty, ALL channels are captured.
  // Populate via ALLOWED_CHANNEL_IDS=id1,id2,id3 in .env
  allowedChannelIds: new Set(
    (process.env.ALLOWED_CHANNEL_IDS || '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean)
  ),
  sync: {
    structureCron: process.env.STRUCTURE_SYNC_CRON || '0 * * * *',
    messageFlushIntervalMs: parseInt(process.env.MESSAGE_FLUSH_INTERVAL_MS || '60000', 10),
  },
};
