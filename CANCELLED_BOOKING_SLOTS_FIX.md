# 🔧 Cancelled Booking Slots - Fix Documentation

## ❌ Problem

When a doctor's appointment is cancelled, the time slot still shows as "unavailable" for booking. This is incorrect - cancelled slots should be available for new bookings.

## ✅ Solution Implemented

Two solutions have been provided:

---

## 🎯 Solution 1: Fixed Original API (Recommended)

### File: `app/api/booking/available-slots/route.ts`

### What Was Fixed

**Before (Bug):**
```typescript
// Fetched ALL bookings including cancelled ones
const bookingsUrl = `${supabaseUrl}/rest/v1/bookings?doctor_id=eq.${doctor_id}&appointment_date=eq.${date}&select=appointment_time,appointment_end_time`;
```

**After (Fixed):**
```typescript
// Only fetch ACTIVE bookings (excludes cancelled)
const bookingsUrl = `${supabaseUrl}/rest/v1/bookings?doctor_id=eq.${doctor_id}&appointment_date=eq.${date}&booking_status=not.eq.Cancelled&select=appointment_time,appointment_end_time,booking_status`;
```

### How It Works

1. When fetching bookings, adds filter: `booking_status=not.eq.Cancelled`
2. This excludes all cancelled bookings from the query
3. Only active bookings (Confirmed, Rescheduled, etc.) are counted as "occupied"
4. Cancelled slots are now available for new bookings

### Usage

**Endpoint:**
```
GET /api/booking/available-slots?doctor_id={id}&date={YYYY-MM-DD}
```

**Example:**
```
GET /api/booking/available-slots?doctor_id=1&date=2026-05-01
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "start_time": "09:00:00",
      "end_time": "09:30:00",
      "available": true
    },
    {
      "start_time": "09:30:00",
      "end_time": "10:00:00",
      "available": false
    }
  ]
}
```

---

## 🚀 Solution 2: Enhanced API v2 (Alternative)

### File: `app/api/booking/available-slots-v2/route.ts`

### Features

1. **Better Status Handling**
   - Only counts these as "occupied": Confirmed, Rescheduled, Completed
   - Treats these as "available": Cancelled, No-show, Failed

2. **Optional Include Cancelled**
   - Query parameter: `include_cancelled=true`
   - Allows testing with cancelled bookings included

3. **Enhanced Debugging**
   - Shows booking statuses in response
   - Shows active vs cancelled booking counts
   - Better logging

### Usage

**Endpoint:**
```
GET /api/booking/available-slots-v2?doctor_id={id}&date={YYYY-MM-DD}
```

**Example 1: Normal (Exclude Cancelled)**
```
GET /api/booking/available-slots-v2?doctor_id=1&date=2026-05-01
```

**Example 2: Include Cancelled (Testing)**
```
GET /api/booking/available-slots-v2?doctor_id=1&date=2026-05-01&include_cancelled=true
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "start_time": "09:00:00",
      "end_time": "09:30:00",
      "available": true
    }
  ],
  "debug": {
    "doctor_id": "1",
    "date": "2026-05-01",
    "include_cancelled": false,
    "active_bookings_count": 2,
    "active_booking_statuses": ["Confirmed", "Rescheduled"],
    "total_slots": 16,
    "available_slots": 14,
    "occupied_slots": 2
  }
}
```

---

## 📊 Booking Status Logic

### Statuses That OCCUPY Slots (Not Available)
- ✅ **Confirmed** - Active booking
- ✅ **Rescheduled** - Active booking (new time)
- ✅ **Completed** - Past appointment (historical)

### Statuses That DON'T OCCUPY Slots (Available)
- ❌ **Cancelled** - Slot is free
- ❌ **No-show** - Patient didn't show up, slot can be reused
- ❌ **Failed** - Booking failed, slot is free

---

## 🧪 Testing

### Test Scenario

1. **Create a booking** for Doctor ID 1 at 5:30 PM on May 1, 2026
2. **Check available slots** - 5:30 PM should show as unavailable
3. **Cancel the booking** - Change status to "Cancelled"
4. **Check available slots again** - 5:30 PM should now show as available ✅

### Test Commands

**Step 1: Check slots before cancellation**
```bash
curl "http://localhost:3000/api/booking/available-slots?doctor_id=1&date=2026-05-01"
```

**Step 2: Cancel booking (via admin panel or API)**
```sql
UPDATE bookings 
SET booking_status = 'Cancelled' 
WHERE id = {booking_id};
```

**Step 3: Check slots after cancellation**
```bash
curl "http://localhost:3000/api/booking/available-slots?doctor_id=1&date=2026-05-01"
```

**Expected Result:** The cancelled slot should now show `"available": true`

---

## 🔍 Verification Queries

### Check Booking Status
```sql
SELECT 
  id,
  booking_reference,
  doctor_id,
  appointment_date,
  appointment_time,
  appointment_end_time,
  booking_status
FROM bookings
WHERE doctor_id = 1 
  AND appointment_date = '2026-05-01'
ORDER BY appointment_time;
```

### Check Active Bookings Only
```sql
SELECT 
  id,
  booking_reference,
  appointment_time,
  booking_status
FROM bookings
WHERE doctor_id = 1 
  AND appointment_date = '2026-05-01'
  AND booking_status NOT IN ('Cancelled', 'No-show', 'Failed')
ORDER BY appointment_time;
```

### Count Bookings by Status
```sql
SELECT 
  booking_status,
  COUNT(*) as count
FROM bookings
WHERE doctor_id = 1 
  AND appointment_date = '2026-05-01'
GROUP BY booking_status;
```

---

## 📝 Implementation Details

### Original API Fix

**Location:** `app/api/booking/available-slots/route.ts`

**Change:** Line ~65
```typescript
// Added filter to exclude cancelled bookings
&booking_status=not.eq.Cancelled
```

### V2 API Enhancement

**Location:** `app/api/booking/available-slots-v2/route.ts`

**Change:** Line ~75
```typescript
// Only include active booking statuses
&booking_status=in.(Confirmed,Rescheduled,Completed)
```

---

## 🎯 Which Solution to Use?

### Use Solution 1 (Original API Fix) If:
- ✅ You want minimal changes
- ✅ You want to keep existing API behavior
- ✅ You just need cancelled bookings excluded

### Use Solution 2 (V2 API) If:
- ✅ You want better status handling
- ✅ You need debugging information
- ✅ You want more control over filtering
- ✅ You want to test with/without cancelled bookings

**Recommendation:** Use Solution 1 (already applied) for production. Use Solution 2 for testing and debugging.

---

## 🔧 Frontend Integration

### Update Your Frontend Code

**Before:**
```typescript
// Old endpoint
const response = await fetch(
  `/api/booking/available-slots?doctor_id=${doctorId}&date=${date}`
);
```

**After (No Change Needed):**
```typescript
// Same endpoint, now works correctly
const response = await fetch(
  `/api/booking/available-slots?doctor_id=${doctorId}&date=${date}`
);
```

**Alternative (Use V2):**
```typescript
// Use enhanced V2 API
const response = await fetch(
  `/api/booking/available-slots-v2?doctor_id=${doctorId}&date=${date}`
);
```

---

## ✅ Summary

### Problem
- Cancelled bookings were blocking time slots
- Slots remained unavailable even after cancellation

### Solution
- **Solution 1:** Fixed original API to exclude cancelled bookings
- **Solution 2:** Created enhanced V2 API with better status handling

### Result
- ✅ Cancelled slots are now available for new bookings
- ✅ No breaking changes to existing code
- ✅ Better handling of booking statuses
- ✅ Enhanced debugging capabilities (V2)

### Files Modified/Created
1. **Modified:** `app/api/booking/available-slots/route.ts` (Fixed)
2. **Created:** `app/api/booking/available-slots-v2/route.ts` (Enhanced)
3. **Created:** `CANCELLED_BOOKING_SLOTS_FIX.md` (This file)

---

## 🆘 Troubleshooting

### Issue: Slot still showing as unavailable after cancellation

**Check 1:** Verify booking is actually cancelled
```sql
SELECT booking_status FROM bookings WHERE id = {booking_id};
```

**Check 2:** Clear any caching
- Refresh the page
- Clear browser cache
- Check if API response is cached

**Check 3:** Verify the fix is applied
```bash
# Check if the API excludes cancelled bookings
curl "http://localhost:3000/api/booking/available-slots?doctor_id=1&date=2026-05-01"
```

**Check 4:** Use V2 API for debugging
```bash
# V2 API shows booking statuses in response
curl "http://localhost:3000/api/booking/available-slots-v2?doctor_id=1&date=2026-05-01"
```

---

**Fix Applied:** ✅ Complete  
**Status:** Production Ready  
**Breaking Changes:** None
