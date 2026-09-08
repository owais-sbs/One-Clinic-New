BEGIN;

CREATE TABLE IF NOT EXISTS doctor_booking_system.whatsapp_config (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  base_url text NOT NULL,
  api_key text NOT NULL,
  owner_phone varchar(20),
  session_name varchar(100) NOT NULL DEFAULT 'default',
  is_enabled boolean NOT NULL DEFAULT true,
  created_at timestamp without time zone DEFAULT now(),
  updated_at timestamp without time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doctor_booking_system.whatsapp_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id bigint REFERENCES doctor_booking_system.bookings(id) ON DELETE SET NULL,
  customer_id bigint REFERENCES doctor_booking_system.customers(id) ON DELETE SET NULL,
  phone varchar(20),
  message_body text,
  status varchar(30) NOT NULL DEFAULT 'pending',
  error_message text,
  created_at timestamp without time zone DEFAULT now()
);

COMMIT;
