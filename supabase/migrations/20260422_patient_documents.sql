-- Migration: Create patient_documents table
-- Schema: doctor_booking_system

CREATE TABLE IF NOT EXISTS doctor_booking_system.patient_documents (
  id           BIGSERIAL PRIMARY KEY,
  customer_id  BIGINT       NOT NULL REFERENCES doctor_booking_system.customers(id) ON DELETE CASCADE,
  uploaded_by  TEXT         NOT NULL CHECK (uploaded_by IN ('Doctor', 'Patient')),
  file_name    TEXT         NOT NULL,
  file_url     TEXT         NOT NULL,
  file_type    TEXT         NOT NULL,
  uploaded_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  is_deleted   BOOLEAN      NOT NULL DEFAULT FALSE
);

-- Index for fast per-patient lookups
CREATE INDEX IF NOT EXISTS idx_patient_documents_customer_id
  ON doctor_booking_system.patient_documents (customer_id)
  WHERE is_deleted = FALSE;
