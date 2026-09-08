# Razorpay Payment Integration

## Overview
This document describes the Razorpay payment gateway integration for the appointment booking system.

## Features
- Secure online payment processing via Razorpay
- Payment verification using signature validation
- Automatic booking creation after successful payment
- Payment status tracking in the database
- Test mode support for development

## Configuration

### Environment Variables
Add the following to your `.env.local` file:

```env
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_OPjdifZA2oNom5
RAZORPAY_KEY_ID=rzp_test_OPjdifZA2oNom5
RAZORPAY_KEY_SECRET=Sey6tPH8q6JSq5qGIJUhEz5m
```

### Test Credentials
The integration is currently configured with test credentials:
- **Key ID**: `rzp_test_OPjdifZA2oNom5`
- **Key Secret**: `Sey6tPH8q6JSq5qGIJUhEz5m`

## API Endpoints

### 1. Create Payment Order
**Endpoint:** `POST /api/payment/create-order`

Creates a Razorpay order for payment processing.

**Request Body:**
```json
{
  "amount": 500,
  "currency": "INR",
  "receipt": "receipt_12345"
}
```

**Response:**
```json
{
  "success": true,
  "order": {
    "id": "order_xxxxx",
    "amount": 50000,
    "currency": "INR",
    "receipt": "receipt_12345"
  }
}
```

### 2. Verify Payment
**Endpoint:** `POST /api/payment/verify`

Verifies the payment signature after successful payment.

**Request Body:**
```json
{
  "razorpay_order_id": "order_xxxxx",
  "razorpay_payment_id": "pay_xxxxx",
  "razorpay_signature": "signature_xxxxx"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Payment verified successfully",
  "payment_id": "pay_xxxxx"
}
```

### 3. Get All Payments
**Endpoint:** `GET /api/payment/getall`

Retrieves all payment records with optional filters.

**Query Parameters:**
- `booking_id` (optional): Filter by booking ID
- `payment_status` (optional): Filter by payment status (Paid/Pending/Failed)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "booking_id": 5,
      "amount": 500,
      "currency": "INR",
      "payment_status": "Paid",
      "transaction_reference": "order_xxxxx",
      "created_at": "2026-03-06T10:30:00Z",
      "bookings": {
        "booking_reference": "BK-12345",
        "customers": {
          "name": "John Doe",
          "email": "john@example.com"
        },
        "doctors": {
          "doctor_name": "Dr. Smith"
        },
        "services": {
          "service_name": "Consultation"
        }
      }
    }
  ]
}
```

### 4. Get Single Payment
**Endpoint:** `GET /api/payment/[id]`

Retrieves a single payment record by ID.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "booking_id": 5,
    "amount": 500,
    "currency": "INR",
    "payment_status": "Paid",
    "transaction_reference": "order_xxxxx",
    "created_at": "2026-03-06T10:30:00Z",
    "bookings": {
      "booking_reference": "BK-12345",
      "appointment_date": "2026-03-15",
      "appointment_time": "10:00",
      "customers": {
        "name": "John Doe",
        "email": "john@example.com",
        "mobile": "9999999999"
      },
      "doctors": {
        "doctor_name": "Dr. Smith"
      },
      "services": {
        "service_name": "Consultation",
        "price": 500
      }
    }
  }
}
```

## Payment Flow

1. **User fills booking form** - Service, date, time, and personal details
2. **User clicks "Confirm Booking"** - Initiates payment process
3. **Create Razorpay Order** - Backend creates an order via `/api/payment/create-order`
4. **Open Razorpay Checkout** - Frontend opens Razorpay payment modal
5. **User completes payment** - User enters card/UPI/netbanking details
6. **Payment callback** - Razorpay returns payment details
7. **Verify payment** - Backend verifies signature via `/api/payment/verify`
8. **Create booking** - After verification, booking is created with payment info
9. **Show success** - User sees booking confirmation with reference number

## Frontend Integration

The appointment page (`/app/appointment/page.tsx`) includes:

```typescript
// Load Razorpay script
<Script
  src="https://checkout.razorpay.com/v1/checkout.js"
  onLoad={() => setRazorpayLoaded(true)}
/>

// Initialize Razorpay checkout
const options = {
  key: 'rzp_test_OPjdifZA2oNom5',
  amount: order.amount,
  currency: order.currency,
  name: 'OneClinic',
  description: 'Booking for service',
  order_id: order.id,
  handler: async function (response) {
    // Handle successful payment
  },
  prefill: {
    name: 'Customer Name',
    email: 'customer@example.com',
    contact: '9999999999'
  },
  theme: {
    color: '#3B82F6'
  }
};

const razorpay = new window.Razorpay(options);
razorpay.open();
```

## Test Cards

For testing in test mode, use these test cards:

### Successful Payment
- **Card Number**: 4111 1111 1111 1111
- **CVV**: Any 3 digits
- **Expiry**: Any future date

### Failed Payment
- **Card Number**: 4000 0000 0000 0002
- **CVV**: Any 3 digits
- **Expiry**: Any future date

### UPI Testing
- **UPI ID**: success@razorpay
- **UPI ID (failure)**: failure@razorpay

## Database Updates

After successful payment, the system creates records in two tables:

### 1. Bookings Table
- `payment_status`: "Paid"
- `notes`: Contains Razorpay payment ID and order ID

### 2. Payment_Status Table
- `booking_id`: Reference to the booking
- `amount`: Payment amount in INR
- `currency`: "INR"
- `payment_status`: "Paid"
- `transaction_reference`: Razorpay order ID
- `created_at`: Timestamp of payment

This ensures complete payment tracking and reconciliation.

## Security

1. **Signature Verification**: All payments are verified using HMAC SHA256 signature
2. **Server-side Validation**: Payment verification happens on the backend
3. **Secure Keys**: Secret key is never exposed to the frontend
4. **HTTPS Required**: Razorpay requires HTTPS in production

## Production Deployment

Before going live:

1. **Get Live Credentials**
   - Sign up at https://razorpay.com
   - Complete KYC verification
   - Get live API keys from dashboard

2. **Update Environment Variables**
   ```env
   NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxxxx
   RAZORPAY_KEY_ID=rzp_live_xxxxx
   RAZORPAY_KEY_SECRET=your_live_secret_here
   ```

3. **Enable HTTPS**
   - Razorpay requires HTTPS for live mode
   - Configure SSL certificate for your domain

4. **Test Thoroughly**
   - Test all payment scenarios
   - Verify webhook integration (if needed)
   - Check refund process

## Troubleshooting

### Payment Modal Not Opening
- Check if Razorpay script is loaded (`razorpayLoaded` state)
- Verify API key is correct
- Check browser console for errors

### Payment Verification Failed
- Ensure secret key matches the one used to create order
- Check signature calculation logic
- Verify order_id and payment_id are correct

### Booking Not Created After Payment
- Check payment verification API response
- Verify booking API is receiving payment details
- Check database connection and permissions

## Support

For Razorpay-specific issues:
- Documentation: https://razorpay.com/docs/
- Support: https://razorpay.com/support/

## Notes

- Amount is in smallest currency unit (paise for INR)
- INR 500.00 = 50000 paise
- Always verify payments on the backend
- Store payment IDs for reconciliation
