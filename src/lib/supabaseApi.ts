import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Api, Catalog, Control, Profile, Risk } from './types';

// Cliente contra Supabase. Los permisos los aplica la base de datos (RLS):
// esta capa no filtra nada por su cuenta.
export function makeSupabaseApi(url: string, anonKey: string): Api {
  const sb: SupabaseClient = createClient(url, anonKey);

  const must = <T,>(res: { data: T | null; error: { message: string } | null }): T => {
    if (res.error) throw new Error(res.error.message);
    return res.data as T;
  };

  async function profileOf(id: string): Promise<Profile | null> {
    const { data } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
    return (data as Profile) ?? null;
  }

  return {
    mode: 'supabase',
    async currentUser() {
      const { data } = await sb.auth.getSession();
      const uid = data.session?.user.id;
      return uid ? profileOf(uid) : null;
    },
    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email o contraseña incorrectos' : error.message);
      const p = await profileOf(data.user.id);
      if (!p) throw new Error('El usuario no tiene perfil en la aplicación');
      return p;
    },
    async signOut() { await sb.auth.signOut(); },

    async loadCatalog(): Promise<Catalog> {
      const [fw, dom, req, ctl, cr, cw, pr, at, as, th, pf] = await Promise.all([
        sb.from('frameworks').select('*'),
        sb.from('domains').select('*').order('id'),
        sb.from('requirements').select('*'),
        sb.from('controls').select('*').order('id'),
        sb.from('control_requirements').select('*'),
        sb.from('crosswalk').select('*').order('id'),
        sb.from('processes').select('*').order('id'),
        sb.from('asset_types').select('*'),
        sb.from('assets').select('*'),
        sb.from('threats').select('*').order('code'),
        sb.from('profiles').select('*').order('full_name'),
      ]);
      const links = must(cr) as { control_id: string; requirement_id: string }[];
      const controls = (must(ctl) as Omit<Control, 'reqs'>[]).map(c => ({ ...c, reqs: links.filter(l => l.control_id === c.id).map(l => l.requirement_id) }));
      return {
        frameworks: (must(fw) as { id: string }[]).sort((a, b) => ['ISO', 'ENS', 'RGPD'].indexOf(a.id) - ['ISO', 'ENS', 'RGPD'].indexOf(b.id)), domains: must(dom), requirements: must(req), controls, crosswalk: must(cw), processes: must(pr),
        assetTypes: must(at), assets: must(as), threats: must(th), profiles: must(pf),
      } as Catalog;
    },
    async listRisks() {
      const rows = must(await sb.from('risks').select('*, risk_controls(*), treatments(*)').order('risk_id')) as Risk[];
      return rows.map(r => ({ ...r, treatments: [...(r.treatments ?? [])].sort((a, b) => (a.deadline ?? '').localeCompare(b.deadline ?? '')) }));
    },
    async listHistory() { return must(await sb.from('risk_history').select('*').order('at')); },
    async listAudit(limit = 300) { return must(await sb.from('audit_log').select('*').order('at', { ascending: false }).limit(limit)); },

    async createRisk(r, controls) {
      must(await sb.from('risks').insert(r).select('risk_id'));
      if (controls.length) must(await sb.from('risk_controls').insert(controls.map(c => ({ ...c, risk_id: r.risk_id }))));
      return r.risk_id!;
    },
    async updateRisk(id, patch) {
      const res = await sb.from('risks').update(patch).eq('risk_id', id).select('risk_id');
      const rows = must(res) as unknown[];
      if (!rows.length) throw new Error('No tienes permiso para modificar este riesgo');
    },
    async deleteRisk(id) { must(await sb.from('risks').delete().eq('risk_id', id)); },
    async setRiskControls(id, rows) {
      must(await sb.from('risk_controls').delete().eq('risk_id', id));
      if (rows.length) must(await sb.from('risk_controls').insert(rows.map(r => ({ ...r, risk_id: id }))));
    },
    async addTreatment(t) { must(await sb.from('treatments').insert(t)); },
    async updateTreatment(id, patch) {
      const rows = must(await sb.from('treatments').update(patch).eq('id', id).select('id')) as unknown[];
      if (!rows.length) throw new Error('No tienes permiso para modificar este tratamiento');
    },
    async deleteTreatment(id) { must(await sb.from('treatments').delete().eq('id', id)); },
    async acceptRisk(id, note, until) { must(await sb.rpc('accept_risk', { p_risk: id, p_note: note, p_until: until })); },
    async revokeAcceptance(id) { must(await sb.rpc('revoke_acceptance', { p_risk: id })); },
    async updateControl(id, patch) {
      const { reqs: _r, ...rest } = patch as Control;
      const rows = must(await sb.from('controls').update(rest).eq('id', id).select('id')) as unknown[];
      if (!rows.length) throw new Error('No tienes permiso para modificar el catálogo');
    },
  };
}
