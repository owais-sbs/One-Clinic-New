# Payment Table Debug Guide

## Issue: Payment details not saving in payment_status table

## Debugging Steps

### Step 1: Test Database Connection

Visit this URL to test if the payment_status table is accessible:
```
http://localhost:3000/api/payment/test-connection
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Successfully connected to payment_status table",
  "recordCount": 0,
  "sampleData": []
}
```

**If you get an error:**
- Check if the table name is correct (should be `payment_status`)
- Verify the table exists in your Supabase database
- Check if the schema is `doctor_booking_system`

### Step 2: Check Table Structure

Make sure your `payment_status` table has these columns:

```sql
CREATE TABLE payment_status (
  id BIGSERIAL PRIMARY KEY,
  booking_id BIGINT REFERENCES bookings(id),
  amount NUMERIC,
  currency VARCHAR(10),
  payment_status VARCHAR(50),
  transaction_reference VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE
);
```

### Step 3: Test Manual Payment Save

Use this API to manually test saving a payment record:

```bash
curl -X POST http://localhost:3000/api/payment/save \
  -H "Content-Type: application/json" \
  -d '{
    "booking_id": 1,
    "amount": 500,
    "currency": "INR",
    "payment_status": "Paid",
    "transaction_reference": "order_test123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Payment record saved successfully",
  "data": [...]
}
```

### Step 4: Check Browser Console Logs

When making a booking with payment:

1. Open browser DevTools (F12)
2. Go to Console tab
3. Complete a booking with payment
4. Look for these logs:
   - "Attempting to create payment record:"
   - "Payment payload:"
   - "Payment response status:"
   - "Payment response:"

### Step 5: Check Server Logs

In your terminal where `npm run dev` is running, look for:
- "Received booking data:"
- "Attempting to create payment record:"
- "Payment record created successfully" OR error messages

## Common Issues and Solutions

### Issue 1: Table Name Mismatch

**Symptom:** 404 or "relation does not exist" error

**Solution:** 
Check if your table is named differently. Common variations:
- `payment_status`
- `payments`
- `payment`

Update the API to use the correct table name.

### Issue 2: Schema Mismatch

**Symptom:** Table not found even though it exists

**Solution:**
Verify the schema name in Supabase. Update the headers:
```typescript
'Accept-Profile': 'doctor_booking_system',
'Content-Profile': 'doctor_booking_system'
```

### Issue 3: Missing Columns

**Symptom:** Column validation errors

**Solution:**
Check if all required columns exist:
```sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'payment_status';
```

### Issue 4: Permission Issues

**Symptom:** 403 Forbidden or permission denied

**Solution:**
Check Supabase RLS (Row Level Security) policies:
1. Go to Supabase Dashboard
2. Navigate to Authentication > Policies
3. Check `payment_status` table policies
4. Ensure INSERT is allowed for anon role

### Issue 5: Data Type Mismatch

**Symptom:** Type conversion errors

**Solution:**
Ensure data types match:
- `booking_id`: INTEGER or BIGINT
- `amount`: NUMERIC or DECIMAL
- `currency`: VARCHAR or TEXT
- `payment_status`: VARCHAR or TEXT
- `transaction_reference`: VARCHAR or TEXT

## Manual Testing Script

Create a test booking and payment record:

```javascript
// 1. Create a test booking first
const bookingResponse = await fetch('/api/booking/create', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    first_name: 'Test',
    last_name: 'User',
    email: 'test@example.com',
    phone: '9999999999',
    doctor_id: 1,
    service_id: 1,
    appointment_date: '2026-03-20',
    appointment_time: '10:00',
    appointment_end_time: '11:00',
    razorpay_payment_id: 'pay_test123',
    razorpay_order_id: 'order_test123',
    amount: 500
  })
});

const bookingResult = await bookingResponse.json();
console.log('Booking result:', bookingResult);

// 2. Check if payment was saved
const paymentResponse = await fetch('/api/payment/getall');
const paymentResult = await paymentResponse.json();
console.log('Payments:', paymentResult);
```

## Verification Checklist

- [ ] Table `payment_status` exists in database
- [ ] Table has all required columns
- [ ] Schema name is correct (`doctor_booking_system`)
- [ ] RLS policies allow INSERT for anon role
- [ ] Test connection endpoint returns success
- [ ] Manual save endpoint works
- [ ] Browser console shows payment logs
- [ ] Server logs show payment creation attempt

## Quick Fix: Alternative Table Names

If your table has a different name, update these files:

### File: `/app/api/booking/create/route.ts`
```typescript
// Line ~150
const paymentUrl = `${supabaseUrl}/rest/v1/YOUR_TABLE_NAME`;
```

### File: `/app/api/payment/getall/route.ts`
```typescript
// Line ~15
let url = `${supabaseUrl}/rest/v1/YOUR_TABLE_NAME?select=...`;
```

### File: `/app/api/payment/[id]/route.ts`
```typescript
// Line ~20
const url = `${supabaseUrl}/rest/v1/YOUR_TABLE_NAME?id=eq.${id}...`;
```

## Contact Support

If none of these solutions work:

1. Export your table schema:
   ```sql
   \d+ payment_status
   ```

2. Check Supabase logs in dashboard

3. Verify API key permissions

4. Test with Supabase REST API directly:
   ```bash
   curl https://joetddlrcztttyezpvhi.supabase.co/rest/v1/payment_status \
     -H "apikey: YOUR_KEY" \
     -H "Authorization: Bearer YOUR_KEY"
   ```
