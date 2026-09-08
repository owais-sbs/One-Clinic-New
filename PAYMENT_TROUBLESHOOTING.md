# Payment Table Troubleshooting Guide

## Problem: Payment details not saving in payment_status table after successful payment

## Quick Diagnosis Tools

### 1. Test Payment Debug Page
Visit: **http://localhost:3000/test-payment**

This page provides three test buttons:
- Test Database Connection
- Test Manual Payment Save
- Fetch All Payments

Use this to quickly identify the issue.

### 2. API Endpoints for Testing

#### Test Connection
```
GET http://localhost:3000/api/payment/test-connection
```
Tests if the payment_status table is accessible.

#### Manual Save
```
POST http://localhost:3000/api/payment/save
Content-Type: application/json

{
  "booking_id": 1,
  "amount": 500,
  "currency": "INR",
  "payment_status": "Paid",
  "transaction_reference": "test_order_123"
}
```
Manually saves a payment record for testing.

#### Fetch All Payments
```
GET http://localhost:3000/api/payment/getall
```
Retrieves all payment records.

## Step-by-Step Debugging

### Step 1: Verify Table Exists

Check in Supabase Dashboard:
1. Go to Table Editor
2. Look for `payment_status` table
3. Verify it's in the `doctor_booking_system` schema

### Step 2: Check Table Structure

Required columns:
```
id                      BIGSERIAL PRIMARY KEY
booking_id              BIGINT
amount                  NUMERIC
currency                VARCHAR
payment_status          VARCHAR
transaction_reference   VARCHAR
created_at              TIMESTAMP
```

### Step 3: Check RLS Policies

In Supabase Dashboard:
1. Go to Authentication > Policies
2. Select `payment_status` table
3. Ensure there's a policy allowing INSERT for `anon` role

Example policy:
```sql
CREATE POLICY "Allow anon insert" ON payment_status
FOR INSERT TO anon
WITH CHECK (true);
```

### Step 4: Test with Debug Page

1. Visit http://localhost:3000/test-payment
2. Click "Test Database Connection"
3. If successful, click "Test Manual Payment Save"
4. Check results for errors

### Step 5: Check Browser Console

When making a real booking:
1. Open DevTools (F12)
2. Go to Console tab
3. Complete a booking with payment
4. Look for logs starting with:
   - "Attempting to create payment record:"
   - "Payment payload:"
   - "Payment response:"

### Step 6: Check Server Logs

In your terminal, look for:
```
Received booking data: {...}
Attempting to create payment record: {...}
Payment payload: {...}
Payment response status: 201
Payment record created successfully
```

## Common Issues & Solutions

### Issue 1: Table Not Found (404)

**Error:** `relation "payment_status" does not exist`

**Solutions:**
1. Check table name spelling
2. Verify schema name
3. Ensure table exists in correct schema

**Fix:**
```sql
-- Check if table exists
SELECT * FROM information_schema.tables 
WHERE table_name = 'payment_status';

-- If not, create it
CREATE TABLE payment_status (
  id BIGSERIAL PRIMARY KEY,
  booking_id BIGINT REFERENCES bookings(id),
  amount NUMERIC,
  currency VARCHAR(10),
  payment_status VARCHAR(50),
  transaction_reference VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Issue 2: Permission Denied (403)

**Error:** `new row violates row-level security policy`

**Solution:**
Add RLS policy to allow inserts:

```sql
-- Disable RLS temporarily for testing
ALTER TABLE payment_status DISABLE ROW LEVEL SECURITY;

-- Or add proper policy
CREATE POLICY "Allow all operations" ON payment_status
FOR ALL TO anon, authenticated
USING (true)
WITH CHECK (true);
```

### Issue 3: Column Mismatch

**Error:** `column "xyz" does not exist`

**Solution:**
Check column names match exactly:

```sql
-- List all columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'payment_status';
```

### Issue 4: Data Type Mismatch

**Error:** `invalid input syntax for type numeric`

**Solution:**
Ensure data types are correct:
- `booking_id`: Must be integer
- `amount`: Must be numeric/decimal
- Use `parseInt()` and `parseFloat()` in code

### Issue 5: Foreign Key Constraint

**Error:** `violates foreign key constraint`

**Solution:**
Ensure booking_id exists in bookings table:

```sql
-- Check if booking exists
SELECT id FROM bookings WHERE id = 1;

-- If foreign key is too strict, modify it
ALTER TABLE payment_status 
DROP CONSTRAINT IF EXISTS payment_status_booking_id_fkey;

ALTER TABLE payment_status
ADD CONSTRAINT payment_status_booking_id_fkey
FOREIGN KEY (booking_id) REFERENCES bookings(id)
ON DELETE CASCADE;
```

## Manual Testing Script

Run this in browser console after a successful booking:

```javascript
// Get the booking ID from the success page
const bookingId = 1; // Replace with actual booking ID

// Manually save payment
fetch('/api/payment/save', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    booking_id: bookingId,
    amount: 500,
    currency: 'INR',
    payment_status: 'Paid',
    transaction_reference: 'manual_test_' + Date.now()
  })
})
.then(res => res.json())
.then(data => console.log('Save result:', data))
.catch(err => console.error('Save error:', err));

// Verify it was saved
fetch('/api/payment/getall')
.then(res => res.json())
.then(data => console.log('All payments:', data))
.catch(err => console.error('Fetch error:', err));
```

## Verification Checklist

- [ ] Table `payment_status` exists
- [ ] Table is in `doctor_booking_system` schema
- [ ] All required columns exist
- [ ] Column data types are correct
- [ ] RLS policies allow INSERT
- [ ] Foreign key to bookings table exists
- [ ] Test connection endpoint returns success
- [ ] Manual save endpoint works
- [ ] Browser console shows payment logs
- [ ] Server logs show payment creation

## Still Not Working?

### Check Supabase Logs

1. Go to Supabase Dashboard
2. Navigate to Logs
3. Filter by "postgres"
4. Look for INSERT errors

### Direct Database Test

Test directly in Supabase SQL Editor:

```sql
-- Test insert
INSERT INTO payment_status (
  booking_id, 
  amount, 
  currency, 
  payment_status, 
  transaction_reference,
  created_at
) VALUES (
  1, 
  500, 
  'INR', 
  'Paid', 
  'test_123',
  NOW()
);

-- Check if it worked
SELECT * FROM payment_status ORDER BY created_at DESC LIMIT 1;
```

### Alternative: Use Different Table Name

If `payment_status` doesn't work, try `payments`:

1. Create new table named `payments`
2. Update all API files to use `payments` instead of `payment_status`
3. Test again

## Contact Information

If none of these solutions work, provide:
1. Screenshot of test-payment page results
2. Browser console logs
3. Server terminal logs
4. Supabase table structure
5. RLS policies screenshot

## Files to Check

- `/app/api/booking/create/route.ts` - Line ~150 (payment save logic)
- `/app/api/payment/save/route.ts` - Manual save endpoint
- `/app/api/payment/test-connection/route.ts` - Connection test
- `/app/test-payment/page.tsx` - Debug UI

## Quick Fix Commands

```bash
# Restart dev server
npm run dev

# Check for TypeScript errors
npm run build

# Clear Next.js cache
rm -rf .next
npm run dev
```
