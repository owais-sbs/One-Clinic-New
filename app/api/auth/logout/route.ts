import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Clear session (in a real app, you'd invalidate the session token)
    return NextResponse.json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: 'Logout failed', details: error.message },
      { status: 500 }
    );
  }
}
