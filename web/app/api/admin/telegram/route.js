import { notifyTelegram } from '@/lib/notify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Owner-only helper for wiring up Telegram notifications. Needs the same admin token as the leaderboard job.
//   GET  -> which chats have written to the bot (to find the chat id), and whether notifications are configured
//   POST -> send a test notification
const allowed = (req) => !!process.env.SCAN_ADMIN_TOKEN && req.headers.get('x-quantrich-token') === process.env.SCAN_ADMIN_TOKEN;
const noStore = { 'Cache-Control': 'no-store' };

export async function GET(req) {
  if (!allowed(req)) return Response.json({ ok: false }, { status: 404, headers: noStore });
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return Response.json({ ok: false, reason: 'no_token' }, { headers: noStore });
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/getUpdates`, { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    if (!j.ok) return Response.json({ ok: false, reason: 'telegram_refused', status: r.status }, { headers: noStore });
    const chats = new Map();
    for (const u of j.result || []) {
      const c = (u.message || u.edited_message || u.channel_post || u.my_chat_member)?.chat;
      if (c) chats.set(c.id, { id: c.id, type: c.type, name: c.first_name || c.title || '' });
    }
    return Response.json({ ok: true, chatConfigured: !!process.env.TELEGRAM_CHAT_ID, chats: [...chats.values()] }, { headers: noStore });
  } catch {
    return Response.json({ ok: false, reason: 'unreachable' }, { headers: noStore });
  }
}

export async function POST(req) {
  if (!allowed(req)) return Response.json({ ok: false }, { status: 404, headers: noStore });
  const res = await notifyTelegram('quant.rich: test notification.\nCall requests and sign-ups from the site will arrive here.');
  return Response.json(res, { headers: noStore });
}
