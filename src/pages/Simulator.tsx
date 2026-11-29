import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HlBar, LevelFunnel, RiskMatrix, fwColor } from '../components/charts';
import { Card, LevelChip } from '../components/ui';
import { appetiteIssue, frameworkCompliance } from '../lib/compliance';
import { calculate } from '../lib/risk';
import { useStore } from '../lib/store';
import type { Control, Risk } from '../lib/types';

// «¿Y si…?»: marca controles como implantados y verificados y mira qué pasa,
// sin tocar los datos reales.
export default function Simulator() {
  const { catalog, risks } = useStore();
  const [on, setOn] = useState<Set<string>>(new Set());
  if (!catalog) return null;
  const gaps = catalog.controls.filter(c => !(c.status === 'Implantado' && c.verified));
  const planned = new Set(risks.flatMap(r => r.treatments.filter(t => t.validation !== 'Validado' && t.control_id).map(t => t.control_id!)));
  const toggle = (id: string) => setOn(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const sim = useMemo<Risk[]>(() => risks.map(r => {
    if (r.inh_likelihood == null) return r;
    const ctl = (id: string) => catalog.controls.find(c => c.id === id)!;
    const rows = r.risk_controls.map(rc => ({ id: rc.control_id, type: ctl(rc.control_id).control_type, effectiveness: on.has(rc.control_id) ? 'Alta' : rc.effectiveness }));
    for (const t of r.treatments) if (t.control_id && on.has(t.control_id) && !rows.some(x => x.id === t.control_id)) rows.push({ id: t.control_id, type: ctl(t.control_id).control_type, effectiveness: 'Alta' });
    const c = calculate({ p: r.inh_likelihood, i: r.inh_impact, temporal: r.temporal_factor, controls: rows });
    const plannedLeft = r.treatments.filter(t => t.validation !== 'Validado' && t.control_id && !on.has(t.control_id));
    const allDone = r.treatments.length > 0 && plannedLeft.length === 0;
    return { ...r, res_likelihood: c.res!.p, res_impact: c.res!.i, res_score: c.res!.score, res_level: c.res!.level, status: allDone ? 'Cerrado' : r.status };
  }), [risks, on, catalog]);

  const simControls: Control[] = catalog.controls.map(c => on.has(c.id) ? { ...c, status: 'Implantado', verified: true } : c);
  const before = frameworkCompliance(catalog), after = frameworkCompliance(catalog, simControls);
  const sum = (l: Risk[]) => l.reduce((s, r) => s + (r.res_score ?? 0), 0);
  const crit = (l: Risk[]) => l.filter(r => r.res_level === 'Crítico').length;
  const outs = (l: Risk[]) => l.filter(r => appetiteIssue(r)).length;
  const changed = sim.filter((s, k) => s.res_score !== risks[k].res_score);

  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Simulador «¿y si…?»</h1>
          <div className="lead">Marca qué controles se implantarían y verificarían, y mira en directo cómo cambian el riesgo residual, el apetito y el cumplimiento. No modifica ningún dato real.</div></div>
        <div className="actions">
          <button onClick={() => setOn(new Set(planned))}>Aplicar todos los tratamientos previstos</button>
          <button onClick={() => setOn(new Set())}>Reiniciar</button>
        </div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: '330px minmax(0, 1fr)', alignItems: 'start' }}>
        <Card title="Controles con brecha">
          <div style={{ display: 'grid', gap: 4 }}>
            {gaps.map(c => (
              <label key={c.id} className="check" style={{ padding: '5px 4px', borderBottom: '1px dashed var(--border)', background: on.has(c.id) ? 'var(--primary-soft)' : undefined }}>
                <input type="checkbox" checked={on.has(c.id)} onChange={() => toggle(c.id)} />
                <span><span className="mono small">{c.id}</span> {c.name}
                  <div className="small faint">{c.control_type} · {c.status}{planned.has(c.id) ? ' · con tratamiento previsto' : ''}</div></span>
              </label>
            ))}
          </div>
        </Card>
        <div className="grid">
          <div className="grid g3">
            {([['Exposición residual', sum(risks), sum(sim)], ['Riesgos críticos', crit(risks), crit(sim)], ['Fuera del apetito', outs(risks), outs(sim)]] as const).map(([l, a, b]) => (
              <Card key={l}><div className="kpi"><span className="label">{l}</span>
                <span className="value">{b}<small>antes {a}</small></span>
                <span className="delta" style={{ color: b < a ? 'var(--green)' : undefined }}>{b < a ? `−${a - b} (${Math.round((1 - b / Math.max(1, a)) * 100)}%)` : 'sin cambios'}</span></div></Card>
            ))}
          </div>
          <div className="grid g2">
            <Card title="Residual actual"><RiskMatrix risks={risks} initial="residual" compact size={52} /></Card>
            <Card title="Residual simulado"><RiskMatrix risks={sim} initial="residual" compact size={52} /></Card>
          </div>
          <div className="grid g2">
            <Card title="Cumplimiento resultante">
              {after.map((f, k) => (
                <div key={f.id} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><b style={{ color: fwColor(f.id) }}>{f.id}</b>
                    <span className="small">{Math.round(before[k].value * 100)}% → <b>{Math.round(f.value * 100)}%</b></span></div>
                  <HlBar value={f.value} color={fwColor(f.id) + '55'} />
                </div>
              ))}
            </Card>
            <Card title="Distribución simulada"><LevelFunnel risks={sim.map(s => ({ ...s, inh_level: s.inh_level, target_level: s.target_level }))} /></Card>
          </div>
          <Card title={`Riesgos que cambian (${changed.length})`}>
            <table className="ruled">
              <thead><tr><th>ID</th><th>Riesgo</th><th>Residual actual</th><th>Simulado</th><th>Apetito</th></tr></thead>
              <tbody>{changed.map(s => {
                const r = risks.find(x => x.risk_id === s.risk_id)!;
                return <tr key={s.risk_id}><td className="mono"><Link to={`/riesgos/${s.risk_id}`}>{s.risk_id}</Link></td><td>{s.name}</td>
                  <td><LevelChip level={r.res_level} score={r.res_score} /></td><td><LevelChip level={s.res_level} score={s.res_score} /></td>
                  <td className="small">{appetiteIssue(s) ?? <span style={{ color: 'var(--green)' }}>dentro</span>}</td></tr>;
              })}{changed.length === 0 && <tr><td colSpan={5} className="faint">Marca algún control para empezar.</td></tr>}</tbody>
            </table>
          </Card>
        </div>
      </div>
    </div>
  );
}
