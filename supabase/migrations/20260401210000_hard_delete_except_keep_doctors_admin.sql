-- =============================================================================
-- DESTRUCTIVE DATA WIPE — review and run only on the intended database.
-- Keeps: admin login(s), doctors Fateen / MD Sana / Swathi / Rifaat (name match),
--        and all non–test services except rows you delete below.
-- Removes: all other doctors + their accounts, ALL patients, ALL bookings,
--          ALL prescriptions, ALL payments, funnel events, free_appointments,
--          whatsapp_logs, test/test3 services (and doctor_service links).
--
-- Verify before commit:
--   SELECT id, doctor_name, email, account_id FROM doctor_booking_system.doctors ORDER BY id;
--   SELECT id, email FROM doctor_booking_system.accounts ORDER BY id;
-- =============================================================================

BEGIN;

-- 0) Doctors to keep (adjust ILIKE if your names differ in DB)
--    Avoid '%Sana%' alone — it matches "Sultana". Use '%MD Sana%' for Dr MD Sana.
CREATE TEMP TABLE _keep_doctors AS
SELECT id, doctor_name, account_id
FROM doctor_booking_system.doctors
WHERE (
    doctor_name ILIKE '%Fateen%'
    OR doctor_name ILIKE '%MD Sana%'
    OR doctor_name ILIKE '%Swathi%'
    OR doctor_name ILIKE '%Rifaat%'
);

-- 0b) Accounts to always keep: admins + kept doctors’ accounts
CREATE TEMP TABLE _keep_accounts AS
SELECT DISTINCT a.id
FROM doctor_booking_system.accounts a
JOIN doctor_booking_system.account_roles ar ON ar.account_id = a.id
JOIN doctor_booking_system.roles r ON r.id = ar.role_id AND r.role_name = 'admin'
UNION
SELECT DISTINCT account_id
FROM doctor_booking_system.doctors
WHERE id IN (SELECT id FROM _keep_doctors)
  AND account_id IS NOT NULL;

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM _keep_doctors) < 1 THEN
    RAISE EXCEPTION 'hard_delete: no doctors matched the keep-name patterns — fix ILIKE or cancel.';
  END IF;
  IF (SELECT COUNT(*) FROM _keep_accounts) < 1 THEN
    RAISE EXCEPTION 'hard_delete: no accounts to keep (add an admin role or fix doctor links) — cancel.';
  END IF;
END $$;

-- 1) Dependent rows first: prescriptions (FK to bookings, customers, doctors)
DELETE FROM doctor_booking_system.prescriptions;

-- 2) Bookings (payments + reschedule_logs cascade from bookings)
DELETE FROM doctor_booking_system.bookings;

-- 3) Checkout funnel raw events (view reads this table)
DELETE FROM doctor_booking_system.checkout_funnel_events;

-- 4) Free appointment leads (migrations may use public.free_appointments or doctor_booking_system)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'free_appointments'
  ) THEN
    DELETE FROM public.free_appointments;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'doctor_booking_system' AND table_name = 'free_appointments'
  ) THEN
    DELETE FROM doctor_booking_system.free_appointments;
  END IF;
END $$;

-- 5) WhatsApp log lines (optional full clear)
DELETE FROM doctor_booking_system.whatsapp_logs;

-- 6) All patients
DELETE FROM doctor_booking_system.customers;

-- 7) Remove doctors not in keep list (doctor_services + doctor_timings CASCADE)
DELETE FROM doctor_booking_system.doctors d
WHERE d.id NOT IN (SELECT id FROM _keep_doctors);

-- 8) Delete login accounts that are not admin and not a kept doctor’s account
DELETE FROM doctor_booking_system.accounts a
WHERE a.id NOT IN (SELECT id FROM _keep_accounts);

-- 9) Test services: unlink then delete service rows
DELETE FROM doctor_booking_system.doctor_services ds
WHERE ds.service_id IN (
  SELECT s.id FROM doctor_booking_system.services s
  WHERE s.service_name IN ('test', 'test3')
);

DELETE FROM doctor_booking_system.services s
WHERE s.service_name IN ('test', 'test3');

COMMIT;

-- Optional: reset sequences (uncomment if you want IDs to restart — risky in prod)
-- ALTER SEQUENCE doctor_booking_system.bookings_id_seq RESTART WITH 1;
-- ALTER SEQUENCE doctor_booking_system.customers_id_seq RESTART WITH 1;
-- ALTER SEQUENCE doctor_booking_system.prescriptions_id_seq RESTART WITH 1;
-- ALTER SEQUENCE doctor_booking_system.payments_id_seq RESTART WITH 1;
