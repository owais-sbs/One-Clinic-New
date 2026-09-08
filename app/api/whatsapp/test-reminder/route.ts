import { NextRequest, NextResponse } from "next/server";

/**
 * Test endpoint to manually trigger reminder checks
 * Call this endpoint to test reminders without waiting for cron
 * Usage: POST /api/whatsapp/test-reminder or GET /api/whatsapp/test-reminder
 */
export async function POST(request: NextRequest) {
  try {
    // Call the actual reminders endpoint
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 
                    process.env.URL ||
                    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
                    'https://appointments.oneclinic.org';
    
    const response = await fetch(`${baseUrl}/api/whatsapp/reminders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    return NextResponse.json({
      success: true,
      message: "Reminder check triggered manually",
      result: data,
      timestamp: new Date().toISOString(),
      baseUrl,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Test reminder error:", message);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
