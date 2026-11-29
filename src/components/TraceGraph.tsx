import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Catalog, Risk } from '../lib/types';
import { fwColor } from './charts';
import { LEVEL_HEX } from './ui';

// Grafo de trazabilidad en cuatro columnas:
// Requisito → Control unificado → Riesgo → Tratamiento
interface Node { id: string; col: number; label: string; sub?: string; color: string; href?: string }
interface Link { a: string; b: string; dashed?: boolean }

export function TraceGraph({ catalog, risks, framework, domain }: { catalog: Catalog; risks: Risk[]; framework: string; domain: string }) {
  const nav = useNavigate();
  const [focus, setFocus] = useState<string | null>(null);

  const { nodes, links } = useMemo(() => {
    const reqs = catalog.requirements.filter(r => (framework === 'all' || r.framework_id === framework) && (domain === 'all' || r.domain_id === domain));
    const reqIds = new Set(reqs.map(r => r.id));
    const ctls = catalog.controls.filter(c => c.reqs.some(r => reqIds.has(r)));
    const ctlIds = new Set(ctls.map(c => c.id));
    const rk = risks.filter(r => r.risk_controls.some(rc => ctlIds.has(rc.control_id)) || r.treatments.some(t => t.control_id && ctlIds.has(t.control_id)));
    const tr = rk.flatMap(r => r.treatments.filter(t => t.control_id && ctlIds.has(t.control_id)));
    const N: Node[] = [
      ...reqs.map(r => ({ id: r.id, col: 0, label: `${r.framework_id} ${r.ref}`, sub: r.title, color: fwColor(r.framework_id) })),
      ...ctls.map(c => ({ id: c.id, col: 1, label: c.id, sub: c.name, color: c.status === 'Implantado' ? LEVEL_HEX.Bajo : c.status === 'Parcial' ? LEVEL_HEX.Medio : LEVEL_HEX['Crítico'], href: '/controles' })),
      ...rk.map(r => ({ id: r.risk_id, col: 2, label: r.risk_id, sub: r.name, color: r.res_level ? LEVEL_HEX[r.res_level] : '#d0d6e0', href: `/riesgos/${r.risk_id}` })),
      ...tr.map(t => ({ id: t.id, col: 3, label: t.control_id ?? '—', sub: t.action, color: t.validation === 'Validado' ? '#2f9e62' : t.status === 'Pendiente de validación' ? '#3156d3' : '#b4bccb', href: `/riesgos/${t.risk_id}` })),
    ];
    const L: Link[] = [
      ...ctls.flatMap(c => c.reqs.filter(r => reqIds.has(r)).map(r => ({ a: r, b: c.id }))),
      ...rk.flatMap(r => r.risk_controls.filter(rc => ctlIds.has(rc.control_id)).map(rc => ({ a: rc.control_id, b: r.risk_id }))),
      ...rk.flatMap(r => r.treatments.filter(t => t.control_id && ctlIds.has(t.control_id)).flatMap(t => [{ a: t.control_id!, b: r.risk_id, dashed: true }, { a: r.risk_id, b: t.id }])),
    ];
    return { nodes: N, links: L };
  }, [catalog, risks, framework, domain]);

  // Camino conectado al nodo enfocado (aguas arriba y abajo)
  const lit = useMemo(() => {
    if (!focus) return null;
    const s = new Set([focus]);
    const col = (id: string) => nodes.find(n => n.id === id)?.col ?? 0;
    const fcol = col(focus);
    let grew = true;
    while (grew) {
      grew = false;
      for (const l of links) {
        const ca = col(l.a), cb = col(l.b);
        if (s.has(l.a) && !s.has(l.b) && cb >= fcol && cb > ca) { s.add(l.b); grew = true; }
        if (s.has(l.b) && !s.has(l.a) && ca <= fcol && ca < cb) { s.add(l.a); grew = true; }
      }
    }
    return s;
  }, [focus, nodes, links]);

  const colW = [250, 250, 270, 270], gap = 70, rowH = 32, top = 34;
  const colX = colW.map((_, k) => colW.slice(0, k).reduce((a, b) => a + b + gap, 0));
  const byCol = [0, 1, 2, 3].map(c => nodes.filter(n => n.col === c));
  const maxRows = Math.max(...byCol.map(c => c.length), 1);
  const H = top + maxRows * rowH + 10;
  const posY = new Map<string, number>();
  byCol.forEach(col => {
    const offset = ((maxRows - col.length) * rowH) / 2;
    col.forEach((n, k) => posY.set(n.id, top + offset + k * rowH + rowH / 2));
  });
  const W = colX[3] + colW[3];
  const heads = ['Requisitos normativos', 'Controles unificados', 'Riesgos', 'Tratamientos'];
  const trunc = (s: string | undefined, n: number) => (!s ? '' : s.length > n ? s.slice(0, n - 1) + '…' : s);

  return (
    <div style={{ overflow: 'auto' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block", minWidth: 980 }}>
        {heads.map((h, k) => <text key={h} x={colX[k]} y={16} fontSize="12" fontWeight="600" style={{ fill: '#8790a2', textTransform: 'uppercase', letterSpacing: '.06em' }}>{h}</text>)}
        {links.map((l, k) => {
          const na = nodes.find(n => n.id === l.a)!, nb = nodes.find(n => n.id === l.b)!;
          if (!na || !nb) return null;
          const x1 = colX[na.col] + colW[na.col], x2 = colX[nb.col], y1 = posY.get(l.a)!, y2 = posY.get(l.b)!;
          const on = lit ? lit.has(l.a) && lit.has(l.b) : true;
          return <path key={k} d={`M${x1},${y1} C${x1 + gap / 2},${y1} ${x2 - gap / 2},${y2} ${x2},${y2}`} fill="none"
            stroke={on && lit ? '#3156d3' : '#aab3c2'} strokeWidth={on && lit ? 1.8 : 1} strokeOpacity={on ? 0.9 : 0.12} strokeDasharray={l.dashed ? '4 3' : ''} />;
        })}
        {nodes.map(n => {
          const y = posY.get(n.id)!, x = colX[n.col], on = !lit || lit.has(n.id);
          return (
            <g key={n.id} opacity={on ? 1 : 0.22} style={{ cursor: 'pointer' }}
              onMouseEnter={() => setFocus(n.id)} onMouseLeave={() => setFocus(null)}
              onClick={() => n.href && nav(n.href)}>
              <rect x={x} y={y - 12} width={colW[n.col]} height={24} rx={6} fill="#ffffff" stroke={n.id === focus ? '#3156d3' : '#e3e7ee'} />
              <rect x={x} y={y - 12} width={4} height={24} rx={2} fill={n.color} />
              <text x={x + 12} y={y + 4} fontSize="11" fontWeight="600" style={{ fill: '#121826' }}>{n.label}</text>
              <text x={x + 12 + (n.col === 0 ? 92 : 56)} y={y + 4} fontSize="11" fill="#545a66">{trunc(n.sub, n.col === 0 ? 24 : 30)}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
