// Modo local de demostración: funciona sin Supabase, con los mismos datos y
// las mismas reglas que la base de datos, guardando el estado en el navegador.
// Sirve para probar la aplicación sin servidor; la restricción de acceso
// efectiva (RLS) solo existe en el modo Supabase.
import * as S from '../data/seed';
import { acceptanceCheck, addMonths, calculate, deriveStatus, levelOf, reviewMonths } from './risk';
import type { Api, AuditEntry, Catalog, Control, HistoryPoint, Profile, Risk, Treatment } from './types';

const KEY = 'aulanexa-grc-local-v1';
const USER_KEY = 'aulanexa-grc-local-user';
const today = () => new Date().toISOString().slice(0, 10);
const uidOf = (key: string) => `u-${key}`;

interface State { catalog: Catalog; risks: Risk[]; history: HistoryPoint[]; audit: AuditEntry[]; seq: number }

function buildInitial(): State {
  const profiles: Profile[] = S.users.map(u => ({ id: uidOf(u.key), email: u.email, full_name: u.full_name, job_title: u.job_title, role: u.role }));
  const catalog: Catalog = {
    frameworks: S.frameworks, domains: S.domains,
    requirements: S.requirements.map(r => ({ applicable: true, applicability: null, ...r })),
    controls: S.controls.map(c => ({ gap_note: null, ...c })) as Control[],
    crosswalk: S.crosswalk.map(c => ({ stricter: null, ccn825: null, ...c })),
    processes: S.processes, assetTypes: S.assetTypes, assets: S.assets, threats: S.threats, profiles,
  };
  const st: State = { catalog, risks: [], history: [], audit: [], seq: 1 };
  for (const r of S.risks) {
    const risk: Risk = {
      risk_id: r.risk_id, asset_id: r.asset_id, asset_type: null, threat_code: r.threat_code, vulnerability: r.vulnerability,
      name: r.name, description: r.description, risk_owner: uidOf(r.owner), identified_at: r.identified_at,
      inh_likelihood: r.p, inh_impact: r.i, temporal_factor: !!r.temporal, inh_justification: r.just,
      inh_impact_eff: null, inh_score: null, inh_level: null, res_likelihood: null, res_impact: null, res_score: null, res_level: null,
      target_likelihood: null, target_impact: null, target_score: null, target_level: null,
      sensitive_data: !!r.sensitive, compliance_gap: !!r.gap, treatment_strategy: r.strategy,
      accepted_by: r.accepted ? uidOf(r.accepted.by) : null, accepted_at: r.accepted?.at ?? null,
      acceptance_until: r.accepted?.until ?? null, acceptance_note: r.accepted?.note ?? null,
      status: 'Identificado', last_review: r.last_review ?? r.identified_at, next_review: null, review_note: null,
      risk_controls: r.controls.map(([c, e, j]) => ({ risk_id: r.risk_id, control_id: c, effectiveness: e, justification: j ?? null })),
      treatments: r.treatments.map((t, k) => ({
        id: `${r.risk_id}-T${k + 1}`, risk_id: r.risk_id, control_id: t.control_id, action: t.action, owner_id: uidOf(t.owner),
        deadline: t.deadline, status: t.status, evidence: t.evidence ?? null, validation: t.validation ?? 'Pendiente',
        validation_note: t.validation_note ?? null, validated_by: t.validated_by ? uidOf(t.validated_by) : null, validated_at: t.validated_at ?? null,
      })),
    };
    recompute(st, risk);
    st.risks.push(risk);
    for (const [at, res] of r.history) st.history.push({ risk_id: r.risk_id, at, inh_score: risk.inh_score, res_score: res, res_level: levelOf(res), status: 'Evaluado' });
    st.history.push({ risk_id: r.risk_id, at: new Date().toISOString(), inh_score: risk.inh_score, res_score: risk.res_score, res_level: risk.res_level, status: risk.status });
  }
  return st;
}

function recompute(st: State, r: Risk) {
  const ctl = (id: string | null) => st.catalog.controls.find(c => c.id === id);
  r.asset_type = st.catalog.assets.find(a => a.id === r.asset_id)?.asset_type ?? null;
  const calc = calculate({
    p: r.inh_likelihood, i: r.inh_impact, temporal: r.temporal_factor,
    controls: r.risk_controls.map(rc => ({ type: ctl(rc.control_id)?.control_type ?? 'Preventivo', effectiveness: rc.effectiveness })),
    planned: r.treatments.filter(t => t.validation !== 'Rechazado' && t.control_id).map(t => ({ type: ctl(t.control_id)?.control_type ?? 'Preventivo' })),
  });
  r.inh_impact_eff = calc.impactEff;
  r.inh_score = calc.inh?.score ?? null; r.inh_level = calc.inh?.level ?? null;
  r.res_likelihood = calc.res?.p ?? null; r.res_impact = calc.res?.i ?? null; r.res_score = calc.res?.score ?? null; r.res_level = calc.res?.level ?? null;
  r.target_likelihood = calc.target?.p ?? null; r.target_impact = calc.target?.i ?? null; r.target_score = calc.target?.score ?? null; r.target_level = calc.target?.level ?? null;
  r.status = deriveStatus(r, r.treatments);
  r.next_review = addMonths(r.last_review ?? r.identified_at, reviewMonths(r.res_level));
  r.updated_at = new Date().toISOString();
}

export function makeLocalApi(): Api {
  let st: State;
  try { st = JSON.parse(localStorage.getItem(KEY) || 'null') ?? buildInitial(); } catch { st = buildInitial(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sin almacenamiento */ } };
  const me = (): Profile | null => {
    let k: string | null = null;
    try { k = localStorage.getItem(USER_KEY); } catch { /* */ }
    return st.catalog.profiles.find(p => p.id === k) ?? null;
  };
  const need = () => { const u = me(); if (!u) throw new Error('Sesión no iniciada'); return u; };
  const isMgr = (u: Profile) => u.role === 'admin' || u.role === 'gestor';
  const riskOf = (id: string) => { const r = st.risks.find(x => x.risk_id === id); if (!r) throw new Error('Riesgo no encontrado'); return r; };
  const canSee = (u: Profile, r: Risk) =>
    ['admin', 'gestor', 'direccion'].includes(u.role) || r.risk_owner === u.id || r.treatments.some(t => t.owner_id === u.id)
    || (u.role === 'validador' && r.treatments.some(t => t.status === 'Pendiente de validación' || t.validated_by === u.id));
  const snapshot = (r: Risk, before?: { res: number | null; inh: number | null; status: string }) => {
    if (!before || before.res !== r.res_score || before.inh !== r.inh_score || before.status !== r.status)
      st.history.push({ risk_id: r.risk_id, at: new Date().toISOString(), inh_score: r.inh_score, res_score: r.res_score, res_level: r.res_level, status: r.status });
  };
  const audit = (entity: string, entity_id: string, action: string, changes: Record<string, unknown>) => {
    const u = me();
    st.audit.unshift({ id: st.seq++, at: new Date().toISOString(), actor: u?.id ?? null, actor_name: u?.full_name ?? null, entity, entity_id, action, changes });
  };
  const touch = (r: Risk) => { const b = { res: r.res_score, inh: r.inh_score, status: r.status }; recompute(st, r); snapshot(r, b); };
  const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

  return {
    mode: 'local',
    async currentUser() { return me(); },
    async signIn(email) {
      const p = st.catalog.profiles.find(x => x.email.toLowerCase() === email.toLowerCase().trim());
      if (!p) throw new Error('Usuario no encontrado');
      try { localStorage.setItem(USER_KEY, p.id); } catch { /* */ }
      return p;
    },
    async signOut() { try { localStorage.removeItem(USER_KEY); } catch { /* */ } },
    async loadCatalog() { return clone(st.catalog); },
    async listRisks() { const u = need(); return clone(st.risks.filter(r => canSee(u, r))); },
    async listHistory() { const u = need(); const vis = new Set(st.risks.filter(r => canSee(u, r)).map(r => r.risk_id)); return clone(st.history.filter(h => vis.has(h.risk_id))); },
    async listAudit(limit = 300) { const u = need(); if (!['admin', 'gestor', 'direccion'].includes(u.role)) return []; return clone(st.audit.slice(0, limit)); },

    async createRisk(r, controls) {
      const u = need(); if (!isMgr(u)) throw new Error('Solo el gestor de riesgos puede registrar riesgos');
      if (st.risks.some(x => x.risk_id === r.risk_id)) throw new Error('Ya existe un riesgo con ese ID');
      const risk = {
        temporal_factor: false, sensitive_data: false, compliance_gap: false, accepted_by: null, accepted_at: null, acceptance_until: null,
        acceptance_note: null, last_review: null, review_note: null, identified_at: today(), inh_justification: null, description: null,
        vulnerability: null, threat_code: null, treatment_strategy: null,
        ...r, risk_controls: controls.map(c => ({ risk_id: r.risk_id!, justification: null, ...c })), treatments: [],
      } as unknown as Risk;
      recompute(st, risk); st.risks.push(risk); snapshot(risk);
      audit('risks', risk.risk_id, 'insert', { name: risk.name }); save(); return risk.risk_id;
    },
    async updateRisk(id, patch) {
      const u = need(); const r = riskOf(id);
      if (!(isMgr(u) || r.risk_owner === u.id)) throw new Error('No tienes permiso para modificar este riesgo');
      if (!isMgr(u) && patch.risk_owner !== undefined && patch.risk_owner !== r.risk_owner) throw new Error('Solo el gestor de riesgos puede reasignar el responsable del riesgo');
      const diff: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(patch)) if ((r as never)[k] !== v) diff[k] = { de: (r as never)[k], a: v };
      Object.assign(r, patch); touch(r); if (Object.keys(diff).length) audit('risks', id, 'update', diff); save();
    },
    async deleteRisk(id) {
      const u = need(); if (u.role !== 'admin') throw new Error('Solo el administrador puede eliminar riesgos');
      st.risks = st.risks.filter(r => r.risk_id !== id); audit('risks', id, 'delete', {}); save();
    },
    async setRiskControls(id, rows) {
      const u = need(); const r = riskOf(id);
      if (!(isMgr(u) || r.risk_owner === u.id)) throw new Error('No tienes permiso para modificar este riesgo');
      r.risk_controls = rows.map(x => ({ risk_id: id, justification: null, ...x })); touch(r);
      audit('risk_controls', id, 'update', { controles: rows.map(x => `${x.control_id} (${x.effectiveness})`).join(', ') }); save();
    },
    async addTreatment(t) {
      const u = need(); const r = riskOf(t.risk_id);
      if (!(isMgr(u) || r.risk_owner === u.id)) throw new Error('Solo el gestor o el responsable del riesgo pueden definir tratamientos');
      const tr: Treatment = { id: `${t.risk_id}-T${Date.now().toString(36)}`, control_id: null, owner_id: null, deadline: null, evidence: null, validation_note: null,
        ...t, status: (t.status as Treatment['status']) ?? 'Planificado', validation: 'Pendiente', validated_by: null, validated_at: null } as Treatment;
      r.treatments.push(tr); r.treatments.sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? '')); touch(r);
      audit('treatments', `${r.risk_id} · ${tr.control_id ?? 'tratamiento'}`, 'insert', { action: tr.action }); save();
    },
    async updateTreatment(id, patch) {
      const u = need();
      const r = st.risks.find(x => x.treatments.some(t => t.id === id)); if (!r) throw new Error('Tratamiento no encontrado');
      const t = r.treatments.find(x => x.id === id)!;
      const next = { ...t, ...patch };
      if (patch.validation && patch.validation !== t.validation) {
        if (!['validador', 'admin'].includes(u.role)) throw new Error('Solo un validador puede validar o rechazar un tratamiento');
        if (u.id === t.owner_id) throw new Error('Segregación de funciones: quien ejecuta un tratamiento no puede validarlo');
        if (t.status !== 'Pendiente de validación') throw new Error('El tratamiento no está pendiente de validación');
        if (patch.validation === 'Rechazado' && !next.validation_note) throw new Error('Indica el motivo del rechazo');
        next.status = patch.validation === 'Validado' ? 'Completado' : 'En curso';
        next.validated_by = u.id; next.validated_at = new Date().toISOString();
      } else {
        if (!isMgr(u) && u.id !== t.owner_id) throw new Error('Solo el responsable del tratamiento puede registrar su ejecución');
        if (patch.owner_id !== undefined && patch.owner_id !== t.owner_id && !isMgr(u)) throw new Error('Solo el gestor puede reasignar un tratamiento');
        if (next.status === 'Pendiente de validación' && !next.evidence) throw new Error('Adjunta una evidencia antes de enviar a validación');
        if (next.status === 'Completado') throw new Error('Un tratamiento solo se completa al validarse');
        if (next.status === 'Pendiente de validación' && t.validation === 'Rechazado') next.validation = 'Pendiente';
      }
      const diff: Record<string, unknown> = {};
      for (const k of Object.keys(next) as (keyof Treatment)[]) if (next[k] !== t[k]) diff[k] = { de: t[k], a: next[k] };
      Object.assign(t, next);
      if (patch.validation === 'Validado' && t.control_id) {
        const c = st.catalog.controls.find(x => x.id === t.control_id);
        if (c) { c.status = 'Implantado'; c.verified = true; }
        const rc = r.risk_controls.find(x => x.control_id === t.control_id);
        if (rc) { rc.effectiveness = 'Alta'; rc.justification = 'Tratamiento validado'; }
        else r.risk_controls.push({ risk_id: r.risk_id, control_id: t.control_id, effectiveness: 'Alta', justification: 'Tratamiento validado' });
        for (const other of st.risks) {
          if (other === r) continue;
          const orc = other.risk_controls.find(x => x.control_id === t.control_id);
          if (orc) { orc.effectiveness = 'Alta'; orc.justification = `Control verificado en ${r.risk_id}`; touch(other); }
        }
      }
      touch(r); audit('treatments', `${r.risk_id} · ${t.control_id ?? 'tratamiento'}`, 'update', diff); save();
    },
    async deleteTreatment(id) {
      const u = need(); if (!isMgr(u)) throw new Error('Solo el gestor puede eliminar tratamientos');
      const r = st.risks.find(x => x.treatments.some(t => t.id === id)); if (!r) return;
      r.treatments = r.treatments.filter(t => t.id !== id); touch(r); audit('treatments', r.risk_id, 'delete', {}); save();
    },
    async acceptRisk(id, note, until) {
      const u = need(); const r = riskOf(id);
      if (!note) throw new Error('La aceptación debe justificarse');
      const err = acceptanceCheck(r, u, until); if (err) throw new Error(err);
      Object.assign(r, { accepted_by: u.id, accepted_at: new Date().toISOString(), acceptance_until: until, acceptance_note: note, treatment_strategy: 'Aceptar' });
      touch(r); audit('risks', id, 'update', { accepted_by: { de: null, a: u.full_name } }); save();
    },
    async revokeAcceptance(id) {
      const u = need(); if (!(isMgr(u) || u.role === 'direccion')) throw new Error('Sin permiso para revocar la aceptación');
      const r = riskOf(id); Object.assign(r, { accepted_by: null, accepted_at: null, acceptance_until: null, acceptance_note: null });
      touch(r); audit('risks', id, 'update', { accepted_by: { de: 'aceptado', a: null } }); save();
    },
    async updateControl(id, patch) {
      const u = need(); if (!isMgr(u)) throw new Error('No tienes permiso para modificar el catálogo');
      const c = st.catalog.controls.find(x => x.id === id); if (!c) return;
      Object.assign(c, patch); audit('controls', id, 'update', patch as Record<string, unknown>); save();
    },
    async resetDemo() { st = buildInitial(); save(); },
  };
}
