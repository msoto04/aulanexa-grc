import { Link } from 'react-router-dom';
import { permissions } from '../App';
import { Card, Empty, LevelChip, StatusTag } from '../components/ui';
import { daysTo, fmtDate, useStore } from '../lib/store';
import type { Risk, Treatment } from '../lib/types';

export default function Tasks() {
  const { user, risks, catalog } = useStore();
  if (!user || !catalog) return null;
  const can = permissions(user);
  const name = (id: string | null) => catalog.profiles.find(p => p.id === id)?.full_name ?? '—';
  const all: (Treatment & { r: Risk })[] = risks.flatMap(r => r.treatments.map(t => ({ ...t, r })));
  const open = all.filter(t => t.validation !== 'Validado');
  const mine = open.filter(t => t.owner_id === user.id);
  const toValidate = open.filter(t => t.status === 'Pendiente de validación' && t.owner_id !== user.id);
  const overdue = open.filter(t => (daysTo(t.deadline) ?? 1) < 0 && t.status !== 'Pendiente de validación');
  const reviews = risks.filter(r => (can.manage || r.risk_owner === user.id) && r.status !== 'Cerrado').sort((a, b) => (a.next_review ?? '').localeCompare(b.next_review ?? ''));

  const List = ({ items, empty }: { items: (Treatment & { r: Risk })[]; empty: string }) => items.length === 0 ? <Empty>{empty}</Empty> : (
    <div className="table-wrap" style={{ border: 0 }}>
      <table className="ruled">
        <thead><tr><th>Plazo</th><th>Medida</th><th>Riesgo</th><th>Responsable</th><th>Estado</th></tr></thead>
        <tbody>{[...items].sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? '')).map(t => {
          const d = daysTo(t.deadline); const od = d != null && d < 0 && t.status !== 'Pendiente de validación';
          return (
            <tr key={t.id}>
              <td className="small nowrap" style={{ color: od ? 'var(--red)' : undefined }}>{fmtDate(t.deadline)}<div className="faint">{d == null ? '' : d < 0 ? `hace ${-d} días` : `en ${d} días`}</div></td>
              <td><Link to={`/riesgos/${t.r.risk_id}`}>{t.action}</Link><div className="small faint mono">{t.control_id}</div></td>
              <td className="small"><span className="mono">{t.r.risk_id}</span> {t.r.name}<div><LevelChip level={t.r.res_level} score={t.r.res_score} /></div></td>
              <td className="small">{name(t.owner_id)}</td>
              <td>{od ? <span className="stamp red">vencido</span> : <StatusTag status={t.validation === 'Rechazado' ? 'Rechazado' : t.status} />}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );

  return (
    <div className="page">
      <div className="page-head"><div><h1>Mis tareas</h1><div className="lead">Lo que depende de ti: ejecutar tratamientos, validarlos y revisar tus riesgos.</div></div></div>
      <div className="grid">
        {can.validate && <Card title="Pendientes de validar" right={<span className="tag pen">{toValidate.length}</span>}>
          <List items={toValidate} empty="Nada que validar ahora mismo." /></Card>}
        <Card title="Tratamientos asignados a mí" right={<span className="tag">{mine.length}</span>}><List items={mine} empty="No tienes tratamientos abiertos." /></Card>
        {can.manage && <Card title="Vencidos en toda la organización" right={<span className="tag red">{overdue.length}</span>}><List items={overdue} empty="Ningún tratamiento vencido." /></Card>}
        <Card title="Revisiones de riesgos">
          {reviews.length === 0 ? <Empty>No supervisas ningún riesgo.</Empty> : (
            <ul className="agenda">{reviews.map(r => {
              const d = daysTo(r.next_review);
              return <li key={r.risk_id}><span className={`date ${d != null && d < 0 ? 'overdue' : ''}`}>{fmtDate(r.next_review).slice(0, 6)}</span>
                <span><Link to={`/riesgos/${r.risk_id}`}><span className="mono">{r.risk_id}</span> {r.name}</Link><div className="small faint">Responsable: {name(r.risk_owner)}</div></span>
                <LevelChip level={r.res_level} score={r.res_score} /></li>;
            })}</ul>
          )}
        </Card>
      </div>
    </div>
  );
}
