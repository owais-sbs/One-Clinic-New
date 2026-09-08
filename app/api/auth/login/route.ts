import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const JWT_SECRET = process.env.JWT_SECRET;

const headers = {
  'apikey': supabaseAnonKey,
  'Authorization': `Bearer ${supabaseAnonKey}`,
  'Content-Type': 'application/json',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system'
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    console.log('Login attempt for:', email);

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Step 1: Get account by email
    const accountResponse = await fetch(
      `${supabaseUrl}/rest/v1/accounts?email=eq.${encodeURIComponent(email)}`,
      {
        method: 'GET',
        headers,
      }
    );

    if (!accountResponse.ok) {
      console.error('Failed to fetch account');
      return NextResponse.json(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const accounts = await accountResponse.json();

    if (accounts.length === 0) {
      console.log('Account not found');
      return NextResponse.json(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const account = accounts[0];

    // Check if account is active
    if (!account.status) {
      return NextResponse.json(
        { success: false, error: 'Account is inactive. Contact administrator.' },
        { status: 403 }
      );
    }

    // Step 2: Verify password
    const passwordMatch = await bcrypt.compare(password, account.password_hash);

    if (!passwordMatch) {
      console.log('Password mismatch');
      return NextResponse.json(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Step 3: Get role from account_roles
    const roleResponse = await fetch(
      `${supabaseUrl}/rest/v1/account_roles?account_id=eq.${account.id}&select=role_id,roles(role_name)`,
      {
        method: 'GET',
        headers,
      }
    );

    if (!roleResponse.ok) {
      console.error('Failed to fetch role');
      return NextResponse.json(
        { success: false, error: 'Failed to get user role' },
        { status: 500 }
      );
    }

    const roleData = await roleResponse.json();

    if (roleData.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No role assigned to this account' },
        { status: 403 }
      );
    }

    const roleName = roleData[0].roles.role_name;

    // Step 4: Get doctor info if role is doctor (map account_id to doctor table)
    let doctorInfo = null;
    let doctorId = null;
    
    if (roleName === 'doctor') {
      console.log('Fetching doctor info for account_id:', account.id);
      
      const doctorResponse = await fetch(
        `${supabaseUrl}/rest/v1/doctors?account_id=eq.${account.id}&deleted_at=is.null`,
        {
          method: 'GET',
          headers,
        }
      );

      if (doctorResponse.ok) {
        const doctors = await doctorResponse.json();
        if (doctors.length > 0) {
          const doctor = doctors[0];
          doctorId = doctor.id; // Store doctor ID separately
          doctorInfo = {
            id: doctor.id,
            name: doctor.doctor_name,
            specialization: doctor.specialization,
            email: doctor.email,
            mobile: doctor.mobile,
            profile_photo: doctor.profile_photo,
          };
          console.log('Doctor found:', { doctorId, name: doctor.doctor_name });
        } else {
          return NextResponse.json(
            {
              success: false,
              error: 'This doctor account is no longer active. Contact the hospital administrator.',
            },
            { status: 403 },
          );
        }
      } else {
        console.error('Failed to fetch doctor info');
        return NextResponse.json(
          { success: false, error: 'Failed to verify doctor profile' },
          { status: 500 },
        );
      }
    }

    // Step 5: Create JWT token
    const tokenPayload = {
      account_id: account.id,
      email: account.email,
      role: roleName,
      doctor_id: doctorId,
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });

    // Step 6: Create session data
    const sessionData = {
      account_id: account.id,
      email: account.email,
      role: roleName,
      doctor_id: doctorId, // Store doctor_id separately at root level
      doctor: doctorInfo,
      token: token,
    };

    console.log('Login successful:', { 
      email, 
      role: roleName, 
      doctor_id: doctorId,
      has_token: !!token 
    });

    // Return success with session data
    return NextResponse.json({
      success: true,
      message: 'Login successful',
      data: sessionData,
    });

  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
