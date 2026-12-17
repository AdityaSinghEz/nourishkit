export function createFavouriteRepository(db) {
  const add = db.prepare('INSERT OR IGNORE INTO favourites (user_id, recipe_id) VALUES (?, ?)');
  const remove = db.prepare('DELETE FROM favourites WHERE user_id = ? AND recipe_id = ?');
  // rowid breaks ties when two favourites are saved within the same second.
  const list = db.prepare(
    'SELECT recipe_id FROM favourites WHERE user_id = ? ORDER BY created_at DESC, rowid DESC',
  );
  const recipeExists = db.prepare('SELECT 1 FROM recipes WHERE id = ?');

  // One transaction: either every id is saved or none are.
  const addMany = db.transaction((userId, recipeIds) => {
    for (const recipeId of recipeIds) {
      // Skip ids from old browsers that no longer match a recipe.
      if (recipeExists.get(recipeId)) add.run(userId, recipeId);
    }
  });

  return {
    /** Recipe ids, newest favourite first. */
    listIds: (userId) => list.all(userId).map((row) => row.recipe_id),
    add: (userId, recipeId) => add.run(userId, recipeId),
    remove: (userId, recipeId) => remove.run(userId, recipeId),
    addMany,
  };
}
