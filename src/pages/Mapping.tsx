import { useState } from 'react';
import { fwColor } from '../components/charts';
import { Card } from '../components/ui';
import { useStore } from '../lib/store';
import type { Crosswalk } from '../lib/types';

const gradeKey = (c: Crosswalk) => c.grade === 'Parcial' ? `Parcial · ${c.stricter === 'Complementarios' ? 'complementarios' : `${c.stricter} más exigente`}` : c.grade;
const GRADES = ['Total', 'Parcial · ENS más exigente', 'Parcial · RGPD más exigente', 'Parcial · ISO más exigente', 'Parcial · complementarios', 'Inexistente'];
const GCOLOR: Record<string, string> = { Total: '#8fd16a', 'Parcial · ENS más exigente': '#f4a3a8', 'Parcial · RGPD más exigente': '#9fd7b6', 'Parcial · ISO más exigente': '#a9bbf0', 'Parcial · complementarios': '#ffe46b', Inexistente: '#d8d2c2' };

export default function Mapping() {
  const { catalog } = useStore();
  const [dom, setDom] = useState('all');
  const [grade, setGrade] = useState('all');
  const [tab, setTab] = useState<'cw' | 'req'>('cw');
  if (!catalog) return null;
  const req = (id: string | null) => catalog.requirements.find(r => r.id === id);
  const list = catalog.crosswalk.filter(c => (dom === 'all' || c.domain_id === dom) && (grade === 'all' || gradeKey(c) === grade));
  const ReqCell = ({ id }: { id: string | null }) => {
    const r = req(id); if (!r) return <span className="faint">— sin equivalente</span>;
    return <div><b className="mono" style={{ color: fwColor(r.framework_id) }}>{r.framework_id} {r.ref}</b><div className="small">{r.title}</div></div>;
  };

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Mapeo entre marcos</h1>
          <div className="lead">Crosswalk de 30 correspondencias entre ISO/IEC 27001:2022, ENS (RD 311/2022, categoría ALTA) y RGPD, contrastado con la guía CCN-STIC 825 (abril 2026).</div></div>
        <div className="actions">
          <button className={`chip ${tab === 'cw' ? 'on' : ''}`} onClick={() => setTab('cw')}>Crosswalk</button>
          <button className={`chip ${tab === 'req' ? 'on' : ''}`} onClick={() => setTab('req')}>Requisitos ({catalog.requirements.length})</button>
        </div>
      </div>

      <div className="grid g2" style={{ marginBottom: 18 }}>
        <Card title="Grado de equivalencia">
          {GRADES.map(g => {
            const n = catalog.crosswalk.filter(c => gradeKey(c) === g).length;
            return (
              <div key={g} style={{ display: 'grid', gridTemplateColumns: '200px 1fr 30px', gap: 8, alignItems: 'center', marginBottom: 6, cursor: 'pointer' }} onClick={() => setGrade(grade === g ? 'all' : g)}>
                <span className="small" style={{ fontWeight: grade === g ? 700 : 400 }}>{g}</span>
                <div style={{ height: 16, width: `${(n / 12) * 100}%`, background: GCOLOR[g], borderRadius: '2px 8px 2px 6px', minWidth: 4 }} />
                <b className="mono">{n}</b>
              </div>
            );
          })}
          <p className="small faint" style={{ marginTop: 8 }}>ISO dice <i>qué</i> controlar; el ENS dice <i>cómo</i>. Por eso el ENS marca el listón en la mayoría de parciales.</p>
        </Card>
        <Card title="Dominio × grado">
          <table className="ruled">
            <thead><tr><th>Dominio</th>{GRADES.map(g => <th key={g} title={g} style={{ textAlign: 'center' }}><span style={{ display: 'inline-block', width: 12, height: 12, background: GCOLOR[g] }} /></th>)}</tr></thead>
            <tbody>{catalog.domains.map(d => (
              <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => setDom(dom === d.id ? 'all' : d.id)}>
                <td className="small" style={{ fontWeight: dom === d.id ? 700 : 400 }}>{d.id} · {d.name}</td>
                {GRADES.map(g => { const n = catalog.crosswalk.filter(c => c.domain_id === d.id && gradeKey(c) === g).length;
                  return <td key={g} style={{ textAlign: 'center', background: n ? GCOLOR[g] + '88' : undefined }} className="mono">{n || ''}</td>; })}
              </tr>
            ))}</tbody>
          </table>
        </Card>
      </div>

      <div className="filters">
        <select value={dom} onChange={e => setDom(e.target.value)}><option value="all">Todos los dominios</option>{catalog.domains.map(d => <option key={d.id} value={d.id}>{d.id} · {d.name}</option>)}</select>
        <select value={grade} onChange={e => setGrade(e.target.value)}><option value="all">Cualquier grado</option>{GRADES.map(g => <option key={g}>{g}</option>)}</select>
      </div>

      {tab === 'cw' ? (
        <div className="table-wrap">
          <table className="ruled">
            <thead><tr><th>ID</th><th>Requisito A</th><th>Requisito B</th><th>Equivalencia</th><th>Justificación</th><th>CCN-STIC 825</th><th>UCC</th></tr></thead>
            <tbody>{list.map(c => (
              <tr key={c.id}>
                <td className="mono">{c.id}</td><td style={{ minWidth: 170 }}><ReqCell id={c.req_a} /></td><td style={{ minWidth: 170 }}><ReqCell id={c.req_b} /></td>
                <td><span className="hl" style={{ background: GCOLOR[gradeKey(c)] }}>{gradeKey(c)}</span></td>
                <td className="small" style={{ maxWidth: 380 }}>{c.justification}</td>
                <td className="small muted" style={{ maxWidth: 180 }}>{c.ccn825 ?? '— (RGPD: sin mapeo oficial)'}</td>
                <td className="mono small">{c.control_id}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="ruled">
            <thead><tr><th>Marco</th><th>Referencia</th><th>Requisito</th><th>Resumen (propio)</th><th>Aplicabilidad</th><th>Dominio</th><th>Controles</th></tr></thead>
            <tbody>{catalog.requirements.filter(r => dom === 'all' || r.domain_id === dom).map(r => (
              <tr key={r.id} style={{ opacity: r.applicable ? 1 : 0.55 }}>
                <td><b style={{ color: fwColor(r.framework_id) }}>{r.framework_id}</b></td><td className="mono">{r.ref}</td><td>{r.title}</td>
                <td className="small muted">{r.summary}</td><td className="small">{r.applicability ?? '—'}</td><td className="small">{r.domain_id}</td>
                <td className="mono small">{catalog.controls.filter(c => c.reqs.includes(r.id)).map(c => c.id).join(', ')}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
