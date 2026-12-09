import { NextResponse } from 'next/server';
import { BRAND } from '@/config/brand';

export const runtime = 'nodejs';

type Payload = {
  company?: string;
  contact?: string;
  email?: string;
  phone?: string;
  country?: string;
  website?: string;
  categories?: string;
  volume?: string;
  message?: string;
  consent?: boolean;
  trap?: string;
};

const buckets = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = 5;

function clean(value: unknown, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return (
    forwarded?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

function allowed(ip: string): boolean {
  const now = Date.now();
  let bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(ip, bucket);
  }
  bucket.count += 1;
  return bucket.count <= LIMIT;
}

function enquiryText(data: Record<string, string>): string {
  return [
    `New wholesale enquiry — ${BRAND.name}`,
    `Company: ${data.company}`,
    `Contact: ${data.contact}`,
    `Email: ${data.email}`,
    `Phone / WhatsApp: ${data.phone || '—'}`,
    `Country / region: ${data.country}`,
    `Website / social: ${data.website || '—'}`,
    `Categories / brands: ${data.categories || '—'}`,
    `Estimated monthly volume: ${data.volume || '—'}`,
    '',
    'Message:',
    data.message,
  ].join('\n');
}

async function sendEmail(data: Record<string, string>): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.WHOLESALE_EMAIL_TO?.trim();
  if (!apiKey || !to) return false;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.WHOLESALE_EMAIL_FROM || 'onboarding@resend.dev',
      to: to.split(',').map((item) => item.trim()).filter(Boolean),
      reply_to: data.email,
      subject: `Wholesale enquiry · ${data.company}`,
      text: enquiryText(data),
    }),
  });
  return response.ok;
}

async function sendChatwoot(data: Record<string, string>): Promise<boolean> {
  const token = process.env.CHATWOOT_API_TOKEN?.trim();
  const accountId = process.env.CHATWOOT_ACCOUNT_ID?.trim();
  const inboxId = Number(process.env.CHATWOOT_INBOX_ID);
  const base = (process.env.CHATWOOT_BASE_URL || BRAND.services.chatwootBaseUrl).replace(/\/$/, '');
  if (!token || !accountId || !Number.isFinite(inboxId) || inboxId <= 0) return false;

  const headers = {
    'Content-Type': 'application/json',
    api_access_token: token,
  };

  const contactResponse = await fetch(
    `${base}/api/v1/accounts/${accountId}/contacts`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        inbox_id: inboxId,
        name: data.contact,
        email: data.email,
        phone_number: data.phone || undefined,
        additional_attributes: {
          company_name: data.company,
          country: data.country,
          website: data.website,
          categories: data.categories,
          monthly_volume: data.volume,
        },
      }),
    },
  );
  if (!contactResponse.ok) return false;
  const contactJson = (await contactResponse.json().catch(() => ({}))) as {
    payload?: { contact?: { id?: number } };
  };
  const contactId = contactJson.payload?.contact?.id;
  if (!contactId) return false;

  const conversationResponse = await fetch(
    `${base}/api/v1/accounts/${accountId}/conversations`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        source_id: `wholesale-${Date.now()}`,
        inbox_id: inboxId,
        contact_id: contactId,
        message: { content: enquiryText(data) },
      }),
    },
  );
  return conversationResponse.ok;
}

export async function POST(request: Request) {
  try {
    if (!allowed(clientIp(request))) {
      return NextResponse.json({ error: 'Too many enquiries. Try again later.' }, { status: 429 });
    }

    const body = (await request.json().catch(() => ({}))) as Payload;
    if (clean(body.trap, 200)) {
      return NextResponse.json({ ok: true });
    }

    const data = {
      company: clean(body.company, 160),
      contact: clean(body.contact, 120),
      email: clean(body.email, 200).toLowerCase(),
      phone: clean(body.phone, 60),
      country: clean(body.country, 80),
      website: clean(body.website, 200),
      categories: clean(body.categories, 200),
      volume: clean(body.volume, 80),
      message: clean(body.message, 2000),
    };

    if (
      !data.company ||
      !data.contact ||
      !data.email ||
      !data.country ||
      !data.message ||
      body.consent !== true
    ) {
      return NextResponse.json({ error: 'Please complete all required fields.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      return NextResponse.json({ error: 'Please enter a valid business email.' }, { status: 400 });
    }

    const [emailOk, chatwootOk] = await Promise.all([
      sendEmail(data).catch(() => false),
      sendChatwoot(data).catch(() => false),
    ]);

    if (!emailOk && !chatwootOk) {
      if (process.env.WHOLESALE_DEBUG === '1') {
        console.info('[wholesale]', data);
        return NextResponse.json({ ok: true, debug: true });
      }
      return NextResponse.json(
        { error: 'Enquiry channel is not configured yet. Please contact us directly.' },
        { status: 503 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not send your enquiry.' }, { status: 500 });
  }
}
