BEGIN;

ALTER TABLE doctor_booking_system.bookings
ADD COLUMN IF NOT EXISTS reminder_24h_sent boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS reminder_24h_sent_at timestamp without time zone;

CREATE INDEX IF NOT EXISTS idx_bookings_whatsapp_24h_reminder_due
ON doctor_booking_system.bookings (
  reminder_24h_sent,
  booking_status,
  appointment_date,
  appointment_time
);

COMMIT;
