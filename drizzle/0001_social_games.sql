CREATE TABLE "game_moves" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"game_id" uuid NOT NULL,
	"ply" integer NOT NULL,
	"san" text NOT NULL,
	"from_square" text NOT NULL,
	"to_square" text NOT NULL,
	"by_user" text NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"white_id" text NOT NULL,
	"black_id" text,
	"white_name" text,
	"black_name" text,
	"mode" text NOT NULL,
	"fen" text NOT NULL,
	"pgn" text DEFAULT '' NOT NULL,
	"status" text NOT NULL,
	"result" text,
	"revision" integer DEFAULT 0 NOT NULL,
	"invite_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"turn_id" text NOT NULL,
	"context" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rangolis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"design" jsonb NOT NULL,
	"fills" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"payload" jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_turn_id" text NOT NULL,
	"detail" text,
	"telegram_message_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "display_name" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "preferred_language" text DEFAULT 'hi' NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "telegram_chat_id" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "telegram_chat_title" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "telegram_link_token" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "telegram_link_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "game_moves" ADD CONSTRAINT "game_moves_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "game_moves_game_ply_idx" ON "game_moves" USING btree ("game_id","ply");--> statement-breakpoint
CREATE UNIQUE INDEX "games_invite_code_idx" ON "games" USING btree ("invite_code");--> statement-breakpoint
CREATE INDEX "games_white_idx" ON "games" USING btree ("white_id","updated_at");--> statement-breakpoint
CREATE INDEX "games_black_idx" ON "games" USING btree ("black_id","updated_at");--> statement-breakpoint
CREATE INDEX "messages_user_idx" ON "messages" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "rangolis_owner_idx" ON "rangolis" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "shares_user_idx" ON "shares" USING btree ("user_id","created_at");