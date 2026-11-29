import { Link } from 'react-router-dom';
import { CidatBars } from '../components/charts';
import { Card, LevelChip } from '../components/ui';
import { useStore } from '../lib/store';

export default function Assets() {
  const { catalog, risks } = useStore();
  if (!catalog) return null;
  const rOf = (id: string) => risks.filter(r => r.asset_id === id);
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Activos y procesos</h1>
          <div className="lead">Inventario según MAGERIT v3 (Libro II). Solo se valoran los activos esenciales; los de soporte heredan el valor máximo de lo que sostienen. Escala 1-5 en C-I-D-A-T.</div></div>
      </div>
      <h2 style={{ marginBottom: 10 }}>Procesos de negocio</h2>
      <div className="grid g3" style={{ marginBottom: 24 }}>
        {catalog.processes.map(p => (
          <Card key={p.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="mono">{p.id}</span>
              <span className={`tag ${p.criticality === 'Alta' ? 'red' : ''}`}>Criticidad {p.criticality} · RTO {p.rto_hours} h</span></div>
            <h3 style={{ marginTop: 6 }}>{p.name}</h3>
            <div className="small muted">{p.description}</div>
            <div className="small faint" style={{ marginTop: 6 }}>{catalog.assets.filter(a => a.processes.includes(p.id)).length} activos · {p.owner_name}</div>
          </Card>
        ))}
      </div>
      {catalog.assetTypes.map(t => {
        const list = catalog.assets.filter(a => a.asset_type === t.code);
        if (!list.length) return null;
        return (
          <div key={t.code} style={{ marginBottom: 18 }}>
            <h3 style={{ marginBottom: 6 }}><span className="mono">{t.code}</span> {t.name}</h3>
            <div className="table-wrap">
              <table className="ruled">
                <thead><tr><th>ID</th><th>Activo</th><th>Código MAGERIT</th><th>C-I-D-A-T</th><th>Procesos</th><th>Da soporte a</th><th>Responsable</th><th>Riesgos</th></tr></thead>
                <tbody>{list.map(a => (
                  <tr key={a.id}>
                    <td className="mono">{a.id}</td>
                    <td>{a.name}{a.sensitive && <div><span className="tag red">datos de NEE / salud</span></div>}{a.essential && <div><span className="tag pen">esencial</span></div>}</td>
                    <td className="mono small">{a.magerit_code}</td>
                    <td><CidatBars v={[a.val_c, a.val_i, a.val_d, a.val_a, a.val_t]} /></td>
                    <td className="small">{a.processes.join(', ')}</td>
                    <td className="small">{a.supports ?? '—'}</td>
                    <td className="small">{a.owner_name}</td>
                    <td className="small">{rOf(a.id).map(r => <div key={r.risk_id}><Link to={`/riesgos/${r.risk_id}`} className="mono">{r.risk_id}</Link> <LevelChip level={r.res_level} /></div>)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
