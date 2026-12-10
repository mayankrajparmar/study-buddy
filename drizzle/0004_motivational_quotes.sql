CREATE TABLE "shown_quotes" (
	"user_id" text NOT NULL,
	"quote_key" text NOT NULL,
	"shown_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shown_quotes_user_id_quote_key_pk" PRIMARY KEY("user_id","quote_key")
);
--> statement-breakpoint
ALTER TABLE "shown_quotes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "quote" text;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "quotes" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "shown_quotes" ADD CONSTRAINT "shown_quotes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;