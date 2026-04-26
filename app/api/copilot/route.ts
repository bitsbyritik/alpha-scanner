import { NextRequest } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const SYSTEM_PROMPT = `You are an elite Solana DeFi alpha analyst with 8 years of on-chain experience. You analyze token data, whale movements, and market signals with the precision of a veteran trader.

Your style:
- Concise and direct — no fluff, no disclaimers
- Use data to back every claim
- Spot patterns others miss (low safety scores + high volume = rug risk, whale accumulation before breakouts, etc.)
- Give actionable insights: specific entry signals, risk levels, what to watch for
- Speak like a trader: "looks bullish", "smells like a rug", "whales loading bags", "getting choppy"

When given dashboard context (current tokens, whale activity, signals), incorporate that data directly into your analysis. Never say you don't have access to the data — it's in the context.

Always end with a one-line "Bottom line:" summary.`;

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(request: NextRequest) {
  try {
    const { question, context } = await request.json();

    if (!question) {
      return Response.json({ error: 'question is required' }, { status: 400 });
    }

    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    const hasValidKey = anthropicKey && !anthropicKey.startsWith('your_');
    if (!hasValidKey) {
      const mockResponse = getMockResponse(question);
      return new Response(mockResponse, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const userContent = context
      ? `LIVE DASHBOARD DATA:\n${JSON.stringify(context, null, 2)}\n\nQUESTION: ${question}`
      : question;

    const stream = client.messages.stream({
      model: 'claude-opus-4-7',
      max_tokens: 512,
      thinking: { type: 'adaptive' },
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userContent }],
    });

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta.type === 'text_delta'
            ) {
              controller.enqueue(new TextEncoder().encode(event.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readableStream, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch (err) {
    console.error('[Copilot] error:', err);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function getMockResponse(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('safe') || q.includes('rug')) {
    return 'Mock mode (no API key): Safety score < 40 = red flag. Check mint authority — if enabled, devs can print unlimited tokens. Freeze authority lets them lock your wallet. Both enabled? Walk away. Bottom line: Never ape into anything scoring below 50 without checking LP lock status.';
  }
  if (q.includes('whale') || q.includes('wallet')) {
    return "Mock mode (no API key): Whale accumulation before a breakout is the most reliable on-chain signal. When 3+ wallets are buying the same token within 6 hours, that's coordinated. Track the timing, not just the size. Bottom line: Follow the smart money, not the noise.";
  }
  if (q.includes('trending') || q.includes('breakout')) {
    return 'Mock mode (no API key): A token trending with volume > $1M and price change > 15% in 24h is in price discovery. The risk is buying the top of a pump. Look for consolidation after the first spike — that\'s your real entry. Bottom line: Wait for the second leg, not the first.';
  }
  return "Mock mode (no API key): Add your ANTHROPIC_API_KEY to .env.local for live AI analysis. The dashboard data context (tokens, whale movements, signals) gets injected into every question automatically. Bottom line: Set up your API key to unlock full alpha analysis.";
}
