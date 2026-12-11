export interface Env {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
}

async function pingSupabaseKeepAlive(env: Env): Promise<{ ok: boolean; status: number }> {
  const url = `${env.SUPABASE_URL}/rest/v1/system_heartbeat?id=eq.1`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ last_ping_at: new Date().toISOString() }),
  });
  return { ok: res.ok, status: res.status };
}

async function checkUpcomingReminders(env: Env): Promise<number> {
  const now = new Date();
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
  const url =
    `${env.SUPABASE_URL}/rest/v1/calendar_events` +
    `?reminder_sent=eq.false&start_at=gte.${encodeURIComponent(now.toISOString())}` +
    `&start_at=lte.${encodeURIComponent(inOneHour.toISOString())}` +
    `&select=id,family_id,title,start_at,reminder_minutes`;

  const res = await fetch(url, {
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
  });

  if (!res.ok) return 0;
  const events: Array<{
    id: string;
    family_id: string;
    title: string;
    start_at: string;
    reminder_minutes: number;
  }> = await res.json();

  let triggered = 0;
  for (const event of events) {
    const startMs = new Date(event.start_at).getTime();
    const notifyAtMs = startMs - (event.reminder_minutes ?? 30) * 60 * 1000;
    if (now.getTime() >= notifyAtMs) {
      // Hatırlatıcı işaretle (Faz 2/3'te VAPID Web Push gönderimi burada tetiklenir)
      await fetch(`${env.SUPABASE_URL}/rest/v1/calendar_events?id=eq.${event.id}`, {
        method: 'PATCH',
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reminder_sent: true }),
      });
      triggered++;
    }
  }
  return triggered;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      const ping = env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
        ? await pingSupabaseKeepAlive(env)
        : { ok: false, status: 0 };
      return Response.json({
        service: 'madencihome-worker',
        timestamp: new Date().toISOString(),
        supabaseKeepAlive: ping,
      });
    }
    return new Response('MadenciHome Worker aktif.', { status: 200 });
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      (async () => {
        if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return;
        await pingSupabaseKeepAlive(env);
        await checkUpcomingReminders(env);
      })()
    );
  },
};
