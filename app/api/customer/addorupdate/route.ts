import { NextRequest, NextResponse } from 'next/server';
import { findExistingCustomerForAdminCreate } from '@/lib/customer-match';
import { findDuplicatePatientByPriority } from '@/lib/patient-lookup';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, mobile, email, age, gender, address, prefix, case_about, patient_flow } = body;

    console.log('Received customer data:', { id, name, mobile, email, age, gender, address, prefix, case_about });

    // Validate required fields (only name and mobile are truly required)
    if (!name || !mobile) {
      return NextResponse.json(
        { error: 'Missing required fields: name, mobile' },
        { status: 400 }
      );
    }

    const currentDateTime = new Date().toISOString();
    console.log('Current DateTime:', currentDateTime);

    // Use fetch API directly to bypass schema issues
    const apiUrl = `${supabaseUrl}/rest/v1/customers`;
    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system'
    };

    if (id) {
      // Update existing customer
      const response = await fetch(`${apiUrl}?id=eq.${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          name,
          mobile,
          email: email || null,
          age: age || null,
          gender: gender || null,
          address: address || null,
          prefix: prefix || null,
          case_about: case_about || null,
          updated_at: currentDateTime,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Supabase update error:', error);
        return NextResponse.json(
          { error: 'Failed to update customer', details: error.message },
          { status: 500 }
        );
      }

      const data = await response.json();
      return NextResponse.json({
        success: true,
        message: 'Customer updated successfully',
        data: data[0],
      });
    } else {
      const emailNorm = email && String(email).trim() ? String(email).trim() : null;

      if (patient_flow === 'new') {
        const duplicate = await findDuplicatePatientByPriority({
          supabaseUrl: supabaseUrl!,
          supabaseKey: supabaseAnonKey!,
          profile: 'doctor_booking_system',
          phone: mobile,
          email: emailNorm,
        });

        if (duplicate) {
          return NextResponse.json(
            {
              error: 'We found an existing patient record associated with this phone/email.',
              duplicate_patient: duplicate.patient,
              match_type: duplicate.matchType,
            },
            { status: 409 },
          );
        }
      }

  const duplicate = await findExistingCustomerForAdminCreate({
  supabaseUrl: supabaseUrl!,
  supabaseAnonKey: supabaseAnonKey!,
  profile: 'doctor_booking_system',
  name,
  mobile,
  phone: mobile, 
  email: emailNorm,
});

      if (duplicate) {
        return NextResponse.json({
          success: true,
          message: 'Patient already exists (matched by name and phone)',
          data: duplicate,
          merged: true,
        });
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name,
          mobile,
          email: emailNorm,
          age: age || null,
          gender: gender || null,
          address: address || null,
          prefix: prefix || null,
          case_about: case_about || null,
          created_at: currentDateTime,
          updated_at: currentDateTime,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Supabase insert error:', error);
        return NextResponse.json(
          { 
            error: 'Failed to create customer', 
            details: error.message || error.msg,
            hint: error.hint,
            code: error.code 
          },
          { status: 500 }
        );
      }

      const data = await response.json();
      return NextResponse.json({
        success: true,
        message: 'Customer created successfully',
        data: data[0],
      });
    }
  } catch (error: unknown) {
    console.error('API error:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: 'Internal server error', details: message },
      { status: 500 }
    );
  }
}
