import { useMemo, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { daysTo, fmtDate, ROLE_LABEL, useStore } from './lib/store';
import type { Profile, Risk } from './lib/types';
import { Icon } from './components/icons';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Register from './pages/Register';
import RiskDetail from './pages/RiskDetail';
import RiskNew from './pages/RiskNew';
import Tasks from './pages/Tasks';
import Controls from './pages/Controls';
import Mapping from './pages/Mapping';
import Traceability from './pages/Traceability';
import Compliance from './pages/Compliance';
import Simulator from './pages/Simulator';
import Assets from './pages/Assets';
import Report from './pages/Report';
import Audit from './pages/Audit';

export type Can = ReturnType<typeof permissions>;
export function permissions(u: Profile) {
  const mgr = u.role === 'admin' || u.role === 'gestor';
  return {
    manage: mgr,
    createRisk: mgr,
    editCatalog: mgr,
    simulate: mgr || u.role === 'direccion',
    audit: mgr || u.role === 'direccion',
    report: mgr || u.role === 'direccion',
    validate: u.role === 'validador' || u.role === 'admin',
    editRisk: (r: Risk) => mgr || r.risk_owner === u.id,
  };
}

// Avisos para el usuario actual (vencimientos, validaciones, revisiones)
export function useNotices() {
  const { user, risks } = useStore();
  return useMemo(() => {
    if (!user) return [];
    const mgr = user.role === 'admin' || user.role === 'gestor';
    const out: { kind: 'red' | 'pen' | 'yellow'; text: string; href: string; when: string | null }[] = [];
    for (const r of risks) for (const t of r.treatments) {
      if (t.validation === 'Validado') continue;
      const mine = t.owner_id === user.id;
      const d = daysTo(t.deadline);
      if ((mine || mgr) && d != null && d < 0 && t.status !== 'Pendiente de validación')
        out.push({ kind: 'red', text: `Vencido: ${t.action} (${r.risk_id})`, href: `/riesgos/${r.risk_id}`, when: t.deadline });
      else if (mine && d != null && d <= 14 && t.status !== 'Pendiente de validación')
        out.push({ kind: 'yellow', text: `Vence en ${d} días: ${t.action} (${r.risk_id})`, href: `/riesgos/${r.risk_id}`, when: t.deadline });
      if (t.status === 'Pendiente de validación' && (user.role === 'validador' || user.role === 'admin') && t.owner_id !== user.id)
        out.push({ kind: 'pen', text: `Pendiente de validar: ${t.action} (${r.risk_id})`, href: `/riesgos/${r.risk_id}`, when: t.updated_at?.slice(0, 10) ?? null });
      if (t.validation === 'Rechazado' && mine)
        out.push({ kind: 'red', text: `Rechazado: ${t.action} (${r.risk_id})`, href: `/riesgos/${r.risk_id}`, when: t.validated_at?.slice(0, 10) ?? null });
    }
    for (const r of risks) {
      const d = daysTo(r.next_review);
      if ((mgr || r.risk_owner === user.id) && d != null && d <= 21 && r.status !== 'Cerrado')
        out.push({ kind: d < 0 ? 'red' : 'yellow', text: `Revisión ${d < 0 ? 'atrasada' : 'próxima'}: ${r.risk_id} ${r.name}`, href: `/riesgos/${r.risk_id}`, when: r.next_review });
    }
    return out;
  }, [user, risks]);
}

function Bell() {
  const notices = useNotices();
  const [open, setOpen] = useState(false);
  return (
    <div className="bell" style={{ position: 'relative' }}>
      <button onClick={() => setOpen(o => !o)} aria-label="Avisos"><Icon name="campana" size={17} />Avisos{notices.length > 0 && <span className="dot">{notices.length}</span>}</button>
      {open && (
        <div className="dropdown" onMouseLeave={() => setOpen(false)}>
          {notices.length === 0 && <div className="faint" style={{ padding: '10px' }}>No tienes nada pendiente.</div>}
          {notices.map((n, k) => (
            <Link key={k} to={n.href} onClick={() => setOpen(false)}>
              <span className={`tag dot ${n.kind === 'red' ? 'red' : n.kind === 'pen' ? 'pen' : 'amber'}`} style={{ flex: 'none' }}>{fmtDate(n.when)}</span><span>{n.text}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const TITLES: Record<string, string> = {
  '/': 'Panel', '/riesgos': 'Registro de riesgos', '/tareas': 'Mis tareas', '/controles': 'Catálogo de controles', '/mapeo': 'Mapeo entre marcos',
  '/trazabilidad': 'Trazabilidad', '/cumplimiento': 'Cumplimiento por marco', '/simulador': 'Simulador', '/activos': 'Activos y procesos',
  '/informe': 'Informe', '/auditoria': 'Histórico de cambios',
};

function Shell() {
  const { user, api, setUser, loading, error, toast } = useStore();
  const loc = useLocation();
  const notices = useNotices();
  if (!user) return <Login />;
  const can = permissions(user);
  const title = TITLES['/' + loc.pathname.split('/')[1]] ?? 'Aulanexa GRC';
  const pending = notices.filter(n => n.kind !== 'yellow').length;

  return (
    <div className="app">
      <aside className="cover">
        <div className="brand">
          <div className="mark">A</div>
          <div><div className="logo">Aulanexa GRC</div><div className="sub">Cumplimiento y riesgos</div></div>
        </div>
        <nav className="nav">
          <div className="group">Día a día</div>
          <NavLink to="/" end><Icon name="panel" />Panel</NavLink>
          <NavLink to="/riesgos"><Icon name="registro" />Registro de riesgos</NavLink>
          <NavLink to="/tareas"><Icon name="tareas" />Mis tareas{pending > 0 && <span className="count">{pending}</span>}</NavLink>
          <div className="group">Normativa</div>
          <NavLink to="/cumplimiento"><Icon name="cumplimiento" />Cumplimiento</NavLink>
          <NavLink to="/controles"><Icon name="controles" />Catálogo de controles</NavLink>
          <NavLink to="/mapeo"><Icon name="mapeo" />Mapeo entre marcos</NavLink>
          <NavLink to="/trazabilidad"><Icon name="traza" />Trazabilidad</NavLink>
          <div className="group">Análisis</div>
          <NavLink to="/activos"><Icon name="activos" />Activos y procesos</NavLink>
          {can.simulate && <NavLink to="/simulador"><Icon name="simulador" />Simulador</NavLink>}
          {can.report && <NavLink to="/informe"><Icon name="informe" />Informe</NavLink>}
          {can.audit && <NavLink to="/auditoria"><Icon name="auditoria" />Histórico de cambios</NavLink>}
        </nav>
        <div className="whoami">
          <div className="avatar">{user.full_name.split(' ').map(w => w[0]).slice(0, 2).join('')}</div>
          <div className="name">{user.full_name}</div>
          <div className="role">{ROLE_LABEL[user.role]}</div>
          <button onClick={async () => { await api.signOut(); setUser(null); }}>Cerrar sesión</button>
        </div>
      </aside>
      <main className="sheet">
        <div className="topbar">
          <div className="crumbs">Aulanexa S.L. / <b>{title}</b></div>
          <div className="spacer" />
          {api.mode === 'local' && <span className="mode-banner" title="Sin servidor: los datos se guardan en este navegador">Modo demostración local</span>}
          <Bell />
        </div>
        {error && <div className="page"><div className="note-box red">Error al cargar datos: {error}</div></div>}
        {loading ? <div className="page"><p className="muted">Cargando datos…</p></div> : (
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/riesgos" element={<Register />} />
            <Route path="/riesgos/nuevo" element={can.createRisk ? <RiskNew /> : <Navigate to="/riesgos" />} />
            <Route path="/riesgos/:id" element={<RiskDetail />} />
            <Route path="/tareas" element={<Tasks />} />
            <Route path="/controles" element={<Controls />} />
            <Route path="/mapeo" element={<Mapping />} />
            <Route path="/trazabilidad" element={<Traceability />} />
            <Route path="/cumplimiento" element={<Compliance />} />
            <Route path="/simulador" element={can.simulate ? <Simulator /> : <Navigate to="/" />} />
            <Route path="/activos" element={<Assets />} />
            <Route path="/informe" element={can.report ? <Report /> : <Navigate to="/" />} />
            <Route path="/auditoria" element={can.audit ? <Audit /> : <Navigate to="/" />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        )}
      </main>
      {toast && <div className={`toast ${toast.kind === 'err' ? 'err' : ''}`}>{toast.text}</div>}
    </div>
  );
}

export default function App() {
  return <BrowserRouter><Shell /></BrowserRouter>;
}
