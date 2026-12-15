CREATE INDEX "participations_user_idx" ON "participations" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "options" ADD CONSTRAINT "options_position_check" CHECK ("options"."position" > 0);--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_position_check" CHECK ("questions"."position" > 0);--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_max_length_check" CHECK ("questions"."max_length" IS NULL OR "questions"."max_length" > 0);