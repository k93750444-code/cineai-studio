import { createClient } from "@/lib/supabase/server";

/**
 * Validate the Supabase access token from the request cookies.
 * Never trust a client-supplied user ID for provider-backed operations.
 */
export async function getAuthenticatedUserId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return data.user.id;
  } catch {
    return null;
  }
}
