# Quick Razorpay Setup Guide

## What Was Implemented

✅ Razorpay payment gateway integration
✅ Payment order creation API
✅ Payment verification API
✅ Updated booking API to accept payment info
✅ Frontend integration with Razorpay checkout
✅ Automatic booking creation after successful payment

## Test Credentials

```
RAZORPAY_KEY_ID = "rzp_test_OPjdifZA2oNom5"
RAZORPAY_KEY_SECRET = "Sey6tPH8q6JSq5qGIJUhEz5m"
```

## How It Works

1. User fills the appointment booking form
2. Clicks "Confirm Booking" button
3. Razorpay payment modal opens
4. User completes payment (test cards available)
5. Payment is verified on backend
6. Booking is created with "Paid" status
7. User sees success page with booking reference

## Testing the Payment

### Test Card Details
- **Card Number**: 4111 1111 1111 1111
- **CVV**: 123
- **Expiry**: 12/25 (any future date)
- **Name**: Any name

### Test UPI
- **UPI ID**: success@razorpay (for successful payment)
- **UPI ID**: failure@razorpay (for failed payment)

## Files Created/Modified

### New API Files
- `/app/api/payment/create-order/route.ts` - Creates Razorpay order
- `/app/api/payment/verify/route.ts` - Verifies payment signature

### Modified Files
- `/app/api/booking/create/route.ts` - Updated to accept payment info
- `/app/appointment/page.tsx` - Integrated Razorpay checkout

### Documentation
- `PAYMENT_INTEGRATION.md` - Complete payment integration guide
- `.env.example` - Environment variable template

## Quick Start

1. **Install Dependencies** (Already done)
   ```bash
   npm install razorpay
   ```

2. **Environment Variables** (Already configured in code)
   The test credentials are hardcoded for easy testing

3. **Start Development Server**
   ```bash
   npm run dev
   ```

4. **Test the Flow**
   - Go to http://localhost:3000/appointment
   - Select a service
   - Choose date and time
   - Fill in your details
   - Click "Confirm Booking"
   - Complete payment with test card
   - See booking confirmation

## Payment Flow Diagram

```
User → Select Service → Choose Date/Time → Fill Form
  ↓
Click "Confirm Booking"
  ↓
Backend: Create Razorpay Order (/api/payment/create-order)
  ↓
Frontend: Open Razorpay Modal
  ↓
User: Complete Payment
  ↓
Razorpay: Return Payment Details
  ↓
Backend: Verify Payment (/api/payment/verify)
  ↓
Backend: Create Booking (/api/booking/create)
  ↓
Backend: Save Payment Record (payment_status table)
  ├─ booking_id
  ├─ amount
  ├─ currency (INR)
  ├─ payment_status (Paid)
  └─ transaction_reference (order_id)
  ↓
Frontend: Show Success Page
```

## Database Schema

### Bookings Table
```
- id (primary key)
- booking_reference
- customer_id
- doctor_id
- service_id
- appointment_date
- appointment_time
- appointment_end_time
- booking_status (Confirmed)
- payment_status (Paid/Pending)
- notes (contains payment IDs)
- created_at
- updated_at
```

### Payment_Status Table
```
- id (primary key)
- booking_id (foreign key → bookings.id)
- amount (decimal)
- currency (INR)
- payment_status (Paid)
- transaction_reference (Razorpay order_id)
- created_at
```

## Important Notes

- ✅ Payment is processed BEFORE booking creation
- ✅ Booking only created after successful payment verification
- ✅ Payment status stored in database as "Paid"
- ✅ Payment IDs stored in booking notes for reference
- ✅ Payment details saved in payment_status table
- ✅ Amount, currency, and transaction reference tracked
- ✅ Test mode - no real money charged

## Production Checklist

When ready for production:

1. Get live Razorpay credentials from https://razorpay.com
2. Update environment variables with live keys
3. Enable HTTPS on your domain
4. Test with small real transactions
5. Set up webhooks for payment notifications (optional)
6. Configure refund policies

## Support

If you encounter issues:
1. Check browser console for errors
2. Verify Razorpay script is loaded
3. Check API responses in Network tab
4. Review PAYMENT_INTEGRATION.md for detailed troubleshooting
