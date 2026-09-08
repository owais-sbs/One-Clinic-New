ALTER TABLE "doctor_booking_system"."doctors"
ADD COLUMN IF NOT EXISTS "signature_path" text;

ALTER TABLE "doctor_booking_system"."prescriptions"
ADD COLUMN IF NOT EXISTS "doctor_id" bigint;

ALTER TABLE "doctor_booking_system"."prescriptions"
ADD COLUMN IF NOT EXISTS "prescription_pdf_url" text;

CREATE INDEX IF NOT EXISTS "idx_prescriptions_doctor_id"
ON "doctor_booking_system"."prescriptions" ("doctor_id");

