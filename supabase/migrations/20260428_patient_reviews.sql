-- Migration: Create patient_reviews table
-- Schema: doctor_booking_system

CREATE TABLE IF NOT EXISTS doctor_booking_system.patient_reviews (
  id              BIGSERIAL PRIMARY KEY,
  customer_id     BIGINT       NOT NULL REFERENCES doctor_booking_system.customers(id) ON DELETE CASCADE,
  doctor_id       BIGINT       NOT NULL REFERENCES doctor_booking_system.doctors(id) ON DELETE CASCADE,
  booking_id      BIGINT       REFERENCES doctor_booking_system.bookings(id) ON DELETE SET NULL,
  rating          INTEGER      NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text     TEXT,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  is_deleted      BOOLEAN      NOT NULL DEFAULT FALSE
);

-- Index for fast per-patient lookups
CREATE INDEX IF NOT EXISTS idx_patient_reviews_customer_id
  ON doctor_booking_system.patient_reviews (customer_id)
  WHERE is_deleted = FALSE;

-- Index for fast per-doctor lookups
CREATE INDEX IF NOT EXISTS idx_patient_reviews_doctor_id
  ON doctor_booking_system.patient_reviews (doctor_id)
  WHERE is_deleted = FALSE;
