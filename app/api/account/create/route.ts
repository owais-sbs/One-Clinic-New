import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const headers = {
  'apikey': supabaseAnonKey,
  'Authorization': `Bearer ${supabaseAnonKey}`,
  'Content-Type': 'application/json',
  'Prefer': 'return=representation',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system'
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, role_name, doctor_id } = body;

    console.log('Creating account:', { email, role_name, doctor_id });

    // Validate required fields
    if (!email || !password || !role_name) {
      return NextResponse.json(
        { success: false, error: 'Email, password, and role_name are required' },
        { status: 400 }
      );
    }

    // Validate role_name
    if (!['admin', 'doctor'].includes(role_name)) {
      return NextResponse.json(
        { success: false, error: 'Invalid role_name. Must be "admin" or "doctor"' },
        { status: 400 }
      );
    }

    const currentDateTime = new Date().toISOString();

    // Step 1: Check if email already exists
    const checkEmailResponse = await fetch(
      `${supabaseUrl}/rest/v1/accounts?email=eq.${encodeURIComponent(email)}`,
      {
        method: 'GET',
        headers,
      }
    );

    if (checkEmailResponse.ok) {
      const existingAccounts = await checkEmailResponse.json();
      if (existingAccounts.length > 0) {
        return NextResponse.json(
          { success: false, error: 'Email already exists' },
          { status: 409 }
        );
      }
    }

    // Step 2: Hash password
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    // Step 3: Create account
    const accountPayload = {
      email,
      password_hash,
      status: true,
      created_at: currentDateTime,
      updated_at: currentDateTime,
    };
    
    console.log('Attempting to create account with payload:', { email, status: true });
    
    const accountResponse = await fetch(`${supabaseUrl}/rest/v1/accounts`, {
      method: 'POST',
      headers,
      body: JSON.stringify(accountPayload),
    });

    if (!accountResponse.ok) {
      const errorText = await accountResponse.text();
      let error;
      try {
        error = JSON.parse(errorText);
      } catch {
        error = { message: errorText };
      }
      console.error('Account creation error:', {
        status: accountResponse.status,
        statusText: accountResponse.statusText,
        error,
        headers: Object.fromEntries(accountResponse.headers.entries())
      });
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to create account', 
          details: error,
          hint: 'Make sure RLS policies are enabled on accounts table. Run: database/migrations/enable_rls_policies.sql'
        },
        { status: 500 }
      );
    }

    const accountData = await accountResponse.json();
    const account_id = accountData[0]?.id;

    if (!account_id) {
      return NextResponse.json(
        { success: false, error: 'Failed to get account ID' },
        { status: 500 }
      );
    }

    console.log('Account created with ID:', account_id);

    // Step 4: Get role_id from roles table
    const roleResponse = await fetch(
      `${supabaseUrl}/rest/v1/roles?role_name=eq.${role_name}`,
      {
        method: 'GET',
        headers,
      }
    );

    if (!roleResponse.ok) {
      // Rollback: Delete account
      await fetch(`${supabaseUrl}/rest/v1/accounts?id=eq.${account_id}`, {
        method: 'DELETE',
        headers,
      });
      return NextResponse.json(
        { success: false, error: 'Failed to fetch role' },
        { status: 500 }
      );
    }

    const roles = await roleResponse.json();
    if (roles.length === 0) {
      // Rollback: Delete account
      await fetch(`${supabaseUrl}/rest/v1/accounts?id=eq.${account_id}`, {
        method: 'DELETE',
        headers,
      });
      return NextResponse.json(
        { success: false, error: `Role "${role_name}" not found` },
        { status: 404 }
      );
    }

    const role_id = roles[0].id;
    console.log('Role ID:', role_id);

    // Step 5: Create account_role mapping
    const accountRoleResponse = await fetch(`${supabaseUrl}/rest/v1/account_roles`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        account_id,
        role_id,
        created_at: currentDateTime,
      }),
    });

    if (!accountRoleResponse.ok) {
      const error = await accountRoleResponse.json();
      console.error('Account role mapping error:', error);
      // Rollback: Delete account
      await fetch(`${supabaseUrl}/rest/v1/accounts?id=eq.${account_id}`, {
        method: 'DELETE',
        headers,
      });
      return NextResponse.json(
        { success: false, error: 'Failed to create account role mapping', details: error },
        { status: 500 }
      );
    }

    const accountRoleData = await accountRoleResponse.json();
    console.log('Account role mapping created:', accountRoleData);

    // Step 6: If doctor role and doctor_id provided, link account to doctor
    if (role_name === 'doctor' && doctor_id) {
      const doctorUpdateResponse = await fetch(
        `${supabaseUrl}/rest/v1/doctors?id=eq.${doctor_id}`,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            account_id,
            updated_at: currentDateTime,
          }),
        }
      );

      if (!doctorUpdateResponse.ok) {
        const error = await doctorUpdateResponse.json();
        console.error('Doctor account linking error:', error);
        // Don't rollback - account is created, just log the error
        console.warn('Account created but failed to link to doctor');
      } else {
        console.log('Account linked to doctor ID:', doctor_id);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Account created successfully',
      data: {
        account_id,
        email,
        role_name,
        doctor_id: role_name === 'doctor' ? doctor_id : null,
      },
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
