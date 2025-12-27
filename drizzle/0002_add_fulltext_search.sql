-- Add a generated tsvector column for full-text search
ALTER TABLE "curricula" ADD COLUMN "search_vector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(array_to_string(tags, ' '), '')), 'C')
  ) STORED;

--> statement-breakpoint

-- Create a GIN index for fast full-text search
CREATE INDEX "curricula_search_idx" ON "curricula" USING gin ("search_vector");
