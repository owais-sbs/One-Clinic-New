BEGIN;

ALTER TABLE doctor_booking_system.services
ADD COLUMN IF NOT EXISTS usd_price numeric(10,2);

ALTER TABLE doctor_booking_system.doctor_services
ADD COLUMN IF NOT EXISTS fee_usd numeric(10,2);

COMMIT;
