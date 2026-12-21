# 🥗 NourishKit

A goal-based recipe app. Instead of browsing generic recipes, users filter by what they want to achieve (high protein, weight loss, bulking, quick meals, budget and more), search within those goals, create an account and save favourites.

**Stack:** React + Vite · Express · SQLite · JSON Web Token (JWT) authentication · bcrypt

## Features

- Goal-based filtering that works together with real-time search
- Calories, protein and prep time on every recipe card
- Accounts: register and log in, with passwords hashed using bcrypt
- JWT-based sessions with a configurable expiry
- Per-user favourites stored in the database
- Recipes seeded into SQLite on every server start (matched by slug and updated in place, so favourites are kept)
- Responsive layout for mobile, tablet and desktop

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js 20+, Express 4 |
| Database | SQLite via `better-sqlite3` |
| Authentication and security | `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, rate limiting on login and register |
| Tests | Node's built-in test runner, `supertest` |

## Project structure

```
nourishkit/
├── client/          React app (Vite)
├── server/
│   └── src/
│       ├── index.js     Starts the server, opens the database, seeds recipes
│       ├── app.js       Express application
│       ├── config.js    Reads environment variables, applies safe defaults
│       └── db/          Database setup and seed data
└── package.json     Root scripts that run server and client together
```

## Getting started

Requires Node.js 20 or later.

```bash
git clone https://github.com/AdityaSinghEz/nourishkit.git
cd nourishkit
npm run install:all    # installs root, server and client dependencies
npm run dev            # starts the server and the client together
```

- Server (application programming interface): http://localhost:4000
- Client: http://localhost:5173

The server creates and seeds `server/data/nourishkit.db` automatically on first start.

## Scripts

Run from the repository root.

| Script | What it does |
|---|---|
| `npm run install:all` | Installs dependencies for root, server and client |
| `npm run dev` | Runs server and client together with auto-reload |
| `npm run dev:server` | Runs only the server |
| `npm run dev:client` | Runs only the client |
| `npm run seed` | Seeds or updates the recipes in the database |
| `npm test` | Runs the server tests, then the client tests |
| `npm run build` | Builds the client for production |

## Environment variables

All variables are optional in development.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | Port the server listens on |
| `DB_PATH` | `server/data/nourishkit.db` | Location of the SQLite database file |
| `JWT_SECRET` | development-only value | Secret used to sign tokens. **Required when `NODE_ENV=production`**; the server refuses to start without it |
| `JWT_EXPIRES_IN` | `7d` | How long a login token stays valid |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origins for cross-origin requests, comma-separated |
| `STATIC_DIR` | `client/dist` | If this folder exists, the server also serves the built React app from it |

## Security

- Passwords are hashed with bcrypt (10 rounds) and are never stored in plain text
- Login and register are limited to 20 requests per 15 minutes per IP address to slow down password guessing
- `helmet` sets security headers, and cross-origin requests are limited to the origins in `CLIENT_ORIGIN`
- The server will not start in production without a real `JWT_SECRET`

## Production build

```bash
npm run build
NODE_ENV=production JWT_SECRET=<a long random string> npm start --prefix server
```

With a built `client/dist` present, the server serves both the interface and the application programming interface from one port.

## Tests

```bash
npm test
```

Server tests use Node's built-in test runner with `supertest`, running against an in-memory database. They cover areas such as favourites, cascade deletes and syncing.

## Ideas for later

- Real nutrition data from an external service
- AI-powered recipe suggestions
- Saved meal plans
- Deployment

## License

MIT, see [LICENSE](LICENSE).

## Author

Aditya Singh · [GitHub](https://github.com/AdityaSinghEz) · [LinkedIn](https://linkedin.com/in/aditya-singh-a72723327)
