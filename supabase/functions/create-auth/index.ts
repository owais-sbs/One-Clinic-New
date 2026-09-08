import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import bcrypt from "npm:bcryptjs@3.0.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ success: false, error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ success: false, error: "Missing Supabase environment configuration" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json();
    const { email, password, role_name, doctor_id } = body ?? {};

    if (!email || !password || !role_name) {
      return new Response(
        JSON.stringify({ success: false, error: "Email, password, and role_name are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    if (!["admin", "doctor"].includes(role_name)) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid role_name. Must be admin or doctor" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const db = supabase.schema("doctor_booking_system");

    const { data: existingAccounts, error: existingError } = await db
      .from("accounts")
      .select("id")
      .eq("email", email)
      .limit(1);

    if (existingError) {
      throw existingError;
    }

    const password_hash = await bcrypt.hash(password, 10);
    let account_id: number;

    if (existingAccounts && existingAccounts.length > 0) {
      account_id = existingAccounts[0].id;
      const { error: updateAccountError } = await db
        .from("accounts")
        .update({ password_hash, status: true, updated_at: new Date().toISOString() })
        .eq("id", account_id);
      if (updateAccountError) {
        throw updateAccountError;
      }
    } else {
      const { data: accountRows, error: accountError } = await db
        .from("accounts")
        .insert({
          email,
          password_hash,
          status: true,
        })
        .select("id")
        .limit(1);

      if (accountError || !accountRows || accountRows.length === 0) {
        throw accountError ?? new Error("Failed to create account");
      }
      account_id = accountRows[0].id;
    }

    const { data: roleRows, error: roleError } = await db
      .from("roles")
      .select("id")
      .eq("role_name", role_name)
      .limit(1);

    if (roleError || !roleRows || roleRows.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: `Role ${role_name} not found` }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const role_id = roleRows[0].id;

    const { data: existingRoleMap, error: existingRoleMapError } = await db
      .from("account_roles")
      .select("id")
      .eq("account_id", account_id)
      .eq("role_id", role_id)
      .limit(1);

    if (existingRoleMapError) {
      throw existingRoleMapError;
    }

    if (!existingRoleMap || existingRoleMap.length === 0) {
      const { error: roleMapError } = await db.from("account_roles").insert({
        account_id,
        role_id,
      });
      if (roleMapError) {
        throw roleMapError;
      }
    }

    if (role_name === "doctor" && doctor_id) {
      const { error: doctorUpdateError } = await db
        .from("doctors")
        .update({ account_id })
        .eq("id", doctor_id);

      if (doctorUpdateError) {
        console.error("Doctor account linking failed", doctorUpdateError);
      }
    }

    let auth_user_id: string | null = null;
    let auth_user_already_exists = false;

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role_name,
        doctor_id: doctor_id ?? null,
      },
    });

    if (authError) {
      const authMessage = String((authError as { message?: string })?.message || authError);
      if (authMessage.toLowerCase().includes("already been registered")) {
        auth_user_already_exists = true;
      } else {
        throw authError;
      }
    } else {
      auth_user_id = authData?.user?.id ?? null;
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Account setup completed successfully",
        data: {
          auth_user_id,
          auth_user_already_exists,
          account_id,
          email,
          role_name,
          doctor_id: role_name === "doctor" ? doctor_id ?? null : null,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("create-auth internal error", error);

    let normalizedError: Record<string, unknown> = {};

    if (error && typeof error === "object") {
      const anyError = error as { [key: string]: unknown };
      normalizedError = {
        message: anyError.message ?? "Internal server error",
        name: anyError.name,
        code: anyError.code,
        hint: anyError.hint,
        details: anyError.details,
        status: anyError.status,
      };
    } else {
      normalizedError = {
        message: String(error ?? "Internal server error"),
      };
    }

    const message =
      (typeof normalizedError.message === "string" && normalizedError.message) ||
      "Internal server error";

    return new Response(
      JSON.stringify({
        success: false,
        error: message,
        details: normalizedError,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
