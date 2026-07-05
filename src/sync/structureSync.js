const { ChannelType } = require('discord.js');
const config = require('../../config');

function nowISO() {
  return new Date().toISOString();
}

/**
 * Walks every guild the bot is in and builds a flat list of row objects
 * (SERVER, CHANNEL, MEMBER) ready to hand to sheetsClient.writeStructureSnapshot.
 */
async function buildStructureSnapshot(client) {
  const rows = [];
  const timestamp = nowISO();

  for (const [, guild] of client.guilds.cache) {
    // Make sure we have full data, not stale cache.
    await guild.fetch().catch(() => {});

    rows.push({
      Timestamp: timestamp,
      RecordType: 'SERVER',
      ServerID: guild.id,
      ServerName: guild.name,
      ChannelID: '',
      ChannelName: '',
      ChannelCategory: '',
      UserID: '',
      Username: '',
      RoleNames: '',
      JoinedAt: '',
      MessageID: '',
      MessageContent: '',
      MessageTimestamp: '',
    });

    const channels = await guild.channels.fetch().catch(() => null);
    if (channels) {
      for (const [, channel] of channels) {
        if (!channel) continue;

        // Channel filter: skip channels not in the allowed list (if a list is set).
        if (
          config.allowedChannelIds.size > 0 &&
          !config.allowedChannelIds.has(channel.id)
        ) {
          continue;
        }

        const category =
          channel.parent && channel.parent.name ? channel.parent.name : '';

        rows.push({
          Timestamp: timestamp,
          RecordType: 'CHANNEL',
          ServerID: guild.id,
          ServerName: guild.name,
          ChannelID: channel.id,
          ChannelName: channel.name,
          ChannelCategory: category,
          UserID: '',
          Username: '',
          RoleNames: '',
          JoinedAt: '',
          MessageID: '',
          MessageContent: '',
          MessageTimestamp: '',
        });
      }
    }

    // Requires the GuildMembers privileged intent enabled in the Dev Portal.
    const members = await guild.members.fetch().catch(() => null);
    if (members) {
      for (const [, member] of members) {
        const roleNames = member.roles.cache
          .filter((r) => r.name !== '@everyone')
          .map((r) => r.name)
          .join(', ');

        rows.push({
          Timestamp: timestamp,
          RecordType: 'MEMBER',
          ServerID: guild.id,
          ServerName: guild.name,
          ChannelID: '',
          ChannelName: '',
          ChannelCategory: '',
          UserID: member.id,
          Username: member.user.tag,
          RoleNames: roleNames,
          JoinedAt: member.joinedAt ? member.joinedAt.toISOString() : '',
          MessageID: '',
          MessageContent: '',
          MessageTimestamp: '',
        });
      }
    }
  }

  return rows;
}

module.exports = { buildStructureSnapshot };
