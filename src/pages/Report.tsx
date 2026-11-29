import { HlBar, LevelFunnel, RiskMatrix, fwColor } from '../components/charts';
import { Card, LevelChip } from '../components/ui';
import { appetiteIssue, frameworkCompliance } from '../lib/compliance';
import { daysTo, fmtDate, todayIso, useStore } from '../lib/store';

// Informe ejecutivo generado automáticamente; se imprime o guarda como PDF.
export default function Report() {
  const { catalog, risks, user } = useStore();
  if (!catalog || !user) return null;
  const name = (id: string | null) => catalog.profiles.find(p => p.id === id)?.full_name ?? '—';
  const comp = frameworkCompliance(catalog);
  const sumInh = risks.reduce((s, r) => s + (r.inh_score ?? 0), 0), sumRes = risks.reduce((s, r) => s + (r.res_score ?? 0), 0);
  const outside = risks.filter(r => appetiteIssue(r));
  const open = risks.flatMap(r => r.treatments.filter(t => t.validation !== 'Validado').map(t => ({ ...t, r })));
  const overdue = open.filter(t => (daysTo(t.deadline) ?? 1) < 0 && t.status !== 'Pendiente de validación');
  const gapCtl = catalog.controls.filter(c => c.status !== 'Implantado');
  const topGap = gapCtl.map(c => ({ c, n: risks.filter(r => r.risk_controls.some(x => x.control_id === c.id) || r.treatments.some(t => t.control_id === c.id)).length }))
    .sort((a, b) => b.n - a.n).slice(0, 5);

  return (
    <div className="page">
      <div className="page-head no-print">
        <div><h1>Informe de riesgos</h1><div className="lead">Generado automáticamente con los datos actuales. Usa «Imprimir» para guardarlo como PDF.</div></div>
        <div className="actions"><button className="primary" onClick={() => window.print()}>Imprimir / PDF</button></div>
      </div>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '2px solid var(--text)', paddingBottom: 10, marginBottom: 14 }}>
          <div><h1 style={{ fontSize: 26 }}>Informe de situación de riesgos · Aulanexa S.L.</h1>
            <div className="muted">Para: Dirección general y Comité de Seguridad · Elaborado por: {user.full_name}</div></div>
          <div className="mono">{fmtDate(todayIso())}</div>
        </div>
        <h2>1. Resumen</h2>
        <p>El registro contiene <b>{risks.length} riesgos</b>. Los controles existentes reducen la exposición de <b>{sumInh}</b> a <b>{sumRes}</b> puntos (−{Math.round((1 - sumRes / Math.max(1, sumInh)) * 100)}%).
          Hay <b>{outside.length}</b> riesgos fuera del apetito aprobado, <b>{open.length}</b> tratamientos abiertos y <b style={{ color: overdue.length ? 'var(--red)' : undefined }}>{overdue.length} vencidos</b>.
          El cumplimiento estimado es ENS {Math.round((comp.find(c => c.id === 'ENS')?.value ?? 0) * 100)}%, ISO 27001 {Math.round((comp.find(c => c.id === 'ISO')?.value ?? 0) * 100)}% y RGPD {Math.round((comp.find(c => c.id === 'RGPD')?.value ?? 0) * 100)}%.</p>
        <div className="grid g2" style={{ marginTop: 12 }}>
          <div><h3>Mapa de calor (migración inherente → residual)</h3><RiskMatrix risks={risks} compact size={54} /></div>
          <div><h3>Distribución por nivel</h3><LevelFunnel risks={risks} />
            <h3 style={{ marginTop: 16 }}>Cumplimiento por marco</h3>
            {comp.map(f => <div key={f.id} style={{ marginBottom: 8 }}><span className="small" style={{ color: fwColor(f.id) }}>{f.name}</span><HlBar value={f.value} color={fwColor(f.id) + '55'} /></div>)}
          </div>
        </div>
        <h2 style={{ marginTop: 18 }}>2. Riesgos fuera del apetito</h2>
        <table className="ruled"><thead><tr><th>ID</th><th>Riesgo</th><th>Responsable</th><th>Residual</th><th>Objetivo</th><th>Motivo</th></tr></thead>
          <tbody>{outside.map(r => <tr key={r.risk_id}><td className="mono">{r.risk_id}</td><td>{r.name}</td><td>{name(r.risk_owner)}</td>
            <td><LevelChip level={r.res_level} score={r.res_score} /></td><td><LevelChip level={r.target_level} score={r.target_score} /></td><td className="small">{appetiteIssue(r)}</td></tr>)}</tbody></table>
        <h2 style={{ marginTop: 18 }}>3. Tratamientos vencidos</h2>
        {overdue.length === 0 ? <p className="muted">Ninguno.</p> : (
          <table className="ruled"><thead><tr><th>Plazo</th><th>Medida</th><th>Riesgo</th><th>Responsable</th></tr></thead>
            <tbody>{overdue.map(t => <tr key={t.id}><td style={{ color: 'var(--red)' }}>{fmtDate(t.deadline)}</td><td>{t.action}</td><td className="mono">{t.r.risk_id}</td><td>{name(t.owner_id)}</td></tr>)}</tbody></table>
        )}
        <h2 style={{ marginTop: 18 }}>4. Recomendaciones</h2>
        <ol>
          {topGap.map(({ c, n }) => <li key={c.id}><b>{c.id} {c.name}</b>: {c.gap_note ?? c.status}. Afecta a {n} riesgo{n === 1 ? '' : 's'} y a {c.reqs.length} requisitos ({c.reqs.map(r => r.split('-')[0]).filter((v, i, a) => a.indexOf(v) === i).join(', ')}).</li>)}
          {overdue.length > 0 && <li>Reasignar o replanificar los {overdue.length} tratamientos vencidos antes del próximo Comité.</li>}
          <li>Priorizar los riesgos que afectan a datos de NEE (tolerancia nula) y a la disponibilidad en evaluaciones antes de junio.</li>
        </ol>
      </Card>
    </div>
  );
}
