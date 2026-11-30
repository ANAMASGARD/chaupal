CREATE TABLE "ui_translations" (
	"lang" text NOT NULL,
	"key" text NOT NULL,
	"source_hash" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ui_translations_lang_key_pk" PRIMARY KEY("lang","key")
);
