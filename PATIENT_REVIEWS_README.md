# Patient Reviews Feature

## Overview
Allows patients to submit reviews after appointments. Admins can send review links via WhatsApp and view all feedback in the dashboard.

## Features
- ⭐ 1-5 star rating system
- 💬 Optional text feedback
- 📱 WhatsApp integration
- 📊 Admin dashboard with statistics
- 🎨 Beautiful gradient UI

## Usage

### Send Review Link (Admin)
1. Go to patient detail page
2. Scroll to "Patient Review" section
3. Select doctor from dropdown
4. Click "Send via WhatsApp"

### Submit Review (Patient)
1. Patient receives WhatsApp message with link
2. Opens link in browser
3. Selects star rating (1-5)
4. Optionally adds text feedback
5. Submits review

### View Reviews (Admin)
1. Go to Admin → Patient Reviews
2. View statistics and all reviews
3. Filter by rating

## Database Setup

The feature uses:
- Table: `doctor_booking_system.patient_reviews`
- View: `public.patient_reviews` (for API access)

If you need to recreate the database setup, run this in Supabase SQL Editor:

```sql
-- Create table
CREATE TABLE IF NOT EXISTS doctor_booking_system.patient_reviews (
  id          BIGSERIAL PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES doctor_booking_system.customers(id) ON DELETE CASCADE,
  doctor_id   BIGINT NOT NULL REFERENCES doctor_booking_system.doctors(id) ON DELETE CASCADE,
  booking_id  BIGINT REFERENCES doctor_booking_system.bookings(id) ON DELETE SET NULL,
  rating      INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_deleted  BOOLEAN NOT NULL DEFAULT FALSE
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_reviews_customer_id
  ON doctor_booking_system.patient_reviews (customer_id) WHERE is_deleted = FALSE;

CREATE INDEX IF NOT EXISTS idx_patient_reviews_doctor_id
  ON doctor_booking_system.patient_reviews (doctor_id) WHERE is_deleted = FALSE;

-- Create public view for API access
CREATE OR REPLACE VIEW public.patient_reviews AS
SELECT * FROM doctor_booking_system.patient_reviews;

GRANT ALL ON public.patient_reviews TO anon, authenticated;

-- Create insert trigger
CREATE OR REPLACE FUNCTION public.patient_reviews_insert()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO doctor_booking_system.patient_reviews (
    customer_id, doctor_id, booking_id, rating, review_text
  ) VALUES (
    NEW.customer_id, NEW.doctor_id, NEW.booking_id, NEW.rating, NEW.review_text
  ) RETURNING * INTO NEW;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS patient_reviews_insert_trigger ON public.patient_reviews;
CREATE TRIGGER patient_reviews_insert_trigger
  INSTEAD OF INSERT ON public.patient_reviews
  FOR EACH ROW EXECUTE FUNCTION public.patient_reviews_insert();
```

## Files Structure

```
app/
├── api/reviews/
│   ├── create/route.ts          # Create new review
│   ├── getall/route.ts          # Get all reviews (admin)
│   ├── route.ts                 # Get reviews by customer
│   └── send-link/route.ts       # Send WhatsApp link
├── reviews/page.tsx             # Public review page
└── admin/
    ├── reviews/page.tsx         # Admin dashboard
    └── customers/[id]/page.tsx  # Customer detail (with review section)

components/admin/sidebar.tsx     # Updated with reviews menu
supabase/migrations/20260428_patient_reviews.sql  # Database migration
```

## API Endpoints

- `POST /api/reviews/create` - Submit a review
- `GET /api/reviews/getall` - Get all reviews
- `GET /api/reviews?customerId={id}` - Get customer reviews
- `POST /api/reviews/send-link` - Send review link via WhatsApp

## Troubleshooting

### Review submission fails
- Check Supabase connection
- Verify table and view exist
- Check browser console for errors

### WhatsApp not sending
- Verify WhatsApp configuration
- Check customer has valid mobile number

### Reviews not showing in admin
- Check API endpoint is working
- Verify database permissions
