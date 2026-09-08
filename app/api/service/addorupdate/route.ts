import { NextRequest, NextResponse } from "next/server";
import {
  FREE_CONSULTATION_SERVICE_NAME,
  isFreeConsultationServiceName,
} from "@/lib/free-consultation-service";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, service_name, description, price, usd_price, status, category_id, duration } = body;
    const isFreeConsultation = isFreeConsultationServiceName(String(service_name || ""));

    console.log('Received service data:', { id, service_name, description, price, usd_price, status, category_id, duration });

    // Validate required fields
    if (!service_name || !description || status === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: service_name, description, status' },
        { status: 400 }
      );
    }

    const normalizedServiceName = isFreeConsultation
      ? FREE_CONSULTATION_SERVICE_NAME
      : service_name;
    const normalizedPrice = isFreeConsultation ? 0 : price ?? null;
    const normalizedUsdPrice = isFreeConsultation ? 0 : usd_price ?? null;
    const normalizedStatus = isFreeConsultation ? true : status;

    const currentDateTime = new Date().toISOString();
    console.log('Current DateTime:', currentDateTime);

    const apiUrl = `${supabaseUrl}/rest/v1/services`;
    const headers = {
      'apikey': supabaseAnonKey,
      'Authorization': `Bearer ${supabaseAnonKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      'Accept-Profile': 'doctor_booking_system',
      'Content-Profile': 'doctor_booking_system'
    };

    if (id) {
      // Update existing service
      const response = await fetch(`${apiUrl}?id=eq.${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          service_name: normalizedServiceName,
          description,
          price: normalizedPrice,
          usd_price: normalizedUsdPrice,
          status: normalizedStatus,
          category_id: category_id || null,
          duration: duration || null,
          updated_at: currentDateTime,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Supabase update error:', error);
        return NextResponse.json(
          { error: 'Failed to update service', details: error.message },
          { status: 500 }
        );
      }

      const data = await response.json();
      return NextResponse.json({
        success: true,
        message: 'Service updated successfully',
        data: data[0],
      });
    } else {
      // Insert new service
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          service_name: normalizedServiceName,
          description,
          price: normalizedPrice,
          usd_price: normalizedUsdPrice,
          status: normalizedStatus,
          category_id: category_id || null,
          duration: duration || null,
          created_at: currentDateTime,
          updated_at: currentDateTime,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Supabase insert error:', error);
        return NextResponse.json(
          { 
            error: 'Failed to create service', 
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
        message: 'Service created successfully',
        data: data[0],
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
