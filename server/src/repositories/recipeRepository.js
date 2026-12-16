// Whitelisted ORDER BY clauses. User input never reaches the SQL text directly.
const SORT_SQL = {
  newest: 'r.id DESC',
  protein: 'r.protein DESC, r.title COLLATE NOCASE',
  calories: 'r.calories ASC, r.title COLLATE NOCASE',
  prep: 'r.prep_minutes ASC, r.title COLLATE NOCASE',
  title: 'r.title COLLATE NOCASE ASC',
};

const SUMMARY_COLUMNS = `
  r.id, r.slug, r.title, r.description, r.category, r.emoji,
  r.calories, r.protein, r.carbs, r.fat,
  r.prep_minutes AS prepMinutes, r.servings`;

/** Escapes % and _ so a search for "50%" is not treated as a wildcard. */
const escapeLike = (text) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

const placeholders = (list) => list.map(() => '?').join(', ');

/**
 * All recipe queries live here. Routes call these functions and never write SQL,
 * which keeps the HTTP layer easy to read and the SQL easy to test.
 */
export function createRecipeRepository(db) {
  /** Adds a `tags` array to each recipe using a single extra query. */
  function withTags(rows) {
    if (rows.length === 0) return rows;
    const ids = rows.map((row) => row.id);
    const tagRows = db
      .prepare(
        `SELECT rt.recipe_id AS recipeId, t.name
           FROM recipe_tags rt
           JOIN tags t ON t.id = rt.tag_id
          WHERE rt.recipe_id IN (${placeholders(ids)})
          ORDER BY t.name`,
      )
      .all(...ids);

    const byRecipe = new Map();
    for (const { recipeId, name } of tagRows) {
      if (!byRecipe.has(recipeId)) byRecipe.set(recipeId, []);
      byRecipe.get(recipeId).push(name);
    }
    return rows.map((row) => ({ ...row, tags: byRecipe.get(row.id) ?? [] }));
  }

  /** Builds the WHERE clause shared by the list query and the count query. */
  function buildFilter({ q, category, tags = [], ids, maxCalories, minProtein, maxPrep }) {
    const clauses = [];
    const params = [];

    if (q) {
      clauses.push(`(r.title LIKE ? ESCAPE '\\' OR r.description LIKE ? ESCAPE '\\')`);
      const pattern = `%${escapeLike(q)}%`;
      params.push(pattern, pattern);
    }
    if (category) {
      clauses.push('r.category = ?');
      params.push(category);
    }
    if (ids?.length) {
      clauses.push(`r.id IN (${placeholders(ids)})`);
      params.push(...ids);
    }
    if (maxCalories !== undefined) {
      clauses.push('r.calories <= ?');
      params.push(maxCalories);
    }
    if (minProtein !== undefined) {
      clauses.push('r.protein >= ?');
      params.push(minProtein);
    }
    if (maxPrep !== undefined) {
      clauses.push('r.prep_minutes <= ?');
      params.push(maxPrep);
    }
    if (tags.length) {
      // A recipe must have ALL the selected tags: group its tags and compare the count.
      clauses.push(
        `r.id IN (
           SELECT rt.recipe_id
             FROM recipe_tags rt
             JOIN tags t ON t.id = rt.tag_id
            WHERE t.name IN (${placeholders(tags)})
            GROUP BY rt.recipe_id
           HAVING COUNT(DISTINCT t.name) = ?
         )`,
      );
      params.push(...tags, tags.length);
    }

    return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
  }

  return {
    /** Returns one page of recipes plus the total number that match the filters. */
    list(filters) {
      const { where, params } = buildFilter(filters);
      const orderBy = SORT_SQL[filters.sort] ?? SORT_SQL.newest;

      const rows = db
        .prepare(
          `SELECT ${SUMMARY_COLUMNS}
             FROM recipes r
             ${where}
            ORDER BY ${orderBy}
            LIMIT ? OFFSET ?`,
        )
        .all(...params, filters.limit ?? 12, filters.offset ?? 0);

      const { total } = db.prepare(`SELECT COUNT(*) AS total FROM recipes r ${where}`).get(...params);
      return { items: withTags(rows), total };
    },

    /** Returns recipes in the same order as the ids given (unknown ids are skipped). */
    findByIds(ids) {
      if (ids.length === 0) return [];
      const rows = db
        .prepare(`SELECT ${SUMMARY_COLUMNS} FROM recipes r WHERE r.id IN (${placeholders(ids)})`)
        .all(...ids);
      const byId = new Map(withTags(rows).map((row) => [row.id, row]));
      return ids.map((id) => byId.get(id)).filter(Boolean);
    },

    exists(id) {
      return Boolean(db.prepare('SELECT 1 FROM recipes WHERE id = ?').get(id));
    },

    /** Full recipe including ingredients, steps and how many people favourited it. */
    findBySlug(slug) {
      const row = db
        .prepare(
          `SELECT ${SUMMARY_COLUMNS}, r.ingredients, r.steps,
                  (SELECT COUNT(*) FROM favourites f WHERE f.recipe_id = r.id) AS favouriteCount
             FROM recipes r
            WHERE r.slug = ?`,
        )
        .get(slug);
      if (!row) return null;

      const [withTagList] = withTags([row]);
      return {
        ...withTagList,
        ingredients: JSON.parse(row.ingredients),
        steps: JSON.parse(row.steps),
      };
    },

    /** Recipes that share the most tags with the given one (same category breaks ties). */
    findRelated(recipe, limit = 3) {
      const rows = db
        .prepare(
          `SELECT ${SUMMARY_COLUMNS},
                  (SELECT COUNT(*)
                     FROM recipe_tags mine
                     JOIN recipe_tags theirs ON theirs.tag_id = mine.tag_id
                    WHERE mine.recipe_id = ? AND theirs.recipe_id = r.id) AS shared
             FROM recipes r
            WHERE r.id != ?
            ORDER BY shared DESC, (r.category = ?) DESC, r.id
            LIMIT ?`,
        )
        .all(recipe.id, recipe.id, recipe.category, limit);
      return withTags(rows).map(({ shared, ...rest }) => rest);
    },

    /** Every goal tag with the number of recipes that use it. */
    listTags() {
      return db
        .prepare(
          `SELECT t.name, COUNT(rt.recipe_id) AS count
             FROM tags t
             JOIN recipe_tags rt ON rt.tag_id = t.id
            GROUP BY t.id
            ORDER BY count DESC, t.name`,
        )
        .all();
    },
  };
}
