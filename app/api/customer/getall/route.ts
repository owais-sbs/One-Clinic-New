import { NextRequest, NextResponse } from 'next/server';
import {
  clampPageSize,
  ilikePattern,
  parseContentRangeTotal,
} from '@/lib/list-pagination';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() || '';
    const statusFilter = searchParams.get('status_filter'); // active | inactive
    const createdFrom = searchParams.get('created_from');
    const createdTo = searchParams.get('created_to');
    const pageRaw = searchParams.get('page');
    const paginate = pageRaw !== null && pageRaw !== '';
    const pageNum = paginate ? Math.max(1, parseInt(pageRaw || '1', 10) || 1) : 1;
    const pageSize = clampPageSize(searchParams.get('page_size'));

    const params = new URLSearchParams();
    params.set('select', '*');
    params.set('order', 'created_at.desc');
    params.set('deleted_at', 'is.null');

    if (q) {
      const pattern = ilikePattern(q);
      const isNumeric = /^\d+$/.test(q);
      if (isNumeric) {
        params.set(
          'or',
          `(name.ilike.${pattern},email.ilike.${pattern},mobile.ilike.${pattern},id.eq.${q})`,
        );
      } else {
        params.set(
          'or',
          `(name.ilike.${pattern},email.ilike.${pattern},mobile.ilike.${pattern})`,
        );
      }
    }
    if (statusFilter === 'active') {
      params.set('status', 'eq.true');
    } else if (statusFilter === 'inactive') {
      params.set('status', 'eq.false');
    }

    if (createdFrom && createdTo) {
      params.set('and', `(created_at.gte.${createdFrom},created_at.lte.${createdTo}T23:59:59.999Z)`);
    } else if (createdFrom) {
      params.set('created_at', `gte.${createdFrom}`);
    } else if (createdTo) {
      params.set('created_at', `lte.${createdTo}T23:59:59.999Z`);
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

    const apiUrl = `${supabaseUrl}/rest/v1/customers?${params.toString()}`;

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Supabase fetch error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch customers', details: error.message },
        { status: 500 }
      );
    }

    const data = await response.json();
    const totalFromHeader = parseContentRangeTotal(response.headers.get('content-range'));

    const total =
      paginate && totalFromHeader !== null
        ? totalFromHeader
        : Array.isArray(data)
          ? data.length
          : 0;

    return NextResponse.json({
      success: true,
      data,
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
