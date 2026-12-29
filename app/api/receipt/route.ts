import { NextResponse } from 'next/server';
import { readReceipt } from '../../../lib/server/receipt';
import type { ReceiptImage } from '../../../lib/server/receipt';
import { aiActive, aiCostCapMicros, aiDailyLimit, aiMonthlyLimit } from '../../../lib/server/ai-addon';
import { adminDb, memberRole, userFromRequest } from '../../../lib/server/supabase-admin';
import { EXPENSE_CATEGORIES } from '../../../lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const TYPES: ReceiptImage['mediaType'][] = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
const MAX_BASE64 = 7_000_000; // ~5 MB Datei

/** Beleg-Foto auslesen (Teil der KI-Zusatzbuchung; ein Beleg = eine Aufgabe) */
export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: 'Die Belegerkennung ist noch nicht eingerichtet.' }, { status: 503 });
  const user = await userFromRequest(req);
  if (!user) return NextResponse.json({ error: 'Ihre Anmeldung ist abgelaufen. Bitte die Seite neu laden.' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const companyId = String(body.companyId || '');
  const data = String(body.data || '');
  const mediaType = String(body.mediaType || '') as ReceiptImage['mediaType'];
  if (!companyId || !data || !TYPES.includes(mediaType)) return NextResponse.json({ error: 'Ungültige Anfrage.' }, { status: 400 });
  if (data.length > MAX_BASE64) return NextResponse.json({ error: 'Das Bild ist zu groß (max. 5 MB).' }, { status: 413 });
  if (!(await memberRole(companyId, user.id))) return NextResponse.json({ error: 'Kein Zugriff auf diese Firma.' }, { status: 403 });

  const { data: company } = await adminDb().from('companies').select('ai_status, small_business, default_vat').eq('id', companyId).single();
  if (!company || !aiActive(company.ai_status)) return NextResponse.json({ error: 'Die Belegerkennung gehört zum KI-Assistenten – bitte unter „Erweiterungen“ buchen.', upgrade: 'ai' }, { status: 402 });
  const { data: remaining, error: limitError } = await adminDb().rpc('ai_take', { p_company: companyId, p_daily: aiDailyLimit(), p_monthly: aiMonthlyLimit(), p_cost_cap: aiCostCapMicros() });
  if (limitError) {
    console.error('ai_take', limitError);
    return NextResponse.json({ error: 'Die Belegerkennung ist noch nicht vollständig eingerichtet.' }, { status: 503 });
  }
  if (remaining < 0) return NextResponse.json({ error: 'Das Kontingent für KI-Aufgaben ist aufgebraucht. Bitte den Beleg selbst erfassen.' }, { status: 429 });

  try {
    const rates = company.small_business ? [0] : [20, 13, 10, 0];
    const { fields, costMicros } = await readReceipt({ data, mediaType }, [...EXPENSE_CATEGORIES], rates);
    const { error: costError } = await adminDb().rpc('ai_add_cost', { p_company: companyId, p_micros: costMicros });
    if (costError) console.error('ai_add_cost', costError);
    if (!fields) return NextResponse.json({ error: 'Der Beleg ließ sich nicht lesen. Bitte ein schärferes Foto versuchen oder selbst erfassen.' }, { status: 422 });
    return NextResponse.json({ fields, remaining });
  } catch (e) {
    console.error('receipt', e);
    return NextResponse.json({ error: 'Die Belegerkennung ist gerade nicht erreichbar.' }, { status: 502 });
  }
}
