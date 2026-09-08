# Prescription API Documentation

## Overview
This API manages prescriptions in the doctor booking system. It provides endpoints for creating, reading, updating, and deleting prescriptions.

## Database Schema
The `prescriptions` table has the following columns:
- `id` (bigint, primary key)
- `booking_id` (bigint, foreign key to bookings)
- `doctor_id` (bigint, foreign key to doctors)
- `customer_id` (bigint, foreign key to customers)
- `prescription_file` (varchar, stores prescription content)
- `notes` (text, additional instructions)
- `created_at` (timestamp)

## API Endpoints

### 1. Get All Prescriptions
**Endpoint:** `GET /api/prescription/getall`

**Query Parameters:**
- `doctor_id` (optional): Filter by doctor ID
- `customer_id` (optional): Filter by customer ID
- `booking_id` (optional): Filter by booking ID

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "booking_id": 5,
      "doctor_id": 1,
      "customer_id": 3,
      "prescription_file": "1. Amoxicillin 500mg - 1 tab, Twice daily, for 7 days",
      "notes": "Take with food",
      "created_at": "2026-03-06T10:30:00Z",
      "bookings": {
        "booking_reference": "BK-12345",
        "customers": {
          "name": "John Doe"
        },
        "doctors": {
          "doctor_name": "Dr. Smith"
        }
      }
    }
  ]
}
```

### 2. Get Single Prescription
**Endpoint:** `GET /api/prescription/[id]`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "booking_id": 5,
    "doctor_id": 1,
    "customer_id": 3,
    "prescription_file": "1. Amoxicillin 500mg - 1 tab, Twice daily, for 7 days",
    "notes": "Take with food",
    "created_at": "2026-03-06T10:30:00Z",
    "bookings": {
      "booking_reference": "BK-12345",
      "customers": {
        "name": "John Doe"
      }
    }
  }
}
```

### 3. Create or Update Prescription
**Endpoint:** `POST /api/prescription/addorupdate`

**Request Body:**
```json
{
  "id": 1,  // Optional: include for update, omit for create
  "booking_id": 5,
  "doctor_id": 1,
  "customer_id": 3,
  "prescription_file": "1. Amoxicillin 500mg - 1 tab, Twice daily, for 7 days\n\nAdditional Instructions:\nTake with food",
  "notes": "Take with food"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Prescription created successfully",
  "data": {
    "id": 1,
    "booking_id": 5,
    "doctor_id": 1,
    "customer_id": 3,
    "prescription_file": "1. Amoxicillin 500mg - 1 tab, Twice daily, for 7 days",
    "notes": "Take with food",
    "created_at": "2026-03-06T10:30:00Z"
  }
}
```

### 4. Delete Prescription
**Endpoint:** `DELETE /api/prescription/[id]`

**Response:**
```json
{
  "success": true,
  "message": "Prescription deleted successfully"
}
```

## Frontend Integration

### PrescriptionForm Component
The form component (`/components/doctor/prescription-form.tsx`) handles:
- Fetching bookings and customers dynamically
- Building prescription content from medicine items
- Submitting prescriptions to the API
- Success/error handling

### Prescriptions Page
The page (`/app/doctor/prescriptions/page.tsx`) displays:
- Prescription form for creating new prescriptions
- List of recent prescriptions
- Download and delete actions for each prescription

## Usage Example

```typescript
// Create a prescription
const response = await fetch('/api/prescription/addorupdate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    booking_id: 5,
    doctor_id: 1,
    customer_id: 3,
    prescription_file: "Medicine details...",
    notes: "Additional instructions"
  })
});

// Fetch all prescriptions for a doctor
const prescriptions = await fetch('/api/prescription/getall?doctor_id=1');

// Delete a prescription
await fetch('/api/prescription/123', { method: 'DELETE' });
```

## Notes
- The `doctor_id` is currently hardcoded to `1` in the frontend. This should be replaced with actual authentication/session data.
- Prescription files are stored as text content. For PDF generation, additional processing would be needed.
- All endpoints use Supabase REST API with the `doctor_booking_system` schema.
