import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  console.log('Deleting service ID:', id);

  const serviceId = parseInt(id, 10);
  if (!id || isNaN(serviceId)) {
    return NextResponse.json(
      { success: false, message: 'Invalid service ID' },
      { status: 400 },
    );
  }

  const headers = {
    apikey: supabaseAnonKey!,
    Authorization: `Bearer ${supabaseAnonKey}`,
    'Accept-Profile': 'doctor_booking_system',
    'Content-Profile': 'doctor_booking_system',
  };

  try {
    // Verify the service exists first
    const checkRes = await fetch(
      `${supabaseUrl}/rest/v1/services?id=eq.${serviceId}&select=id`,
      { method: 'GET', headers },
    );
    if (checkRes.ok) {
      const rows = await checkRes.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return NextResponse.json(
          { success: false, message: 'Service not found' },
          { status: 404 },
        );
      }
    }

    const response = await fetch(
      `${supabaseUrl}/rest/v1/services?id=eq.${serviceId}`,
      {
        method: 'DELETE',
        headers: { ...headers, Prefer: 'return=minimal' },
      },
    );

    if (!response.ok) {
      const text = await response.text();
      let detail = text;
      try { detail = JSON.parse(text)?.message || text; } catch { /* ignore */ }
      console.error('Supabase delete error:', response.status, detail);
      return NextResponse.json(
        { success: false, message: 'Failed to delete service', details: detail },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true, message: 'Service deleted successfully' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Delete service error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error', details: message },
      { status: 500 },
    );
  }
}
