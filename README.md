# NourishKit

**[Live demo](https://nourishkit.onrender.com/)** (free hosting: the first load can take a minute, and accounts reset)

Find recipes by what you want from your meal: **high protein, low calorie, vegetarian, quick, budget**. A full-stack app with a React front end, an Express API and a SQLite database.

![Home page](docs/screenshots/home.png)

## Features

- 30 recipes with calories, protein, carbs, fat, prep time, ingredients and steps
- Goal filters that combine (for example *High Protein* + *Vegetarian* shows only recipes with both)
- Search, sort and pagination, with the filters kept in the URL so a link can be shared
- Recipe pages with a nutrition panel, a tick-off ingredient list and related recipes
- Favourites that work **without an account** (saved in the browser) and sync to your account when you sign in
- Accounts with hashed passwords and signed login tokens
- Optional online search for more recipes through the [spoonacular API](https://spoonacular.com/food-api), with the key kept on the server
- Loading, empty and error states on every screen, and a layout that works down to phone width

| Filtered recipes | Recipe page |
| --- | --- |
| ![Recipes](docs/screenshots/recipes.png) | ![Recipe detail](docs/screenshots/recipe-detail.png) |

## Tech stack

| Part | Tools |
| --- | --- |
| Client | React 18, Vite, React Router, Vitest, Testing Library |
| Server | Node.js (ES modules), Express, better-sqlite3, bcryptjs, jsonwebtoken, helmet, cors |
| Database | SQLite (one file, no setup, foreign keys and constraints enforced) |
| Tests | `node:test` + supertest for the API, Vitest for the client |
| CI | GitHub Actions for the server and the client |

## Run it locally

You need Node.js 20.19 or newer (or 22.12+).

```bash
npm run install:all      # installs server and client dependencies
npm run seed             # creates the database and loads the 30 recipes
npm run dev              # API on :4000, React app on :5173
```

Open <http://localhost:5173>. The server also seeds the database on start, so `npm run seed` is optional.

Optional: copy `server/.env.example` to `server/.env` to change the port or the token secret, or to add a `SPOONACULAR_API_KEY` for online search.

### Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the server tests and the client tests |
| `npm run build` | Builds the React app into `client/dist` |
| `npm start --prefix server` | Starts the API, and serves `client/dist` if it exists |
| `npm run seed -- --reset` | Wipes the recipes and loads them again |

## Project structure

```
server/
  src/
    app.js              builds the Express app (database is passed in, which makes testing easy)
    routes/             HTTP layer: recipes, tags, auth, favourites, health
    repositories/       all SQL lives here
    services/           business logic (registration, login, tokens)
    middleware/         auth, validation, rate limiting, error handling
    db/                 schema.sql, connection, seed script
    data/               the recipes as JSON
  tests/                API tests against an in-memory database
client/
  src/
    pages/              one component per route
    components/         reusable UI pieces
    context/            auth and favourites state
    api/                fetch wrappers for the API
    hooks/              debounce, data fetching, page titles
docs/                   database design, API reference, deployment
```

## How it works

- **Layers.** Routes only handle HTTP, repositories only run SQL, and services hold the rules in between. `createApp({ db, config })` receives its database as an argument, so the tests run the real app against a temporary in-memory database.
- **Database.** Users, recipes, tags and favourites are related tables, with a many-to-many table for recipe tags. The reasoning, and the query that finds recipes matching *all* selected tags, are explained in [docs/database.md](docs/database.md).
- **Guest favourites.** Logged-out favourites are stored in `localStorage`. On login the client sends them to `POST /api/favourites/sync`, the server merges them into the account, and the browser copy is cleared.
- **Security.** Parameterised SQL everywhere, bcrypt password hashes, a rate limit on login and register, `helmet` headers, a 10 KB body limit, and identical error messages for a wrong password and an unknown email.

## Documentation

- [Database design](docs/database.md)
- [API reference](docs/api.md)
- [Deployment](docs/deployment.md)

## Known limitations

- Nutrition values are **estimates** for the portions described, not medical or dietary advice.
- The login token is kept in `localStorage`, which is simple but readable by any script on the page. A production app handling sensitive data would use an `HttpOnly` cookie instead.
- SQLite on a free hosting plan sits on a temporary disk: recipes reseed on every start, but accounts and favourites can be lost on redeploy. See [docs/deployment.md](docs/deployment.md).
- Recipes cannot be created from the UI. They come from `server/src/data`.
- Online search runs on a free API plan with a small daily limit. Its results link out, and the goal filters and favourites do not apply to them.

## Ideas for next steps

- Recipe images
- An admin screen to add recipes
- Weekly meal planner and shopping list
- Switch to PostgreSQL for persistent hosting

## License

[MIT](LICENSE)

## Author

Aditya Singh | [GitHub](https://github.com/AdityaSinghEz) | [LinkedIn](https://linkedin.com/in/aditya-singh-a72723327)
