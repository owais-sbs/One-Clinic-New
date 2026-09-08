# Quick Fix - Payment Not Saving

## 🚨 Problem
Payment successful but not saving in database.

## ⚡ 3-Step Quick Fix

### Step 1: Create Table (30 seconds)
1. Open Supabase Dashboard → SQL Editor
2. Copy/paste from `payment_status_table.sql`
3. Click Run

### Step 2: Test (1 minute)
Visit: **http://localhost:3000/test-payment**
- Click all 3 buttons
- Check for errors

### Step 3: Verify (30 seconds)
Make a test booking and check:
- Browser console (F12)
- Server terminal
- Test page "Fetch All Payments"

## ✅ Success Indicators

You'll see:
- ✅ "Payment record created successfully" in console
- ✅ Payment appears in test page
- ✅ Record in Supabase payment_status table

## ❌ If Still Failing

Check these in order:

1. **Table exists?**
   ```sql
   SELECT * FROM payment_status LIMIT 1;
   ```

2. **RLS disabled?**
   ```sql
   ALTER TABLE payment_status DISABLE ROW LEVEL SECURITY;
   ```

3. **Correct schema?**
   - Should be in `doctor_booking_system` schema

4. **Logs show error?**
   - Check browser console
   - Check server terminal

## 🔧 Tools Available

- **Debug Page:** http://localhost:3000/test-payment
- **Test Connection:** GET /api/payment/test-connection
- **Manual Save:** POST /api/payment/save
- **Fetch Payments:** GET /api/payment/getall

## 📖 Full Documentation

- `PAYMENT_FIX_README.md` - Complete guide
- `PAYMENT_TROUBLESHOOTING.md` - Detailed troubleshooting
- `PAYMENT_DEBUG_GUIDE.md` - Debug instructions
- `payment_status_table.sql` - Table creation script

## 💡 Most Common Fix

Run this in Supabase SQL Editor:
```sql
ALTER TABLE payment_status DISABLE ROW LEVEL SECURITY;
```

Then test again!
