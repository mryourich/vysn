'use client';

import { Info } from 'lucide-react';

/** Hinweis, wenn die Datenbank-Erweiterung der Etappe 3 noch nicht eingespielt ist */
export function RecordsMissing() {
  return (
    <div className="notice notice-warn mb">
      <Info size={16} />
      <span>Dieser Bereich braucht noch ein Datenbank-Update. Bitte die Datei <strong>supabase/migrations/20270102090000_records.sql</strong> einmalig im Supabase-Dashboard (SQL Editor) ausführen und die Seite neu laden.</span>
    </div>
  );
}

/** CSV-Datei (UTF-8 mit BOM, Semikolon) herunterladen */
export function downloadCsv(name: string, text: string) {
  const blob = new Blob([text.startsWith('\uFEFF') ? text : '\uFEFF' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const csvCell = (s: string | number) => {
  const v = typeof s === 'number' ? s.toFixed(2).replace('.', ',') : s;
  return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};
