'use client';

import { uid } from './calc';
import { getSupabase, supabaseConfigured } from './db/supabase';

/** Belege zu Ausgaben im privaten Storage-Bucket „receipts“ (Pfad beginnt mit der Firmen-ID) */
const BUCKET = 'receipts';
export const RECEIPT_ACCEPT = 'image/*,application/pdf';

export type ReceiptFields = {
  supplier: string; date: string; receiptNo: string; description: string; category: string;
  gross: number; vat: number; currency: string; billedTo: string;
};

export type PreparedReceipt = { blob: Blob; base64: string; mediaType: 'image/jpeg' | 'application/pdf'; ext: 'jpg' | 'pdf' };

const toBase64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ''));
  reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
  reader.readAsDataURL(blob);
});

/** Fotos verkleinern (lange Seite max. 1800 px, JPEG) – lesbar für die KI, klein genug fürs Hochladen */
export async function prepareReceipt(file: File): Promise<PreparedReceipt> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (file.size > 5 * 1024 * 1024) throw new Error('Die PDF-Datei ist größer als 5 MB.');
    return { blob: file, base64: await toBase64(file), mediaType: 'application/pdf', ext: 'pdf' };
  }
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error('Dieses Bildformat kann der Browser nicht öffnen. Bitte als JPG oder PNG aufnehmen.');
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Bild konnte nicht verarbeitet werden.');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('Bild konnte nicht verarbeitet werden.');
  return { blob, base64: await toBase64(blob), mediaType: 'image/jpeg', ext: 'jpg' };
}

export async function uploadReceipt(companyId: string, date: string, file: PreparedReceipt): Promise<string> {
  const path = `${companyId}/${(date || new Date().toISOString()).slice(0, 4)}/${uid()}.${file.ext}`;
  const { error } = await getSupabase().storage.from(BUCKET).upload(path, file.blob, { contentType: file.mediaType, upsert: false });
  if (error) throw new Error(/bucket/i.test(error.message) ? 'Der Speicher für Belege ist noch nicht eingerichtet (SQL-Datei „automation“ ausführen).' : error.message);
  return path;
}

/** Kurzlebiger Link zum Ansehen (5 Minuten) */
export async function receiptUrl(path: string) {
  const { data, error } = await getSupabase().storage.from(BUCKET).createSignedUrl(path, 300);
  if (error || !data) throw new Error(error?.message || 'Beleg nicht gefunden.');
  return data.signedUrl;
}

export async function removeReceipt(path: string) {
  await getSupabase().storage.from(BUCKET).remove([path]);
}

export class ReceiptError extends Error {
  constructor(message: string, readonly upgrade?: string) { super(message); }
}

/** Beleg von der KI auslesen lassen (zählt als eine Aufgabe des KI-Assistenten) */
export async function scanReceipt(companyId: string, file: PreparedReceipt): Promise<ReceiptFields> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (supabaseConfigured) {
    const { data } = await getSupabase().auth.getSession();
    if (data.session) { headers.authorization = `Bearer ${data.session.access_token}`; headers['x-vysn-token'] = data.session.access_token; }
  }
  const res = await fetch('/api/receipt', { method: 'POST', headers, body: JSON.stringify({ companyId, data: file.base64, mediaType: file.mediaType }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ReceiptError(json.error || 'Die Belegerkennung ist gerade nicht erreichbar.', json.upgrade);
  return json.fields as ReceiptFields;
}
