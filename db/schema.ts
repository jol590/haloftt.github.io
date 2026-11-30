import { boolean, integer, jsonb, pgTable, text } from 'drizzle-orm/pg-core';

export const admins = pgTable('admin_logins', {
  username: text().primaryKey(),
  identityId: text('identity_id').notNull(),
  email: text().notNull(),
});

export const reports = pgTable('reports', {
  id: text().primaryKey(),
  cat: text().notNull(),
  title: text().notNull(),
  desc: text('description').notNull(),
  anon: boolean().notNull(),
  name: text().notNull(),
  nim: text().notNull(),
  step: integer().notNull().default(0),
  rating: integer().notNull().default(0),
  ts: jsonb('timeline').$type<Record<string, string>>().notNull(),
});
