# Database design

NourishKit stores its data in **SQLite**, a database that lives in a single file and needs no separate server. The server talks to it through `better-sqlite3`, and the schema is in [`server/src/db/schema.sql`](../server/src/db/schema.sql).

There are two places where data is kept:

| Where | What | Why |
| --- | --- | --- |
| SQLite (server) | users, recipes, tags, favourites | Shared, durable data that must survive across devices |
| `localStorage` (browser) | favourites saved while logged out, the login token | Lets guests use the app with no account; merged into the account on login |

## Tables

```mermaid
erDiagram
    users ||--o{ favourites : saves
    recipes ||--o{ favourites : "is saved in"
    recipes ||--o{ recipe_tags : has
    tags ||--o{ recipe_tags : "labels"

    users {
        INTEGER id PK
        TEXT name
        TEXT email UK
        TEXT password_hash
        TEXT created_at
    }
    recipes {
        INTEGER id PK
        TEXT slug UK
        TEXT title
        TEXT description
        TEXT category
        INTEGER calories
        INTEGER protein
        INTEGER carbs
        INTEGER fat
        INTEGER prep_minutes
        INTEGER servings
        TEXT ingredients "JSON array"
        TEXT steps "JSON array"
    }
    tags {
        INTEGER id PK
        TEXT name UK
    }
    recipe_tags {
        INTEGER recipe_id PK, FK
        INTEGER tag_id PK, FK
    }
    favourites {
        INTEGER user_id PK, FK
        INTEGER recipe_id PK, FK
        TEXT created_at
    }
```

## Design decisions

**Relational, because the data is relational.** Users save recipes, recipes have many goals, and goals belong to many recipes. Foreign keys let the database itself refuse a favourite that points to a recipe that does not exist.

**Tags are a many-to-many relationship (`tags` + `recipe_tags`).** Users filter by goal ("high protein AND vegetarian"), so tags must be queryable and countable. Storing them as a comma separated string would make that filter slow and error-prone.

**Ingredients and steps are JSON columns.** They are always read together with their recipe and never searched or joined on their own, so extra tables would add complexity without any benefit. The rule of thumb: *normalise what you query by, keep the rest together.*

**`favourites` uses a composite primary key `(user_id, recipe_id)`.** The pair is unique by definition, so a user cannot favourite the same recipe twice, and no separate `id` column is needed. `INSERT OR IGNORE` makes adding a favourite safe to repeat.

**`ON DELETE CASCADE`.** Deleting a user or a recipe also deletes its favourites and tag links, so there are no orphaned rows. SQLite only enforces foreign keys when `PRAGMA foreign_keys = ON` is set, which the app does on every connection.

**Constraints as a safety net.** `CHECK` constraints keep categories to the allowed list and numbers non-negative. The `UNIQUE COLLATE NOCASE` on `email` stops `A@x.com` and `a@x.com` from being two accounts.

**Indexes** on `recipes(category)`, `recipes(calories)`, `recipe_tags(tag_id)` and `favourites(recipe_id)` support the filters and the "how many people saved this" count. Primary keys and `UNIQUE` columns are indexed automatically. With 30 recipes an index changes nothing visible, but they are the right habit for data that grows.

**WAL mode** (`journal_mode = WAL`) lets readers keep reading while a write happens, which suits a read-heavy app like this one.

## An interesting query: "must have ALL selected tags"

Selecting two goals should return recipes that have **both**, not either. The repository does this by grouping each recipe's matching tags and comparing the count:

```sql
SELECT r.*
FROM recipes r
WHERE r.id IN (
  SELECT rt.recipe_id
  FROM recipe_tags rt
  JOIN tags t ON t.id = rt.tag_id
  WHERE t.name IN ('high-protein', 'vegetarian')
  GROUP BY rt.recipe_id
  HAVING COUNT(DISTINCT t.name) = 2   -- number of tags the user picked
);
```

## Safety

- Every query uses **bound parameters** (`?`), never string concatenation, so user input cannot change the SQL (SQL injection). The only text placed into SQL is the `ORDER BY` clause, and it comes from a fixed whitelist.
- Passwords are stored as **bcrypt hashes**, never in plain text.
- Search text is escaped so `%` and `_` are treated as normal characters.

## Seeding

`npm run seed` loads the recipes from `server/src/data/*.json`. It matches recipes by `slug` and updates them in place, so it can be re-run safely without losing anyone's favourites. `npm run seed -- --reset` wipes the recipes first.

## Limits of SQLite, and what would change

SQLite is a good fit for a small app: no setup, fast, easy to back up (copy one file). Its limits:

- **One writer at a time.** Fine for this app; a busy site with many simultaneous writes would need PostgreSQL.
- **The file must live on a disk that persists.** On hosts with temporary disks the file is lost on redeploy (see [deployment](deployment.md)).
- **Single server only.** Several servers cannot share one SQLite file.

Because all SQL lives in `server/src/repositories/`, moving to PostgreSQL would mean rewriting those three files and the schema, not the routes or the React app.

## Questions you may be asked, with short answers

- **Why SQLite and not MongoDB?** The data has clear relationships (users, recipes, tags, favourites) and I wanted constraints and joins enforced by the database. SQLite also needs no setup, so anyone can clone and run the project.
- **How do you stop duplicate favourites?** The composite primary key `(user_id, recipe_id)`.
- **What happens to favourites when a user is deleted?** `ON DELETE CASCADE` removes them.
- **How do you prevent SQL injection?** Bound parameters everywhere, plus a whitelist for the sort order.
- **Why are ingredients JSON?** They are only read with the recipe. Tags are separate because they are filtered on.
- **How would you scale it?** Move to PostgreSQL, add pagination (already done), cache the tag list, and keep the repository layer so the routes do not change.
