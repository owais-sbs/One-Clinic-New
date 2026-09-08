-- Track public booking checkout steps (no amounts) for admin Payments / funnel views.

CREATE TABLE IF NOT EXISTS doctor_booking_system.checkout_funnel_events (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  client_session_id uuid NOT NULL,
  stage text NOT NULL,
  email text,
  phone text,
  patient_name text,
  doctor_id bigint REFERENCES doctor_booking_system.doctors (id) ON DELETE SET NULL,
  service_id bigint REFERENCES doctor_booking_system.services (id) ON DELETE SET NULL,
  appointment_date text,
  appointment_time text,
  appointment_end_time text,
  razorpay_order_id text,
  meta jsonb
);

CREATE INDEX IF NOT EXISTS idx_checkout_funnel_events_created
  ON doctor_booking_system.checkout_funnel_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_checkout_funnel_events_session
  ON doctor_booking_system.checkout_funnel_events (client_session_id);

CREATE INDEX IF NOT EXISTS idx_checkout_funnel_events_stage
  ON doctor_booking_system.checkout_funnel_events (stage);

ALTER TABLE doctor_booking_system.checkout_funnel_events DISABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE doctor_booking_system.checkout_funnel_events TO anon;
GRANT ALL ON TABLE doctor_booking_system.checkout_funnel_events TO authenticated;
GRANT ALL ON TABLE doctor_booking_system.checkout_funnel_events TO service_role;

-- Latest row per checkout session (for admin dashboards).
CREATE OR REPLACE VIEW doctor_booking_system.v_checkout_funnel_latest AS
SELECT DISTINCT ON (e.client_session_id)
  e.id,
  e.client_session_id,
  e.stage,
  e.email,
  e.phone,
  e.patient_name,
  e.doctor_id,
  e.service_id,
  d.doctor_name,
  s.service_name,
  e.appointment_date,
  e.appointment_time,
  e.appointment_end_time,
  e.razorpay_order_id,
  e.created_at
FROM doctor_booking_system.checkout_funnel_events e
LEFT JOIN doctor_booking_system.doctors d ON d.id = e.doctor_id
LEFT JOIN doctor_booking_system.services s ON s.id = e.service_id
WHERE e.client_session_id IS NOT NULL
ORDER BY e.client_session_id, e.created_at DESC;

GRANT SELECT ON doctor_booking_system.v_checkout_funnel_latest TO anon;
GRANT SELECT ON doctor_booking_system.v_checkout_funnel_latest TO authenticated;
GRANT SELECT ON doctor_booking_system.v_checkout_funnel_latest TO service_role;
