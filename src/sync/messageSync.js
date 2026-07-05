const MAX_CONTENT_LENGTH = 2000; // keep cells readable; Discord's own cap is 2000/4000 anyway

function createMessageBuffer(client) {
  const config = require('../../config');
  let buffer = [];

  client.on('messageCreate', (message) => {
    if (message.author.bot) return; // skip other bots, including this one
    if (!message.guild) return; // ignore DMs

    // Channel filter: if allowedChannelIds is non-empty, skip channels not in the list.
    if (
      config.allowedChannelIds.size > 0 &&
      !config.allowedChannelIds.has(message.channel.id)
    ) {
      return;
    }

    const content = (message.content || '').slice(0, MAX_CONTENT_LENGTH);

    buffer.push({
      Timestamp: new Date().toISOString(),
      RecordType: 'MESSAGE',
      ServerID: message.guild.id,
      ServerName: message.guild.name,
      ChannelID: message.channel.id,
      ChannelName: message.channel.name || '',
      ChannelCategory:
        message.channel.parent && message.channel.parent.name
          ? message.channel.parent.name
          : '',
      UserID: message.author.id,
      Username: message.author.tag,
      RoleNames: '',
      JoinedAt: '',
      MessageID: message.id,
      MessageContent: content,
      MessageTimestamp: message.createdAt.toISOString(),
    });
  });

  return {
    /** Pulls everything currently buffered and clears the buffer. */
    drain() {
      const drained = buffer;
      buffer = [];
      return drained;
    },
    /** Puts rows back at the front of the buffer (e.g. after a failed flush). */
    restore(rows) {
      buffer = [...rows, ...buffer];
    },
    peekCount() {
      return buffer.length;
    },
  };
}

module.exports = { createMessageBuffer };
