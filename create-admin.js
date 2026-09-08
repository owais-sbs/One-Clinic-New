// Create initial admin via Supabase Edge Function.
// Run with:
//   node create-admin.js
//   node create-admin.js admin@example.com strong-password

const { loadEnvConfig } = require('@next/env');
loadEnvConfig(process.cwd());

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const emailArg = process.argv[2];
const passwordArg = process.argv[3];

const adminEmail = emailArg || process.env.INITIAL_ADMIN_EMAIL || 'admin@oneclinic.com';
const adminPassword = passwordArg || process.env.INITIAL_ADMIN_PASSWORD || 'admin123';

async function createAdmin() {
  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing env vars: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
    process.exit(1);
  }

  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/create-auth`, {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: adminEmail,
        password: adminPassword,
        role_name: 'admin',
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error('Failed to create initial admin:', result);
      process.exit(1);
    }

    console.log('Initial admin ready.');
    console.log(`Email: ${adminEmail}`);
    console.log(`Account ID: ${result?.data?.account_id ?? 'unknown'}`);
  } catch (error) {
    console.error('Error creating initial admin:', error?.message || error);
    process.exit(1);
  }
}

createAdmin();
