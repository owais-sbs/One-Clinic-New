import { NextResponse } from 'next/server';
import { findExistingCustomerForBooking } from '@/lib/customer-match';
import { findDuplicatePatientByPriority } from '@/lib/patient-lookup';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      first_name,
      last_name,
      email,
      phone,
      customer_id: selected_customer_id,
      patient_flow,
      age,
      gender,
      address,
      consultation_reason,
    } = body;

    if (!first_name || !last_name || !phone) {
      return NextResponse.json(
        { success: false, error: 'Please fill in all required fields' },
        { status: 400 }
      );
    }

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      return NextResponse.json(
        { success: false, error: 'Supabase configuration missing' },
        { status: 500 }
      );
    }

    const emailTrim = typeof email === 'string' && email.trim() ? email.trim() : '';
    const fullName = `${first_name} ${last_name}`.trim();
    const currentDateTime = new Date().toISOString();
    const key = supabaseServiceKey as string;

    // Block duplicate free-consultation request by mobile number.
    const phoneCheckUrl = `${supabaseUrl}/rest/v1/free_appointments?phone=eq.${encodeURIComponent(phone)}&select=id`;
    const phoneCheckResponse = await fetch(phoneCheckUrl, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Accept-Profile': 'public',
      },
    });

    if (phoneCheckResponse.ok) {
      const existingPhones = await phoneCheckResponse.json();
      if (Array.isArray(existingPhones) && existingPhones.length > 0) {
        return NextResponse.json(
          { success: false, error: 'A free consultation has already been requested with this mobile number.' },
          { status: 400 }
        );
      }
    }

    const headersWrite = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system',
    };

    let customerId: number | null = null;

    if (selected_customer_id) {
      customerId = Number(selected_customer_id);
    } else {
      if (patient_flow === 'new') {
        const duplicate = await findDuplicatePatientByPriority({
          supabaseUrl,
          supabaseKey: key,
          profile: 'doctor_booking_system',
          phone,
          email: emailTrim || null,
        });

        if (duplicate) {
          return NextResponse.json(
            {
              success: false,
              error: 'We found an existing patient record associated with this phone/email.',
              duplicate_patient: duplicate.patient,
              match_type: duplicate.matchType,
            },
            { status: 409 },
          );
        }
      }

      const existingCustomer = await findExistingCustomerForBooking({
        supabaseUrl,
        supabaseAnonKey: key,
        profile: 'doctor_booking_system',
        fullName,
        phone,
        email: emailTrim || null,
      });

      if (existingCustomer) {
        customerId = existingCustomer.id;
        if (emailTrim && !(existingCustomer.email || '').trim()) {
          await fetch(`${supabaseUrl}/rest/v1/customers?id=eq.${customerId}`, {
            method: 'PATCH',
            headers: headersWrite,
            body: JSON.stringify({
              email: emailTrim,
              updated_at: currentDateTime,
            }),
          });
        }
      } else {
        const customerUrl = `${supabaseUrl}/rest/v1/customers`;
        const customerResponse = await fetch(customerUrl, {
          method: 'POST',
          headers: headersWrite,
          body: JSON.stringify({
            name: fullName,
            mobile: phone,
            email: emailTrim || null,
            age: age ?? null,
            gender: gender ?? null,
            address: address ?? null,
            status: true,
            created_at: currentDateTime,
            updated_at: currentDateTime,
          }),
        });

        if (!customerResponse.ok) {
          const errorText = await customerResponse.text();
          console.error('Failed to create customer:', errorText);
        } else {
          const customerData = await customerResponse.json();
          customerId = customerData[0]?.id ?? null;
        }
      }
    }

    const freeAppointmentUrl = `${supabaseUrl}/rest/v1/free_appointments`;
    const freeAppointmentResponse = await fetch(freeAppointmentUrl, {
      method: 'POST',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        'Accept-Profile': 'public',
        'Content-Profile': 'public',
      },
      body: JSON.stringify({
        first_name,
        last_name,
        email: emailTrim || '',
        phone,
        age: age ?? null,
        gender: gender ?? null,
        address: address ?? null,
        consultation_reason: consultation_reason ?? null,
        status: 'pending',
      }),
    });

    if (!freeAppointmentResponse.ok) {
      const error = await freeAppointmentResponse.text();
      console.error('Failed to create free appointment:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to submit free consultation request' },
        { status: 500 }
      );
    }

    const freeAppointmentData = await freeAppointmentResponse.json();

    return NextResponse.json({
      success: true,
      data: freeAppointmentData[0],
      customer_id: customerId,
      message: 'Free consultation request submitted successfully',
    });
  } catch (error) {
    console.error('Error in free appointment API:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
