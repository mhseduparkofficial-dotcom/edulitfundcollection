import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body?.email || "").trim();
    const displayName =
      String(body?.displayName || "").trim() ||
      email.split("@")[0] ||
      "Edulit Admin";
    const password = String(body?.password || "");

    if (!email || !email.includes("@")) {
      return jsonResponse({ error: "Please enter a valid email address" }, 400);
    }
    if (password.length < 6) {
      return jsonResponse(
        { error: "Password must be at least 6 characters" },
        400
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    let serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!serviceKey) {
      const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
      if (secretKeysRaw) {
        const parsed = JSON.parse(secretKeysRaw);
        serviceKey = parsed?.default ?? "";
      }
    }

    if (!supabaseUrl || !serviceKey) {
      return jsonResponse(
        { error: "Server configuration missing Supabase service credentials" },
        500
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: existingAdmin, error: checkErr } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("role", "admin")
      .limit(1)
      .maybeSingle();

    if (checkErr) {
      return jsonResponse({ error: checkErr.message }, 500);
    }

    if (existingAdmin) {
      return jsonResponse(
        { error: "Admin account is already configured. Please sign in." },
        409
      );
    }

    const { data: created, error: createErr } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: displayName },
      });

    if (createErr) {
      return jsonResponse({ error: createErr.message }, 400);
    }

    return jsonResponse({ ok: true, userId: created.user?.id }, 201);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initialize admin account";
    return jsonResponse({ error: message }, 500);
  }
});
