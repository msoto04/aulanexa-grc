// Prueba de privilegios contra el Supabase real, usando SOLO la clave pública (anon),
// igual que el navegador. Sirve como evidencia para la memoria.
import { createClient } from '@supabase/supabase-js';
import { DEMO_PASSWORD, users } from '../src/data/seed';
import { loadEnv } from './env';

const { need } = loadEnv();
const URL = need('VITE_SUPABASE_URL'), ANON = need('VITE_SUPABASE_ANON_KEY');
const client = () => createClient(URL, ANON, { auth: { persistSession: false } });
const line = (s = '') => console.log(s);
let fails = 0;
const expect = (ok: boolean, msg: string) => { if (!ok) fails++; line(`   ${ok ? 'OK ' : 'MAL'} ${msg}`); };

line('== Sin iniciar sesión (anon)');
{
  const { data, error } = await client().from('risks').select('risk_id');
  expect(!!error || (data ?? []).length === 0, `no ve riesgos (${error ? 'denegado' : data?.length + ' filas'})`);
}

for (const u of users) {
  const sb = client();
  const { error } = await sb.auth.signInWithPassword({ email: u.email, password: DEMO_PASSWORD });
  if (error) { line(`== ${u.email}: no puede iniciar sesión (${error.message})`); fails++; continue; }
  const { data: risks } = await sb.from('risks').select('risk_id, risk_owner').order('risk_id');
  const { data: me } = await sb.from('profiles').select('id, role').eq('email', u.email).single();
  line(`\n== ${u.full_name} (${me?.role}) · ve ${risks?.length ?? 0} riesgos: ${(risks ?? []).map(r => r.risk_id).join(', ')}`);

  // 1. Intentar subirse el rol a admin
  const { data: esc } = await sb.from('profiles').update({ role: 'admin' }).eq('id', me!.id).select();
  if (u.role !== 'admin') expect(!esc || esc.length === 0, 'no puede cambiarse el rol a admin');

  // 2. Intentar crear un riesgo (ID distinto por usuario para que no choquen)
  const testId = `R-T${users.indexOf(u) + 1}`;
  const { error: insErr } = await sb.from('risks').insert({ risk_id: testId, name: 'prueba de privilegios', asset_id: 'INF-01', threat_code: '[A.6]', inh_likelihood: 1, inh_impact: 1 });
  const canCreate = ['admin', 'gestor'].includes(u.role);
  if (canCreate) expect(!insErr, `puede crear riesgos${insErr ? ' (error: ' + insErr.message + ')' : ''}`);
  else expect(!!insErr && /row-level security/i.test(insErr.message), `no puede crear riesgos (bloqueado por RLS${insErr && !/row-level/i.test(insErr.message) ? ', pero el error fue: ' + insErr.message : ''})`);

  // 2b. Segregación de funciones: intentar validar un tratamiento propio
  const { data: mine } = await sb.from('treatments').select('id, risk_id, control_id').eq('owner_id', me!.id).eq('status', 'Pendiente de validación').limit(1);
  if (mine && mine.length) {
    const t = mine[0];
    const { error: valErr } = await sb.from('treatments').update({ validation: 'Validado' }).eq('id', t.id);
    expect(!!valErr, `no puede validar su propio tratamiento (${t.risk_id} · ${t.control_id})${valErr ? ': «' + valErr.message + '»' : ''}`);
  }

  // 3. Intentar modificar un riesgo que no es suyo
  if (u.role === 'responsable' || u.role === 'validador' || u.role === 'direccion') {
    const target = 'R-10';
    const { data: upd } = await sb.from('risks').update({ vulnerability: 'cambio no autorizado' }).eq('risk_id', target).neq('risk_owner', me!.id).select();
    expect(!upd || upd.length === 0, `no puede modificar ${target} si no es responsable`);
  }

  // 4. Auditoría
  const { data: aud } = await sb.from('audit_log').select('id').limit(1);
  const seesAudit = ['admin', 'gestor', 'direccion'].includes(u.role);
  line(`   ··· auditoría: ${seesAudit ? 'acceso permitido' : (aud ?? []).length === 0 ? 'oculta' : 'VISIBLE (revisar)'}`);
  if (!seesAudit && (aud ?? []).length > 0) fails++;
}
// Limpieza: solo admin puede borrar riesgos
{ const sb = client(); await sb.auth.signInWithPassword({ email: 'admin@aulanexa.test', password: DEMO_PASSWORD });
  const { data } = await sb.from('risks').delete().or('risk_id.like.R-T%,risk_id.eq.R-99').select(); line(`\n(limpieza: admin borra los riesgos de prueba → ${data?.length ?? 0} filas)`); }
line(`\n${fails === 0 ? 'Todas las comprobaciones correctas.' : fails + ' comprobaciones fallidas.'}`);
process.exit(fails ? 1 : 0);
