CREATE TABLE "canonical_biomarkers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"aliases" jsonb DEFAULT '[]'::jsonb,
	"default_unit" text,
	CONSTRAINT "canonical_biomarkers_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "lab_records" (
	"id" serial PRIMARY KEY NOT NULL,
	"upload_id" integer NOT NULL,
	"biomarker_id" integer NOT NULL,
	"value" double precision NOT NULL,
	"unit" text NOT NULL,
	"recorded_at" timestamp NOT NULL,
	"ref_range_low" double precision,
	"ref_range_high" double precision,
	"is_abnormal" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "uploads" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"file_url" text NOT NULL,
	"status" text DEFAULT 'processing' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"error_message" text,
	"summary" text
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "lab_records" ADD CONSTRAINT "lab_records_upload_id_uploads_id_fk" FOREIGN KEY ("upload_id") REFERENCES "public"."uploads"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_records" ADD CONSTRAINT "lab_records_biomarker_id_canonical_biomarkers_id_fk" FOREIGN KEY ("biomarker_id") REFERENCES "public"."canonical_biomarkers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;