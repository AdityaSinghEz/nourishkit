/** Never send the password hash to the client: this strips it from a user row. */
export function toPublicUser(row) {
  if (!row) return null;
  return { id: row.id, name: row.name, email: row.email, createdAt: row.created_at };
}

export function createUserRepository(db) {
  const insert = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)');
  const byEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const byId = db.prepare('SELECT * FROM users WHERE id = ?');

  return {
    /** Inserts a user. Throws a SQLITE_CONSTRAINT_UNIQUE error if the email is taken. */
    create({ name, email, passwordHash }) {
      const { lastInsertRowid } = insert.run(name, email, passwordHash);
      return byId.get(lastInsertRowid);
    },
    /** Returns the raw row, including password_hash, for login checks only. */
    findByEmail: (email) => byEmail.get(email),
    findById: (id) => byId.get(id),
  };
}
