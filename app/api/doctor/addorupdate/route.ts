import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import { fetchWhatsAppConfigRow } from '@/lib/whatsapp-settings';
import { notifyWhatsAppText } from '@/lib/whatsapp-booking-notify';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      id,
      doctor_name,
      email,
      mobile,
      specialization,
      qualification,
      experience_years,
      service_id,
      consult_fee,
      doctor_services,
      profile_photo,
      status,
      password
    } = body;

    console.log('Received doctor data:', body);

    const normalizedDoctorServices = Array.isArray(doctor_services)
      ? doctor_services
          .map((item: any) => ({
            service_id: Number(item?.service_id),
            fee: Number(item?.fee),
            fee_usd: Number(item?.fee_usd),
          }))
          .filter((item: any) => Number.isFinite(item.service_id) && item.service_id > 0)
      : [];

    // Backward compatibility for old payloads that still send single service_id/consult_fee.
    if (normalizedDoctorServices.length === 0 && service_id) {
      normalizedDoctorServices.push({
        service_id: Number(service_id),
        fee: Number(consult_fee ?? 0),
        fee_usd: 0,
      });
    }

    // Validate required fields (status can be boolean false, so check for undefined/null)
    if (!doctor_name || !specialization || normalizedDoctorServices.length === 0 || status === undefined || status === null) {
      console.log('Validation failed:', { doctor_name, specialization, normalizedDoctorServices, status });
      return NextResponse.json(
        { error: 'Missing required fields: doctor_name, specialization, doctor_services, status' },
        { status: 400 }
      );
    }

    const currentDateTime = new Date().toISOString();
    console.log('Current DateTime:', currentDateTime);

    const apiUrl = `${supabaseUrl}/rest/v1/doctors`;
    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system'
    };

    const saveDoctorServices = async (doctorId: number) => {
      const doctorServicesUrl = `${supabaseUrl}/rest/v1/doctor_services`;
      const doctorServicesHeaders = {
        ...headers,
        Prefer: 'return=representation',
      };

      const deleteResponse = await fetch(`${doctorServicesUrl}?doctor_id=eq.${doctorId}`, {
        method: 'DELETE',
        headers: doctorServicesHeaders,
      });

      if (!deleteResponse.ok && deleteResponse.status !== 404) {
        const deleteError = await deleteResponse.json();
        throw new Error(deleteError?.message || 'Failed to clear doctor services');
      }

      const rows = normalizedDoctorServices.map((item: any) => ({
        doctor_id: doctorId,
        service_id: item.service_id,
        fee: Number.isFinite(item.fee) && item.fee >= 0 ? item.fee : 0,
        fee_usd: Number.isFinite(item.fee_usd) && item.fee_usd >= 0 ? item.fee_usd : 0,
        created_at: currentDateTime,
        updated_at: currentDateTime,
      }));

      const insertResponse = await fetch(doctorServicesUrl, {
        method: 'POST',
        headers: doctorServicesHeaders,
        body: JSON.stringify(rows),
      });

      if (!insertResponse.ok) {
        const insertError = await insertResponse.json();
        throw new Error(insertError?.message || 'Failed to save doctor services');
      }

      return insertResponse.json();
    };

    if (id) {
      const existingDoctorRes = await fetch(`${apiUrl}?id=eq.${id}&select=deleted_at`, {
        method: 'GET',
        headers: { ...headers, Prefer: '' },
      });
      if (!existingDoctorRes.ok) {
        return NextResponse.json(
          { error: 'Failed to verify doctor before update' },
          { status: 500 },
        );
      }
      const existingRows = await existingDoctorRes.json();
      const existing = Array.isArray(existingRows) ? existingRows[0] : null;
      if (!existing) {
        return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });
      }
      if (existing.deleted_at) {
        return NextResponse.json(
          { error: 'This doctor has been removed. Restore them in the database before editing.' },
          { status: 410 },
        );
      }

      // Update existing doctor
      const response = await fetch(`${apiUrl}?id=eq.${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          doctor_name,
          email,
          mobile,
          specialization,
          qualification: qualification || null,
          experience_years: experience_years || null,
          service_id: normalizedDoctorServices[0].service_id,
          amount: normalizedDoctorServices[0].fee || null,
          profile_photo: profile_photo || null,
          status,
          updated_at: currentDateTime,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Supabase update error:', error);
        return NextResponse.json(
          { error: 'Failed to update doctor', details: error.message },
          { status: 500 }
        );
      }

      const data = await response.json();
      const servicesData = await saveDoctorServices(Number(id));
      return NextResponse.json({
        success: true,
        message: 'Doctor updated successfully',
        data: {
          ...data[0],
          doctor_services: servicesData,
        },
      });
    } else {
      if (!password) {
        return NextResponse.json(
          { error: 'Password is required when creating a doctor account' },
          { status: 400 }
        );
      }

      if (!supabaseServiceRoleKey) {
        return NextResponse.json(
          { error: 'SUPABASE_SERVICE_ROLE_KEY is required for doctor auth creation' },
          { status: 500 }
        );
      }

      // Step 1: Create doctor record first.
      const doctorCreateResponse = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          doctor_name,
          email,
          mobile,
          specialization,
          qualification: qualification || null,
          experience_years: experience_years || null,
          service_id: normalizedDoctorServices[0].service_id,
          amount: normalizedDoctorServices[0].fee || null,
          profile_photo: profile_photo || null,
          status,
          created_at: currentDateTime,
          updated_at: currentDateTime,
        }),
      });

      if (!doctorCreateResponse.ok) {
        const error = await doctorCreateResponse.json();
        console.error('Supabase insert error:', error);
        return NextResponse.json(
          {
            error: 'Failed to create doctor',
            details: error.message || error.msg,
            hint: error.hint,
            code: error.code
          },
          { status: 500 }
        );
      }

      const doctorRows = await doctorCreateResponse.json();
      const createdDoctor = doctorRows[0];

      if (!createdDoctor?.id) {
        return NextResponse.json(
          { error: 'Doctor created but failed to read doctor ID' },
          { status: 500 }
        );
      }

      await saveDoctorServices(createdDoctor.id);

      const createAuthDirectly = async (doctorEmail: string, doctorPass: string, doctorId: number) => {
        const supabase = createClient(supabaseUrl!, supabaseServiceRoleKey!, {
          auth: { autoRefreshToken: false, persistSession: false },
        });

        const db = supabase.schema('doctor_booking_system');
        const password_hash = await bcrypt.hash(doctorPass, 10);

        let account_id: number;
        const { data: existingAccounts } = await db
          .from('accounts')
          .select('id')
          .eq('email', doctorEmail)
          .limit(1);

        if (existingAccounts && existingAccounts.length > 0) {
          account_id = existingAccounts[0].id;
          await db
            .from('accounts')
            .update({ password_hash, status: true, updated_at: new Date().toISOString() })
            .eq('id', account_id);
        } else {
          const { data: accountRows, error: accErr } = await db
            .from('accounts')
            .insert({ email: doctorEmail, password_hash, status: true })
            .select('id')
            .limit(1);

          if (accErr || !accountRows?.[0]?.id) {
            throw new Error(accErr?.message || 'Failed to create account row');
          }
          account_id = accountRows[0].id;
        }

        const { data: roleRows } = await db
          .from('roles')
          .select('id')
          .eq('role_name', 'doctor')
          .limit(1);

        if (roleRows && roleRows.length > 0) {
          const role_id = roleRows[0].id;
          const { data: existingRoleMap } = await db
            .from('account_roles')
            .select('id')
            .eq('account_id', account_id)
            .eq('role_id', role_id)
            .limit(1);

          if (!existingRoleMap || existingRoleMap.length === 0) {
            await db.from('account_roles').insert({ account_id, role_id });
          }
        }

        await db.from('doctors').update({ account_id }).eq('id', doctorId);

        await supabase.auth.admin
          .createUser({
            email: doctorEmail,
            password: doctorPass,
            email_confirm: true,
            user_metadata: { role_name: 'doctor', doctor_id: doctorId },
          })
          .catch(() => {});

        return { account_id };
      };

      // Step 2: Try Edge Function first, with automatic direct fallback if Edge Function is missing (404)
      const rpcHeaders = {
        'apikey': supabaseServiceRoleKey,
        'Authorization': `Bearer ${supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
      };

      let authCreated = false;
      let response: Response | null = null;
      try {
        response = await fetch(`${supabaseUrl}/functions/v1/create-auth`, {
          method: 'POST',
          headers: rpcHeaders,
          body: JSON.stringify({
            email,
            password,
            role_name: 'doctor',
            doctor_id: createdDoctor.id,
          }),
        });

        if (response.ok) {
          authCreated = true;
        } else {
          console.warn(`Edge function returned status ${response.status}. Falling back to direct database auth creation.`);
          await createAuthDirectly(email, password, createdDoctor.id);
          authCreated = true;
        }
      } catch (edgeErr) {
        console.warn('Edge function network call failed. Falling back to direct database auth creation:', edgeErr);
        try {
          await createAuthDirectly(email, password, createdDoctor.id);
          authCreated = true;
        } catch (fallbackErr: any) {
          // Rollback doctor row if direct creation also fails
          await fetch(`${apiUrl}?id=eq.${createdDoctor.id}`, {
            method: 'DELETE',
            headers,
          });

          return NextResponse.json(
            { error: 'Failed to create doctor with account', details: fallbackErr?.message },
            { status: 500 }
          );
        }
      }

      let data: any = {};
      if (response && response.ok) {
        try { data = await response.json(); } catch { data = {}; }
      }

      // WhatsApp onboarding notifications (server-side only).
      try {
        const waConfigRow = await fetchWhatsAppConfigRow();
        const adminPhone = waConfigRow?.admin_phone || waConfigRow?.owner_phone;
        const doctorPhone = mobile;

        if (doctorPhone) {
          await notifyWhatsAppText({
            phone: doctorPhone,
            bookingId: null,
            customerId: null,
            message:
              `Hi ${doctor_name},\n\n` +
              `Your doctor account has been created.\n` +
              `Email: ${email}\n` +
              `Password: ${password}\n\n` +
              `Please log in on the app https://appointments.oneclinic.org/admin using these credentials.\n\n` +
              `Thank you.`,
          });
        }

        if (adminPhone) {
          await notifyWhatsAppText({
            phone: adminPhone,
            bookingId: null,
            customerId: null,
            message:
              `Admin: New doctor added\n` +
              `Name: ${doctor_name}\n` +
              `Email: ${email}\n`,
          });
        }
      } catch (waErr: unknown) {
        console.error('Doctor onboarding WhatsApp failed:', waErr);
      }

      return NextResponse.json({
        success: true,
        message: 'Doctor and account created successfully',
        data: {
          ...data?.data,
          doctor: createdDoctor,
        },
      });
    }
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
