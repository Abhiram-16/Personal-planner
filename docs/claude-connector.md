# Connect Claude to Summit

Summit runs an MCP server at `/api/mcp`. Claude connects to it with a personal access key and can then read your planner. These tools are read-only for now:

| Tool | What it returns |
|---|---|
| `get_day` | One day (today if no date): day type, progress, habits and tasks by area, reminders, trackers, and the journal's win and notes |
| `get_week` | Each day of a Monday-to-Sunday week, its summit days, and the current summit streak |
| `search` | Habits, tasks, wins and notes that contain some text |

## How a request is checked

1. Claude sends `Authorization: Bearer smt_…`, a key you made in **Settings > Connections**.
2. Summit hashes the key and asks the database whose it is (`resolve_api_key`). A missing, unknown or revoked key gets `401`.
3. Summit signs a Supabase token for that user, valid for one minute, with role `authenticated` and the claim `"via": "api_key"`.
4. Every query runs with that token, so row-level security applies exactly as when you use the app, and the database keeps key tokens away from your keys (a connected app can't list, make or revoke them).

## One-time server setup

The server needs a private signing key that your Supabase project trusts. It is as powerful as the Supabase secret key, so it lives only in `.env.local` (git-ignored) and in Vercel, and is never printed.

1. Make the key. This writes `SUPABASE_JWT_PRIVATE_KEY` into `.env.local`, readable only by your account:

   ```bash
   npm run signing-key:new
   ```

2. Import it into Supabase. Open the project's **Project Settings > JWT Keys** (signing keys), choose to create a standby key by importing an existing private key, then run `npm run signing-key:copy` and paste. Supabase shows the new key as **Standby**.

3. Wait about 20 minutes so caches pick up the new public key, then press **Rotate keys**. Your key becomes **Current**; the old one moves to **Previously used** and stays trusted, so nobody is signed out.

4. Add it to Vercel. In the project's **Settings > Environment Variables**, add `SUPABASE_JWT_PRIVATE_KEY` for **Production** only, mark it **Sensitive**, paste (`npm run signing-key:copy` again), and redeploy. Then copy something else, so the key doesn't linger on the clipboard.

### If the key might have leaked

Make a new one (`npm run signing-key:new -- --replace`), import it as standby, rotate to it, then **revoke** the leaked key in Supabase. Supabase stops accepting it straight away. Update Vercel and redeploy.

## Connect Claude

1. In Summit, open **Settings > Connections**, make a key named "Claude", and copy it.
2. In Claude, open **Customize > Connectors > Add custom connector**:
   - **URL:** `https://<your Summit domain>/api/mcp`
   - **Sign-in method:** API key, sent as `Authorization: Bearer`, with the key you copied.
3. Ask Claude something like "How did my week go?".

To cut Claude off, revoke the key in Settings > Connections. It stops working on the next request.

## Try it locally

With `npm run dev` running and the key setup done:

```bash
curl -s http://localhost:3000/api/mcp \
  -H "Authorization: Bearer smt_your_key" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_day","arguments":{}}}'
```
