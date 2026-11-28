// Shared Supabase client for the website. Import it from here; don't create another one.
//
// It is null when the env vars are missing, so the app still runs on demo data.
// Always handle that case:  if (!supabase) return initialPatients
//
// Only the public anon/publishable key belongs here. Never use the service_role key in the website.
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && anonKey ? createClient(url, anonKey) : null;
