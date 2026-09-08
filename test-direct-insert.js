// Test script to check database connection and insert
// Run this with: node test-direct-insert.js

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://joetddlrcztttyezpvhi.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const headers = {
  'apikey': supabaseAnonKey,
  'Authorization': `Bearer ${supabaseAnonKey}`,
  'Content-Type': 'application/json',
  'Prefer': 'return=representation',
  'Accept-Profile': 'doctor_booking_system',
  'Content-Profile': 'doctor_booking_system'
};

async function testDatabase() {
  console.log('🔍 Testing database connection...\n');

  // Test 1: Check roles table
  console.log('1️⃣ Testing roles table...');
  try {
    const rolesResponse = await fetch(`${supabaseUrl}/rest/v1/roles`, {
      method: 'GET',
      headers
    });
    
    if (rolesResponse.ok) {
      const roles = await rolesResponse.json();
      console.log('✅ Roles table accessible');
      console.log('   Roles found:', roles);
    } else {
      const error = await rolesResponse.text();
      console.log('❌ Roles table error:', rolesResponse.status, error);
    }
  } catch (error) {
    console.log('❌ Roles table error:', error.message);
  }

  console.log('\n2️⃣ Testing accounts table read...');
  try {
    const accountsResponse = await fetch(`${supabaseUrl}/rest/v1/accounts?limit=1`, {
      method: 'GET',
      headers
    });
    
    if (accountsResponse.ok) {
      const accounts = await accountsResponse.json();
      console.log('✅ Accounts table readable');
      console.log('   Existing accounts:', accounts.length);
    } else {
      const error = await accountsResponse.text();
      console.log('❌ Accounts table read error:', accountsResponse.status, error);
    }
  } catch (error) {
    console.log('❌ Accounts table read error:', error.message);
  }

  console.log('\n3️⃣ Testing accounts table insert...');
  try {
    const testEmail = `test_${Date.now()}@test.com`;
    const insertResponse = await fetch(`${supabaseUrl}/rest/v1/accounts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: testEmail,
        password_hash: '$2a$10$testHashForTesting',
        status: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
    });
    
    if (insertResponse.ok) {
      const result = await insertResponse.json();
      console.log('✅ Accounts table insert works!');
      console.log('   Created account:', result);
      
      // Clean up
      if (result[0]?.id) {
        await fetch(`${supabaseUrl}/rest/v1/accounts?id=eq.${result[0].id}`, {
          method: 'DELETE',
          headers
        });
        console.log('   Test account cleaned up');
      }
    } else {
      const errorText = await insertResponse.text();
      console.log('❌ Accounts table insert error:', insertResponse.status);
      console.log('   Error details:', errorText);
      
      try {
        const errorJson = JSON.parse(errorText);
        console.log('   Parsed error:', JSON.stringify(errorJson, null, 2));
      } catch (e) {
        // Error is not JSON
      }
    }
  } catch (error) {
    console.log('❌ Accounts table insert error:', error.message);
  }

  console.log('\n4️⃣ Testing account_roles table...');
  try {
    const accountRolesResponse = await fetch(`${supabaseUrl}/rest/v1/account_roles?limit=1`, {
      method: 'GET',
      headers
    });
    
    if (accountRolesResponse.ok) {
      const accountRoles = await accountRolesResponse.json();
      console.log('✅ Account_roles table accessible');
      console.log('   Existing mappings:', accountRoles.length);
    } else {
      const error = await accountRolesResponse.text();
      console.log('❌ Account_roles table error:', accountRolesResponse.status, error);
    }
  } catch (error) {
    console.log('❌ Account_roles table error:', error.message);
  }

  console.log('\n✅ Test complete!');
}

testDatabase().catch(console.error);
