-- Add difficulty and video_url columns to exercises table
ALTER TABLE "exercises" ADD COLUMN "difficulty" varchar(50) NOT NULL DEFAULT 'beginner';
ALTER TABLE "exercises" ADD COLUMN "video_url" text;
