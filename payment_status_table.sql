-- Payment Status Table Creation Script
-- Run this in Supabase SQL Editor if the table doesn't exist

-- Create the payment_status table
CREATE TABLE IF NOT EXISTS payment_status (
  id BIGSERIAL PRIMARY KEY,
  booking_id BIGINT NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'INR',
  payment_status VARCHAR(50) NOT NULL,
  transaction_reference VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add foreign key constraint to bookings table
ALTER TABLE payment_status
ADD CONSTRAINT payment_status_booking_id_fkey
FOREIGN KEY (booking_id) REFERENCES bookings(id)
ON DELETE CASCADE;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_payment_status_booking_id ON payment_status(booking_id);
CREATE INDEX IF NOT EXISTS idx_payment_status_created_at ON payment_status(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_status_payment_status ON payment_status(payment_status);

-- Disable Row Level Security for testing (enable in production with proper policies)
ALTER TABLE payment_status DISABLE ROW LEVEL SECURITY;

-- OR if you want to keep RLS enabled, add these policies:
-- Enable RLS
-- ALTER TABLE payment_status ENABLE ROW LEVEL SECURITY;

-- Allow all operations for anon and authenticated users (adjust as needed)
-- CREATE POLICY "Allow all operations on payment_status" ON payment_status
-- FOR ALL TO anon, authenticated
-- USING (true)
-- WITH CHECK (true);

-- Verify table was created
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'payment_status'
ORDER BY ordinal_position;

-- Test insert
INSERT INTO payment_status (
  booking_id, 
  amount, 
  currency, 
  payment_status, 
  transaction_reference
) VALUES (
  1, 
  500.00, 
  'INR', 
  'Paid', 
  'test_order_' || EXTRACT(EPOCH FROM NOW())::TEXT
);

-- Verify insert worked
SELECT * FROM payment_status ORDER BY created_at DESC LIMIT 1;

-- Clean up test data (optional)
-- DELETE FROM payment_status WHERE transaction_reference LIKE 'test_order_%';
