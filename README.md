# Discord → Google Sheets Sync Bot

Ekta bot, joi tomar shob Discord server e thake, ar server structure, channel list,
member list, ar message activity — shobkichu **ekta single Google Sheet, single tab**
e likhe rakhe. Column `RecordType` diye row gula filter kora jay (SERVER / CHANNEL /
MEMBER / MESSAGE).

## Ki kore kaj kore

- **Structure sync** (servers, channels, members): cron schedule e run hoy (default:
  every hour). Purono structure rows delete kore fresh snapshot bosay — kintu
  **MESSAGE rows kokhono delete hoy na**.
- **Message sync**: bot live shune (`messageCreate` event), buffer e rakhe, tarpor
  every X seconds (default 60s) e ekbare sheet e append kore. Eta rate-limit friendly.

## Setup — Step by step

### 1. Discord bot banao
1. https://discord.com/developers/applications → **New Application**
2. Left menu e **Bot** → **Add Bot**
3. **Privileged Gateway Intents** e giye ON koro:
   - `SERVER MEMBERS INTENT`
   - `MESSAGE CONTENT INTENT`
   (na korle member list ar message content khali ashbe)
4. **Reset Token** kore token ta copy koro → eta jabe `.env` e `DISCORD_BOT_TOKEN`
5. **OAuth2 → URL Generator**:
   - Scopes: `bot`
   - Bot Permissions: `View Channels`, `Read Message History`
   - Generated URL diye bot ke tomar shob server e invite koro (jekhane data lagbe)

### 2. Google Service Account banao
1. https://console.cloud.google.com → notun project (ba existing) select koro
2. **APIs & Services → Library** → "Google Sheets API" enable koro
3. **IAM & Admin → Service Accounts → Create Service Account**
4. Service account create howar por, **Keys → Add Key → JSON** — file download hobe
5. JSON file theke:
   - `client_email` → `.env` er `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `private_key` → `.env` er `GOOGLE_PRIVATE_KEY` (quotes soho, `\n` gula thik rekhe)
6. Ekta notun Google Sheet banao, **Share** button diye ওই service account email ke
   **Editor** access dao (na dile bot sheet e likhte parbe na)
7. Sheet URL theke ID copy koro:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART_IS_THE_ID`**`/edit`
   → eta jabe `.env` er `GOOGLE_SHEET_ID`

### 3. Project setup
```bash
cp .env.example .env
# .env file open kore shob value bosao (step 1 & 2 theke)
npm install
npm start
```

Console e eirokom log dekhbe:
```
[sheets] Connected. Writing to tab "DiscordData".
[discord] Logged in as YourBot#1234
[discord] In 5 server(s).
[structure] Wrote 342 structure rows.
[structure] Scheduled with cron "0 * * * *".
[messages] Flushing every 60s.
```

### 4. 24/7 running
Ekta ekbar-run script na, eta ekta long-running process — laptop bondho korle bot
off hoye jabe. 24/7 er jonno:
- Free/cheap option: **Railway**, **Render**, ba **Fly.io** — GitHub repo connect
  kore, environment variables set kore deploy koro.
- VPS thakle: `pm2 start index.js --name discord-sheets-bot` diye background e
  chalate paro.

## Sheet er column layout

| Timestamp | RecordType | ServerID | ServerName | ChannelID | ChannelName | ChannelCategory | UserID | Username | RoleNames | JoinedAt | MessageID | MessageContent | MessageTimestamp |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

- `RecordType = SERVER` → shudhu ServerID/ServerName bhorti thakbe
- `RecordType = CHANNEL` → Server + Channel info
- `RecordType = MEMBER` → Server + User info
- `RecordType = MESSAGE` → shob column-e relevant data, MessageContent soho

Sheet e ekta **filter view** banaye nile (Data → Create a filter), `RecordType`
column diye ekekbar ekek type dekhte parba — alada tab lagbe na.

## Scale note

Message volume onek boro hole (e.g. 2,000+ active students, high-traffic server),
ekta single tab e shob message rakha shomoy er shathe slow hoye jete pare (Sheets
er practical limit ~a few lakh rows). Tokhon:
- MessageContent truncate kora ache already (2000 chars max)
- Dorkar hole `messageFlushIntervalMs` barye batch size kombo kora jay
- Onek boro scale hole ekta dedicated log store (BigQuery/Postgres) e move kora
  better hobe — but ekhon jei setup ache, tomar current "Single Sheet, Single Tab"
  workflow er shathe compatible.

## Privacy/permission note

Bot ta jei jei server e invite hobe, shudhu shei server gulor data ashbe — Discord
bot API diye emon kono server er data pawa jay na jekhane bot invited na. Ei bot
run korar age, jei servers e eta add korba, sheikhane data collection er byapare
proper permission/consent nishchit koro (especially member list ar message content
er khetre).
