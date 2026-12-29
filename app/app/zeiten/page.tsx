'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Clock, FolderKanban, Pause, Play, Plus, ReceiptText, Trash2 } from 'lucide-react';
import { formatDate, money, today } from '../../../lib/calc';
import { docEditPath } from '../../../lib/docs';
import { emptyProject, emptyTimeEntry } from '../../../lib/records';
import { useStore } from '../../../lib/store';
import { entriesPeriod, entryValue, formatMinutes, hours, invoiceLines, isBilled, openEntries, parseDuration } from '../../../lib/timesheet';
import type { Project, TimeEntry } from '../../../lib/types';
import { Badge, Empty, Field, Modal, NumberInput, PageHeader, Segmented, StatCard } from '../../../components/app/ui';
import { RecordsMissing } from '../../../components/app/records-notice';

type Timer = { start: string; projectId: string; description: string };

/** Zeiterfassung: Stoppuhr oder manuell, je Projekt – offene Stunden mit einem Klick abrechnen */
export default function TimesPage() {
  const store = useStore();
  const { data, activeCompanyId, saveRecord, recordsReady } = store;
  const router = useRouter();
  const [tab, setTab] = useState<'entries' | 'projects'>('entries');
  const [editEntry, setEditEntry] = useState<TimeEntry | null>(null);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [projectFilter, setProjectFilter] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const timerKey = `vysn-timer-${activeCompanyId || 'local'}`;
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(Date.now());
  const [draft, setDraft] = useState<Omit<Timer, 'start'>>({ projectId: '', description: '' });

  useEffect(() => {
    try { setTimer(JSON.parse(localStorage.getItem(timerKey) || 'null')); } catch { setTimer(null); }
  }, [timerKey]);
  useEffect(() => {
    if (!timer) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [timer]);

  const projects = useMemo(() => [...data.projects].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, 'de')), [data.projects]);
  const projectOf = (id: string) => data.projects.find((p) => p.id === id);
  const customerName = (id: string) => data.customers.find((c) => c.id === id)?.name || '';
  const lastPerson = () => { try { return localStorage.getItem('vysn-time-person') || ''; } catch { return ''; } };

  const startTimer = () => {
    const t = { start: new Date().toISOString(), ...draft };
    localStorage.setItem(timerKey, JSON.stringify(t));
    setTimer(t);
    setNow(Date.now());
  };
  const stopTimer = () => {
    if (!timer) return;
    const minutes = Math.max(1, Math.round((Date.now() - new Date(timer.start).getTime()) / 60000));
    localStorage.removeItem(timerKey);
    setTimer(null);
    setEditEntry({ ...emptyTimeEntry(timer.start.slice(0, 10)), projectId: timer.projectId, description: timer.description, minutes, person: lastPerson() });
  };
  const elapsed = timer ? Math.max(0, Math.floor((now - new Date(timer.start).getTime()) / 1000)) : 0;
  const clock = `${Math.floor(elapsed / 3600)}:${String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;

  const month = today().slice(0, 7);
  const monthMinutes = data.timeEntries.filter((e) => e.date.startsWith(month)).reduce((s, e) => s + e.minutes, 0);
  const open = openEntries(data);
  const openMinutes = open.reduce((s, e) => s + e.minutes, 0);
  const openValue = open.reduce((s, e) => s + entryValue(e, projectOf(e.projectId)), 0);

  const entries = data.timeEntries
    .filter((e) => (!projectFilter || e.projectId === projectFilter) && (!onlyOpen || (e.billable && !isBilled(e, data))))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  /** Offene Stunden eines Projekts als Rechnungsentwurf an den Kunden */
  const bill = async (project: Project) => {
    const list = openEntries(data, project.id);
    if (!list.length) return;
    if (!project.customerId) { alert('Bitte dem Projekt zuerst einen Kunden zuordnen.'); setEditProject(project); return; }
    setBusy(project.id);
    try {
      const doc = await store.createDoc('invoice', project.customerId);
      if (!doc) return;
      const vat = data.company?.smallBusiness ? 0 : data.company?.defaultVat ?? 20;
      store.saveDoc({ ...doc, subject: `Leistungen ${project.name}`, serviceDate: entriesPeriod(list), items: [...doc.items, ...invoiceLines(list, project, vat)] });
      for (const e of list) saveRecord('time', { ...e, invoiceId: doc.id });
      router.push(docEditPath(doc));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="page">
      <PageHeader title="Zeiterfassung" description="Arbeitszeiten je Projekt erfassen – per Stoppuhr oder nachträglich – und offene Stunden mit einem Klick verrechnen."
        actions={<>
          <button className="btn" disabled={!recordsReady} onClick={() => setEditProject(emptyProject())}><FolderKanban size={16} /> Neues Projekt</button>
          <button className="btn btn-primary" disabled={!recordsReady} onClick={() => setEditEntry({ ...emptyTimeEntry(today()), projectId: projectFilter, person: lastPerson() })}><Plus size={16} /> Zeit erfassen</button>
        </>} />
      {!recordsReady ? <RecordsMissing /> : null}

      <section className="card">
        <div className="timer-card">
          <span className="timer-clock" aria-live="polite">{timer ? clock : '0:00:00'}</span>
          {timer ? (
            <span className="muted">{projectOf(timer.projectId)?.name || 'Ohne Projekt'}{timer.description ? ` · ${timer.description}` : ''} – läuft seit {new Date(timer.start).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })}</span>
          ) : (
            <>
              <Field label="Projekt">
                <select value={draft.projectId} onChange={(e) => setDraft({ ...draft, projectId: e.target.value })}>
                  <option value="">Ohne Projekt</option>
                  {projects.filter((p) => p.active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="Tätigkeit"><input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="z. B. Montage Küche" /></Field>
            </>
          )}
          {timer
            ? <button className="btn btn-primary" onClick={stopTimer}><Pause size={16} /> Stoppen</button>
            : <button className="btn btn-primary" disabled={!recordsReady} onClick={startTimer}><Play size={16} /> Starten</button>}
        </div>
      </section>

      <div className="stats stats-3">
        <StatCard label="Stunden diesen Monat" value={formatMinutes(monthMinutes)} />
        <StatCard label="Offen zu verrechnen" value={formatMinutes(openMinutes)} sub={`${open.length} Einträge`} />
        <StatCard label="Wert offener Stunden" value={money(openValue)} tone={openValue ? 'success' : undefined} sub="netto, nach Stundensatz" />
      </div>

      <div className="toolbar">
        <Segmented value={tab} options={[['entries', 'Zeiten'], ['projects', 'Projekte']]} onChange={setTab} />
        {tab === 'entries' ? (
          <>
            <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label="Projekt">
              <option value="">Alle Projekte</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <label className="check"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> nur offene</label>
          </>
        ) : null}
      </div>

      {tab === 'entries' ? (
        <section className="card">
          {entries.length ? (
            <div className="table">
              <div className="tr th tr-g" style={{ '--cols': '96px minmax(0, 2fr) minmax(0, 1fr) 90px 130px' } as React.CSSProperties}><span>Datum</span><span>Tätigkeit</span><span>Person</span><span className="td-num">Dauer</span><span className="td-num">Status</span></div>
              {entries.map((e) => {
                const p = projectOf(e.projectId);
                const billed = isBilled(e, data);
                const inv = billed ? data.documents.find((d) => d.id === e.invoiceId) : null;
                return (
                  <div key={e.id} role="button" tabIndex={0} className="tr tr-g" style={{ '--cols': '96px minmax(0, 2fr) minmax(0, 1fr) 90px 130px', '--cols-m': 'minmax(0, 1fr) auto' } as React.CSSProperties}
                    onClick={() => (billed ? router.push(docEditPath(inv!)) : setEditEntry(e))} onKeyDown={(ev) => ev.key === 'Enter' && (billed ? router.push(docEditPath(inv!)) : setEditEntry(e))}>
                    <span className="hide-m">{formatDate(e.date)}</span>
                    <span className="cell-main"><strong>{e.description || 'Arbeitszeit'}</strong><small>{[p?.name || 'Ohne Projekt', formatDate(e.date)].join(' · ')}</small></span>
                    <span className="hide-m">{e.person || '–'}</span>
                    <span className="td-num">{formatMinutes(e.minutes)}</span>
                    <span className="td-num hide-m">
                      {billed ? <Badge tone="success">{inv?.number}</Badge> : e.billable ? (p?.rate ? money(entryValue(e, p)) : <Badge>offen</Badge>) : <Badge>intern</Badge>}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty icon={<Clock size={22} />} title="Noch keine Zeiten erfasst" text="Starten Sie die Stoppuhr oder erfassen Sie Arbeitszeiten nachträglich – mit Projekt, Stundensatz und Kunde werden sie direkt verrechenbar."
              action={<button className="btn btn-primary" disabled={!recordsReady} onClick={() => setEditEntry({ ...emptyTimeEntry(today()), person: lastPerson() })}><Plus size={16} /> Zeit erfassen</button>} />
          )}
        </section>
      ) : (
        <section className="card">
          {projects.length ? (
            <div className="table">
              <div className="tr th tr-g" style={{ '--cols': 'minmax(0, 2fr) 110px 100px 110px 170px' } as React.CSSProperties}><span>Projekt</span><span className="td-num">Stundensatz</span><span className="td-num">Gesamt</span><span className="td-num">Offen</span><span /></div>
              {projects.map((p) => {
                const all = data.timeEntries.filter((e) => e.projectId === p.id);
                const openList = openEntries(data, p.id);
                const openMin = openList.reduce((s, e) => s + e.minutes, 0);
                return (
                  <div key={p.id} className={`tr tr-g ${p.active ? '' : 'tr-done'}`} style={{ '--cols': 'minmax(0, 2fr) 110px 100px 110px 170px', '--cols-m': 'minmax(0, 1fr) auto' } as React.CSSProperties}>
                    <span className="cell-main"><button className="link" onClick={() => setEditProject(p)}><strong>{p.name}</strong></button><small>{[customerName(p.customerId) || 'kein Kunde', p.active ? '' : 'abgeschlossen'].filter(Boolean).join(' · ')}</small></span>
                    <span className="td-num hide-m">{p.rate ? money(p.rate) : '–'}</span>
                    <span className="td-num hide-m">{formatMinutes(all.reduce((s, e) => s + e.minutes, 0))}</span>
                    <span className="td-num">{formatMinutes(openMin)}<small className="td-sub">{p.rate ? money(hours(openMin) * p.rate) : ''}</small></span>
                    <span className="row-actions">
                      <button className="btn btn-small" disabled={!openList.length || busy === p.id} onClick={() => bill(p)}><ReceiptText size={14} /> Abrechnen</button>
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty icon={<FolderKanban size={22} />} title="Noch keine Projekte" text="Ein Projekt bündelt Zeiten für einen Kunden – mit Stundensatz für die Abrechnung (Baustelle, Auftrag, Betreuung …)."
              action={<button className="btn btn-primary" disabled={!recordsReady} onClick={() => setEditProject(emptyProject())}><Plus size={16} /> Neues Projekt</button>} />
          )}
        </section>
      )}
      <p className="muted small">Arbeitszeitaufzeichnungen für Mitarbeiter sind in Österreich Pflicht (§ 26 AZG) – Beginn, Ende und Pausen. Diese Liste erfasst die verrechenbare Dauer je Tätigkeit.</p>

      {editEntry ? <EntryModal entry={editEntry} onClose={() => setEditEntry(null)} /> : null}
      {editProject ? <ProjectModal project={editProject} onClose={() => setEditProject(null)} /> : null}
    </div>
  );
}

function EntryModal({ entry, onClose }: { entry: TimeEntry; onClose: () => void }) {
  const { data, saveRecord, deleteRecord } = useStore();
  const [e, setE] = useState(entry);
  const [duration, setDuration] = useState(entry.minutes ? formatMinutes(entry.minutes).replace(' h', '') : '');
  const minutes = parseDuration(duration);
  const valid = minutes > 0 && !!e.date;
  const save = () => {
    if (!valid) return;
    saveRecord('time', { ...e, minutes, description: e.description.trim(), person: e.person.trim() });
    try { if (e.person.trim()) localStorage.setItem('vysn-time-person', e.person.trim()); } catch { /* optional */ }
    onClose();
  };
  return (
    <Modal title={entry.id ? 'Zeit bearbeiten' : 'Zeit erfassen'} onClose={onClose}
      footer={<>
        {entry.id ? <button className="btn btn-quiet danger mr-auto" onClick={() => { if (confirm('Eintrag löschen?')) { deleteRecord('time', entry.id); onClose(); } }}><Trash2 size={16} /> Löschen</button> : null}
        <button className="btn btn-quiet" onClick={onClose}>Abbrechen</button>
        <button className="btn btn-primary" disabled={!valid} onClick={save}>Speichern</button>
      </>}>
      <form className="form-grid" onSubmit={(ev) => { ev.preventDefault(); save(); }}>
        <Field label="Tätigkeit" span={2}><input value={e.description} onChange={(ev) => setE({ ...e, description: ev.target.value })} autoFocus placeholder="z. B. Montage, Beratung, Fahrt" /></Field>
        <Field label="Datum"><input type="date" value={e.date} onChange={(ev) => setE({ ...e, date: ev.target.value })} /></Field>
        <Field label="Projekt" span={2}>
          <select value={e.projectId} onChange={(ev) => setE({ ...e, projectId: ev.target.value })}>
            <option value="">Ohne Projekt</option>
            {data.projects.filter((p) => p.active || p.id === e.projectId).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Dauer" hint={minutes ? formatMinutes(minutes) : 'z. B. 1:30 oder 1,5'}><input value={duration} onChange={(ev) => setDuration(ev.target.value)} inputMode="decimal" placeholder="1:30" /></Field>
        <Field label="Person" span={2}><input value={e.person} onChange={(ev) => setE({ ...e, person: ev.target.value })} placeholder="optional" /></Field>
        <Field label="Verrechenbar"><Segmented value={e.billable ? 'yes' : 'no'} options={[['yes', 'Ja'], ['no', 'Intern']]} onChange={(v) => setE({ ...e, billable: v === 'yes' })} /></Field>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

function ProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const { data, saveRecord, deleteRecord } = useStore();
  const [p, setP] = useState(project);
  const used = data.timeEntries.some((e) => e.projectId === project.id);
  const valid = !!p.name.trim();
  const save = () => {
    if (!valid) return;
    saveRecord('project', { ...p, name: p.name.trim() });
    onClose();
  };
  return (
    <Modal title={project.id ? 'Projekt bearbeiten' : 'Neues Projekt'} onClose={onClose}
      footer={<>
        {project.id && !used ? <button className="btn btn-quiet danger mr-auto" onClick={() => { if (confirm('Projekt löschen?')) { deleteRecord('project', project.id); onClose(); } }}><Trash2 size={16} /> Löschen</button> : null}
        <button className="btn btn-quiet" onClick={onClose}>Abbrechen</button>
        <button className="btn btn-primary" disabled={!valid} onClick={save}>Speichern</button>
      </>}>
      <form className="form-grid" onSubmit={(ev) => { ev.preventDefault(); save(); }}>
        <Field label="Projektname" span={3}><input value={p.name} onChange={(ev) => setP({ ...p, name: ev.target.value })} autoFocus placeholder="z. B. Badsanierung Huber" /></Field>
        <Field label="Kunde" span={2}>
          <select value={p.customerId} onChange={(ev) => setP({ ...p, customerId: ev.target.value })}>
            <option value="">– kein Kunde –</option>
            {[...data.customers].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Stundensatz (netto)"><NumberInput value={p.rate} onChange={(rate) => setP({ ...p, rate })} suffix="€" min={0} /></Field>
        <Field label="Notiz" span={2}><input value={p.note} onChange={(ev) => setP({ ...p, note: ev.target.value })} placeholder="optional" /></Field>
        <Field label="Status"><Segmented value={p.active ? 'on' : 'off'} options={[['on', 'Aktiv'], ['off', 'Abgeschlossen']]} onChange={(v) => setP({ ...p, active: v === 'on' })} /></Field>
        <button type="submit" hidden />
      </form>
      {!data.customers.length ? <p className="muted small">Noch keine Kunden – <Link className="link" href="/app/kunden">Kunden anlegen</Link>.</p> : null}
    </Modal>
  );
}
