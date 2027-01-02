// The rules, clocks, pairings and accounts of ROQUE. The code is in packages/server.
import { serve } from '@roque/server';

const env = Deno.env.toObject();
Deno.serve(serve({ url: env.SUPABASE_URL!, key: env.SUPABASE_SERVICE_ROLE_KEY!, origins: (env.ALLOWED_ORIGINS ?? '').split(',').filter(Boolean) }));
