import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const headers = {
  'apikey': supabaseAnonKey,
  'Authorization': `Bearer ${supabaseAnonKey}`,
  'Content-Type': 'application/json',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system'
};

export async function GET(request: NextRequest) {
  try {
    // Step 1: Fetch all accounts
    const accountsResponse = await fetch(`${supabaseUrl}/rest/v1/accounts?select=*`, {
      method: 'GET',
      headers,
    });

    if (!accountsResponse.ok) {
      const error = await accountsResponse.json();
      console.error('Accounts fetch error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch accounts' },
        { status: 500 }
      );
    }

    const accounts = await accountsResponse.json();

    // Step 2: Fetch all account_roles mappings
    const accountRolesResponse = await fetch(
      `${supabaseUrl}/rest/v1/account_roles?select=*`,
      {
        method: 'GET',
        headers,
      }
    );

    if (!accountRolesResponse.ok) {
      return NextResponse.json(
        { success: false, error: 'Failed to fetch account roles' },
        { status: 500 }
      );
    }

    const accountRoles = await accountRolesResponse.json();

    // Step 3: Fetch all roles
    const rolesResponse = await fetch(`${supabaseUrl}/rest/v1/roles?select=*`, {
      method: 'GET',
      headers,
    });

    if (!rolesResponse.ok) {
      return NextResponse.json(
        { success: false, error: 'Failed to fetch roles' },
        { status: 500 }
      );
    }

    const roles = await rolesResponse.json();

    // Step 4: Fetch doctors to get doctor names for accounts linked to doctors
    const doctorsResponse = await fetch(`${supabaseUrl}/rest/v1/doctors?select=*&deleted_at=is.null`, {
      method: 'GET',
      headers,
    });

    const doctors = doctorsResponse.ok ? await doctorsResponse.json() : [];

    // Step 5: Map roles to accounts
    const accountsWithRoles = accounts.map((account: any) => {
      // Find account_role mapping
      const accountRole = accountRoles.find((ar: any) => ar.account_id === account.id);
      
      // Find role name
      const role = accountRole
        ? roles.find((r: any) => r.id === accountRole.role_id)
        : null;

      // Find linked doctor if exists
      const linkedDoctor = doctors.find((d: any) => d.account_id === account.id);

      // Remove password_hash from response
      const { password_hash, ...accountData } = account;

      return {
        ...accountData,
        role_name: role?.role_name || null,
        role_id: role?.id || null,
        doctor_id: linkedDoctor?.id || null,
        doctor_name: linkedDoctor?.doctor_name || null,
      };
    });

    return NextResponse.json({
      success: true,
      data: accountsWithRoles,
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
