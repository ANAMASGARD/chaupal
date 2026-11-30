import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const uiTranslations = pgTable(
  "ui_translations",
  {
    lang: text("lang").notNull(),
    key: text("key").notNull(),
    sourceHash: text("source_hash").notNull(),
    text: text("text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.lang, t.key] })],
);

export const profiles = pgTable("profiles", {
  clerkUserId: text("clerk_user_id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  displayName: text("display_name"),
  preferredLanguage: text("preferred_language").notNull().default("hi"),
  telegramChatId: text("telegram_chat_id"),
  telegramChatTitle: text("telegram_chat_title"),
  telegramLinkToken: text("telegram_link_token"),
  telegramLinkExpiresAt: timestamp("telegram_link_expires_at", { withTimezone: true }),
});

export const games = pgTable(
  "games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    whiteId: text("white_id").notNull(),
    blackId: text("black_id"),
    whiteName: text("white_name"),
    blackName: text("black_name"),
    mode: text("mode").notNull(), // "friend" | "computer"
    fen: text("fen").notNull(),
    pgn: text("pgn").notNull().default(""),
    status: text("status").notNull(), // "waiting" | "active" | "finished"
    result: text("result"),
    revision: integer("revision").notNull().default(0),
    inviteCode: text("invite_code").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("games_invite_code_idx").on(t.inviteCode),
    index("games_white_idx").on(t.whiteId, t.updatedAt),
    index("games_black_idx").on(t.blackId, t.updatedAt),
  ],
);

export const gameMoves = pgTable(
  "game_moves",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gameId: uuid("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
    ply: integer("ply").notNull(),
    san: text("san").notNull(),
    from: text("from_square").notNull(),
    to: text("to_square").notNull(),
    byUser: text("by_user").notNull(),
    source: text("source").notNull(), // "touch" | "voice" | "agent" | "computer"
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("game_moves_game_ply_idx").on(t.gameId, t.ply)],
);

export const rangolis = pgTable(
  "rangolis",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id").notNull(),
    design: jsonb("design").notNull(),
    fills: jsonb("fills").notNull().default(sql`'{}'::jsonb`),
    revision: integer("revision").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("rangolis_owner_idx").on(t.ownerId)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    role: text("role").notNull(), // "user" | "assistant"
    content: text("content").notNull(),
    turnId: text("turn_id").notNull(),
    context: jsonb("context"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("messages_user_idx").on(t.userId, t.createdAt)],
);

export const shares = pgTable(
  "shares",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    kind: text("kind").notNull(), // "message" | "game" | "rangoli"
    payload: jsonb("payload").notNull(),
    status: text("status").notNull().default("pending"), // pending | sent | cancelled | failed
    createdTurnId: text("created_turn_id").notNull(),
    detail: text("detail"),
    telegramMessageId: text("telegram_message_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (t) => [index("shares_user_idx").on(t.userId, t.createdAt)],
);
