-- Soft-delete support: hide doctors/patients from admin lists without removing historical rows.

ALTER TABLE doctor_booking_system.doctors
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE doctor_booking_system.customers
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_doctors_deleted_at_null
  ON doctor_booking_system.doctors (id)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_customers_deleted_at_null
  ON doctor_booking_system.customers (id)
  WHERE deleted_at IS NULL;

-- Doctor patients list: exclude soft-deleted patients.
CREATE OR REPLACE FUNCTION doctor_booking_system.get_doctor_patients_page(
  p_doctor_id bigint,
  p_q text DEFAULT NULL,
  p_date_from date DEFAULT NULL,
  p_date_to date DEFAULT NULL,
  p_limit int DEFAULT 30,
  p_offset int DEFAULT 0
)
RETURNS TABLE (
  customer_id bigint,
  patient_id text,
  customer_name text,
  gender text,
  age integer,
  phone text,
  email text,
  address text,
  dob date,
  total_visits integer,
  last_appointment date,
  last_appointment_time text,
  total_count bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = doctor_booking_system, public
AS $$
  WITH last_appt AS (
    SELECT DISTINCT ON (b.customer_id)
      b.customer_id,
      b.appointment_date AS la_date,
      b.appointment_time::text AS la_time
    FROM doctor_booking_system.bookings b
    WHERE b.doctor_id = p_doctor_id
    ORDER BY b.customer_id, b.appointment_date DESC, b.appointment_time DESC
  ),
  visit_counts AS (
    SELECT b.customer_id, COUNT(*)::int AS total_visits
    FROM doctor_booking_system.bookings b
    WHERE b.doctor_id = p_doctor_id
    GROUP BY b.customer_id
  ),
  base AS (
    SELECT
      c.id AS cid,
      (
        'PAT-'
        || CASE
          WHEN length(c.id::text) < 3 THEN lpad(c.id::text, 3, '0')
          ELSE c.id::text
        END
      )::text AS pid,
      c.name::text AS cname,
      c.gender::text,
      c.age::int,
      c.mobile::text,
      c.email::text,
      c.address::text,
      NULL::date AS dob_val,
      vc.total_visits,
      la.la_date,
      la.la_time
    FROM last_appt la
    INNER JOIN doctor_booking_system.customers c ON c.id = la.customer_id
    INNER JOIN visit_counts vc ON vc.customer_id = c.id
    WHERE c.deleted_at IS NULL
      AND (p_date_from IS NULL OR la.la_date >= p_date_from)
      AND (p_date_to IS NULL OR la.la_date <= p_date_to)
      AND (
        p_q IS NULL OR btrim(p_q) = '' OR
        strpos(lower(c.name), lower(btrim(p_q))) > 0 OR
        strpos(lower(coalesce(c.email, '')), lower(btrim(p_q))) > 0 OR
        strpos(coalesce(c.mobile, ''), btrim(p_q)) > 0 OR
        strpos(
          lower(
            'pat-'
            || CASE
              WHEN length(c.id::text) < 3 THEN lpad(c.id::text, 3, '0')
              ELSE c.id::text
            END
          ),
          lower(btrim(p_q))
        ) > 0 OR
        c.id::text = btrim(p_q)
      )
  ),
  counted AS (
    SELECT
      b.cid AS customer_id,
      b.pid AS patient_id,
      b.cname AS customer_name,
      b.gender,
      b.age,
      b.mobile AS phone,
      b.email,
      b.address,
      b.dob_val AS dob,
      b.total_visits,
      b.la_date AS last_appointment,
      b.la_time AS last_appointment_time,
      (SELECT COUNT(*)::bigint FROM base) AS total_count
    FROM base b
  )
  SELECT * FROM counted
  ORDER BY last_appointment DESC NULLS LAST, last_appointment_time DESC NULLS LAST
  LIMIT p_limit OFFSET p_offset;
$$;
