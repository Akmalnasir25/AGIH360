// AGIH360 Worker: serve the static app + daily keep-alive ping to Supabase
// (free-tier projects pause after 7 days with no activity).
async function ping(env) {
  const h = { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` };
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/sekolah?select=id&limit=1`, { headers: h });
  console.log(`keep-alive: ${r.status}`);
  return r.status;
}

export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(ping(env));
  },
};
