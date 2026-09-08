import { NextRequest, NextResponse } from 'next/server';
import {
  getLatestApprovedRescheduleLog,
  type BookingRescheduleLog,
  parseRescheduleMeta,
} from '@/lib/booking-reschedule';
import {
  clampPageSize,
  ilikePattern,
  parseContentRangeTotal,
} from '@/lib/list-pagination';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type BookingRow = {
  id: number;
  booking_reference: string | null;
  customer_id: number;
  doctor_id: number;
  service_id: number;
  appointment_date: string;
  appointment_time: string;
  appointment_end_time: string | null;
  booking_status: string | null;
  payment_status: string | null;
  notes: string | null;
  meeting_link: string | null;
  created_at: string;
  customers?: { name?: string | null; email?: string | null; mobile?: string | null } | null;
  doctors?: { doctor_name?: string | null } | null;
  services?: { service_name?: string | null } | null;
};

const SELECT =
  'id,booking_reference,customer_id,doctor_id,service_id,appointment_date,appointment_time,appointment_end_time,booking_status,payment_status,notes,meeting_link,created_at,customers(id,name,email,mobile),doctors(id,doctor_name),services(id,service_name)';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const doctor_id = searchParams.get('doctor_id');
    const customer_id = searchParams.get('customer_id');
    const q = searchParams.get('q')?.trim() || '';
    const dateFrom = searchParams.get('date_from');
    const dateTo = searchParams.get('date_to');
    const pageRaw = searchParams.get('page');
    const paginate = pageRaw !== null && pageRaw !== '';
    const pageNum = paginate ? Math.max(1, parseInt(pageRaw || '1', 10) || 1) : 1;
    const pageSize = clampPageSize(searchParams.get('page_size'));
    /** `created_at` = newest booking record first (default). `appointment` = soonest appointment date/time first. */
    const orderBy = searchParams.get('order_by')?.trim() || 'created_at';

    const baseHeaders: Record<string, string> = {
      apikey: supabaseAnonKey!,
      Authorization: `Bearer ${supabaseAnonKey}`,
      'Accept-Profile': 'doctor_booking_system',
    };

    if (paginate) {
      baseHeaders.Prefer = 'count=exact';
    }

    const params = new URLSearchParams();
    params.set('select', SELECT);
    if (orderBy === 'appointment') {
      params.set('order', 'appointment_date.asc,appointment_time.asc,id.asc');
    } else {
      params.set('order', 'created_at.desc,id.desc');
    }

    if (status) {
      params.set('booking_status', `eq.${status}`);
    }
    if (doctor_id) {
      params.set('doctor_id', `eq.${doctor_id}`);
    }
    if (customer_id) {
      params.set('customer_id', `eq.${customer_id}`);
    }
    if (dateFrom && dateTo) {
      params.set(
        'and',
        `(appointment_date.gte.${dateFrom},appointment_date.lte.${dateTo})`,
      );
    } else if (dateFrom) {
      params.set('appointment_date', `gte.${dateFrom}`);
    } else if (dateTo) {
      params.set('appointment_date', `lte.${dateTo}`);
    }

    if (q) {
      const pattern = ilikePattern(q);
      const restHeaders = {
        apikey: supabaseAnonKey!,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Accept-Profile': 'doctor_booking_system',
      };

      const custParams = new URLSearchParams();
      custParams.set('select', 'id');
      custParams.set('deleted_at', 'is.null');
      custParams.set(
        'or',
        `(name.ilike.${pattern},email.ilike.${pattern},mobile.ilike.${pattern})`,
      );

      const docParams = new URLSearchParams();
      docParams.set('select', 'id');
      docParams.set('deleted_at', 'is.null');
      docParams.set(
        'or',
        `(doctor_name.ilike.${pattern},email.ilike.${pattern},specialization.ilike.${pattern})`,
      );

      const svcParams = new URLSearchParams();
      svcParams.set('select', 'id');
      svcParams.set('service_name', `ilike.${pattern}`);

      const [custRes, docRes, svcRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/customers?${custParams.toString()}`, {
          method: 'GET',
          headers: restHeaders,
        }),
        fetch(`${supabaseUrl}/rest/v1/doctors?${docParams.toString()}`, {
          method: 'GET',
          headers: restHeaders,
        }),
        fetch(`${supabaseUrl}/rest/v1/services?${svcParams.toString()}`, {
          method: 'GET',
          headers: restHeaders,
        }),
      ]);

      const custRows = custRes.ok ? ((await custRes.json()) as { id: number }[]) : [];
      const docRows = docRes.ok ? ((await docRes.json()) as { id: number }[]) : [];
      const svcRows = svcRes.ok ? ((await svcRes.json()) as { id: number }[]) : [];

      const customerIds = custRows.map((c) => c.id).filter((id) => typeof id === 'number');
      const doctorIds = docRows.map((d) => d.id).filter((id) => typeof id === 'number');
      const serviceIds = svcRows.map((s) => s.id).filter((id) => typeof id === 'number');

      const orParts: string[] = [`booking_reference.ilike.${pattern}`];
      if (customerIds.length > 0) {
        orParts.push(`customer_id.in.(${customerIds.join(',')})`);
      }
      if (doctorIds.length > 0) {
        orParts.push(`doctor_id.in.(${doctorIds.join(',')})`);
      }
      if (serviceIds.length > 0) {
        orParts.push(`service_id.in.(${serviceIds.join(',')})`);
      }

      if (orParts.length === 1) {
        params.set('booking_reference', `ilike.${pattern}`);
      } else {
        params.set('or', `(${orParts.join(',')})`);
      }
    }

    if (paginate) {
      const offset = (pageNum - 1) * pageSize;
      params.set('limit', String(pageSize));
      params.set('offset', String(offset));
    }

    const apiUrl = `${supabaseUrl}/rest/v1/bookings?${params.toString()}`;

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: baseHeaders,
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Supabase fetch error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch bookings', details: error.message },
        { status: 500 }
      );
    }

    const data = (await response.json()) as BookingRow[];
    const totalFromHeader = parseContentRangeTotal(response.headers.get('content-range'));

    // Batch-fetch service names for any rows where the FK join returned null
    const missingServiceIds = [
      ...new Set(
        data
          .filter((b) => !b.services?.service_name && b.service_id)
          .map((b) => b.service_id),
      ),
    ];
    const serviceNameMap = new Map<number, string>();
    if (missingServiceIds.length > 0) {
      const svcUrl = `${supabaseUrl}/rest/v1/services?id=in.(${missingServiceIds.join(',')})&select=id,service_name`;
      const svcRes = await fetch(svcUrl, {
        method: 'GET',
        headers: {
          apikey: supabaseAnonKey!,
          Authorization: `Bearer ${supabaseAnonKey}`,
          'Accept-Profile': 'doctor_booking_system',
        },
      });
      if (svcRes.ok) {
        const svcRows = (await svcRes.json()) as { id: number; service_name: string }[];
        for (const row of svcRows) {
          serviceNameMap.set(row.id, row.service_name);
        }
      }
    }

    const bookingIds = data.map((booking) => booking.id);
    let logsByBookingId = new Map<number, BookingRescheduleLog[]>();

    // Batch-fetch payment amounts for all bookings
    const amountByBookingId = new Map<number, { amount: number; currency: string }>();
    if (bookingIds.length > 0) {
      const paymentsUrl = `${supabaseUrl}/rest/v1/payments?booking_id=in.(${bookingIds.join(',')})&select=booking_id,amount,currency&order=created_at.desc`;
      const paymentsRes = await fetch(paymentsUrl, {
        method: 'GET',
        headers: {
          apikey: supabaseAnonKey!,
          Authorization: `Bearer ${supabaseAnonKey}`,
          'Accept-Profile': 'doctor_booking_system',
        },
      });
      if (paymentsRes.ok) {
        const paymentRows = (await paymentsRes.json()) as { booking_id: number; amount: number; currency: string }[];
        for (const p of paymentRows) {
          // Only store the first (most recent) payment per booking
          if (!amountByBookingId.has(p.booking_id)) {
            amountByBookingId.set(p.booking_id, { amount: p.amount, currency: p.currency || 'INR' });
          }
        }
      }
    }

    if (bookingIds.length > 0) {
      const logsUrl = `${supabaseUrl}/rest/v1/booking_reschedule_logs?booking_id=in.(${bookingIds.join(',')})&order=created_at.desc`;
      const logsResponse = await fetch(logsUrl, {
        method: 'GET',
        headers: {
          apikey: supabaseAnonKey!,
          Authorization: `Bearer ${supabaseAnonKey}`,
          'Accept-Profile': 'doctor_booking_system',
        },
      });

      if (logsResponse.ok) {
        const logs = (await logsResponse.json()) as BookingRescheduleLog[];
        logsByBookingId = logs.reduce((acc, log) => {
          if (!log.booking_id) return acc;
          const current = acc.get(log.booking_id) || [];
          current.push(log);
          acc.set(log.booking_id, current);
          return acc;
        }, new Map<number, BookingRescheduleLog[]>());
      } else {
        const error = await logsResponse.json();
        console.error('Supabase reschedule log fetch error:', error);
      }
    }

    const transformedData = data.map((booking) => {
      const bookingLogs = logsByBookingId.get(booking.id) || [];
      const parsedMeta = parseRescheduleMeta(booking.notes);
      const latestLog = getLatestApprovedRescheduleLog(bookingLogs);

      return {
        id: booking.id,
        booking_reference: booking.booking_reference,
        customer_id: booking.customer_id,
        customer_name: booking.customers?.name || 'N/A',
        customer_email: booking.customers?.email || 'N/A',
        customer_mobile: booking.customers?.mobile || 'N/A',
        doctor_id: booking.doctor_id,
        doctor_name: booking.doctors?.doctor_name || 'N/A',
        service_id: booking.service_id,
        service_name: booking.services?.service_name || serviceNameMap.get(booking.service_id) || 'N/A',
        appointment_date: booking.appointment_date,
        appointment_time: booking.appointment_time,
        appointment_end_time: booking.appointment_end_time,
        booking_status: booking.booking_status,
        payment_status: booking.payment_status,
        amount: amountByBookingId.get(booking.id)?.amount ?? null,
        currency: amountByBookingId.get(booking.id)?.currency ?? null,
        notes: booking.notes,
        meeting_link: booking.meeting_link ?? null,
        zoom_link: booking.meeting_link ?? null,
        reschedule_request: parsedMeta.request || null,
        last_reschedule: parsedMeta.lastApproved || (latestLog ? {
          previous_date: latestLog.old_date || null,
          previous_time: latestLog.old_time || null,
          current_date: latestLog.new_date || null,
          current_time: latestLog.new_time || null,
          approved_at: latestLog.created_at,
          changed_by: latestLog.changed_by || null,
          reason: latestLog.reason || null,
        } : null),
        reschedule_logs: bookingLogs,
        created_at: booking.created_at,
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
    const details = error instanceof Error ? error.message : String(error);
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details },
      { status: 500 }
    );
  }
}
