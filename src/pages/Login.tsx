import { useState } from 'react';
import { users, DEMO_PASSWORD } from '../data/seed';
import { ROLE_LABEL, useStore } from '../lib/store';

const SHOW_DEMO = (import.meta.env.VITE_SHOW_DEMO_USERS ?? 'true') !== 'false';

export default function Login() {
  const { api, setUser } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = async (e?: React.FormEvent, em = email, pw = password) => {
    e?.preventDefault(); setBusy(true); setErr(null);
    try { setUser(await api.signIn(em, pw)); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="login">
      <div className="left">
        <div>
          <div className="brand" style={{ border: 0, padding: 0 }}>
            <div className="mark">A</div>
            <div><div className="logo">Aulanexa GRC</div><div className="sub">Plataforma educativa para centros públicos · caso ficticio</div></div>
          </div>
        </div>
        <div>
          <h1>De cumplir la norma a <em>gestionar el riesgo</em></h1>
          <p style={{ maxWidth: 480, color: '#c3cbe0', marginTop: 16 }}>
            ISO/IEC 27001, ENS categoría ALTA y RGPD en un único catálogo de controles,
            conectado con el registro de riesgos de la plataforma que usan 450 centros.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['Requisito', 'Control', 'Riesgo', 'Tratamiento'].map((w, k) => (
            <span key={w} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#c9d3e6', fontSize: 13 }}>
              <span style={{ border: '1px solid #33466d', borderRadius: 20, padding: '3px 12px' }}>{w}</span>{k < 3 && <span style={{ color: '#6f7f9e' }}>→</span>}
            </span>
          ))}
        </div>
      </div>
      <div className="right">
        <h2 style={{ fontSize: 24 }}>Iniciar sesión</h2>
        <p className="muted small">{api.mode === 'local' ? 'Modo demostración local: elige un usuario (no hace falta contraseña).' : 'Accede con tu usuario de la organización.'}</p>
        <form onSubmit={go} style={{ display: 'grid', gap: 12, marginTop: 10 }}>
          <label className="field"><span>Email</span><input value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" /></label>
          {api.mode === 'supabase' && <label className="field"><span>Contraseña</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" /></label>}
          {err && <div className="note-box red">{err}</div>}
          <button className="primary" disabled={busy} style={{ justifySelf: 'start' }}>Entrar</button>
        </form>
        {SHOW_DEMO && (
          <>
            <hr />
            <div className="small muted">Usuarios de prueba (un perfil por rol){api.mode === 'supabase' && <> · contraseña <span className="mono">{DEMO_PASSWORD}</span></>}</div>
            <div className="users">
              {users.map(u => (
                <button key={u.email} type="button" disabled={busy} onClick={() => { setEmail(u.email); setPassword(DEMO_PASSWORD); go(undefined, u.email, DEMO_PASSWORD); }}>
                  <span><b style={{ fontWeight: 600 }}>{u.full_name}</b> <span className="faint small">· {u.job_title}</span></span>
                  <span className="tag">{ROLE_LABEL[u.role]}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
