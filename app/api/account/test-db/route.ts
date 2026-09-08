import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const headers = {
  'apikey': supabaseAnonKey,
  'Authorization': `Bearer ${supabaseAnonKey}`,
  'Content-Type': 'application/json',
  'Prefer': 'return=representation',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system'
};

export async function GET(request: NextRequest) {
  const results: any = {
    timestamp: new Date().toISOString(),
    tests: []
  };

  try {
    // Test 1: Check if accounts table exists and is accessible
    console.log('Testing accounts table...');
    const accountsResponse = await fetch(
      `${supabaseUrl}/rest/v1/accounts?limit=1`,
      { method: 'GET', headers }
    );
    
    results.tests.push({
      name: 'Accounts Table - Read Access',
      status: accountsResponse.ok ? 'PASS' : 'FAIL',
      statusCode: accountsResponse.status,
      error: accountsResponse.ok ? null : await accountsResponse.text()
    });

    // Test 2: Check if roles table exists and has data
    console.log('Testing roles table...');
    const rolesResponse = await fetch(
      `${supabaseUrl}/rest/v1/roles`,
      { method: 'GET', headers }
    );
    
    const rolesData = rolesResponse.ok ? await rolesResponse.json() : null;
    results.tests.push({
      name: 'Roles Table - Read Access',
      status: rolesResponse.ok ? 'PASS' : 'FAIL',
      statusCode: rolesResponse.status,
      data: rolesData,
      error: rolesResponse.ok ? null : await rolesResponse.text()
    });

    // Test 3: Check if account_roles table exists
    console.log('Testing account_roles table...');
    const accountRolesResponse = await fetch(
      `${supabaseUrl}/rest/v1/account_roles?limit=1`,
      { method: 'GET', headers }
    );
    
    results.tests.push({
      name: 'Account Roles Table - Read Access',
      status: accountRolesResponse.ok ? 'PASS' : 'FAIL',
      statusCode: accountRolesResponse.status,
      error: accountRolesResponse.ok ? null : await accountRolesResponse.text()
    });

    // Test 4: Try to insert a test account
    console.log('Testing account insert...');
    const testEmail = `test_${Date.now()}@test.com`;
    const insertResponse = await fetch(
      `${supabaseUrl}/rest/v1/accounts`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email: testEmail,
          password_hash: 'test_hash',
          status: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
      }
    );

    const insertResult = insertResponse.ok ? await insertResponse.json() : await insertResponse.text();
    results.tests.push({
      name: 'Accounts Table - Insert Access',
      status: insertResponse.ok ? 'PASS' : 'FAIL',
      statusCode: insertResponse.status,
      data: insertResponse.ok ? insertResult : null,
      error: insertResponse.ok ? null : insertResult
    });

    // If insert succeeded, clean up
    if (insertResponse.ok && insertResult[0]?.id) {
      await fetch(
        `${supabaseUrl}/rest/v1/accounts?id=eq.${insertResult[0].id}`,
        { method: 'DELETE', headers }
      );
      results.tests[results.tests.length - 1].cleanup = 'Test record deleted';
    }

    // Summary
    const passCount = results.tests.filter((t: any) => t.status === 'PASS').length;
    const failCount = results.tests.filter((t: any) => t.status === 'FAIL').length;
    
    results.summary = {
      total: results.tests.length,
      passed: passCount,
      failed: failCount,
      allPassed: failCount === 0
    };

    if (failCount > 0) {
      results.recommendation = 'RLS policies need to be enabled. Run the SQL script in database/migrations/enable_rls_policies.sql';
    } else {
      results.recommendation = 'All tests passed! Database is configured correctly.';
    }

    return NextResponse.json(results, { status: 200 });

  } catch (error: any) {
    console.error('Test error:', error);
    return NextResponse.json({
      error: 'Test failed',
      details: error.message,
      results
    }, { status: 500 });
  }
}
