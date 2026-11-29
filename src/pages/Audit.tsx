import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Empty } from '../components/ui';
import { useStore } from '../lib/store';

const ENT: Record<string, string> = { risks: 'Riesgo', treatments: 'Tratamiento', risk_controls: 'Controles del riesgo', controls: 'Control del catálogo' };
const show = (v: unknown) => v == null ? '∅' : typeof v === 'object' ? JSON.stringify(v) : String(v);

export default function Audit() {
  const { audit } = useStore();
  const [ent, setEnt] = useState('');
  const [q, setQ] = useState('');
  const list = audit.filter(a => (!ent || a.entity === ent) && (!q || `${a.entity_id} ${a.actor_name}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="page">
      <div className="page-head"><div><h1>Histórico de cambios</h1>
        <div className="lead">Registro de auditoría generado por la base de datos: quién cambió qué y cuándo. No se puede editar desde la aplicación.</div></div></div>
      <div className="filters">
        <input placeholder="Buscar por ID o persona…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={ent} onChange={e => setEnt(e.target.value)}><option value="">Todo</option>{Object.entries(ENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <Card>
        {list.length === 0 ? <Empty>Aún no hay cambios registrados. Cualquier modificación aparecerá aquí.</Empty> : (
          <table className="ruled">
            <thead><tr><th>Fecha</th><th>Persona</th><th>Acción</th><th>Elemento</th><th>Cambios</th></tr></thead>
            <tbody>{list.map(a => (
              <tr key={a.id}>
                <td className="small nowrap">{new Date(a.at).toLocaleString('es-ES')}</td>
                <td className="small">{a.actor_name ?? 'Sistema'}</td>
                <td><span className={`tag ${a.action === 'delete' ? 'red' : a.action === 'insert' ? 'green' : 'pen'}`}>{a.action === 'insert' ? 'alta' : a.action === 'delete' ? 'baja' : 'cambio'}</span></td>
                <td className="small">{ENT[a.entity] ?? a.entity}<div className="mono"><Link to={`/riesgos/${a.entity_id.split(' ')[0]}`}>{a.entity_id}</Link></div></td>
                <td className="small" style={{ maxWidth: 520 }}>
                  {a.action === 'update' && a.changes ? Object.entries(a.changes).filter(([k]) => !['updated_at', 'next_review', 'target_likelihood', 'target_impact', 'res_likelihood', 'res_impact'].includes(k)).slice(0, 6).map(([k, v]) => {
                    const c = v as { de?: unknown; a?: unknown };
                    return <div key={k}><span className="mono">{k}</span>: <s className="faint">{show(c?.de)}</s> → <b>{show(c?.a)}</b></div>;
                  }) : <span className="faint">{a.changes && 'name' in a.changes ? String(a.changes.name) : a.changes && 'action' in a.changes ? String(a.changes.action) : ''}</span>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
