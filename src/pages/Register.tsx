import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { permissions } from '../App';
import { LevelChip, StatusTag } from '../components/ui';
import { appetiteIssue } from '../lib/compliance';
import { LEVELS } from '../lib/risk';
import { daysTo, fmtDate, useStore } from '../lib/store';
import type { Risk } from '../lib/types';

type SortKey = 'risk_id' | 'name' | 'inh_score' | 'res_score' | 'target_score' | 'deadline' | 'next_review' | 'status';

export default function Register() {
  const { user, risks, catalog } = useStore();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState('');
  const [levels, setLevels] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [owner, setOwner] = useState('');
  const [atype, setAtype] = useState('');
  const [fw, setFw] = useState('');
  const [onlyOverdue, setOnlyOverdue] = useState(sp.get('vencidos') === '1');
  const [onlyOutside, setOnlyOutside] = useState(false);
  const [full, setFull] = useState(false);
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'res_score', dir: -1 });
  const ids = sp.get('ids')?.split(',');
  if (!user || !catalog) return null;
  const can = permissions(user);
  const name = (id: string | null) => catalog.profiles.find(p => p.id === id)?.full_name ?? '—';
  const ctlReqs = (r: Risk) => [...new Set(r.risk_controls.flatMap(rc => catalog.controls.find(c => c.id === rc.control_id)?.reqs ?? []))];
  const nextDeadline = (r: Risk) => r.treatments.filter(t => t.validation !== 'Validado').map(t => t.deadline).filter(Boolean).sort()[0] ?? null;
  const isOverdue = (r: Risk) => r.treatments.some(t => t.validation !== 'Validado' && t.status !== 'Pendiente de validación' && (daysTo(t.deadline) ?? 1) < 0);

  const rows = useMemo(() => {
    let list = risks.filter(r => {
      if (ids && !ids.includes(r.risk_id)) return false;
      if (q && !`${r.risk_id} ${r.name} ${r.description} ${r.asset_id} ${r.vulnerability}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (levels.length && !levels.includes(r.res_level ?? '')) return false;
      if (status && r.status !== status) return false;
      if (owner && r.risk_owner !== owner && !r.treatments.some(t => t.owner_id === owner)) return false;
      if (atype && r.asset_type !== atype) return false;
      if (fw && !ctlReqs(r).some(id => id.startsWith(fw + '-'))) return false;
      if (onlyOverdue && !isOverdue(r)) return false;
      if (onlyOutside && !appetiteIssue(r)) return false;
      return true;
    });
    const val = (r: Risk): string | number => sort.k === 'deadline' ? nextDeadline(r) ?? '9999' : (r[sort.k as keyof Risk] as string | number) ?? -1;
    list = [...list].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
    return list;
  }, [risks, q, levels, status, owner, atype, fw, onlyOverdue, onlyOutside, sort, ids?.join()]); // eslint-disable-line

  const H = ({ k, children, en }: { k?: SortKey; children: React.ReactNode; en?: string }) => (
    <th className={k ? 'sort' : ''} onClick={() => k && setSort(s => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : -1 }))}>
      {children}{k && sort.k === k ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}{en && <span className="en">{en}</span>}
    </th>
  );

  const exportCsv = () => {
    const cols: [string, (r: Risk) => unknown][] = [
      ['Risk ID', r => r.risk_id], ['Asset Type', r => r.asset_type], ['Asset Name', r => catalog.assets.find(a => a.id === r.asset_id)?.name],
      ['Threat', r => r.threat_code], ['Vulnerability', r => r.vulnerability], ['Risk', r => r.name], ['Risk Description', r => r.description],
      ['Risk Owner', r => name(r.risk_owner)], ['Inherent Likelihood', r => r.inh_likelihood], ['Inherent Impact', r => r.inh_impact_eff],
      ['Inherent Risk Score', r => r.inh_score], ['Inherent Risk Level', r => r.inh_level],
      ['Existing Controls', r => r.risk_controls.map(c => c.control_id).join(' ')], ['Control Effectiveness', r => r.risk_controls.map(c => `${c.control_id}:${c.effectiveness}`).join(' ')],
      ['Compliance Mapping', r => ctlReqs(r).join(' ')], ['Residual Likelihood', r => r.res_likelihood], ['Residual Impact', r => r.res_impact],
      ['Residual Risk Score', r => r.res_score], ['Residual Risk Level', r => r.res_level], ['Risk Treatment', r => r.treatment_strategy],
      ['Treatment Actions', r => r.treatments.map(t => t.action).join(' | ')], ['Treatment Owner', r => [...new Set(r.treatments.map(t => name(t.owner_id)))].join(' | ')],
      ['Deadline', r => nextDeadline(r)], ['Status', r => r.status], ['Validation', r => r.treatments.map(t => t.validation).join(' | ')],
      ['Validation Evidence', r => r.treatments.map(t => t.evidence).filter(Boolean).join(' | ')],
      ['Validated By', r => r.treatments.map(t => t.validated_by && name(t.validated_by)).filter(Boolean).join(' | ')],
      ['Last Review Date', r => r.last_review], ['Next Review Date', r => r.next_review],
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.map(c => esc(c[0])).join(';'), ...rows.map(r => cols.map(c => esc(c[1](r))).join(';'))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `registro-riesgos-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Registro de riesgos</h1>
          <div className="lead">{rows.length} de {risks.length} riesgos visibles para tu perfil. Haz clic en una fila para ver su ficha completa.</div>
        </div>
        <div className="actions">
          <button onClick={() => setFull(f => !f)}>{full ? 'Vista resumida' : 'Todos los campos'}</button>
          <button onClick={exportCsv}>Exportar CSV</button>
          {can.createRisk && <button className="primary" onClick={() => nav('/riesgos/nuevo')}>+ Registrar riesgo</button>}
        </div>
      </div>

      <div className="filters">
        <input placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} style={{ minWidth: 220 }} />
        <div className="chipset">{LEVELS.map(l => (
          <button key={l} className={`chip ${levels.includes(l) ? 'on' : ''}`} onClick={() => setLevels(v => v.includes(l) ? v.filter(x => x !== l) : [...v, l])}>{l}</button>
        ))}</div>
        <select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">Todos los estados</option>
          {['Identificado', 'Evaluado', 'En tratamiento', 'Pendiente de validación', 'Cerrado', 'Aceptado'].map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={owner} onChange={e => setOwner(e.target.value)}>
          <option value="">Cualquier responsable</option>
          {catalog.profiles.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
        </select>
        <select value={atype} onChange={e => setAtype(e.target.value)}>
          <option value="">Cualquier tipo de activo</option>
          {catalog.assetTypes.map(a => <option key={a.code} value={a.code}>{a.code} {a.name}</option>)}
        </select>
        <select value={fw} onChange={e => setFw(e.target.value)}>
          <option value="">Cualquier marco</option>
          {catalog.frameworks.map(f => <option key={f.id} value={f.id}>{f.id}</option>)}
        </select>
        <label className="check small"><input type="checkbox" checked={onlyOverdue} onChange={e => setOnlyOverdue(e.target.checked)} />Con vencidos</label>
        <label className="check small"><input type="checkbox" checked={onlyOutside} onChange={e => setOnlyOutside(e.target.checked)} />Fuera del apetito</label>
        {ids && <button className="ghost small" onClick={() => setSp({})}>Quitar selección del mapa ✕</button>}
      </div>

      <div className="table-wrap">
        <table className="ruled">
          <thead>
            <tr>
              <H k="risk_id" en="Risk ID">ID</H>
              <H k="name" en="Risk">Riesgo</H>
              <th>Activo<span className="en">Asset Type · Name</span></th>
              {full && <><th>Amenaza<span className="en">Threat</span></th><th>Vulnerabilidad<span className="en">Vulnerability</span></th></>}
              <th>Responsable<span className="en">Risk Owner</span></th>
              {full && <><th>P · I<span className="en">Inherent L/I</span></th></>}
              <H k="inh_score" en="Inherent Risk">Inherente</H>
              <th>Controles<span className="en">Existing Controls</span></th>
              {full && <><th>Mapeo<span className="en">Compliance Mapping</span></th><th>P · I<span className="en">Residual L/I</span></th></>}
              <H k="res_score" en="Residual Risk">Residual</H>
              <H k="target_score" en="Target">Objetivo</H>
              <th>Tratamiento<span className="en">Risk Treatment</span></th>
              {full && <th>Acciones<span className="en">Treatment Actions · Owner</span></th>}
              <H k="deadline" en="Deadline">Plazo</H>
              <H k="status" en="Status">Estado</H>
              {full && <><th>Validación<span className="en">Validation · By</span></th><th>Revisión<span className="en">Last Review</span></th></>}
              <H k="next_review" en="Next Review">Próx. revisión</H>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => {
              const dl = nextDeadline(r), od = isOverdue(r);
              const asset = catalog.assets.find(a => a.id === r.asset_id);
              return (
                <tr key={r.risk_id} className="clickable" onClick={() => nav(`/riesgos/${r.risk_id}`)}>
                  <td className="mono">{r.risk_id}</td>
                  <td style={{ minWidth: 220 }}>{r.name}{appetiteIssue(r) && <div className="small" style={{ color: 'var(--red)' }}>● {appetiteIssue(r)}</div>}</td>
                  <td className="small"><span className="mono">{r.asset_type}</span><br />{asset?.name}</td>
                  {full && <><td className="small">{r.threat_code} {catalog.threats.find(t => t.code === r.threat_code)?.name}</td><td className="small" style={{ minWidth: 220 }}>{r.vulnerability}</td></>}
                  <td className="small nowrap">{name(r.risk_owner)}</td>
                  {full && <td className="mono">{r.inh_likelihood}·{r.inh_impact_eff}</td>}
                  <td><LevelChip level={r.inh_level} score={r.inh_score} /></td>
                  <td className="small mono">{r.risk_controls.map(c => <div key={c.control_id}>{c.control_id} <span className="faint">{c.effectiveness}</span></div>)}</td>
                  {full && <><td className="small mono" style={{ minWidth: 150 }}>{ctlReqs(r).join(', ')}</td><td className="mono">{r.res_likelihood}·{r.res_impact}</td></>}
                  <td><LevelChip level={r.res_level} score={r.res_score} /></td>
                  <td><LevelChip level={r.target_level} score={r.target_score} /></td>
                  <td className="small">{r.treatment_strategy ?? '—'}</td>
                  {full && <td className="small" style={{ minWidth: 240 }}>{r.treatments.map(t => <div key={t.id}>· {t.action} <span className="faint">({name(t.owner_id)})</span></div>)}</td>}
                  <td className="small nowrap" style={{ color: od ? 'var(--red)' : undefined }}>{fmtDate(dl)}{od && <div className="margin-note" style={{ fontSize: 16 }}>vencido</div>}</td>
                  <td><StatusTag status={r.status} /></td>
                  {full && <><td className="small">{r.treatments.map(t => <div key={t.id}>{t.validation}{t.validated_by ? ` · ${name(t.validated_by)}` : ''}</div>)}</td><td className="small nowrap">{fmtDate(r.last_review)}</td></>}
                  <td className="small nowrap">{fmtDate(r.next_review)}</td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={20} className="faint" style={{ padding: 20 }}>Ningún riesgo cumple los filtros.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
