// Tells the owner about a new sign-up or call request, through a Telegram bot.
// Needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID. Without both it does nothing. It never throws and never logs the token.
export async function notifyTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return { ok: false, skipped: true };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: String(text).slice(0, 3500), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    return { ok: r.ok, status: r.status };
  } catch (e) {
    return { ok: false, error: e?.name || 'error' };
  }
}

/** One plain-text message per entry saved by /api/waitlist. */
export function describeEntry(e) {
  if (e.interest === 'call') {
    return ['quant.rich: CALL REQUEST', [e.name, e.company].filter(Boolean).join(', '), e.email, e.note ? `"${e.note}"` : '', 'Reply by email to set a time.'].filter(Boolean).join('\n');
  }
  if (e.interest === 'company') {
    const d = e.domains || [];
    return ['quant.rich: monitoring sign-up', e.email, d.length ? `${d.length} site${d.length === 1 ? '' : 's'}: ${d.slice(0, 12).join(', ')}${d.length > 12 ? ', …' : ''}` : ''].filter(Boolean).join('\n');
  }
  if (e.interest === 'alert') return ['quant.rich: alert sign-up', e.email, `${e.domain}${e.grade ? ` (was ${e.grade})` : ''}`].join('\n');
  if (e.interest === 'weekly') return ['quant.rich: weekly list sign-up', e.email].join('\n');
  return [`quant.rich: sign-up (${e.interest})`, e.email, e.domain || ''].filter(Boolean).join('\n');
}
