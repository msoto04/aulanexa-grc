import type { Level, Effectiveness, ControlType } from './risk';

export type Role = 'admin' | 'gestor' | 'responsable' | 'validador' | 'direccion';

export interface Profile { id: string; email: string; full_name: string; job_title: string | null; role: Role }

export interface Framework { id: string; name: string; version: string; role: string | null }
export interface Domain { id: string; name: string }
export interface Requirement { id: string; framework_id: string; ref: string; title: string; summary: string | null; domain_id: string | null; applicable: boolean; applicability: string | null }
export interface Control {
  id: string; name: string; domain_id: string | null; description: string | null; control_type: ControlType;
  owner_name: string | null; status: 'Implantado' | 'Parcial' | 'No implantado'; verified: boolean;
  level_framework: string | null; gap_note: string | null; reqs: string[];
}
export interface Crosswalk { id: string; domain_id: string | null; req_a: string; req_b: string | null; grade: 'Total' | 'Parcial' | 'Inexistente'; stricter: string | null; justification: string; ccn825: string | null; control_id: string | null }
export interface Process { id: string; name: string; description: string | null; owner_name: string | null; criticality: string | null; rto_hours: number | null }
export interface AssetType { code: string; name: string }
export interface Asset {
  id: string; asset_type: string; magerit_code: string; name: string; description: string | null; processes: string[]; supports: string | null;
  owner_name: string | null; essential: boolean; sensitive: boolean;
  val_c: number | null; val_i: number | null; val_d: number | null; val_a: number | null; val_t: number | null;
}
export interface Threat { code: string; name: string; origin: string }

export interface RiskControl { risk_id: string; control_id: string; effectiveness: Effectiveness; justification: string | null }
export type TreatmentStatus = 'Planificado' | 'En curso' | 'Pendiente de validación' | 'Completado';
export interface Treatment {
  id: string; risk_id: string; control_id: string | null; action: string; owner_id: string | null; deadline: string | null;
  status: TreatmentStatus; evidence: string | null; validation: 'Pendiente' | 'Validado' | 'Rechazado';
  validation_note: string | null; validated_by: string | null; validated_at: string | null; created_at?: string; updated_at?: string;
}
export type Strategy = 'Mitigar' | 'Evitar' | 'Transferir/Compartir' | 'Aceptar';
export interface Risk {
  risk_id: string; asset_id: string; asset_type: string | null; threat_code: string | null; vulnerability: string | null;
  name: string; description: string | null; risk_owner: string | null; identified_at: string;
  inh_likelihood: number | null; inh_impact: number | null; temporal_factor: boolean; inh_justification: string | null;
  inh_impact_eff: number | null; inh_score: number | null; inh_level: Level | null;
  res_likelihood: number | null; res_impact: number | null; res_score: number | null; res_level: Level | null;
  target_likelihood: number | null; target_impact: number | null; target_score: number | null; target_level: Level | null;
  sensitive_data: boolean; compliance_gap: boolean; treatment_strategy: Strategy | null;
  accepted_by: string | null; accepted_at: string | null; acceptance_until: string | null; acceptance_note: string | null;
  status: string; last_review: string | null; next_review: string | null; review_note: string | null;
  created_at?: string; updated_at?: string;
  risk_controls: RiskControl[]; treatments: Treatment[];
}
export interface HistoryPoint { risk_id: string; at: string; inh_score: number | null; res_score: number | null; res_level: string | null; status: string | null }
export interface AuditEntry { id: number; at: string; actor: string | null; actor_name: string | null; entity: string; entity_id: string; action: string; changes: Record<string, unknown> | null }

export interface Catalog {
  frameworks: Framework[]; domains: Domain[]; requirements: Requirement[]; controls: Control[]; crosswalk: Crosswalk[];
  processes: Process[]; assetTypes: AssetType[]; assets: Asset[]; threats: Threat[]; profiles: Profile[];
}

export type RiskInput = Partial<Omit<Risk, 'risk_controls' | 'treatments'>>;

export interface Api {
  mode: 'supabase' | 'local';
  currentUser(): Promise<Profile | null>;
  signIn(email: string, password: string): Promise<Profile>;
  signOut(): Promise<void>;
  loadCatalog(): Promise<Catalog>;
  listRisks(): Promise<Risk[]>;
  listHistory(): Promise<HistoryPoint[]>;
  listAudit(limit?: number): Promise<AuditEntry[]>;
  createRisk(r: RiskInput, controls: { control_id: string; effectiveness: Effectiveness; justification?: string | null }[]): Promise<string>;
  updateRisk(id: string, patch: RiskInput): Promise<void>;
  deleteRisk(id: string): Promise<void>;
  setRiskControls(id: string, rows: { control_id: string; effectiveness: Effectiveness; justification?: string | null }[]): Promise<void>;
  addTreatment(t: Partial<Treatment> & { risk_id: string; action: string }): Promise<void>;
  updateTreatment(id: string, patch: Partial<Treatment>): Promise<void>;
  deleteTreatment(id: string): Promise<void>;
  acceptRisk(id: string, note: string, until: string | null): Promise<void>;
  revokeAcceptance(id: string): Promise<void>;
  updateControl(id: string, patch: Partial<Control>): Promise<void>;
  resetDemo?(): Promise<void>;
}
