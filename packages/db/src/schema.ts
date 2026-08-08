import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';

export const listings = sqliteTable('listings', {
  mls_id: text('mls_id').primaryKey(),
  status: text('status').notNull(),
  address: text('address').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  zip: text('zip').notNull(),
  neighborhood: text('neighborhood').notNull(),
  price: integer('price').notNull(),
  beds: integer('beds').notNull(),
  baths: real('baths').notNull(),
  sqft: integer('sqft').notNull(),
  lot_sqft: integer('lot_sqft'),
  year_built: integer('year_built').notNull(),
  property_type: text('property_type').notNull(),
  description: text('description').notNull(),
  listed_at: text('listed_at').notNull(),
  updated_at: text('updated_at').notNull(),
  synced_at: text('synced_at').notNull(),
});

// Listing images synced to blob storage; position orders them per listing.
export const photos = sqliteTable(
  'photos',
  {
    mls_image_id: text('mls_image_id').primaryKey(),
    mls_id: text('mls_id')
      .notNull()
      .references(() => listings.mls_id),
    blob_id: text('blob_id').notNull(),
    position: integer('position').notNull(),
    room_type: text('room_type'),
    synced_at: text('synced_at').notNull(),
  },
  (table) => [index('photos_mls_id_idx').on(table.mls_id)],
);

export type Listing = typeof listings.$inferSelect;
export type NewListing = typeof listings.$inferInsert;
export type Photo = typeof photos.$inferSelect;
export type NewPhoto = typeof photos.$inferInsert;
