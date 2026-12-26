# API reference

Base URL in development: `http://localhost:4000`. All bodies are JSON.
Endpoints marked **auth** need the header `Authorization: Bearer <token>`.

## Errors

Every error has the same shape:

```json
{ "error": { "message": "Please fix the highlighted fields", "details": { "email": "Enter a valid email address" } } }
```

`details` only appears for validation errors (400).

| Status | Meaning |
| --- | --- |
| 400 | Invalid input (see `details`) |
| 401 | Missing, invalid or expired token, or wrong login |
| 404 | Recipe or route not found |
| 409 | Email already registered |
| 413 | Request body larger than 10 KB |
| 429 | Too many login or register attempts (20 per 15 minutes per IP) |
| 500 | Unexpected server error (details are logged, never sent) |

## Health

### `GET /api/health`
Returns `{ "status": "ok", "recipes": 30, "uptimeSeconds": 42 }`. Used by hosting platforms.

## Recipes

### `GET /api/recipes`
Lists recipes with filtering, search, sorting and pagination.

| Query parameter | Example | Notes |
| --- | --- | --- |
| `q` | `q=salmon` | Searches title and description |
| `tag` | `tag=high-protein&tag=quick` or `tag=high-protein,quick` | Recipe must have **all** tags |
| `category` | `category=breakfast` | `breakfast`, `lunch`, `dinner`, `snack`, `smoothie`, `dessert` |
| `maxCalories` | `maxCalories=400` | |
| `minProtein` | `minProtein=25` | grams |
| `maxPrep` | `maxPrep=15` | minutes |
| `ids` | `ids=1,2,3` | Only these recipes (used by guest favourites) |
| `sort` | `sort=protein` | `newest` (default), `protein`, `calories`, `prep`, `title` |
| `page`, `limit` | `page=2&limit=12` | `limit` is 1 to 50, default 12 |

Response:

```json
{
  "items": [
    {
      "id": 1, "slug": "protein-oats-bowl", "title": "Protein Oats Bowl",
      "description": "...", "category": "breakfast", "emoji": "🥣",
      "calories": 420, "protein": 32, "carbs": 52, "fat": 9,
      "prepMinutes": 10, "servings": 1,
      "tags": ["budget", "high-protein", "quick"]
    }
  ],
  "total": 30, "page": 1, "pageSize": 12, "pageCount": 3
}
```

### `GET /api/recipes/:slug`
Returns `{ "recipe": { ...summary, "ingredients": [...], "steps": [...], "favouriteCount": 3 }, "related": [ ...3 recipes ] }`.
Related recipes are the ones that share the most tags. Unknown slug: `404`.

### `GET /api/tags`
Returns `{ "items": [{ "name": "vegetarian", "count": 23 }, ...] }`, most used first.

## Online search

`GET /api/discover?q=paneer` returns up to 6 recipes from Spoonacular: `id`, `title`, `image`, `minutes`, `calories`, `protein`, `url`. The query must be 2 to 60 characters. Each IP may make 10 requests per 15 minutes, and repeat searches are cached for an hour. Errors: `503` when no key is set or the daily quota is used up, `502` when Spoonacular cannot be reached.

## Authentication

### `POST /api/auth/register`
Body: `{ "name": "Aditya", "email": "a@example.com", "password": "at-least-8-chars" }`
Returns `201 { "user": { id, name, email, createdAt }, "token": "..." }`.
Email is stored in lower case. Duplicate email returns `409`.

### `POST /api/auth/login`
Body: `{ "email": "...", "password": "..." }`. Returns `{ "user": {...}, "token": "..." }`.
A wrong password and an unknown email give the **same** `401` message so accounts cannot be discovered.

### `GET /api/auth/me` (auth)
Returns `{ "user": {...} }`.

Tokens are signed JWTs that contain only the user id and expire after 7 days.

## Favourites (all auth)

### `GET /api/favourites`
Returns `{ "ids": [7, 3], "items": [ ...recipe summaries ] }`, newest favourite first.

### `PUT /api/favourites/:recipeId`
Adds a favourite. Safe to repeat. Returns `{ "recipeId": 7, "favourited": true }`. Unknown recipe: `404`.

### `DELETE /api/favourites/:recipeId`
Returns `{ "recipeId": 7, "favourited": false }`.

### `POST /api/favourites/sync`
Body: `{ "recipeIds": [1, 2, 3] }`. Merges favourites saved in the browser while logged out into the account (unknown ids are skipped) and returns `{ "ids": [...] }`. The client calls this right after login.
