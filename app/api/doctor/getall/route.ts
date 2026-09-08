import { NextRequest, NextResponse } from 'next/server';
import {
  clampPageSize,
  ilikePattern,
  parseContentRangeTotal,
} from '@/lib/list-pagination';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const SELECT =
  'id,doctor_name,email,mobile,specialization,service_id,status,profile_photo,signature_path,created_at,doctor_services(service_id,fee,fee_usd,services(id,service_name))';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceId = searchParams.get('service_id');
    const q = searchParams.get('q')?.trim() || '';
    const createdFrom = searchParams.get('created_from');
    const createdTo = searchParams.get('created_to');
    const statusFilter = searchParams.get('status_filter'); // active | inactive
    const pageRaw = searchParams.get('page');
    const paginate = pageRaw !== null && pageRaw !== '';
    const pageNum = paginate ? Math.max(1, parseInt(pageRaw || '1', 10) || 1) : 1;
    const pageSize = clampPageSize(searchParams.get('page_size'));

    const params = new URLSearchParams();
    const currentSelect = serviceId
      ? SELECT.replace('doctor_services(', 'doctor_services!inner(')
      : SELECT;
    params.set('select', currentSelect);
    params.set('order', 'doctor_name.asc');
    params.set('deleted_at', 'is.null');

    if (serviceId) {
      params.set('doctor_services.service_id', `eq.${serviceId}`);
    }
    if (q) {
      const pattern = ilikePattern(q);
      params.set(
        'or',
        `(doctor_name.ilike.${pattern},email.ilike.${pattern},specialization.ilike.${pattern})`,
      );
    }
    if (createdFrom && createdTo) {
      params.set('and', `(created_at.gte.${createdFrom},created_at.lte.${createdTo}T23:59:59.999Z)`);
    } else if (createdFrom) {
      params.set('created_at', `gte.${createdFrom}`);
    } else if (createdTo) {
      params.set('created_at', `lte.${createdTo}T23:59:59.999Z`);
    }
    if (statusFilter === 'active') {
      params.set('status', 'eq.true');
    } else if (statusFilter === 'inactive') {
      params.set('status', 'eq.false');
    }

    if (paginate) {
      const offset = (pageNum - 1) * pageSize;
      params.set('limit', String(pageSize));
      params.set('offset', String(offset));
    }

    const headers: Record<string, string> = {
      apikey: supabaseAnonKey!,
      Authorization: `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };
    if (paginate) {
      headers.Prefer = 'count=exact';
    }

    const apiUrl = `${supabaseUrl}/rest/v1/doctors?${params.toString()}`;

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Supabase fetch error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch doctors', details: error.message },
        { status: 500 }
      );
    }

    const data = await response.json();
    const totalFromHeader = parseContentRangeTotal(response.headers.get('content-range'));

    const transformedData = (data as Record<string, unknown>[]).map((doctor: Record<string, unknown>) => {
      const doctorServices = ((doctor.doctor_services as Record<string, unknown>[]) || []).map((ds) => ({
        service_id: ds.service_id,
        fee: Number(ds.fee || 0),
        fee_usd: Number(ds.fee_usd || 0),
        service_name: (ds.services as { service_name?: string } | undefined)?.service_name || 'N/A',
      }));

      return {
        id: doctor.id,
        doctor_name: doctor.doctor_name,
        email: doctor.email,
        mobile: doctor.mobile || doctor.phone || "",
        specialization: doctor.specialization,
        service_id: doctor.service_id,
        service_name: doctorServices[0]?.service_name || 'N/A',
        services: doctorServices,
        status: doctor.status,
        profile_photo: doctor.profile_photo,
        signature_path: doctor.signature_path,
        created_at: doctor.created_at,
      };
    });

    const total =
      paginate && totalFromHeader !== null
        ? totalFromHeader
        : transformedData.length;

    return NextResponse.json({
      success: true,
      data: transformedData,
      ...(paginate
        ? {
            total,
            page: pageNum,
            page_size: pageSize,
          }
        : {}),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: message },
      { status: 500 }
    );
  }
}
