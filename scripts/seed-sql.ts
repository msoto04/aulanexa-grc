// Genera supabase/seed.sql a partir de src/data/seed.ts.
// Alternativa al script de instalación: requiere que los usuarios ya existan
// en Supabase Auth (los busca por email en public.profiles).
import { writeFileSync } from 'node:fs';
import * as S from '../src/data/seed';

const q = (v: unknown): string => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) return `array[${v.map(q).join(',')}]::text[]`;
  return `'${String(v).replace(/'/g, "''")}'`;
};
const uid = (key: string) => {
  const u = S.users.find(x => x.key === key)!;
  return `(select id from public.profiles where email = ${q(u.email)})`;
};
const ins = (table: string, rows: Record<string, unknown>[], raw: string[] = []) =>
  rows.map(r => {
    const cols = Object.keys(r);
    return `insert into public.${table} (${cols.join(', ')}) values (${cols.map(c => (raw.includes(c) ? String(r[c]) : q(r[c]))).join(', ')});`;
  }).join('\n');

const out: string[] = ['-- Datos de ejemplo de Aulanexa (generado). Ejecutar después de schema.sql y de crear los usuarios.', 'begin;',
  'truncate public.audit_log, public.risk_history, public.treatments, public.risk_controls, public.risks, public.crosswalk, public.control_requirements, public.controls, public.requirements, public.domains, public.frameworks, public.assets, public.asset_types, public.processes, public.threats cascade;'];

out.push(ins('frameworks', S.frameworks));
out.push(ins('domains', S.domains));
out.push(ins('requirements', S.requirements.map(r => ({ applicable: true, applicability: null, ...r }))));
out.push(ins('controls', S.controls.map(({ reqs, ...c }) => ({ gap_note: null, ...c }))));
out.push(ins('control_requirements', S.controls.flatMap(c => c.reqs.map(r => ({ control_id: c.id, requirement_id: r })))));
out.push(ins('crosswalk', S.crosswalk.map(c => ({ stricter: null, ccn825: null, ...c }))));
out.push(ins('processes', S.processes));
out.push(ins('asset_types', S.assetTypes));
out.push(ins('assets', S.assets));
out.push(ins('threats', S.threats));

for (const r of S.risks) {
  out.push(ins('risks', [{
    risk_id: r.risk_id, asset_id: r.asset_id, threat_code: r.threat_code, vulnerability: r.vulnerability, name: r.name,
    description: r.description, risk_owner: uid(r.owner), identified_at: r.identified_at, inh_likelihood: r.p, inh_impact: r.i,
    temporal_factor: !!r.temporal, inh_justification: r.just, sensitive_data: !!r.sensitive, compliance_gap: !!r.gap,
    treatment_strategy: r.strategy, last_review: r.last_review ?? r.identified_at,
  }], ['risk_owner']));
  out.push(ins('risk_controls', r.controls.map(([c, e, j]) => ({ risk_id: r.risk_id, control_id: c, effectiveness: e, justification: j ?? null }))));
  out.push(ins('treatments', r.treatments.map(t => ({
    risk_id: r.risk_id, control_id: t.control_id, action: t.action, owner_id: uid(t.owner), deadline: t.deadline, status: t.status,
    evidence: t.evidence ?? null, validation: t.validation ?? 'Pendiente', validated_by: t.validated_by ? uid(t.validated_by) : 'null',
    validated_at: t.validated_at ?? null, validation_note: t.validation_note ?? null,
  })), ['owner_id', 'validated_by']));
  if (r.accepted) {
    out.push(`update public.risks set accepted_by = ${uid(r.accepted.by)}, accepted_at = ${q(r.accepted.at)}, acceptance_until = ${q(r.accepted.until)}, acceptance_note = ${q(r.accepted.note)} where risk_id = ${q(r.risk_id)};`);
  }
}
// Histórico sintético (sustituye a las instantáneas generadas al cargar)
out.push('delete from public.risk_history;');
for (const r of S.risks) {
  for (const [at, res] of r.history) {
    out.push(`insert into public.risk_history (risk_id, at, inh_score, res_score, res_level, status) select risk_id, ${q(at)}, inh_score, ${res}, public.risk_level(${res}), 'Evaluado' from public.risks where risk_id = ${q(r.risk_id)};`);
  }
  out.push(`insert into public.risk_history (risk_id, at, inh_score, res_score, res_level, status) select risk_id, now(), inh_score, res_score, res_level, status from public.risks where risk_id = ${q(r.risk_id)};`);
}
out.push('delete from public.audit_log;', 'commit;');
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), out.join('\n') + '\n');
console.log('supabase/seed.sql generado');
