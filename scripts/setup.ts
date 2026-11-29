// Crea (o actualiza) los 8 usuarios de prueba en Supabase Auth.
// El rol va en app_metadata: solo el service role puede escribirlo,
// así nadie puede darse de alta como "admin" desde el navegador.
// Después hay que ejecutar supabase/seed.sql en el SQL Editor.
import { createClient } from '@supabase/supabase-js';
import { DEMO_PASSWORD, users } from '../src/data/seed';
import { loadEnv } from './env';

const { need } = loadEnv();
const sb = createClient(need('VITE_SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

const { data: existing, error } = await sb.auth.admin.listUsers({ perPage: 200 });
if (error) throw new Error('No puedo conectar con Supabase: ' + error.message);

for (const u of users) {
  const meta = { user_metadata: { full_name: u.full_name, job_title: u.job_title }, app_metadata: { role: u.role } };
  const found = existing.users.find(x => x.email === u.email);
  if (found) {
    const { error: e } = await sb.auth.admin.updateUserById(found.id, { ...meta, password: DEMO_PASSWORD });
    if (e) throw e;
    // por si el perfil ya existía con otro rol
    await sb.from('profiles').update({ full_name: u.full_name, job_title: u.job_title, role: u.role }).eq('id', found.id);
    console.log(`= ${u.email.padEnd(34)} ${u.role} (actualizado)`);
  } else {
    const { data: created, error: e } = await sb.auth.admin.createUser({ email: u.email, password: DEMO_PASSWORD, email_confirm: true, ...meta });
    if (e) throw e;
    // Supabase guarda app_metadata después de crear la fila, así que el trigger
    // puede no ver el rol: lo fijamos aquí explícitamente.
    const { error: pe } = await sb.from('profiles').update({ full_name: u.full_name, job_title: u.job_title, role: u.role }).eq('id', created.user.id);
    if (pe) throw pe;
    console.log(`+ ${u.email.padEnd(34)} ${u.role}`);
  }
}
const { count } = await sb.from('profiles').select('*', { count: 'exact', head: true });
const { data: check } = await sb.from('profiles').select('email, role').order('email');
for (const c of check ?? []) { const want = users.find(u => u.email === c.email)?.role; if (want && want !== c.role) throw new Error(`El perfil ${c.email} tiene rol ${c.role} y debería ser ${want}`); }
console.log(`\nListo: ${count} perfiles en public.profiles. Contraseña de todos: ${DEMO_PASSWORD}`);
console.log('Siguiente paso: abre supabase/seed.sql, pégalo en el SQL Editor de Supabase y pulsa Run.');
