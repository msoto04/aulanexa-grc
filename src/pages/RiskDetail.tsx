import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { permissions } from '../App';
import { CidatBars, RiskPath, fwColor } from '../components/charts';
import { Card, Empty, Field, LevelChip, Modal, Scale, StatusTag } from '../components/ui';
import { appetiteIssue } from '../lib/compliance';
import { acceptanceCheck, addMonths, calculate, DEADLINE_DAYS, defaultEffectiveness, reduction, type Effectiveness } from '../lib/risk';
import { daysTo, fmtDate, todayIso, useStore } from '../lib/store';
import type { Risk, Strategy, Treatment } from '../lib/types';

const STEPS = ['Identificado', 'Evaluado', 'En tratamiento', 'Pendiente de validación', 'Cerrado'];

export default function RiskDetail() {
  const { id } = useParams();
  const { user, risks, catalog, api, run, audit, history } = useStore();
  const nav = useNavigate();
  const r = risks.find(x => x.risk_id === id);
  const [edit, setEdit] = useState(false);
  const [modal, setModal] = useState<null | { kind: 'evidence' | 'validate' | 'reject' | 'accept' | 'treat' | 'review'; t?: Treatment }>(null);
  if (!user || !catalog) return null;
  if (!r) return (
    <div className="page"><h1>{id}</h1>
      <div className="note-box red" style={{ marginTop: 14 }}>Este riesgo no existe o <b>tu perfil no tiene acceso</b>. La base de datos no lo devuelve (restricción por fila, no un simple filtro de pantalla).</div>
      <p><Link to="/riesgos">← Volver al registro</Link></p></div>
  );
  const can = permissions(user);
  const editable = can.editRisk(r);
  const asset = catalog.assets.find(a => a.id === r.asset_id);
  const threat = catalog.threats.find(t => t.code === r.threat_code);
  const name = (pid: string | null) => catalog.profiles.find(p => p.id === pid)?.full_name ?? '—';
  const ctl = (cid: string | null) => catalog.controls.find(c => c.id === cid);
  const issue = appetiteIssue(r);
  const stepIdx = r.status === 'Aceptado' ? 4 : STEPS.indexOf(r.status);
  const reqIds = [...new Set([...r.risk_controls.map(c => c.control_id), ...r.treatments.map(t => t.control_id).filter(Boolean) as string[]]
    .flatMap(cid => ctl(cid)?.reqs ?? []))];
  const myAudit = audit.filter(a => a.entity_id.startsWith(r.risk_id)).slice(0, 12);
  const myHist = history.filter(h => h.risk_id === r.risk_id);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="small faint"><Link to="/riesgos">Registro de riesgos</Link> / <span className="mono">{r.risk_id}</span></div>
          <h1 style={{ marginTop: 4 }}>{r.name}</h1>
          <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="small muted">Inherente</span><LevelChip level={r.inh_level} score={r.inh_score} />
            <span className="faint">→</span><span className="small muted">Residual</span><LevelChip level={r.res_level} score={r.res_score} />
            <span className="faint">→</span><span className="small muted">Objetivo</span><LevelChip level={r.target_level} score={r.target_score} />
            <StatusTag status={r.status} />
            {r.sensitive_data && <span className="tag red">Datos de NEE / salud</span>}
            {r.compliance_gap && <span className="tag red">Incumplimiento normativo</span>}
            {r.temporal_factor && <span className="tag">+1 evaluaciones</span>}
          </div>
        </div>
        <div className="actions">
          {editable && !edit && <button onClick={() => setEdit(true)}>Editar identificación y evaluación</button>}
          {user.role === 'admin' && <button className="danger" onClick={() => confirm(`¿Eliminar ${r.risk_id}?`) && run(() => api.deleteRisk(r.risk_id), 'Riesgo eliminado').then(ok => ok && nav('/riesgos'))}>Eliminar</button>}
        </div>
      </div>

      <div className="steps" style={{ maxWidth: 760, marginBottom: 18 }}>
        {STEPS.map((s, k) => <div key={s} className={`st ${k < stepIdx ? 'done' : ''} ${k === stepIdx ? 'now done' : ''}`}>{k === 4 && r.status === 'Aceptado' ? 'Aceptado' : s}</div>)}
      </div>
      {issue && <div className="note-box red" style={{ marginBottom: 18 }}><b>Fuera del apetito de riesgo.</b> {issue}.</div>}

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1fr) 340px', alignItems: 'start' }}>
        <div className="grid">
          {edit ? <EditRisk r={r} onDone={() => setEdit(false)} /> : (
            <Card title="1 · Identificación">
              <div className="form-grid">
                <Field label="Activo afectado" en="Asset Name · Type">
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                    <div><Link to="/activos"><span className="mono">{asset?.id}</span></Link> {asset?.name}<div className="small faint mono">{asset?.magerit_code}</div></div>
                    {asset && <CidatBars v={[asset.val_c, asset.val_i, asset.val_d, asset.val_a, asset.val_t]} />}
                  </div>
                </Field>
                <Field label="Responsable del riesgo" en="Risk Owner"><div>{name(r.risk_owner)}</div></Field>
                <Field label="Amenaza (MAGERIT)" en="Threat"><div><span className="mono">{r.threat_code}</span> {threat?.name}</div></Field>
                <Field label="Identificado" en="Identification date"><div>{fmtDate(r.identified_at)}</div></Field>
                <Field label="Vulnerabilidad" en="Vulnerability" full><div>{r.vulnerability ?? '—'}</div></Field>
                <Field label="Escenario, causas y consecuencias" en="Risk Description" full><div>{r.description ?? '—'}</div></Field>
              </div>
            </Card>
          )}

          {!edit && (
            <Card title="2 · Evaluación inherente" right={<LevelChip level={r.inh_level} score={r.inh_score} />}>
              <div className="form-grid">
                <Field label="Probabilidad" en="Inherent Likelihood"><div className="mono" style={{ fontSize: 22 }}>{r.inh_likelihood ?? '—'}</div></Field>
                <Field label="Impacto" en="Inherent Impact"><div className="mono" style={{ fontSize: 22 }}>{r.inh_impact_eff ?? '—'}
                  {r.temporal_factor && <span className="small faint"> ({r.inh_impact} + 1 por evaluaciones)</span>}</div></Field>
                <Field label="Justificación de la valoración" full><div>{r.inh_justification ?? '—'}</div></Field>
              </div>
            </Card>
          )}

          <ControlsCard r={r} editable={editable} />

          <Card title="4 · Vinculación normativa" right={<span className="small faint">Compliance Mapping · automática</span>}>
            {reqIds.length === 0 ? <Empty>Sin controles vinculados.</Empty> : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                {catalog.frameworks.map(f => (
                  <div key={f.id}>
                    <div style={{ fontWeight: 700, color: fwColor(f.id), marginBottom: 4 }}>{f.id}</div>
                    {reqIds.filter(x => x.startsWith(f.id + '-')).map(x => {
                      const q = catalog.requirements.find(y => y.id === x)!;
                      return <div key={x} className="small" style={{ marginBottom: 3 }}><span className="mono">{q.ref}</span> {q.title}</div>;
                    })}
                    {reqIds.filter(x => x.startsWith(f.id + '-')).length === 0 && <div className="small faint">—</div>}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="5 · Tratamiento" right={
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="small faint">Risk Treatment</span>
              <select disabled={!editable} value={r.treatment_strategy ?? ''} style={{ width: 'auto' }}
                onChange={e => run(() => api.updateRisk(r.risk_id, { treatment_strategy: (e.target.value || null) as Strategy | null }), 'Estrategia actualizada')}>
                <option value="">—</option>{['Mitigar', 'Evitar', 'Transferir/Compartir', 'Aceptar'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>}>
            {r.treatments.length === 0 && <Empty>Sin medidas de tratamiento.</Empty>}
            <div style={{ display: 'grid', gap: 10 }}>
              {r.treatments.map(t => {
                const d = daysTo(t.deadline); const od = d != null && d < 0 && t.validation !== 'Validado' && t.status !== 'Pendiente de validación';
                const mine = t.owner_id === user.id;
                return (
                  <div key={t.id} style={{ border: '1px solid var(--border)', borderLeft: `4px solid ${t.validation === 'Validado' ? 'var(--green)' : t.validation === 'Rechazado' ? 'var(--red)' : t.status === 'Pendiente de validación' ? 'var(--primary)' : 'var(--border)'}`, padding: '10px 12px', borderRadius: 4, background: '#fff' }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
                      <b>{t.action}</b>
                      <span className="tag mono">{t.control_id}</span>
                      <span style={{ marginLeft: 'auto' }}><StatusTag status={t.validation === 'Validado' ? 'Validado' : t.validation === 'Rechazado' ? 'Rechazado' : t.status} /></span>
                    </div>
                    <div className="small muted" style={{ marginTop: 4 }}>
                      Responsable: <b>{name(t.owner_id)}</b> · Plazo: <span style={{ color: od ? 'var(--red)' : undefined }}>{fmtDate(t.deadline)}</span>
                      {od && <span className="margin-note" style={{ fontSize: 17, marginLeft: 8 }}>¡vencido!</span>}
                    </div>
                    {t.evidence && <div className="small" style={{ marginTop: 6 }}><b>Evidencia:</b> {t.evidence}</div>}
                    {t.validation !== 'Pendiente' && <div className="small" style={{ marginTop: 4 }}>
                      <b>{t.validation}</b> por {name(t.validated_by)} el {fmtDate(t.validated_at)}{t.validation_note ? ` · «${t.validation_note}»` : ''}</div>}
                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      {(mine || can.manage) && t.status === 'Planificado' && <button className="small" onClick={() => run(() => api.updateTreatment(t.id, { status: 'En curso' }), 'Tratamiento iniciado')}>Iniciar</button>}
                      {(mine || can.manage) && (t.status === 'En curso' || t.status === 'Planificado') && t.validation !== 'Validado' &&
                        <button className="small primary" onClick={() => setModal({ kind: 'evidence', t })}>Registrar ejecución y enviar a validar</button>}
                      {can.validate && t.status === 'Pendiente de validación' && !mine && <>
                        <button className="small primary" onClick={() => setModal({ kind: 'validate', t })}>Validar</button>
                        <button className="small danger" onClick={() => setModal({ kind: 'reject', t })}>Rechazar</button>
                      </>}
                      {can.validate && t.status === 'Pendiente de validación' && mine && <span className="small faint">No puedes validar un tratamiento que ejecutas tú (segregación de funciones).</span>}
                      {can.manage && t.validation !== 'Validado' && <button className="small ghost" onClick={() => confirm('¿Eliminar este tratamiento?') && run(() => api.deleteTreatment(t.id), 'Tratamiento eliminado')}>Eliminar</button>}
                    </div>
                  </div>
                );
              })}
            </div>
            {editable && <button style={{ marginTop: 12 }} onClick={() => setModal({ kind: 'treat' })}>+ Añadir medida de tratamiento</button>}
          </Card>

          <Card title="6 · Aceptación y revisión">
            <div className="grid g2">
              <div>
                <h3>Aceptación del riesgo</h3>
                {r.accepted_by ? (
                  <div className="small" style={{ marginTop: 6 }}>
                    <span className="stamp green">Aceptado</span> por <b>{name(r.accepted_by)}</b> el {fmtDate(r.accepted_at)}
                    {r.acceptance_until && <> · hasta {fmtDate(r.acceptance_until)}</>}<div className="muted" style={{ marginTop: 4 }}>«{r.acceptance_note}»</div>
                    {(can.manage || user.role === 'direccion') && <button className="small" style={{ marginTop: 8 }} onClick={() => run(() => api.revokeAcceptance(r.risk_id), 'Aceptación revocada')}>Revocar aceptación</button>}
                  </div>
                ) : (
                  <div style={{ marginTop: 6 }}>
                    {(() => {
                      const why = acceptanceCheck(r, user, r.res_level === 'Alto' ? addMonths(todayIso(), 6) : null);
                      return <>
                        <div className="small muted">{why ?? 'Tu perfil puede aceptar este riesgo con su nivel residual actual.'}</div>
                        <button className="small" style={{ marginTop: 8 }} disabled={!!why} onClick={() => setModal({ kind: 'accept' })}>Aceptar riesgo…</button>
                      </>;
                    })()}
                  </div>
                )}
              </div>
              <div>
                <h3>Revisión periódica</h3>
                <div className="small" style={{ marginTop: 6 }}>
                  Última: <b>{fmtDate(r.last_review)}</b><br />Próxima: <b style={{ color: (daysTo(r.next_review) ?? 1) < 0 ? 'var(--red)' : undefined }}>{fmtDate(r.next_review)}</b>
                  <span className="faint"> (cada {r.res_level === 'Medio' ? 6 : r.res_level === 'Bajo' ? 12 : 3} meses por nivel {r.res_level})</span>
                  {r.review_note && <div className="muted" style={{ marginTop: 4 }}>«{r.review_note}»</div>}
                </div>
                {editable && <button className="small" style={{ marginTop: 8 }} onClick={() => setModal({ kind: 'review' })}>Registrar revisión</button>}
              </div>
            </div>
          </Card>
        </div>

        <div className="grid" style={{ position: 'sticky', top: 70 }}>
          <Card title="Recorrido del riesgo">
            <RiskPath r={r} />
            <table className="ruled" style={{ marginTop: 8 }}>
              <thead><tr><th></th><th>P</th><th>I</th><th>Puntos</th></tr></thead>
              <tbody>
                <tr><td>Inherente</td><td className="mono">{r.inh_likelihood}</td><td className="mono">{r.inh_impact_eff}</td><td><LevelChip level={r.inh_level} score={r.inh_score} /></td></tr>
                <tr><td>Residual</td><td className="mono">{r.res_likelihood}</td><td className="mono">{r.res_impact}</td><td><LevelChip level={r.res_level} score={r.res_score} /></td></tr>
                <tr><td>Objetivo</td><td className="mono">{r.target_likelihood}</td><td className="mono">{r.target_impact}</td><td><LevelChip level={r.target_level} score={r.target_score} /></td></tr>
              </tbody>
            </table>
            <p className="small faint" style={{ marginTop: 8 }}>Preventivos reducen la probabilidad; detectivos y correctivos, el impacto. Se aplica la mayor reducción de cada eje.</p>
          </Card>
          {myHist.length > 1 && <Card title="Histórico del residual"><Spark points={myHist.map(h => h.res_score ?? 0)} /></Card>}
          <Card title="Actividad reciente">
            {myAudit.length === 0 ? <Empty>{can.audit ? 'Sin cambios registrados.' : 'El histórico de cambios solo lo ve gestión y dirección.'}</Empty> : (
              <ul className="agenda">{myAudit.map(a => (
                <li key={a.id} style={{ gridTemplateColumns: '1fr' }}>
                  <span className="small"><b>{a.actor_name ?? 'Sistema'}</b> · {a.action === 'insert' ? 'creó' : a.action === 'delete' ? 'eliminó' : 'modificó'} {a.entity === 'treatments' ? 'un tratamiento' : a.entity === 'risk_controls' ? 'los controles' : 'el riesgo'}
                    <div className="faint">{new Date(a.at).toLocaleString('es-ES')}</div></span>
                </li>))}</ul>
            )}
          </Card>
        </div>
      </div>

      {modal?.kind === 'evidence' && modal.t && <EvidenceModal t={modal.t} onClose={() => setModal(null)} />}
      {(modal?.kind === 'validate' || modal?.kind === 'reject') && modal.t && <ValidateModal t={modal.t} reject={modal.kind === 'reject'} onClose={() => setModal(null)} />}
      {modal?.kind === 'accept' && <AcceptModal r={r} onClose={() => setModal(null)} />}
      {modal?.kind === 'treat' && <TreatmentModal r={r} onClose={() => setModal(null)} />}
      {modal?.kind === 'review' && <ReviewModal r={r} onClose={() => setModal(null)} />}
    </div>
  );
}

function Spark({ points }: { points: number[] }) {
  const W = 280, H = 60, max = Math.max(...points, 1);
  const d = points.map((p, k) => `${k ? 'L' : 'M'}${(k / Math.max(1, points.length - 1)) * (W - 10) + 5},${H - 8 - (p / max) * (H - 18)}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} width="100%"><path d={d} fill="none" stroke="#2547a8" strokeWidth={2} />
    {points.map((p, k) => <text key={k} x={(k / Math.max(1, points.length - 1)) * (W - 10) + 5} y={H - 12 - (p / max) * (H - 18)} fontSize="9" textAnchor="middle" fontFamily="var(--mono)">{p}</text>)}</svg>;
}

// ---------- Edición de identificación y evaluación ----------
function EditRisk({ r, onDone }: { r: Risk; onDone: () => void }) {
  const { catalog, api, run, user } = useStore();
  const [f, setF] = useState({ ...r });
  const set = (k: keyof Risk, v: unknown) => setF(x => ({ ...x, [k]: v }));
  const asset = catalog!.assets.find(a => a.id === f.asset_id);
  const can = permissions(user!);
  return (
    <Card title="Editar identificación y evaluación">
      <div className="form-grid">
        <Field label="Riesgo" en="Risk" full><input value={f.name} onChange={e => set('name', e.target.value)} /></Field>
        <Field label="Activo" en="Asset Name"><select value={f.asset_id} onChange={e => set('asset_id', e.target.value)}>
          {catalog!.assets.map(a => <option key={a.id} value={a.id}>{a.id} · {a.name}</option>)}</select></Field>
        <Field label="Amenaza (MAGERIT)" en="Threat"><select value={f.threat_code ?? ''} onChange={e => set('threat_code', e.target.value)}>
          {catalog!.threats.map(t => <option key={t.code} value={t.code}>{t.code} {t.name}</option>)}</select></Field>
        <Field label="Responsable del riesgo" en="Risk Owner"><select disabled={!can.manage} value={f.risk_owner ?? ''} onChange={e => set('risk_owner', e.target.value)}>
          {catalog!.profiles.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>
        <Field label="Fecha de identificación"><input type="date" value={f.identified_at} onChange={e => set('identified_at', e.target.value)} /></Field>
        <Field label="Vulnerabilidad" en="Vulnerability" full><textarea value={f.vulnerability ?? ''} onChange={e => set('vulnerability', e.target.value)} /></Field>
        <Field label="Escenario, causas y consecuencias" en="Risk Description" full><textarea value={f.description ?? ''} onChange={e => set('description', e.target.value)} /></Field>
        <Field label="Probabilidad inherente (1-5)" en="Inherent Likelihood"><Scale value={f.inh_likelihood} onChange={v => set('inh_likelihood', v)} /></Field>
        <Field label="Impacto inherente (1-5)" en="Inherent Impact"><Scale value={f.inh_impact} onChange={v => set('inh_impact', v)} />
          {asset && <span className="small faint">Valor del activo: C{asset.val_c ?? '–'} I{asset.val_i ?? '–'} D{asset.val_d ?? '–'} A{asset.val_a ?? '–'} T{asset.val_t ?? '–'} → usa la dimensión afectada</span>}</Field>
        <label className="check full"><input type="checkbox" checked={f.temporal_factor} onChange={e => set('temporal_factor', e.target.checked)} />Afecta a la disponibilidad en periodo de evaluaciones (+1 al impacto)</label>
        <label className="check"><input type="checkbox" checked={f.sensitive_data} onChange={e => set('sensitive_data', e.target.checked)} />Afecta a datos de NEE o salud (tolerancia nula)</label>
        <label className="check"><input type="checkbox" checked={f.compliance_gap} onChange={e => set('compliance_gap', e.target.checked)} />Supone un incumplimiento normativo</label>
        <Field label="Justificación de la valoración" full><textarea value={f.inh_justification ?? ''} onChange={e => set('inh_justification', e.target.value)} /></Field>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button className="primary" onClick={() => run(() => api.updateRisk(r.risk_id, {
          name: f.name, asset_id: f.asset_id, threat_code: f.threat_code, risk_owner: f.risk_owner, identified_at: f.identified_at, vulnerability: f.vulnerability,
          description: f.description, inh_likelihood: f.inh_likelihood, inh_impact: f.inh_impact, temporal_factor: f.temporal_factor,
          sensitive_data: f.sensitive_data, compliance_gap: f.compliance_gap, inh_justification: f.inh_justification,
        }), 'Riesgo actualizado').then(ok => ok && onDone())}>Guardar</button>
        <button onClick={onDone}>Cancelar</button>
      </div>
    </Card>
  );
}

// ---------- Controles existentes ----------
function ControlsCard({ r, editable }: { r: Risk; editable: boolean }) {
  const { catalog, api, run } = useStore();
  const [rows, setRows] = useState(r.risk_controls.map(c => ({ ...c })));
  const [dirty, setDirty] = useState(false);
  const [add, setAdd] = useState('');
  const ctl = (id: string) => catalog!.controls.find(c => c.id === id)!;
  const preview = useMemo(() => calculate({
    p: r.inh_likelihood, i: r.inh_impact, temporal: r.temporal_factor,
    controls: rows.map(x => ({ type: ctl(x.control_id).control_type, effectiveness: x.effectiveness })),
  }), [rows]); // eslint-disable-line
  return (
    <Card title="3 · Controles existentes y riesgo residual" right={<LevelChip level={dirty ? preview.res?.level : r.res_level} score={dirty ? preview.res?.score : r.res_score} />}>
      <div className="table-wrap" style={{ border: 0 }}>
        <table className="ruled">
          <thead><tr><th>Control del catálogo<span className="en">Existing Controls</span></th><th>Tipo</th><th>Estado en catálogo</th><th>Eficacia<span className="en">Control Effectiveness</span></th><th>Reduce</th><th>Justificación</th>{editable && <th></th>}</tr></thead>
          <tbody>
            {rows.map((x, k) => {
              const c = ctl(x.control_id);
              return (
                <tr key={x.control_id}>
                  <td><span className="mono">{c.id}</span> {c.name}</td>
                  <td className="small">{c.control_type}</td>
                  <td className="small">{c.status}{c.verified ? ' · verificado' : ''}</td>
                  <td>{editable ? <select value={x.effectiveness} style={{ width: 'auto' }} onChange={e => { const v = [...rows]; v[k] = { ...x, effectiveness: e.target.value as Effectiveness }; setRows(v); setDirty(true); }}>
                    {['Alta', 'Media', 'Baja', 'Nula'].map(o => <option key={o}>{o}</option>)}</select> : x.effectiveness}</td>
                  <td className="mono small">{reduction(x.effectiveness) ? `−${reduction(x.effectiveness)} ${c.control_type === 'Preventivo' ? 'P' : 'I'}` : '0'}</td>
                  <td className="small">{editable ? <input value={x.justification ?? ''} onChange={e => { const v = [...rows]; v[k] = { ...x, justification: e.target.value }; setRows(v); setDirty(true); }} /> : x.justification}</td>
                  {editable && <td><button className="ghost small" onClick={() => { setRows(rows.filter((_, j) => j !== k)); setDirty(true); }}>✕</button></td>}
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={7} className="faint">Sin controles: residual = inherente.</td></tr>}
          </tbody>
        </table>
      </div>
      {editable && (
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <select value={add} onChange={e => setAdd(e.target.value)} style={{ maxWidth: 420 }}>
            <option value="">Añadir control del catálogo unificado…</option>
            {catalog!.controls.filter(c => !rows.some(x => x.control_id === c.id)).map(c => <option key={c.id} value={c.id}>{c.id} · {c.name} ({c.status})</option>)}
          </select>
          <button disabled={!add} onClick={() => { const c = ctl(add); setRows([...rows, { risk_id: r.risk_id, control_id: c.id, effectiveness: defaultEffectiveness(c), justification: null }]); setAdd(''); setDirty(true); }}>Añadir</button>
          {dirty && <>
            <span className="small muted" style={{ alignSelf: 'center' }}>Vista previa: residual {preview.res?.score} ({preview.res?.level})</span>
            <button className="primary" onClick={() => run(() => api.setRiskControls(r.risk_id, rows.map(x => ({ control_id: x.control_id, effectiveness: x.effectiveness, justification: x.justification }))), 'Controles guardados; residual recalculado').then(ok => ok && setDirty(false))}>Guardar controles</button>
            <button onClick={() => { setRows(r.risk_controls.map(c => ({ ...c }))); setDirty(false); }}>Descartar</button>
          </>}
        </div>
      )}
      <p className="small faint" style={{ marginTop: 8 }}>Eficacia por defecto según el catálogo: implantado y verificado = Alta (−2), implantado = Media (−1), parcial = Baja (0).</p>
    </Card>
  );
}

// ---------- Modales ----------
function EvidenceModal({ t, onClose }: { t: Treatment; onClose: () => void }) {
  const { api, run } = useStore();
  const [ev, setEv] = useState(t.evidence ?? '');
  return (
    <Modal title="Registrar ejecución" onClose={onClose} foot={<>
      <button onClick={onClose}>Cancelar</button>
      <button onClick={() => run(() => api.updateTreatment(t.id, { evidence: ev, status: 'En curso' }), 'Evidencia guardada').then(ok => ok && onClose())}>Guardar sin enviar</button>
      <button className="primary" disabled={!ev.trim()} onClick={() => run(() => api.updateTreatment(t.id, { evidence: ev, status: 'Pendiente de validación' }), 'Enviado a validación').then(ok => ok && onClose())}>Enviar a validación</button>
    </>}>
      <p className="small muted">{t.action}</p>
      <Field label="Evidencia" en="Validation Evidence"><textarea value={ev} onChange={e => setEv(e.target.value)} placeholder="Qué se ha hecho y cómo se puede comprobar: captura, informe, contrato, enlace al documento…" /></Field>
      <p className="small faint">La validación la hará una persona distinta (Calidad o DPO).</p>
    </Modal>
  );
}

function ValidateModal({ t, reject, onClose }: { t: Treatment; reject: boolean; onClose: () => void }) {
  const { api, run } = useStore();
  const [note, setNote] = useState('');
  return (
    <Modal title={reject ? 'Rechazar tratamiento' : 'Validar tratamiento'} onClose={onClose} foot={<>
      <button onClick={onClose}>Cancelar</button>
      <button className={reject ? 'danger' : 'primary'} disabled={reject && !note.trim()}
        onClick={() => run(() => api.updateTreatment(t.id, { validation: reject ? 'Rechazado' : 'Validado', validation_note: note || null }), reject ? 'Tratamiento rechazado' : 'Tratamiento validado: control verificado y riesgo recalculado').then(ok => ok && onClose())}>
        {reject ? 'Rechazar' : 'Validar'}</button>
    </>}>
      <p><b>{t.action}</b> <span className="tag mono">{t.control_id}</span></p>
      <div className="note-box" style={{ margin: '10px 0' }}><b>Evidencia aportada:</b> {t.evidence}</div>
      <Field label={reject ? 'Motivo del rechazo (obligatorio)' : 'Comentario (opcional)'}><textarea value={note} onChange={e => setNote(e.target.value)} /></Field>
      {!reject && <p className="small faint">Al validar, el control pasa a «implantado y verificado» en el catálogo, su eficacia sube a Alta en todos los riesgos que lo usan y el cumplimiento por marco se actualiza.</p>}
    </Modal>
  );
}

function AcceptModal({ r, onClose }: { r: Risk; onClose: () => void }) {
  const { api, run } = useStore();
  const [note, setNote] = useState('');
  const [until, setUntil] = useState(r.res_level === 'Alto' ? addMonths(todayIso(), 6) : '');
  return (
    <Modal title={`Aceptar ${r.risk_id}`} onClose={onClose} foot={<>
      <button onClick={onClose}>Cancelar</button>
      <button className="primary" disabled={!note.trim()} onClick={() => run(() => api.acceptRisk(r.risk_id, note, until || null), 'Riesgo aceptado').then(ok => ok && onClose())}>Aceptar riesgo</button>
    </>}>
      <p className="small">Residual actual: <LevelChip level={r.res_level} score={r.res_score} /></p>
      <Field label="Justificación (obligatoria)"><textarea value={note} onChange={e => setNote(e.target.value)} /></Field>
      <Field label={r.res_level === 'Alto' ? 'Válida hasta (máx. 6 meses)' : 'Válida hasta (opcional)'}><input type="date" value={until} onChange={e => setUntil(e.target.value)} /></Field>
    </Modal>
  );
}

function TreatmentModal({ r, onClose }: { r: Risk; onClose: () => void }) {
  const { api, run, catalog } = useStore();
  const days = r.res_level ? DEADLINE_DAYS[r.res_level] ?? 365 : 180;
  const def = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const [f, setF] = useState({ control_id: '', action: '', owner_id: '', deadline: def });
  const gaps = catalog!.controls.filter(c => c.status !== 'Implantado' || !c.verified);
  return (
    <Modal title="Nueva medida de tratamiento" onClose={onClose} foot={<>
      <button onClick={onClose}>Cancelar</button>
      <button className="primary" disabled={!f.control_id || !f.action || !f.owner_id}
        onClick={() => run(() => api.addTreatment({ risk_id: r.risk_id, ...f }), 'Tratamiento añadido; objetivo recalculado').then(ok => ok && onClose())}>Añadir</button>
    </>}>
      <div className="form-grid">
        <Field label="Control del catálogo" en="Treatment Actions" full>
          <select value={f.control_id} onChange={e => { const c = catalog!.controls.find(x => x.id === e.target.value); setF({ ...f, control_id: e.target.value, action: f.action || (c?.gap_note ? `Resolver: ${c.gap_note}` : c?.name ?? '') }); }}>
            <option value="">Elige un control (los que tienen brecha aparecen primero)…</option>
            {[...gaps, ...catalog!.controls.filter(c => !gaps.includes(c))].map(c => <option key={c.id} value={c.id}>{c.id} · {c.name} — {c.status}{c.verified ? ' verificado' : ''}</option>)}
          </select>
        </Field>
        <Field label="Medida concreta" full><input value={f.action} onChange={e => setF({ ...f, action: e.target.value })} /></Field>
        <Field label="Responsable de ejecutarla" en="Treatment Owner"><select value={f.owner_id} onChange={e => setF({ ...f, owner_id: e.target.value })}>
          <option value="">—</option>{catalog!.profiles.filter(p => p.role !== 'direccion').map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select></Field>
        <Field label="Fecha límite" en="Deadline"><input type="date" value={f.deadline} onChange={e => setF({ ...f, deadline: e.target.value })} /></Field>
      </div>
      <p className="small faint">Plazo propuesto según el nivel residual ({r.res_level}): {DEADLINE_DAYS[r.res_level ?? 'Bajo'] ?? 'sin plazo obligatorio'}{DEADLINE_DAYS[r.res_level ?? 'Bajo'] ? ' días' : ''}.</p>
    </Modal>
  );
}

function ReviewModal({ r, onClose }: { r: Risk; onClose: () => void }) {
  const { api, run } = useStore();
  const [note, setNote] = useState('');
  return (
    <Modal title={`Revisión de ${r.risk_id}`} onClose={onClose} foot={<>
      <button onClick={onClose}>Cancelar</button>
      <button className="primary" onClick={() => run(() => api.updateRisk(r.risk_id, { last_review: todayIso(), review_note: note || null }), 'Revisión registrada').then(ok => ok && onClose())}>Registrar revisión de hoy</button>
    </>}>
      <p className="small muted">La próxima revisión se calcula sola según el nivel residual.</p>
      <Field label="Conclusión de la revisión"><textarea value={note} onChange={e => setNote(e.target.value)} placeholder="¿Siguen vigentes la valoración y los controles?" /></Field>
    </Modal>
  );
}
