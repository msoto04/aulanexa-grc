import { controlScore } from './risk';
import type { Catalog, Control, Risk } from './types';

// Grado de cobertura de cada requisito: el mejor estado entre los controles que lo cubren
export function requirementCoverage(catalog: Catalog, controls: Control[] = catalog.controls) {
  const m = new Map<string, number>();
  for (const req of catalog.requirements) {
    const cs = controls.filter(c => c.reqs.includes(req.id));
    m.set(req.id, cs.length ? Math.max(...cs.map(c => controlScore(c.status))) : 0);
  }
  return m;
}

export function frameworkCompliance(catalog: Catalog, controls: Control[] = catalog.controls) {
  const cov = requirementCoverage(catalog, controls);
  return catalog.frameworks.map(f => {
    const reqs = catalog.requirements.filter(r => r.framework_id === f.id && r.applicable);
    const sum = reqs.reduce((s, r) => s + (cov.get(r.id) ?? 0), 0);
    return { ...f, value: reqs.length ? sum / reqs.length : 0, full: reqs.filter(r => (cov.get(r.id) ?? 0) >= 1).length, total: reqs.length };
  });
}

// ¿Está el riesgo fuera del apetito aprobado por la dirección?
export function appetiteIssue(r: Risk): string | null {
  if (r.status === 'Cerrado' || r.status === 'Aceptado' || !r.res_level) return null;
  if (r.res_level === 'Crítico') return 'Residual Crítico: no aceptable';
  if (r.sensitive_data && r.res_level !== 'Bajo') return 'Datos de NEE/salud: solo se acepta residual Bajo';
  if (r.temporal_factor && r.res_level === 'Alto') return 'Disponibilidad en evaluaciones: máximo Medio';
  if (r.compliance_gap) return 'Incumplimiento normativo: debe tratarse';
  if (r.res_level === 'Alto') return 'Residual Alto: tratar o aceptación temporal de Dirección';
  return null;
}
