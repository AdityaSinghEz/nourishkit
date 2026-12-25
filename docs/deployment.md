# Deployment

In production one Node process serves both the API (`/api/...`) and the built React app, so there is a single URL, no CORS setup and nothing to keep in sync.

```
browser  ->  Express  ->  /api/*          JSON from SQLite
                      ->  everything else  client/dist (React app, with index.html fallback)
```

## Option A: Render (one web service)

The repository includes [`render.yaml`](../render.yaml), so Render can set everything up for you.

1. Push the repository to GitHub.
2. On [render.com](https://render.com) choose **New > Blueprint** and select the repository.
3. Render reads `render.yaml`, builds the client, installs the server and starts it. It also generates a random `JWT_SECRET`.
4. When the deploy finishes, open the `onrender.com` URL. `/api/health` should return `{"status":"ok"}`.

Build and start commands, if you create the service by hand instead:

| Setting | Value |
| --- | --- |
| Build command | `npm install --prefix client --include=dev && npm run build --prefix client && npm install --prefix server` |
| Start command | `npm start --prefix server` |
| Health check path | `/api/health` |

### Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | yes | Set to `production` |
| `JWT_SECRET` | yes | Long random string. The server refuses to start in production without it |
| `NODE_VERSION` | on Render | `22` |
| `DB_PATH` | no | Where the SQLite file lives. Point it at a persistent disk |
| `CLIENT_ORIGIN` | no | Only needed if the client is hosted on a different domain |

### Important: the free tier does not keep the database

Render's free web services use a temporary disk and sleep when idle. The consequences:

- The **recipes** come back automatically, because the server seeds them on every start.
- **Users and favourites are lost** when the service redeploys or restarts.
- The first request after a sleep takes about a minute.

That is fine for a portfolio demo, but not for real users. To keep the data, either:

1. attach a **persistent disk** (a paid feature on Render), mount it at, for example, `/var/data`, and set `DB_PATH=/var/data/nourishkit.db`; or
2. host on a platform with free volumes (for example Fly.io), using the same `DB_PATH` idea; or
3. switch the database to a hosted one such as PostgreSQL. Only `server/src/repositories/` and `schema.sql` would need to change.

## Option B: split hosting

If you prefer to host the React app on a static host (Vercel, Netlify, GitHub Pages) and the API elsewhere:

1. Deploy the server as above (it still serves its own copy of the client, which you can ignore).
2. In the static host, set the build command to `npm run build` in `client/` and the environment variable `VITE_API_URL` to the API address, for example `https://nourishkit.onrender.com`.
3. On the API, set `CLIENT_ORIGIN` to the website address so the browser is allowed to call it.
4. Configure the host to answer unknown paths with `index.html`, so links such as `/recipes/protein-oats-bowl` work after a refresh.

## Run the production build locally

```bash
npm run build                      # builds client/dist
NODE_ENV=production JWT_SECRET=some-long-secret npm start --prefix server
# open http://localhost:4000
```

On Windows PowerShell:

```powershell
npm run build
$env:NODE_ENV = "production"; $env:JWT_SECRET = "some-long-secret"
npm start --prefix server
```
