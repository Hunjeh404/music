import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const archive = sqliteTable('music_archive', {
 id: text('id').primaryKey(),
 payload: text('payload').notNull(),
 revision: integer('revision').notNull().default(1),
});
