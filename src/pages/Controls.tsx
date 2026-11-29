import { useState } from 'react';
import { Link } from 'react-router-dom';
import { permissions } from '../App';
import { Waffle, fwColor } from '../components/charts';
import { Card, LEVEL_HEX } from '../components/ui';
import { useStore } from '../lib/store';
import type { Control } from '../lib/types';

export default function Controls() {
  const { user, catalog, risks, api, run } = useStore();
  const [dom, setDom] = useState('all');
  const [st, setSt] = useState('all');
  const [q, setQ] = useState('');
  if (!user || !catalog) return null;
  const can = permissions(user);
  const color = (c: Control) => c.status === 'Implantado' ? (c.verified ? '#8fd16a' : LEVEL_HEX.Bajo) : c.status === 'Parcial' ? LEVEL_HEX.Medio : LEVEL_HEX['Crítico'];
  const list = catalog.controls.filter(c => (dom === 'all' || c.domain_id === dom) && (st === 'all' || c.status === st)
    && (!q || `${c.id} ${c.name} ${c.description}`.toLowerCase().includes(q.toLowerCase())));
  const usedIn = (id: string) => risks.filter(r => r.risk_controls.some(rc => rc.control_id === id));
  const plannedIn = (id: string) => risks.filter(r => r.treatments.some(t => t.control_id === id && t.validation !== 'Validado'));
  const n = (s: string) => catalog.controls.filter(c => c.status === s).length;

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Catálogo de controles</h1>
          <div className="lead">23 controles que cubren los 46 requisitos de ISO/IEC 27001, ENS y RGPD. Es la referencia para elegir controles existentes y medidas de tratamiento.</div></div>
      </div>
      <div className="grid g3" style={{ marginBottom: 18 }}>
        <Card title="Estado del catálogo" className="span2">
          <div style={{ display: 'flex', gap: 30, alignItems: 'center', flexWrap: 'wrap' }}>
            <Waffle items={catalog.controls.map(c => ({ id: c.id, label: `${c.id} ${c.name} · ${c.status}${c.verified ? ' (verificado)' : ''}`, color: color(c), mark: c.verified }))} />
            <div style={{ display: 'grid', gap: 8 }}>
              <div><span className="hl Bajo">{n('Implantado')}</span> implantados <span className="faint small">({catalog.controls.filter(c => c.verified).length} verificados ✓)</span></div>
              <div><span className="hl Medio">{n('Parcial')}</span> parciales</div>
              <div><span className="hl Crítico">{n('No implantado')}</span> no implantados</div>
              <p className="small faint" style={{ maxWidth: 300 }}>Cada brecha (parcial o no implantado) es una vulnerabilidad que alimenta el registro de riesgos.</p>
            </div>
          </div>
        </Card>
        <Card title="Por tipo">
          {(['Preventivo', 'Detectivo', 'Correctivo'] as const).map(t => (
            <div key={t} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed var(--border)' }}>
              <span>{t}<div className="small faint">{t === 'Preventivo' ? 'reduce la probabilidad' : 'reduce el impacto'}</div></span>
              <b style={{ fontSize: 22 }}>{catalog.controls.filter(c => c.control_type === t).length}</b>
            </div>
          ))}
        </Card>
      </div>

      <div className="filters">
        <input placeholder="Buscar control…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={dom} onChange={e => setDom(e.target.value)}><option value="all">Todos los dominios</option>{catalog.domains.map(d => <option key={d.id} value={d.id}>{d.id} · {d.name}</option>)}</select>
        <select value={st} onChange={e => setSt(e.target.value)}><option value="all">Cualquier estado</option>{['Implantado', 'Parcial', 'No implantado'].map(s => <option key={s}>{s}</option>)}</select>
      </div>

      <div className="table-wrap">
        <table className="ruled">
          <thead><tr><th>ID</th><th>Control</th><th>Tipo</th><th>Trazabilidad ISO · ENS · RGPD</th><th>Nivel exigido</th><th>Estado</th><th>Riesgos</th></tr></thead>
          <tbody>{list.map(c => (
            <tr key={c.id}>
              <td className="mono"><span style={{ display: 'inline-block', width: 8, height: 8, background: color(c), marginRight: 6, border: '1px solid #999' }} />{c.id}</td>
              <td style={{ maxWidth: 360 }}><b>{c.name}</b><div className="small muted">{c.description}</div>{c.gap_note && <div className="small" style={{ color: 'var(--red)' }}>Brecha: {c.gap_note}</div>}</td>
              <td className="small">{c.control_type}</td>
              <td className="small mono" style={{ minWidth: 170 }}>{c.reqs.map(r => <div key={r} style={{ color: fwColor(r.split('-')[0]) }}>{r.replace('-', ' ')}</div>)}</td>
              <td className="small">{c.level_framework}</td>
              <td className="small" style={{ minWidth: 150 }}>
                {can.editCatalog ? <>
                  <select value={c.status} onChange={e => run(() => api.updateControl(c.id, { status: e.target.value as Control['status'] }), 'Estado del control actualizado')}>
                    {['Implantado', 'Parcial', 'No implantado'].map(s => <option key={s}>{s}</option>)}</select>
                  <label className="check small" style={{ marginTop: 4 }}><input type="checkbox" checked={c.verified} onChange={e => run(() => api.updateControl(c.id, { verified: e.target.checked }), 'Verificación actualizada')} />verificado</label>
                </> : <>{c.status}{c.verified ? ' ✓' : ''}</>}
                <div className="faint">{c.owner_name}</div>
              </td>
              <td className="small">{usedIn(c.id).map(r => <Link key={r.risk_id} to={`/riesgos/${r.risk_id}`} className="mono" style={{ marginRight: 6 }}>{r.risk_id}</Link>)}
                {plannedIn(c.id).length > 0 && <div className="faint">tratamiento en {plannedIn(c.id).map(r => r.risk_id).join(', ')}</div>}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
