import { pgTable, serial, text, timestamp, numeric, integer, boolean } from 'drizzle-orm/pg-core';

export const watchlist = pgTable('watchlist', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull().default('demo-user'),
  coinId: text('coin_id').notNull(),
  coinName: text('coin_name').notNull(),
  coinSymbol: text('coin_symbol').notNull(),
  imageUrl: text('image_url'),
  notes: text('notes'),
  targetPrice: numeric('target_price', { precision: 18, scale: 8 }),
  addedAt: timestamp('added_at').defaultNow().notNull(),
});

export const news = pgTable('news', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  source: text('source').notNull(),
  url: text('url'),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
  relatedCoins: text('related_coins'),
  sentiment: text('sentiment').default('neutral'), // positive, negative, neutral
});

export const trackedCoins = pgTable('tracked_coins', {
  id: serial('id').primaryKey(),
  coinId: text('coin_id').notNull().unique(),
  name: text('name').notNull(),
  symbol: text('symbol').notNull(),
  image: text('image'),
  lastPrice: numeric('last_price', { precision: 18, scale: 8 }),
  lastMarketCap: numeric('last_market_cap', { precision: 18, scale: 2 }),
  lastVolume: numeric('last_volume', { precision: 18, scale: 2 }),
  priceChange24h: numeric('price_change_24h', { precision: 10, scale: 2 }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
