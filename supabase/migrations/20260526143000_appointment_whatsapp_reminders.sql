BEGIN;

ALTER TABLE doctor_booking_system.bookings
ADD COLUMN IF NOT EXISTS reminder_sent boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS reminder_sent_at timestamp without time zone;

CREATE INDEX IF NOT EXISTS idx_bookings_whatsapp_reminder_due
ON doctor_booking_system.bookings (
  reminder_sent,
  booking_status,
  appointment_date,
  appointment_time
);

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM cron.job
    WHERE jobname = 'appointment-whatsapp-reminders'
  ) THEN
    PERFORM cron.unschedule('appointment-whatsapp-reminders');
  END IF;
END $$;

-- Requires these Vault secrets in Supabase:
--   supabase_project_url       = https://<project-ref>.supabase.co
--   supabase_service_role_key  = <service-role-key>
SELECT cron.schedule(
  'appointment-whatsapp-reminders',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := (
      SELECT decrypted_secret
      FROM vault.decrypted_secrets
      WHERE name = 'supabase_project_url'
      LIMIT 1
    ) || '/functions/v1/appointment-whatsapp-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret
        FROM vault.decrypted_secrets
        WHERE name = 'supabase_service_role_key'
        LIMIT 1
      )
    ),
    body := '{}'::jsonb
  );
  $$
);

COMMIT;
