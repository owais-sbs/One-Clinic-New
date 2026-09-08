BEGIN;

ALTER TABLE doctor_booking_system.whatsapp_config
ADD COLUMN IF NOT EXISTS admin_phone varchar(20);

COMMIT;
