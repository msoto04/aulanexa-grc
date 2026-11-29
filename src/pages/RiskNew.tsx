import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CidatBars, RiskPath } from '../components/charts';
import { Card, Field, LevelChip, Scale } from '../components/ui';
import { calculate, defaultEffectiveness, type Effectiveness } from '../lib/risk';
import { todayIso, useStore } from '../lib/store';
import type { Risk } from '../lib/types';

const DIMS = [['C', 'Confidencialidad', 'val_c'], ['I', 'Integridad', 'val_i'], ['D', 'Disponibilidad', 'val_d'], ['A', 'Autenticidad', 'val_a'], ['T', 'Trazabilidad', 'val_t']] as const;

export default function RiskNew() {
  const { catalog, risks, api, run, user } = useStore();
  const nav = useNavigate();
  const nextId = useMemo(() => {
    const n = Math.max(0, ...risks.map(r => parseInt(r.risk_id.replace(/\D/g, '')) || 0)) + 1;
    return `R-${String(n).padStart(2, '0')}`;
  }, [risks]);
  const [f, setF] = useState({
    risk_id: nextId, name: '', asset_id: '', threat_code: '', vulnerability: '', description: '', risk_owner: user?.id ?? '',
    inh_likelihood: null as number | null, inh_impact: null as number | null, temporal_factor: false, sensitive_data: false,
    compliance_gap: false, inh_justification: '', dims: [] as string[],
  });
  const [ctls, setCtls] = useState<{ control_id: string; effectiveness: Effectiveness; justification: string }[]>([]);
  const [add, setAdd] = useState('');
  if (!catalog) return null;
  const asset = catalog.assets.find(a => a.id === f.asset_id);
  const set = (k: string, v: unknown) => setF(x => ({ ...x, [k]: v }));
  const ctl = (id: string) => catalog.controls.find(c => c.id === id)!;

  const toggleDim = (d: string) => {
    const dims = f.dims.includes(d) ? f.dims.filter(x => x !== d) : [...f.dims, d];
    const vals = dims.map(x => asset?.[DIMS.find(y => y[0] === x)![2]] ?? null).filter((v): v is number => v != null);
    setF(x => ({ ...x, dims, inh_impact: vals.length ? Math.max(...vals) : x.inh_impact,
      sensitive_data: x.sensitive_data || (!!asset?.sensitive && dims.includes('C')) }));
  };
  const calc = calculate({ p: f.inh_likelihood, i: f.inh_impact, temporal: f.temporal_factor, controls: ctls.map(c => ({ type: ctl(c.control_id).control_type, effectiveness: c.effectiveness })) });
  const fake = {
    inh_likelihood: calc.inh?.p ?? null, inh_impact_eff: calc.inh?.i ?? null, inh_score: calc.inh?.score ?? null, inh_level: calc.inh?.level ?? null,
    res_likelihood: calc.res?.p ?? null, res_impact: calc.res?.i ?? null, res_score: calc.res?.score ?? null, res_level: calc.res?.level ?? null,
    target_likelihood: null, target_impact: null, target_score: null, target_level: null,
  } as unknown as Risk;
  const valid = f.name && f.asset_id && f.threat_code && f.risk_owner && f.inh_likelihood && f.inh_impact;

  const save = () => run(async () => {
    const { dims, ...rest } = f;
    await api.createRisk({ ...rest, identified_at: todayIso(), last_review: todayIso(),
      inh_justification: f.inh_justification || (dims.length ? `Impacto = valor del activo en ${dims.join('/')}` : null) }, ctls);
  }, `Riesgo ${f.risk_id} registrado`).then(ok => ok && nav(`/riesgos/${f.risk_id}`));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Registrar un riesgo</h1>
          <div className="lead">El impacto se propone a partir del valor del activo en la dimensión afectada (MAGERIT); el residual se calcula con los controles del catálogo unificado.</div>
        </div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1fr) 320px', alignItems: 'start' }}>
        <div className="grid">
          <Card title="1 · Activo y escenario">
            <div className="form-grid">
              <Field label="ID del riesgo" en="Risk ID"><input value={f.risk_id} onChange={e => set('risk_id', e.target.value)} className="mono" /></Field>
              <Field label="Responsable del riesgo" en="Risk Owner"><select value={f.risk_owner} onChange={e => set('risk_owner', e.target.value)}>
                {catalog.profiles.map(p => <option key={p.id} value={p.id}>{p.full_name} · {p.job_title}</option>)}</select></Field>
              <Field label="Activo afectado" en="Asset Name" full>
                <select value={f.asset_id} onChange={e => setF(x => ({ ...x, asset_id: e.target.value, dims: [], inh_impact: null, sensitive_data: false }))}>
                  <option value="">Elige un activo del inventario…</option>
                  {catalog.assetTypes.map(t => (
                    <optgroup key={t.code} label={`${t.code} ${t.name}`}>
                      {catalog.assets.filter(a => a.asset_type === t.code).map(a => <option key={a.id} value={a.id}>{a.id} · {a.name}</option>)}
                    </optgroup>
                  ))}
                </select>
              </Field>
              {asset && <div className="full" style={{ display: 'flex', gap: 18, alignItems: 'center', background: '#f7f4ea', padding: 10, borderRadius: 4 }}>
                <div><span className="small muted">Tipo MAGERIT (Asset Type)</span><div className="mono">{asset.magerit_code}</div></div>
                <CidatBars v={[asset.val_c, asset.val_i, asset.val_d, asset.val_a, asset.val_t]} />
                <div className="small muted">{asset.essential ? 'Activo esencial (valor propio)' : `Valor heredado de: ${asset.supports}`}{asset.sensitive && <><br /><b style={{ color: 'var(--red)' }}>Contiene o soporta datos de NEE/salud</b></>}</div>
              </div>}
              <Field label="Amenaza (catálogo MAGERIT)" en="Threat"><select value={f.threat_code} onChange={e => set('threat_code', e.target.value)}>
                <option value="">—</option>{['Ataque', 'Error', 'Industrial'].map(o => <optgroup key={o} label={o}>{catalog.threats.filter(t => t.origin === o).map(t => <option key={t.code} value={t.code}>{t.code} {t.name}</option>)}</optgroup>)}</select></Field>
              <Field label="Riesgo (denominación)" en="Risk"><input value={f.name} onChange={e => set('name', e.target.value)} placeholder="p. ej. Fuga de informes por correo mal dirigido" /></Field>
              <Field label="Vulnerabilidad o debilidad" en="Vulnerability" full><textarea value={f.vulnerability} onChange={e => set('vulnerability', e.target.value)} /></Field>
              <Field label="Escenario, causas y consecuencias" en="Risk Description" full><textarea value={f.description} onChange={e => set('description', e.target.value)} /></Field>
            </div>
          </Card>

          <Card title="2 · Evaluación inherente">
            <div className="form-grid">
              <Field label="Dimensiones afectadas" full>
                <div className="chipset">{DIMS.map(([k, l, field]) => (
                  <button type="button" key={k} disabled={!asset || asset[field] == null} className={`chip ${f.dims.includes(k) ? 'on' : ''}`} onClick={() => toggleDim(k)}>
                    {l} {asset?.[field] != null && <span className="mono">({asset[field]})</span>}</button>))}</div>
                <span className="small faint">El impacto propuesto es el valor más alto del activo en las dimensiones marcadas.</span>
              </Field>
              <Field label="Probabilidad (1-5)" en="Inherent Likelihood"><Scale value={f.inh_likelihood} onChange={v => set('inh_likelihood', v)} />
                <span className="small faint">1 &lt;1 vez/5 años · 2 cada 2-5 años · 3 anual · 4 varias al año · 5 varias al mes</span></Field>
              <Field label="Impacto (1-5)" en="Inherent Impact"><Scale value={f.inh_impact} onChange={v => set('inh_impact', v)} /></Field>
              <label className="check full"><input type="checkbox" checked={f.temporal_factor} onChange={e => set('temporal_factor', e.target.checked)} />Afecta a la disponibilidad del aula virtual o las calificaciones en periodo de evaluaciones (+1 impacto)</label>
              <label className="check"><input type="checkbox" checked={f.sensitive_data} onChange={e => set('sensitive_data', e.target.checked)} />Datos de NEE o salud (tolerancia nula)</label>
              <label className="check"><input type="checkbox" checked={f.compliance_gap} onChange={e => set('compliance_gap', e.target.checked)} />Incumplimiento normativo</label>
              <Field label="Justificación de la valoración" full><textarea value={f.inh_justification} onChange={e => set('inh_justification', e.target.value)} placeholder="Exposición, antecedentes y facilidad del ataque; dimensión que fija el impacto" /></Field>
            </div>
          </Card>

          <Card title="3 · Controles existentes del catálogo">
            {ctls.map((c, k) => (
              <div key={c.control_id} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 1fr 30px', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                <span><span className="mono">{c.control_id}</span> {ctl(c.control_id).name} <span className="small faint">({ctl(c.control_id).control_type})</span></span>
                <select value={c.effectiveness} onChange={e => { const v = [...ctls]; v[k] = { ...c, effectiveness: e.target.value as Effectiveness }; setCtls(v); }}>
                  {['Alta', 'Media', 'Baja', 'Nula'].map(o => <option key={o}>{o}</option>)}</select>
                <input placeholder="Justificación" value={c.justification} onChange={e => { const v = [...ctls]; v[k] = { ...c, justification: e.target.value }; setCtls(v); }} />
                <button className="ghost small" onClick={() => setCtls(ctls.filter((_, j) => j !== k))}>✕</button>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8 }}>
              <select value={add} onChange={e => setAdd(e.target.value)}>
                <option value="">Añadir control…</option>
                {catalog.controls.filter(c => !ctls.some(x => x.control_id === c.id)).map(c => <option key={c.id} value={c.id}>{c.id} · {c.name} ({c.status})</option>)}
              </select>
              <button disabled={!add} onClick={() => { setCtls([...ctls, { control_id: add, effectiveness: defaultEffectiveness(ctl(add)), justification: '' }]); setAdd(''); }}>Añadir</button>
            </div>
          </Card>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="primary" disabled={!valid} onClick={save}>Registrar riesgo</button>
            <button onClick={() => nav('/riesgos')}>Cancelar</button>
            {!valid && <span className="small faint" style={{ alignSelf: 'center' }}>Faltan: activo, amenaza, nombre, responsable, probabilidad e impacto.</span>}
          </div>
        </div>
        <div style={{ position: 'sticky', top: 70 }}>
          <Card title="Vista previa">
            <RiskPath r={fake} />
            <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
              <div>Inherente: <LevelChip level={calc.inh?.level} score={calc.inh?.score} /></div>
              <div>Residual: <LevelChip level={calc.res?.level} score={calc.res?.score} /></div>
            </div>
            <p className="small faint" style={{ marginTop: 10 }}>Al guardar, la base de datos vuelve a calcular todo con las mismas reglas.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
