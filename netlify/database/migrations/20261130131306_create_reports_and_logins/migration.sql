CREATE TABLE "admin_logins" (
	"username" text PRIMARY KEY,
	"identity_id" text NOT NULL,
	"email" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" text PRIMARY KEY,
	"cat" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"anon" boolean NOT NULL,
	"name" text NOT NULL,
	"nim" text NOT NULL,
	"step" integer DEFAULT 0 NOT NULL,
	"rating" integer DEFAULT 0 NOT NULL,
	"timeline" jsonb NOT NULL
);
