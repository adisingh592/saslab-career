"use client";
import { createClient } from "@supabase/supabase-js";

let client;
export function supabaseBrowser() {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }
  return client;
}

// Sends the user to Google, then back to `next` (a path on this site).
export function signInWithGoogle(next) {
  return supabaseBrowser().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}${next}`, queryParams: { prompt: "select_account" } },
  });
}
