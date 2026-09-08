-- Migration to enforce unique mobile number on free_appointments table
ALTER TABLE "public"."free_appointments" ADD CONSTRAINT "free_appointments_phone_key" UNIQUE ("phone");
