import push from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.120.1";
const env = (key: string) => Deno.env.get(key)!;
Deno.serve(async (req) => {
  const token = env("MORNING_TOKEN");
  if (
    req.method !== "POST" ||
    !token ||
    token.length < 40 ||
    req.headers.get("authorization") !== "Bearer " + token
  )
    return new Response(null, { status: 401 });
  // Current hosted projects supply a JSON map. Never return or log the key.
  const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}")?.default
    || Deno.env.get("SUPABASE_SECRET_KEY")
    || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) return new Response(null, { status: 500 });
  const db = createClient(
    env("SUPABASE_URL"),
    secret,
    { auth: { persistSession: false } },
  );
  push.setVapidDetails(
    env("VAPID_CONTACT"),
    env("VAPID_PUBLIC_KEY"),
    env("VAPID_PRIVATE_KEY"),
  );
  const { data, error } = await db.rpc("chellam_due");
  if (error) return new Response(null, { status: 500 });
  let failed = false;
  for (const { person, subscription, local_day } of data) {
    const ep = subscription.endpoint;
    if (!/^https:\/\/([a-z0-9-]+\.)*push\.apple\.com\//.test(ep)) continue;
    let status = 0;
    try {
      status = (
        await push.sendNotification(subscription, "morning", {
          TTL: 1800,
          timeout: 10000,
        })
      ).statusCode;
    } catch (e) {
      status = Number((e as { statusCode?: number }).statusCode) || 0;
    }
    const done = await db.rpc("chellam_result", {
      person,
      ep,
      local_day,
      status,
    });
    if (
      done.error ||
      (!(status >= 200 && status < 300) && ![404, 410].includes(status))
    )
      failed = true;
  }
  return new Response(null, { status: failed ? 503 : 204 });
});
