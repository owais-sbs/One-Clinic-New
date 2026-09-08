-- Create free_appointments table in public schema
CREATE TABLE IF NOT EXISTS "public"."free_appointments" (
    "id" bigint NOT NULL,
    "first_name" character varying(100) NOT NULL,
    "last_name" character varying(100) NOT NULL,
    "email" character varying(200) NOT NULL,
    "phone" character varying(20) NOT NULL,
    "age" integer,
    "gender" character varying(20),
    "address" text,
    "consultation_reason" text,
    "status" character varying(50) DEFAULT 'pending',
    "created_at" timestamp without time zone DEFAULT now(),
    "updated_at" timestamp without time zone DEFAULT now()
);

ALTER TABLE "public"."free_appointments" OWNER TO "postgres";

CREATE SEQUENCE IF NOT EXISTS "public"."free_appointments_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE "public"."free_appointments_id_seq" OWNER TO "postgres";

ALTER SEQUENCE "public"."free_appointments_id_seq" OWNED BY "public"."free_appointments"."id";

ALTER TABLE ONLY "public"."free_appointments" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."free_appointments_id_seq"'::"regclass");

ALTER TABLE ONLY "public"."free_appointments"
    ADD CONSTRAINT "free_appointments_pkey" PRIMARY KEY ("id");

GRANT ALL ON TABLE "public"."free_appointments" TO "anon";
GRANT ALL ON TABLE "public"."free_appointments" TO "authenticated";

GRANT SELECT,USAGE ON SEQUENCE "public"."free_appointments_id_seq" TO "anon";
GRANT SELECT,USAGE ON SEQUENCE "public"."free_appointments_id_seq" TO "authenticated";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
