// Lógica de cálculo de riesgo. Es la misma que aplican los triggers de la
// base de datos (supabase/schema.sql); aquí se usa para el modo local, el
// simulador «¿y si…?» y las vistas previas de los formularios.

export type Level = 'Bajo' | 'Medio' | 'Alto' | 'Crítico';
export type Effectiveness = 'Alta' | 'Media' | 'Baja' | 'Nula';
export type ControlType = 'Preventivo' | 'Detectivo' | 'Correctivo';

export const LEVELS: Level[] = ['Bajo', 'Medio', 'Alto', 'Crítico'];

export function levelOf(score: number | null | undefined): Level | null {
  if (score == null) return null;
  if (score >= 15) return 'Crítico';
  if (score >= 10) return 'Alto';
  if (score >= 5) return 'Medio';
  return 'Bajo';
}

export const reduction = (e: Effectiveness | string | null | undefined) => (e === 'Alta' ? 2 : e === 'Media' ? 1 : 0);

export function defaultEffectiveness(c: { status: string; verified: boolean }): Effectiveness {
  if (c.status === 'Implantado' && c.verified) return 'Alta';
  if (c.status === 'Implantado') return 'Media';
  if (c.status === 'Parcial') return 'Baja';
  return 'Nula';
}

export interface CalcInput {
  p: number | null; i: number | null; temporal: boolean;
  controls: { type: ControlType; effectiveness: Effectiveness | string }[];
  planned?: { type: ControlType }[];
}

export interface CalcResult {
  impactEff: number | null;
  inh: { p: number; i: number; score: number; level: Level } | null;
  res: { p: number; i: number; score: number; level: Level } | null;
  target: { p: number; i: number; score: number; level: Level } | null;
}

export function calculate({ p, i, temporal, controls, planned = [] }: CalcInput): CalcResult {
  if (p == null || i == null) return { impactEff: null, inh: null, res: null, target: null };
  const ie = Math.min(5, i + (temporal ? 1 : 0));
  const prev = Math.max(0, ...controls.filter(c => c.type === 'Preventivo').map(c => reduction(c.effectiveness)));
  const det = Math.max(0, ...controls.filter(c => c.type !== 'Preventivo').map(c => reduction(c.effectiveness)));
  const tprev = Math.max(prev, ...planned.filter(c => c.type === 'Preventivo').map(() => 2));
  const tdet = Math.max(det, ...planned.filter(c => c.type !== 'Preventivo').map(() => 2));
  const mk = (pp: number, ii: number) => ({ p: pp, i: ii, score: pp * ii, level: levelOf(pp * ii)! });
  return {
    impactEff: ie,
    inh: mk(p, ie),
    res: mk(Math.max(1, p - prev), Math.max(1, ie - det)),
    target: mk(Math.max(1, p - tprev), Math.max(1, ie - tdet)),
  };
}

export function reviewMonths(level: Level | null) {
  return level === 'Crítico' || level === 'Alto' ? 3 : level === 'Medio' ? 6 : 12;
}

export function addMonths(iso: string, months: number) {
  const d = new Date(iso + 'T00:00:00');
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export const DEADLINE_DAYS: Record<Level, number | null> = { 'Crítico': 30, 'Alto': 90, 'Medio': 180, 'Bajo': null };

// Reglas de aceptación del apetito de riesgo (mismas que public.accept_risk)
export function acceptanceCheck(
  r: { res_level: Level | null; compliance_gap: boolean; sensitive_data: boolean; temporal_factor: boolean; risk_owner: string | null },
  me: { id: string; role: string },
  until?: string | null,
): string | null {
  if (!r.res_level) return 'El riesgo no está evaluado';
  if (r.compliance_gap) return 'Un incumplimiento legal o del ENS no se acepta: trátalo o usa una medida compensatoria (art. 28.3 RD 311/2022)';
  if (r.sensitive_data && r.res_level !== 'Bajo') return 'Tolerancia nula: los riesgos sobre datos de NEE o salud solo se aceptan con residual Bajo';
  if (r.temporal_factor && (r.res_level === 'Alto' || r.res_level === 'Crítico')) return 'Disponibilidad en evaluaciones: solo se acepta hasta nivel Medio';
  if (r.res_level === 'Crítico') return 'Un riesgo Crítico no se puede aceptar';
  if (r.res_level === 'Alto') {
    if (!['direccion', 'admin'].includes(me.role)) return 'Un riesgo Alto solo lo puede aceptar la Dirección';
    const max = addMonths(new Date().toISOString().slice(0, 10), 6);
    if (!until || until > max) return 'La aceptación de un riesgo Alto es temporal: máximo 6 meses';
  }
  if (r.res_level === 'Medio' && !['gestor', 'admin'].includes(me.role)) return 'Un riesgo Medio lo acepta el CISO (gestor de riesgos)';
  if (r.res_level === 'Bajo' && !(['gestor', 'admin'].includes(me.role) || r.risk_owner === me.id)) return 'Un riesgo Bajo lo acepta su responsable';
  return null;
}

export function deriveStatus(r: { accepted_by: string | null; inh_likelihood: number | null }, treatments: { status: string; validation: string }[]) {
  if (r.accepted_by) return 'Aceptado';
  if (r.inh_likelihood == null) return 'Identificado';
  if (treatments.length === 0) return 'Evaluado';
  if (treatments.every(t => t.validation === 'Validado')) return 'Cerrado';
  if (treatments.some(t => t.status === 'Pendiente de validación' && t.validation !== 'Validado')) return 'Pendiente de validación';
  return 'En tratamiento';
}

// Cumplimiento: Implantado = 1, Parcial = 0,5, No implantado = 0 (mejor control que cubre el requisito)
export function controlScore(status: string) { return status === 'Implantado' ? 1 : status === 'Parcial' ? 0.5 : 0; }
