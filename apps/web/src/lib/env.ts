/** Online features are shown only when a server is actually configured. */
export const REALTIME_URL = process.env.NEXT_PUBLIC_REALTIME_URL || null;
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || null;
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || null;
/** Comma-separated list among google, github, email. */
export const AUTH_PROVIDERS = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS || 'email').split(',').map((p) => p.trim()).filter(Boolean);
export const features = { online: REALTIME_URL !== null, accounts: REALTIME_URL !== null && SUPABASE_URL !== null && SUPABASE_KEY !== null, /** Feed, clubs, messages: their pages do not exist yet. */ community: false as boolean };
