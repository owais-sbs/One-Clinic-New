-- Add complaints and history columns to prescriptions table
ALTER TABLE "doctor_booking_system"."prescriptions"
ADD COLUMN IF NOT EXISTS "complaints" text,
ADD COLUMN IF NOT EXISTS "history" text;
