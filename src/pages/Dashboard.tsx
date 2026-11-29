import type React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { permissions } from '../App';
import { ExposureTimeline, HlBar, LevelFunnel, RiskMatrix, fwColor } from '../components/charts';
import { Card, Empty, LevelChip, StatusTag } from '../components/ui';
import { Icon } from '../components/icons';
import { appetiteIssue, frameworkCompliance } from '../lib/compliance';
import { daysTo, fmtDate, useStore } from '../lib/store';
import type { Risk, Treatment } from '../lib/types';

export default function Dashboard() {
  const { user, risks, history, catalog } = useStore();
  const nav = useNavigate();
  if (!user || !catalog) return null;
  const can = permissions(user);
  const name = (id: string | null) => catalog.profiles.find(p => p.id === id)?.full_name ?? '—';

  const evaluated = risks.filter(r => r.res_score != null);
  const sumInh = evaluated.reduce((s, r) => s + (r.inh_score ?? 0), 0);
  const sumRes = evaluated.reduce((s, r) => s + (r.res_score ?? 0), 0);
  const sumTgt = evaluated.reduce((s, r) => s + (r.target_score ?? 0), 0);
  const reduction = sumInh ? Math.round((1 - sumRes / sumInh) * 100) : 0;
  const allT: (Treatment & { r: Risk })[] = risks.flatMap(r => r.treatments.map(t => ({ ...t, r })));
  const openT = allT.filter(t => t.validation !== 'Validado');
  const overdue = openT.filter(t => (daysTo(t.deadline) ?? 1) < 0 && t.status !== 'Pendiente de validación');
  const pendingVal = openT.filter(t => t.status === 'Pendiente de validación');
  const outside = risks.map(r => ({ r, why: appetiteIssue(r) })).filter(x => x.why);
  const comp = frameworkCompliance(catalog);
  const critRes = risks.filter(r => r.res_level === 'Crítico').length;

  const myT = openT.filter(t => t.owner_id === user.id).sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? ''));
  const myR = risks.filter(r => r.risk_owner === user.id);
  const valQueue = pendingVal.filter(t => t.owner_id !== user.id);

  const hour = new Date().getHours();
  const hello = hour < 14 ? 'Buenos días' : hour < 21 ? 'Buenas tardes' : 'Buenas noches';
  const lead: Record<string, string> = {
    direccion: 'Resumen para la dirección: dónde estamos frente al apetito de riesgo y qué decisiones esperan tu firma.',
    gestor: 'Vista completa del registro: exposición, tratamientos en curso y riesgos fuera del apetito.',
    admin: 'Vista completa del registro y del estado del catálogo de controles.',
    responsable: 'Tus riesgos y tratamientos asignados. Solo ves los registros en los que participas.',
    validador: 'Tratamientos que esperan tu validación. No puedes validar los que ejecutas tú.',
  };

  const Agenda = ({ items, empty }: { items: (Treatment & { r: Risk })[]; empty: string }) => items.length === 0 ? <Empty>{empty}</Empty> : (
    <ul className="agenda">
      {items.slice(0, 6).map(t => {
        const d = daysTo(t.deadline);
        const late = d != null && d < 0 && t.status !== 'Pendiente de validación';
        return (
          <li key={t.id}>
            <span className={`date ${late ? 'overdue' : ''}`}>{fmtDate(t.deadline).slice(0, 6)}</span>
            <span style={{ minWidth: 0 }}><Link to={`/riesgos/${t.r.risk_id}`} style={{ color: 'var(--text)', fontWeight: 500 }}>{t.action}</Link>
              <div className="small faint">{t.r.risk_id} · {name(t.owner_id)}</div></span>
            <span>{late ? <span className="tag red">Vencido</span> : <StatusTag status={t.status} />}</span>
          </li>
        );
      })}
    </ul>
  );

  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const ens = comp.find(c => c.id === 'ENS')?.value ?? 0;
  const KPI = ({ icon, label, value, small, delta, tone }: { icon: string; label: string; value: React.ReactNode; small?: string; delta: React.ReactNode; tone?: 'good' | 'bad' }) => (
    <Card><div className="kpi">
      <span className="label"><span className="kic"><Icon name={icon} size={16} className="" /></span>{label}</span>
      <span className="value">{value}{small && <small>{small}</small>}</span>
      <span className={`delta ${tone ?? ''}`}>{delta}</span>
    </div></Card>
  );
  const upcoming = openT.filter(t => t.status !== 'Pendiente de validación').sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? ''));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{hello}, {user.full_name.split(' ')[0]}</h1>
          <div className="lead">{lead[user.role]}</div>
        </div>
        <div className="actions">
          {can.report && <button onClick={() => nav('/informe')}><Icon name="informe" size={16} className="" />Informe</button>}
          {can.createRisk && <button className="primary" onClick={() => nav('/riesgos/nuevo')}><Icon name="mas" size={16} className="" />Registrar riesgo</button>}
        </div>
      </div>

      <div className="grid g4">
        <KPI icon="riesgo" label={user.role === 'responsable' || user.role === 'validador' ? 'Riesgos visibles' : 'Riesgos registrados'} value={risks.length}
          delta={critRes ? `${critRes} en nivel Crítico` : 'Ninguno en nivel Crítico'} tone={critRes ? 'bad' : 'good'} />
        <KPI icon="exposicion" label="Exposición residual" value={sumRes} small={`/ ${sumInh}`} delta={`−${reduction}% gracias a los controles · objetivo ${sumTgt}`} />
        <KPI icon="tareas" label="Tratamientos abiertos" value={openT.length}
          delta={overdue.length ? `${overdue.length} vencido${overdue.length > 1 ? 's' : ''} · ${pendingVal.length} por validar` : `${pendingVal.length} pendientes de validar`} tone={overdue.length ? 'bad' : undefined} />
        <KPI icon="cumplimiento" label="Cumplimiento ENS" value={pct(ens)} delta="Certificación antes del 30/06/2027" />
      </div>

      {(user.role === 'responsable' || user.role === 'validador') && (
        <div className="grid g12" style={{ marginTop: 16 }}>
          {user.role === 'validador'
            ? <Card className="c7" title="Esperan tu validación" right={<span className="tag pen">{valQueue.length}</span>}><Agenda items={valQueue} empty="No hay tratamientos esperando validación." /></Card>
            : <Card className="c7" title="Mis tratamientos" right={<span className="tag">{myT.length}</span>}><Agenda items={myT} empty="No tienes tratamientos abiertos." /></Card>}
          <Card className="c5" title="Riesgos de los que soy responsable">
            {myR.length === 0 ? <Empty>No eres responsable de ningún riesgo.</Empty> : (
              <ul className="agenda">{myR.map(r => (
                <li key={r.risk_id} style={{ gridTemplateColumns: '48px 1fr auto' }}>
                  <span className="mono faint">{r.risk_id}</span><Link to={`/riesgos/${r.risk_id}`} style={{ color: 'var(--text)' }}>{r.name}</Link><LevelChip level={r.res_level} />
                </li>))}</ul>
            )}
          </Card>
        </div>
      )}

      <div className="section-title">Situación del riesgo</div>
      <div className="grid g12">
        <Card className="c5" title="Mapa de calor" sub="Número de riesgos en cada celda. Pulsa una celda para ver sus riesgos.">
          <RiskMatrix risks={risks} onPick={ids => ids.length === 1 ? nav(`/riesgos/${ids[0]}`) : nav(`/riesgos?ids=${ids.join(',')}`)} />
        </Card>
        <div className="c7 stack">
          <Card title="Riesgos por nivel" sub="Cuántos riesgos hay en cada nivel antes de controles, hoy y cuando terminen los tratamientos.">
            <LevelFunnel risks={risks} />
          </Card>
          <Card className="flush" title="Fuera del apetito de riesgo" right={<span className={`tag ${outside.length ? 'red' : 'green'}`}>{outside.length}</span>}>
            {outside.length === 0 ? <div style={{ padding: '0 20px 16px' }}><Empty>Todos los riesgos están dentro del apetito aprobado.</Empty></div> : (
              <div className="table-wrap" style={{ margin: '12px 0 0', maxHeight: 300 }}>
                <table className="ruled">
                  <thead><tr><th>ID</th><th>Riesgo</th><th>Residual</th><th>Motivo</th></tr></thead>
                  <tbody>{outside.map(({ r, why }) => (
                    <tr key={r.risk_id} className="clickable" onClick={() => nav(`/riesgos/${r.risk_id}`)}>
                      <td className="mono">{r.risk_id}</td><td>{r.name}</td><td><LevelChip level={r.res_level} /></td><td className="small muted">{why}</td>
                    </tr>))}</tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>

      <div className="section-title">Evolución y cumplimiento</div>
      <div className="grid g12">
        <Card className="c8" title="Exposición a lo largo del curso" sub="Suma de las puntuaciones residuales. La línea verde es la previsión si se completan los tratamientos.">
          <ExposureTimeline risks={risks} history={history} />
        </Card>
        <Card className="c4" title="Cumplimiento por marco" right={<Link to="/cumplimiento" className="small">detalle</Link>}>
          <div style={{ display: 'grid', gap: 22 }}>
            {comp.map(f => (
              <div key={f.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, gap: 8 }}>
                  <b style={{ fontSize: 13 }}>{f.name}</b><span className="small faint nowrap">{f.full}/{f.total} req.</span>
                </div>
                <HlBar value={f.value} color={fwColor(f.id)} />
              </div>
            ))}
            <div className="note-box small">La auditoría de certificación ENS debe superarse antes del 30/06/2027.</div>
          </div>
        </Card>
      </div>

      <div className="section-title">Prioridades</div>
      <div className="grid g12">
        <Card className="c5" title="Próximos vencimientos" right={<Link to="/tareas" className="small">ver tareas</Link>}>
          <Agenda items={upcoming} empty="Sin vencimientos." />
        </Card>
        <Card className="c7 flush" title="Riesgos con mayor exposición residual" right={<Link to="/riesgos" className="small">registro completo</Link>}>
          <div className="table-wrap" style={{ margin: '12px 0 0' }}>
            <table className="ruled">
              <thead><tr><th>ID</th><th>Riesgo</th><th>Residual</th><th>Objetivo</th><th>Estado</th></tr></thead>
              <tbody>
                {[...risks].sort((a, b) => (b.res_score ?? 0) - (a.res_score ?? 0)).slice(0, 6).map(r => (
                  <tr key={r.risk_id} className="clickable" onClick={() => nav(`/riesgos/${r.risk_id}`)}>
                    <td className="mono">{r.risk_id}</td><td>{r.name}<div className="small faint">{name(r.risk_owner)}</div></td>
                    <td><LevelChip level={r.res_level} score={r.res_score} /></td>
                    <td><LevelChip level={r.target_level} score={r.target_score} /></td><td><StatusTag status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
