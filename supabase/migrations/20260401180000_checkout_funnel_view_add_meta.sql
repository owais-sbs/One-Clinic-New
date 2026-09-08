-- Expose meta on latest-per-session view (e.g. flow_progress.step, back_to_landing.from_step).
-- DROP + CREATE: PostgreSQL rejects CREATE OR REPLACE when column set/order changes (42P16).

DROP VIEW IF EXISTS doctor_booking_system.v_checkout_funnel_latest;

CREATE VIEW doctor_booking_system.v_checkout_funnel_latest AS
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
  e.meta,
  e.created_at
FROM doctor_booking_system.checkout_funnel_events e
LEFT JOIN doctor_booking_system.doctors d ON d.id = e.doctor_id
LEFT JOIN doctor_booking_system.services s ON s.id = e.service_id
WHERE e.client_session_id IS NOT NULL
ORDER BY e.client_session_id, e.created_at DESC;

GRANT SELECT ON doctor_booking_system.v_checkout_funnel_latest TO anon;
GRANT SELECT ON doctor_booking_system.v_checkout_funnel_latest TO authenticated;
GRANT SELECT ON doctor_booking_system.v_checkout_funnel_latest TO service_role;
