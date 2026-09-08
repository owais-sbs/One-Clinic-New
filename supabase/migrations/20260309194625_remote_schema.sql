


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "doctor_booking_system";


ALTER SCHEMA "doctor_booking_system" OWNER TO "postgres";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";





SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "doctor_booking_system"."account_roles" (
    "id" bigint NOT NULL,
    "account_id" bigint,
    "role_id" integer,
    "created_at" timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "doctor_booking_system"."account_roles" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "doctor_booking_system"."account_roles_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "doctor_booking_system"."account_roles_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "doctor_booking_system"."account_roles_id_seq" OWNED BY "doctor_booking_system"."account_roles"."id";



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."accounts" (
    "id" bigint NOT NULL,
    "email" character varying(255) NOT NULL,
    "password_hash" "text" NOT NULL,
    "status" boolean DEFAULT true,
    "created_at" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "doctor_booking_system"."accounts" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "doctor_booking_system"."accounts_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "doctor_booking_system"."accounts_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "doctor_booking_system"."accounts_id_seq" OWNED BY "doctor_booking_system"."accounts"."id";



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."booking_reschedule_logs" (
    "id" bigint NOT NULL,
    "booking_id" bigint NOT NULL,
    "old_date" "date",
    "old_time" time without time zone,
    "new_date" "date",
    "new_time" time without time zone,
    "changed_by" character varying(50),
    "reason" "text",
    "created_at" timestamp without time zone DEFAULT "now"()
);


ALTER TABLE "doctor_booking_system"."booking_reschedule_logs" OWNER TO "postgres";


ALTER TABLE "doctor_booking_system"."booking_reschedule_logs" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "doctor_booking_system"."booking_reschedule_logs_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."bookings" (
    "id" bigint NOT NULL,
    "booking_reference" character varying(100),
    "customer_id" bigint NOT NULL,
    "doctor_id" bigint NOT NULL,
    "service_id" bigint NOT NULL,
    "appointment_date" "date" NOT NULL,
    "appointment_time" time without time zone NOT NULL,
    "appointment_end_time" time without time zone,
    "booking_status" character varying(50),
    "payment_status" character varying(50),
    "meeting_link" character varying(500),
    "prescription_file" character varying(500),
    "notes" "text",
    "created_at" timestamp without time zone DEFAULT "now"(),
    "updated_at" timestamp without time zone DEFAULT "now"()
);


ALTER TABLE "doctor_booking_system"."bookings" OWNER TO "postgres";


ALTER TABLE "doctor_booking_system"."bookings" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "doctor_booking_system"."bookings_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."customers" (
    "id" bigint NOT NULL,
    "name" character varying(200) NOT NULL,
    "mobile" character varying(20),
    "email" character varying(200),
    "age" integer,
    "gender" character varying(10),
    "address" "text",
    "created_at" timestamp without time zone DEFAULT "now"(),
    "updated_at" timestamp without time zone DEFAULT "now"()
);


ALTER TABLE "doctor_booking_system"."customers" OWNER TO "postgres";


ALTER TABLE "doctor_booking_system"."customers" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "doctor_booking_system"."customers_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."doctor_timings" (
    "id" bigint NOT NULL,
    "doctor_id" bigint NOT NULL,
    "day_of_week" integer NOT NULL,
    "start_time" time without time zone NOT NULL,
    "end_time" time without time zone NOT NULL,
    "slot_duration" integer NOT NULL,
    "created_at" timestamp without time zone DEFAULT "now"(),
    "break_time" time without time zone
);


ALTER TABLE "doctor_booking_system"."doctor_timings" OWNER TO "postgres";


ALTER TABLE "doctor_booking_system"."doctor_timings" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "doctor_booking_system"."doctor_timings_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."doctors" (
    "id" bigint NOT NULL,
    "doctor_name" character varying(200) NOT NULL,
    "email" character varying(200),
    "mobile" character varying(20),
    "specialization" character varying(200),
    "qualification" character varying(200),
    "experience_years" integer,
    "service_id" bigint,
    "profile_photo" character varying(500),
    "status" boolean DEFAULT true,
    "created_at" timestamp without time zone DEFAULT "now"(),
    "updated_at" timestamp without time zone DEFAULT "now"(),
    "amount" bigint,
    "account_id" bigint
);


ALTER TABLE "doctor_booking_system"."doctors" OWNER TO "postgres";


ALTER TABLE "doctor_booking_system"."doctors" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "doctor_booking_system"."doctors_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."payments" (
    "id" bigint NOT NULL,
    "booking_id" bigint NOT NULL,
    "transaction_reference" character varying(200),
    "payment_gateway" character varying(100),
    "amount" numeric(10,2) NOT NULL,
    "currency" character varying(10),
    "payment_status" character varying(50),
    "payment_date" timestamp without time zone,
    "created_at" timestamp without time zone DEFAULT "now"()
);


ALTER TABLE "doctor_booking_system"."payments" OWNER TO "postgres";


ALTER TABLE "doctor_booking_system"."payments" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "doctor_booking_system"."payments_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."prescriptions" (
    "id" bigint NOT NULL,
    "booking_id" bigint NOT NULL,
    "doctor_id" bigint NOT NULL,
    "customer_id" bigint NOT NULL,
    "prescription_file" character varying(500),
    "notes" "text",
    "created_at" timestamp without time zone DEFAULT "now"()
);


ALTER TABLE "doctor_booking_system"."prescriptions" OWNER TO "postgres";


ALTER TABLE "doctor_booking_system"."prescriptions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "doctor_booking_system"."prescriptions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."roles" (
    "id" integer NOT NULL,
    "role_name" character varying(50) NOT NULL
);


ALTER TABLE "doctor_booking_system"."roles" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "doctor_booking_system"."roles_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "doctor_booking_system"."roles_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "doctor_booking_system"."roles_id_seq" OWNED BY "doctor_booking_system"."roles"."id";



CREATE TABLE IF NOT EXISTS "doctor_booking_system"."services" (
    "id" bigint NOT NULL,
    "service_name" character varying(200) NOT NULL,
    "price" numeric(10,2),
    "status" boolean DEFAULT true,
    "created_at" timestamp without time zone DEFAULT "now"(),
    "updated_at" timestamp without time zone DEFAULT "now"(),
    "category_id" smallint[],
    "duration" time without time zone,
    "description" "text"
);


ALTER TABLE "doctor_booking_system"."services" OWNER TO "postgres";


ALTER TABLE "doctor_booking_system"."services" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "doctor_booking_system"."services_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."roles" (
    "id" integer NOT NULL,
    "role_name" character varying(50) NOT NULL,
    "created_at" timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE "public"."roles" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."roles_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."roles_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."roles_id_seq" OWNED BY "public"."roles"."id";



ALTER TABLE ONLY "doctor_booking_system"."account_roles" ALTER COLUMN "id" SET DEFAULT "nextval"('"doctor_booking_system"."account_roles_id_seq"'::"regclass");



ALTER TABLE ONLY "doctor_booking_system"."accounts" ALTER COLUMN "id" SET DEFAULT "nextval"('"doctor_booking_system"."accounts_id_seq"'::"regclass");



ALTER TABLE ONLY "doctor_booking_system"."roles" ALTER COLUMN "id" SET DEFAULT "nextval"('"doctor_booking_system"."roles_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."roles" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."roles_id_seq"'::"regclass");



ALTER TABLE ONLY "doctor_booking_system"."account_roles"
    ADD CONSTRAINT "account_roles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."accounts"
    ADD CONSTRAINT "accounts_email_key" UNIQUE ("email");



ALTER TABLE ONLY "doctor_booking_system"."accounts"
    ADD CONSTRAINT "accounts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."booking_reschedule_logs"
    ADD CONSTRAINT "booking_reschedule_logs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."bookings"
    ADD CONSTRAINT "bookings_booking_reference_key" UNIQUE ("booking_reference");



ALTER TABLE ONLY "doctor_booking_system"."bookings"
    ADD CONSTRAINT "bookings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."customers"
    ADD CONSTRAINT "customers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."doctor_timings"
    ADD CONSTRAINT "doctor_timings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."doctors"
    ADD CONSTRAINT "doctors_email_key" UNIQUE ("email");



ALTER TABLE ONLY "doctor_booking_system"."doctors"
    ADD CONSTRAINT "doctors_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."payments"
    ADD CONSTRAINT "payments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."prescriptions"
    ADD CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."roles"
    ADD CONSTRAINT "roles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "doctor_booking_system"."roles"
    ADD CONSTRAINT "roles_role_name_key" UNIQUE ("role_name");



ALTER TABLE ONLY "doctor_booking_system"."services"
    ADD CONSTRAINT "services_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."roles"
    ADD CONSTRAINT "roles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."roles"
    ADD CONSTRAINT "roles_role_name_key" UNIQUE ("role_name");



ALTER TABLE ONLY "doctor_booking_system"."account_roles"
    ADD CONSTRAINT "account_roles_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "doctor_booking_system"."accounts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "doctor_booking_system"."account_roles"
    ADD CONSTRAINT "account_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "doctor_booking_system"."roles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "doctor_booking_system"."doctors"
    ADD CONSTRAINT "doctors_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "doctor_booking_system"."accounts"("id");



ALTER TABLE ONLY "doctor_booking_system"."bookings"
    ADD CONSTRAINT "fk_booking_customer" FOREIGN KEY ("customer_id") REFERENCES "doctor_booking_system"."customers"("id");



ALTER TABLE ONLY "doctor_booking_system"."bookings"
    ADD CONSTRAINT "fk_booking_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctor_booking_system"."doctors"("id");



ALTER TABLE ONLY "doctor_booking_system"."bookings"
    ADD CONSTRAINT "fk_booking_service" FOREIGN KEY ("service_id") REFERENCES "doctor_booking_system"."services"("id");



ALTER TABLE ONLY "doctor_booking_system"."doctor_timings"
    ADD CONSTRAINT "fk_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctor_booking_system"."doctors"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "doctor_booking_system"."payments"
    ADD CONSTRAINT "fk_payment_booking" FOREIGN KEY ("booking_id") REFERENCES "doctor_booking_system"."bookings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "doctor_booking_system"."prescriptions"
    ADD CONSTRAINT "fk_prescription_booking" FOREIGN KEY ("booking_id") REFERENCES "doctor_booking_system"."bookings"("id");



ALTER TABLE ONLY "doctor_booking_system"."prescriptions"
    ADD CONSTRAINT "fk_prescription_customer" FOREIGN KEY ("customer_id") REFERENCES "doctor_booking_system"."customers"("id");



ALTER TABLE ONLY "doctor_booking_system"."prescriptions"
    ADD CONSTRAINT "fk_prescription_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctor_booking_system"."doctors"("id");



ALTER TABLE ONLY "doctor_booking_system"."booking_reschedule_logs"
    ADD CONSTRAINT "fk_reschedule_booking" FOREIGN KEY ("booking_id") REFERENCES "doctor_booking_system"."bookings"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "doctor_booking_system"."doctors"
    ADD CONSTRAINT "fk_service" FOREIGN KEY ("service_id") REFERENCES "doctor_booking_system"."services"("id") ON DELETE SET NULL;



CREATE POLICY "Enable delete for all users" ON "doctor_booking_system"."account_roles" FOR DELETE USING (true);



CREATE POLICY "Enable delete for all users" ON "doctor_booking_system"."accounts" FOR DELETE USING (true);



CREATE POLICY "Enable delete for all users" ON "doctor_booking_system"."roles" FOR DELETE USING (true);



CREATE POLICY "Enable insert for all users" ON "doctor_booking_system"."account_roles" FOR INSERT WITH CHECK (true);



CREATE POLICY "Enable insert for all users" ON "doctor_booking_system"."accounts" FOR INSERT WITH CHECK (true);



CREATE POLICY "Enable insert for all users" ON "doctor_booking_system"."roles" FOR INSERT WITH CHECK (true);



CREATE POLICY "Enable read access for all users" ON "doctor_booking_system"."account_roles" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "doctor_booking_system"."accounts" FOR SELECT USING (true);



CREATE POLICY "Enable read access for all users" ON "doctor_booking_system"."roles" FOR SELECT USING (true);



CREATE POLICY "Enable update for all users" ON "doctor_booking_system"."account_roles" FOR UPDATE USING (true);



CREATE POLICY "Enable update for all users" ON "doctor_booking_system"."accounts" FOR UPDATE USING (true);



CREATE POLICY "Enable update for all users" ON "doctor_booking_system"."roles" FOR UPDATE USING (true);



ALTER TABLE "doctor_booking_system"."account_roles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "doctor_booking_system"."accounts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "doctor_booking_system"."roles" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "doctor_booking_system" TO "anon";
GRANT USAGE ON SCHEMA "doctor_booking_system" TO "authenticated";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";


































































































































































GRANT ALL ON TABLE "doctor_booking_system"."account_roles" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."account_roles" TO "authenticated";



GRANT SELECT,USAGE ON SEQUENCE "doctor_booking_system"."account_roles_id_seq" TO "anon";
GRANT SELECT,USAGE ON SEQUENCE "doctor_booking_system"."account_roles_id_seq" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."accounts" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."accounts" TO "authenticated";



GRANT SELECT,USAGE ON SEQUENCE "doctor_booking_system"."accounts_id_seq" TO "anon";
GRANT SELECT,USAGE ON SEQUENCE "doctor_booking_system"."accounts_id_seq" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."booking_reschedule_logs" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."booking_reschedule_logs" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."bookings" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."bookings" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."customers" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."customers" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."doctor_timings" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."doctor_timings" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."doctors" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."doctors" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."payments" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."payments" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."prescriptions" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."prescriptions" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."roles" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."roles" TO "authenticated";



GRANT ALL ON TABLE "doctor_booking_system"."services" TO "anon";
GRANT ALL ON TABLE "doctor_booking_system"."services" TO "authenticated";









GRANT ALL ON TABLE "public"."roles" TO "anon";
GRANT ALL ON TABLE "public"."roles" TO "authenticated";
GRANT ALL ON TABLE "public"."roles" TO "service_role";



GRANT ALL ON SEQUENCE "public"."roles_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."roles_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."roles_id_seq" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "doctor_booking_system" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "doctor_booking_system" GRANT ALL ON TABLES TO "authenticated";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































