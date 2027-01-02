/** Everything online goes through one Supabase project. Without these two, ROQUE runs on its own and says nothing of the rest. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || null;
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || null;
/** Where the database lives: the game function runs beside it. */
export const SUPABASE_REGION = process.env.NEXT_PUBLIC_SUPABASE_REGION || null;
/** How to reach whoever runs the site, shown on the privacy page. */
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT || null;
export const features = { online: SUPABASE_URL !== null && SUPABASE_KEY !== null };
/** Who serves the pages, named on the privacy page. Set by `scripts/static.mjs`. */
export const HOST = process.env.NEXT_PUBLIC_HOST || 'Netlify';
