# 🧪 Test Cancelled Booking Slots Fix

## ✅ Quick Test Guide

Test that cancelled bookings free up time slots for the same doctor.

---

## 🎯 Test Scenario

**Doctor:** Dr. Zafar (ID from your screenshot)  
**Date:** May 1, 2026  
**Time:** 5:30 PM  

---

## 📋 Test Steps

### Step 1: Check Current Slots

**API Call:**
```bash
curl "http://localhost:3000/api/booking/available-slots?doctor_id={doctor_id}&date=2026-05-01"
```

**Or in Browser:**
```
http://localhost:3000/api/booking/available-slots?doctor_id={doctor_id}&date=2026-05-01
```

**Expected:** You'll see all time slots with their availability status.

---

### Step 2: Find Your Booking

**Check Database:**
```sql
SELECT 
  id,
  booking_reference,
  appointment_time,
  booking_status
FROM bookings
WHERE booking_reference = '#BK000096';
```

**Expected Result:**
```
id: 96
booking_reference: #BK000096
appointment_time: 17:30:00
booking_status: Confirmed (or current status)
```

---

### Step 3: Cancel the Booking

**Option A: Via Admin Panel**
1. Go to admin bookings page
2. Find booking #BK000096
3. Click "Cancel" button

**Option B: Via Database**
```sql
UPDATE bookings 
SET booking_status = 'Cancelled',
    updated_at = NOW()
WHERE booking_reference = '#BK000096';
```

---

### Step 4: Check Slots Again

**API Call (Same as Step 1):**
```bash
curl "http://localhost:3000/api/booking/available-slots?doctor_id={doctor_id}&date=2026-05-01"
```

**Expected Result:**
The 5:30 PM slot should now show:
```json
{
  "start_time": "17:30:00",
  "end_time": "18:00:00",
  "available": true  ← Should be TRUE now!
}
```

---

## 🔍 Detailed Test with V2 API

### Use Enhanced API for Debugging

**API Call:**
```bash
curl "http://localhost:3000/api/booking/available-slots-v2?doctor_id={doctor_id}&date=2026-05-01"
```

**Response Shows:**
```json
{
  "success": true,
  "data": [...slots...],
  "debug": {
    "active_bookings_count": 0,  ← Should be 0 after cancellation
    "active_booking_statuses": [],  ← Should be empty
    "available_slots": 16,  ← Should increase
    "occupied_slots": 0  ← Should be 0
  }
}
```

---

## ✅ Success Criteria

### Before Cancellation
- ✅ 5:30 PM slot shows `"available": false`
- ✅ Booking status is "Confirmed"

### After Cancellation
- ✅ 5:30 PM slot shows `"available": true`
- ✅ Booking status is "Cancelled"
- ✅ Slot can be booked again by same or different patient

---

## 🐛 If Test Fails

### Issue: Slot still unavailable after cancellation

**Debug Step 1: Verify Cancellation**
```sql
SELECT booking_status FROM bookings WHERE booking_reference = '#BK000096';
```
Should return: `Cancelled`

**Debug Step 2: Check API Response**
```bash
curl "http://localhost:3000/api/booking/available-slots-v2?doctor_id={doctor_id}&date=2026-05-01"
```
Look at `debug.active_booking_statuses` - should NOT include "Cancelled"

**Debug Step 3: Check Console Logs**
Look for:
```
Existing bookings (excluding cancelled): [...]
```

**Debug Step 4: Verify Fix Applied**
Check `app/api/booking/available-slots/route.ts` line ~65:
```typescript
&booking_status=not.eq.Cancelled
```
Should be present in the bookings URL.

---

## 📊 Comparison

### Original API (Fixed)
```
GET /api/booking/available-slots?doctor_id=1&date=2026-05-01
```
- ✅ Excludes cancelled bookings
- ✅ Simple response
- ✅ Production ready

### V2 API (Enhanced)
```
GET /api/booking/available-slots-v2?doctor_id=1&date=2026-05-01
```
- ✅ Excludes cancelled, no-show, failed bookings
- ✅ Detailed debug information
- ✅ Optional include_cancelled parameter
- ✅ Better for testing

---

## 🎯 Quick Commands

### Check Booking Status
```sql
SELECT booking_reference, booking_status, appointment_time 
FROM bookings 
WHERE booking_reference = '#BK000096';
```

### Cancel Booking
```sql
UPDATE bookings 
SET booking_status = 'Cancelled' 
WHERE booking_reference = '#BK000096';
```

### Check Available Slots
```bash
# Original API
curl "http://localhost:3000/api/booking/available-slots?doctor_id=1&date=2026-05-01"

# V2 API (with debug info)
curl "http://localhost:3000/api/booking/available-slots-v2?doctor_id=1&date=2026-05-01"
```

---

## ✅ Expected Behavior

| Action | Slot Status | Can Book? |
|--------|-------------|-----------|
| Booking Confirmed | Unavailable | ❌ No |
| Booking Cancelled | **Available** | ✅ **Yes** |
| Booking Rescheduled | Unavailable (old time available) | ✅ Yes (old slot) |
| Booking No-show | Available | ✅ Yes |
| Booking Failed | Available | ✅ Yes |

---

## 🎉 Summary

The fix ensures that:
1. ✅ Cancelled bookings don't block time slots
2. ✅ Slots become available immediately after cancellation
3. ✅ Same doctor's slot can be rebooked
4. ✅ No breaking changes to existing functionality

**Test it now and verify the 5:30 PM slot becomes available after cancellation!**
