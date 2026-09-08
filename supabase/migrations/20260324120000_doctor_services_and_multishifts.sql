BEGIN;

CREATE TABLE IF NOT EXISTS doctor_booking_system.doctor_services (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  doctor_id bigint NOT NULL REFERENCES doctor_booking_system.doctors(id) ON DELETE CASCADE,
  service_id bigint NOT NULL REFERENCES doctor_booking_system.services(id) ON DELETE CASCADE,
  fee numeric(10,2) NOT NULL,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now(),
  CONSTRAINT doctor_services_doctor_service_unique UNIQUE (doctor_id, service_id)
);

CREATE INDEX IF NOT EXISTS idx_doctor_services_doctor_id
  ON doctor_booking_system.doctor_services(doctor_id);

CREATE INDEX IF NOT EXISTS idx_doctor_services_service_id
  ON doctor_booking_system.doctor_services(service_id);

INSERT INTO doctor_booking_system.doctor_services (doctor_id, service_id, fee)
SELECT d.id, d.service_id, COALESCE(d.amount, 0)
FROM doctor_booking_system.doctors d
WHERE d.service_id IS NOT NULL
ON CONFLICT (doctor_id, service_id) DO NOTHING;

COMMIT;
