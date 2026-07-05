const { Client, GatewayIntentBits, Partials } = require('discord.js');

function createDiscordClient() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,   // privileged - must enable in Dev Portal
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent, // privileged - must enable in Dev Portal
    ],
    partials: [Partials.Message, Partials.Channel, Partials.GuildMember],
  });

  return client;
}

module.exports = { createDiscordClient };
