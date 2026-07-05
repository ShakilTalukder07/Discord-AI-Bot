const { google } = require('googleapis');
const { JWT } = require('google-auth-library');
const config = require('../config');

// Single Sheet, Single Tab layout.
// Every row (server / channel / member / message) uses the SAME columns.
// The RecordType column tells you which kind of row it is, so filtering
// in Sheets (Data > Create a filter) gives you each "view" without extra tabs.
const HEADERS = [
  'Timestamp',        // when this row was written by the bot
  'RecordType',       // SERVER | CHANNEL | MEMBER | MESSAGE
  'ServerID',
  'ServerName',
  'ChannelID',
  'ChannelName',
  'ChannelCategory',
  'UserID',
  'Username',
  'RoleNames',
  'JoinedAt',
  'MessageID',
  'MessageContent',
  'MessageTimestamp',
];

const STRUCTURE_TYPES = new Set(['SERVER', 'CHANNEL', 'MEMBER']);

class SheetsClient {
  constructor() {
    this.auth = new JWT({
      email: config.google.clientEmail,
      key: config.google.privateKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    this.sheets = google.sheets({ version: 'v4', auth: this.auth });
    this.sheetId = config.google.sheetId;
    this.tabName = config.google.tabName;
  }

  async init() {
    await this._ensureTabAndHeader();
  }

  async _ensureTabAndHeader() {
    const meta = await this.sheets.spreadsheets.get({ spreadsheetId: this.sheetId });
    const existing = meta.data.sheets.find(
      (s) => s.properties.title === this.tabName
    );

    if (!existing) {
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.sheetId,
        requestBody: {
          requests: [{ addSheet: { properties: { title: this.tabName } } }],
        },
      });
    }

    const headerRow = await this.sheets.spreadsheets.values.get({
      spreadsheetId: this.sheetId,
      range: `${this.tabName}!A1:N1`,
    });

    if (!headerRow.data.values) {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.sheetId,
        range: `${this.tabName}!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [HEADERS] },
      });
    }
  }

  async _getAllRows() {
    const res = await this.sheets.spreadsheets.values.get({
      spreadsheetId: this.sheetId,
      range: `${this.tabName}!A2:N`,
    });
    return res.data.values || [];
  }

  rowToObject(row) {
    const obj = {};
    HEADERS.forEach((h, i) => (obj[h] = row[i] || ''));
    return obj;
  }

  objectToRow(obj) {
    return HEADERS.map((h) => obj[h] ?? '');
  }

  /**
   * Replaces all SERVER / CHANNEL / MEMBER rows with a fresh snapshot,
   * while leaving existing MESSAGE rows untouched. Safe to call on every
   * scheduled structure sync.
   */
  async writeStructureSnapshot(structureRowObjects) {
    const existingRows = await this._getAllRows();
    const preservedMessageRows = existingRows.filter((row) => {
      const type = row[1];
      return !STRUCTURE_TYPES.has(type);
    });

    const newStructureRows = structureRowObjects.map((o) => this.objectToRow(o));
    const finalRows = [...newStructureRows, ...preservedMessageRows];

    // Clear everything below the header, then write the merged snapshot back.
    await this.sheets.spreadsheets.values.clear({
      spreadsheetId: this.sheetId,
      range: `${this.tabName}!A2:N`,
    });

    if (finalRows.length > 0) {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.sheetId,
        range: `${this.tabName}!A2`,
        valueInputOption: 'RAW',
        requestBody: { values: finalRows },
      });
    }
  }

  /**
   * Appends message rows to the bottom of the sheet. Append-only:
   * messages are a historical log and are never rewritten.
   */
  async appendMessages(messageRowObjects) {
    if (messageRowObjects.length === 0) return;
    const rows = messageRowObjects.map((o) => this.objectToRow(o));
    await this.sheets.spreadsheets.values.append({
      spreadsheetId: this.sheetId,
      range: `${this.tabName}!A1`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: rows },
    });
  }
}

module.exports = { SheetsClient, HEADERS };
