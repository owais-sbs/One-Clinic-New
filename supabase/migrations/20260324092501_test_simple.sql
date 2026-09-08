-- Test migration - create simple table
CREATE TABLE IF NOT EXISTS "public"."test_table" (
    "id" bigint NOT NULL,
    "name" text
);

ALTER TABLE "public"."test_table" OWNER TO "postgres";
GRANT ALL ON TABLE "public"."test_table" TO "anon";
GRANT ALL ON TABLE "public"."test_table" TO "authenticated";
