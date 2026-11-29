import { HlBar, ReqGrid, fwColor } from '../components/charts';
import { Card } from '../components/ui';
import { frameworkCompliance, requirementCoverage } from '../lib/compliance';
import { useStore } from '../lib/store';

export default function Compliance() {
  const { catalog } = useStore();
  if (!catalog) return null;
  const comp = frameworkCompliance(catalog);
  const cov = requirementCoverage(catalog);
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Cumplimiento por marco</h1>
          <div className="lead">Se calcula a partir del estado de los controles unificados: cada requisito toma el mejor control que lo cubre (implantado = 100%, parcial = 50%, no implantado = 0%). Se actualiza solo cuando se valida un tratamiento.</div></div>
      </div>
      <div className="grid g3">
        {comp.map(f => {
          const reqs = catalog.requirements.filter(r => r.framework_id === f.id);
          const gaps = reqs.filter(r => r.applicable && (cov.get(r.id) ?? 0) < 1);
          return (
            <Card key={f.id} title={<span style={{ color: fwColor(f.id) }}>{f.name}</span>}>
              <div className="small muted" style={{ marginBottom: 10 }}>{f.version} · {f.role}</div>
              <HlBar value={f.value} color={fwColor(f.id) + '55'} />
              <div className="small faint" style={{ margin: '6px 0 12px' }}>{f.full} de {f.total} requisitos aplicables totalmente cubiertos</div>
              <ReqGrid items={reqs.map(r => ({ id: r.id, label: `${r.ref} ${r.title}`, score: cov.get(r.id) ?? 0, applicable: r.applicable }))} />
              <h3 style={{ marginTop: 16 }}>Pendiente</h3>
              <ul className="agenda">{gaps.map(r => {
                const cs = catalog.controls.filter(c => c.reqs.includes(r.id));
                return <li key={r.id} style={{ gridTemplateColumns: '70px 1fr' }}><span className="mono small">{r.ref}</span>
                  <span className="small">{r.title}<div className="faint">{cs.map(c => `${c.id}: ${c.gap_note ?? c.status}`).join(' · ')}</div></span></li>;
              })}{gaps.length === 0 && <li style={{ gridTemplateColumns: '1fr' }} className="faint">Todo cubierto.</li>}</ul>
            </Card>
          );
        })}
      </div>
      <Card title="Cobertura por dominio" className="" right={<span className="small faint">% de requisitos cubiertos</span>}>
        <table className="ruled">
          <thead><tr><th>Dominio</th>{catalog.frameworks.map(f => <th key={f.id} style={{ color: fwColor(f.id) }}>{f.id}</th>)}</tr></thead>
          <tbody>{catalog.domains.map(d => (
            <tr key={d.id}><td>{d.id} · {d.name}</td>
              {catalog.frameworks.map(f => {
                const rs = catalog.requirements.filter(r => r.domain_id === d.id && r.framework_id === f.id && r.applicable);
                const v = rs.length ? rs.reduce((s, r) => s + (cov.get(r.id) ?? 0), 0) / rs.length : null;
                return <td key={f.id} style={{ minWidth: 140 }}>{v == null ? <span className="faint">—</span> : <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ flex: 1, height: 10, background: '#eee9dc' }}><div style={{ width: `${v * 100}%`, height: '100%', background: fwColor(f.id) + '88' }} /></div>
                  <span className="mono small">{Math.round(v * 100)}%</span></div>}</td>;
              })}
            </tr>
          ))}</tbody>
        </table>
      </Card>
    </div>
  );
}
