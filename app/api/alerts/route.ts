import { NextRequest } from 'next/server';

interface AlertPayload {
  chatId: string;
  signals: Array<{
    type: string;
    tokenSymbol: string;
    conviction: number;
    description: string;
  }>;
  alertTypes: {
    breakout: boolean;
    whale: boolean;
    newListing: boolean;
    dumpAlert: boolean;
  };
}

const TYPE_MAP: Record<string, keyof AlertPayload['alertTypes']> = {
  BREAKOUT: 'breakout',
  WHALE_IN: 'whale',
  NEW_LISTING: 'newListing',
  DUMP_ALERT: 'dumpAlert',
};

export async function POST(request: NextRequest) {
  const body: AlertPayload = await request.json();
  const { chatId, signals, alertTypes } = body;

  if (!chatId || !signals?.length) {
    return Response.json({ error: 'chatId and signals required' }, { status: 400 });
  }

  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return Response.json({ sent: 0, isMock: true, message: 'No TELEGRAM_BOT_TOKEN set' });
  }

  const filtered = signals.filter(s => {
    const key = TYPE_MAP[s.type];
    return key ? alertTypes[key] : false;
  });

  if (!filtered.length) {
    return Response.json({ sent: 0, message: 'No signals matching active alert types' });
  }

  const SIGNAL_EMOJI: Record<string, string> = {
    BREAKOUT: '🚀',
    WHALE_IN: '🐋',
    NEW_LISTING: '✨',
    DUMP_ALERT: '🔴',
  };

  let sent = 0;
  const errors: string[] = [];

  for (const signal of filtered.slice(0, 5)) {
    const emoji = SIGNAL_EMOJI[signal.type] ?? '⚡';
    const text = [
      `${emoji} *${signal.type}* — ${signal.tokenSymbol}`,
      `Conviction: ${signal.conviction}/100`,
      signal.description,
      `\n_Birdeye Alpha Scanner_`,
    ].join('\n');

    try {
      const res = await fetch(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' }),
        }
      );
      if (res.ok) sent++;
      else errors.push(await res.text());
    } catch (err) {
      errors.push(String(err));
    }
  }

  return Response.json({ sent, errors: errors.length ? errors : undefined });
}
