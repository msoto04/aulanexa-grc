import { useMemo, useState } from 'react';
import { levelOf, LEVELS, type Level } from '../lib/risk';
import type { HistoryPoint, Risk } from '../lib/types';
import { LEVEL_HEX, LEVEL_SOFT, useTip } from './ui';

const FW_COLOR: Record<string, string> = { ISO: '#3156d3', ENS: '#c2410c', RGPD: '#1f7a4a' };
export const fwColor = (id: string) => FW_COLOR[id] ?? '#545a66';

// ---------------------------------------------------------------------
// Matriz de calor 5×5: nº de riesgos por celda (inherente / residual / objetivo)
// ---------------------------------------------------------------------
type MatrixMode = 'inherente' | 'residual' | 'objetivo';
export function RiskMatrix({ risks, initial = 'residual', size = 64, onPick, compact }: {
  risks: Risk[]; initial?: MatrixMode | 'migracion'; size?: number; onPick?: (ids: string[]) => void; compact?: boolean;
}) {
  const [mode, setMode] = useState<MatrixMode>(initial === 'migracion' ? 'residual' : initial);
  const tip = useTip();
  const cs = size, padL = 44, padT = 4, W = padL + cs * 5 + 4, H = padT + cs * 5 + 44;
  const cx = (p: number) => padL + (p - 1) * cs + cs / 2;
  const cy = (i: number) => padT + (5 - i) * cs + cs / 2;
  const pos = (r: Risk): [number, number] | null => {
    const p = mode === 'inherente' ? r.inh_likelihood : mode === 'residual' ? r.res_likelihood : r.target_likelihood;
    const i = mode === 'inherente' ? r.inh_impact_eff : mode === 'residual' ? r.res_impact : r.target_impact;
    return p && i ? [p, i] : null;
  };
  const C = useMemo(() => {
    const m = new Map<string, Risk[]>();
    for (const r of risks) { const q = pos(r); if (q) { const k = q.join('-'); m.set(k, [...(m.get(k) ?? []), r]); } }
    return m;
  }, [risks, mode]); // eslint-disable-line

  return (
    <div>
      {!compact && (
        <div className="matrix-modes" style={{ marginBottom: 12 }}>
          {([['inherente', 'Inherente'], ['residual', 'Residual'], ['objetivo', 'Objetivo']] as [MatrixMode, string][]).map(([k, l]) => (
            <button key={k} className={`chip ${mode === k ? 'on' : ''}`} onClick={() => setMode(k)}>{l}</button>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W * 1.25, display: 'block' }}>
        {[1, 2, 3, 4, 5].map(p => [1, 2, 3, 4, 5].map(i => {
          const lv = levelOf(p * i)!;
          const list = C.get(`${p}-${i}`) ?? [];
          return (
            <g key={`${p}-${i}`} onClick={() => list.length && onPick?.(list.map(r => r.risk_id))} style={{ cursor: list.length && onPick ? 'pointer' : 'default' }}
              onMouseMove={e => list.length && tip.show(e, <><b>Probabilidad {p} × Impacto {i} = {p * i} ({lv})</b>{'\n'}{list.map(r => `${r.risk_id} · ${r.name}`).join('\n')}</>)}
              onMouseLeave={tip.hide}>
              <rect x={padL + (p - 1) * cs + 1.5} y={padT + (5 - i) * cs + 1.5} width={cs - 3} height={cs - 3} rx={6} fill={LEVEL_SOFT[lv]} />
              <text x={padL + (p - 1) * cs + 8} y={padT + (5 - i) * cs + 16} fontSize="10" fill="#8790a2">{p * i}</text>
              {list.length > 0 && <>
                <circle cx={cx(p)} cy={cy(i) + 3} r={13 + Math.min(list.length, 5) * 1.5} fill={LEVEL_HEX[lv]} />
                <text x={cx(p)} y={cy(i) + 8} textAnchor="middle" fontSize="14" fontWeight="700" style={{ fill: '#fff' }}>{list.length}</text>
              </>}
            </g>
          );
        }))}
        {[1, 2, 3, 4, 5].map(p => <text key={p} x={cx(p)} y={padT + cs * 5 + 16} textAnchor="middle" fontSize="11.5">{p}</text>)}
        {[1, 2, 3, 4, 5].map(i => <text key={i} x={padL - 12} y={cy(i) + 4} textAnchor="middle" fontSize="11.5">{i}</text>)}
        <text x={padL + cs * 2.5} y={H - 6} textAnchor="middle" fontSize="11.5" fontWeight="600">Probabilidad</text>
        <text x={12} y={padT + cs * 2.5} textAnchor="middle" fontSize="11.5" fontWeight="600" transform={`rotate(-90 12 ${padT + cs * 2.5})`}>Impacto</text>
      </svg>
      {tip.node}
    </div>
  );
}

// ---------------------------------------------------------------------
// Exposición total a lo largo del curso escolar
// ---------------------------------------------------------------------
export function ExposureTimeline({ risks, history, height = 280 }: { risks: Risk[]; history: HistoryPoint[]; height?: number }) {
  const tip = useTip();
  const now = new Date();
  const yearStart = new Date(now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1, 8, 1);
  const yearEnd = new Date(yearStart.getFullYear() + 1, 5, 30);
  const visible = new Set(risks.map(r => r.risk_id));
  const byRisk = new Map<string, HistoryPoint[]>();
  for (const h of history) if (visible.has(h.risk_id)) byRisk.set(h.risk_id, [...(byRisk.get(h.risk_id) ?? []), h]);
  for (const v of byRisk.values()) v.sort((a, b) => a.at.localeCompare(b.at));

  const days: { d: Date; res: number; inh: number }[] = [];
  for (let d = new Date(yearStart); d <= now; d.setDate(d.getDate() + 3)) {
    let res = 0, inh = 0;
    for (const v of byRisk.values()) {
      let last: HistoryPoint | undefined;
      for (const h of v) { if (new Date(h.at) <= d) last = h; else break; }
      if (last) { res += last.res_score ?? 0; inh += last.inh_score ?? 0; }
    }
    days.push({ d: new Date(d), res, inh });
  }
  const curRes = risks.reduce((s, r) => s + (r.res_score ?? 0), 0);
  const curInh = risks.reduce((s, r) => s + (r.inh_score ?? 0), 0);
  const tgt = risks.reduce((s, r) => s + (r.target_score ?? r.res_score ?? 0), 0);
  days.push({ d: now, res: curRes, inh: curInh });
  const openDeadlines = risks.flatMap(r => r.treatments.filter(t => t.validation !== 'Validado' && t.deadline).map(t => t.deadline!)).sort();
  const tgtDate = openDeadlines.length ? new Date(openDeadlines[openDeadlines.length - 1] + 'T00:00:00') : yearEnd;

  const W = 680, H = height, padL = 40, padR = 16, padT = 16, padB = 34;
  const x = (d: Date) => padL + ((d.getTime() - yearStart.getTime()) / (yearEnd.getTime() - yearStart.getTime())) * (W - padL - padR);
  const maxY = Math.max(10, curInh, ...days.map(d => d.inh)) * 1.1;
  const y = (v: number) => padT + (1 - v / maxY) * (H - padT - padB);
  const line = (k: 'res' | 'inh') => days.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)},${y(p[k]).toFixed(1)}`).join(' ');
  const yr = yearStart.getFullYear();
  const bands = [[new Date(yr, 11, 10), new Date(yr, 11, 22)], [new Date(yr + 1, 2, 14), new Date(yr + 1, 2, 27)], [new Date(yr + 1, 5, 8), new Date(yr + 1, 5, 24)]];
  const months = Array.from({ length: 10 }, (_, k) => new Date(yr, 8 + k, 1));
  const mm = ['sep', 'oct', 'nov', 'dic', 'ene', 'feb', 'mar', 'abr', 'may', 'jun'];
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => Math.round(maxY * t / 1.1));

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', marginBottom: 8 }}>
        {bands.map(([a, b], k) => (
          <g key={k}>
            <rect x={x(a)} y={padT} width={x(b) - x(a)} height={H - padT - padB} fill="#fff3c4" opacity={0.7} />
            {k === 0 && <text x={x(a) + 3} y={padT + 11} fontSize="10" fill="#9a6700">evaluaciones</text>}
          </g>
        ))}
        {ticks.map(t => <g key={t}><line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} className="gridline" /><text x={padL - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fontFamily="var(--mono)">{t}</text></g>)}
        {months.map((m, k) => <text key={k} x={x(m) + 4} y={H - 12} fontSize="11">{mm[k]}</text>)}
        <path d={line('inh')} fill="none" stroke="#b4bccb" strokeWidth={1.5} strokeDasharray="4 4" />
        <path d={`${line('res')} L${x(now)},${y(0)} L${padL},${y(0)} Z`} fill="#3156d3" opacity={0.08} />
        <path d={line('res')} fill="none" stroke="#3156d3" strokeWidth={2.4} />
        <line x1={x(now)} x2={x(tgtDate)} y1={y(curRes)} y2={y(tgt)} stroke="#2f9e62" strokeWidth={2} strokeDasharray="6 5" />
        <circle cx={x(tgtDate)} cy={y(tgt)} r={4.5} fill="#2f9e62" />
        <text x={Math.min(x(tgtDate), W - 120) + 6} y={y(tgt) - 8} fontSize="11.5" fontWeight="600" style={{ fill: '#1f7a4a' }}>objetivo {tgt}</text>
        <line x1={x(now)} x2={x(now)} y1={padT} y2={H - padB} stroke="#121826" strokeWidth={1} strokeDasharray="3 3" />
        <text x={x(now) + 4} y={H - padB - 6} fontSize="11.5" fontWeight="600" style={{ fill: '#121826' }}>hoy</text>
        <circle cx={x(now)} cy={y(curRes)} r={4.5} fill="#3156d3" />
        <rect x={padL} y={padT} width={W - padL - padR} height={H - padT - padB} fill="transparent"
          onMouseMove={e => {
            const svg = (e.target as SVGElement).ownerSVGElement!; const pt = svg.getBoundingClientRect();
            const xv = (e.clientX - pt.left) * (W / pt.width);
            const t = yearStart.getTime() + ((xv - padL) / (W - padL - padR)) * (yearEnd.getTime() - yearStart.getTime());
            const p = days.reduce((a, b) => (Math.abs(b.d.getTime() - t) < Math.abs(a.d.getTime() - t) ? b : a), days[0]);
            if (t <= now.getTime()) tip.show(e, <>{p.d.toLocaleDateString('es-ES')}<br />Exposición residual <b>{p.res}</b> · sin controles {p.inh}</>); else tip.hide();
          }} onMouseLeave={tip.hide} />
      </svg>
      <div className="legend">
        <span><i style={{ background: '#3156d3' }} />exposición residual (suma de puntuaciones)</span>
        <span><i style={{ background: 'repeating-linear-gradient(90deg,#b4bccb 0 4px,transparent 4px 8px)' }} />sin controles</span>
        <span><i style={{ background: 'repeating-linear-gradient(90deg,#2f9e62 0 5px,transparent 5px 9px)' }} />proyección con tratamientos</span>
        <span><i style={{ background: '#fff3c4', border: '1px solid #f1dca0' }} />periodos de evaluación</span>
      </div>
      {tip.node}
    </div>
  );
}

// ---------------------------------------------------------------------
// «Embudo» de reducción: nº de riesgos por nivel en cada fase
// ---------------------------------------------------------------------
export function LevelFunnel({ risks }: { risks: Risk[] }) {
  const rows: [string, (r: Risk) => Level | null][] = [
    ['Inherente', r => r.inh_level], ['Residual', r => r.res_level], ['Objetivo', r => r.target_level],
  ];
  const total = risks.filter(r => r.inh_level).length || 1;
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {rows.map(([label, f]) => {
        const c = LEVELS.slice().reverse().map(l => [l, risks.filter(r => f(r) === l).length] as const);
        return (
          <div key={label} style={{ display: 'grid', gridTemplateColumns: '74px 1fr', gap: 12, alignItems: 'center' }}>
            <span className="small muted">{label}</span>
            <div style={{ display: 'flex', height: 28, borderRadius: 7, overflow: 'hidden', background: '#edf0f5', gap: 2 }}>
              {c.filter(([, n]) => n > 0).map(([l, n]) => (
                <div key={l} title={`${l}: ${n}`} style={{ width: `${(n / total) * 100}%`, background: LEVEL_HEX[l], color: '#fff', display: 'grid', placeItems: 'center', fontSize: 12.5, fontWeight: 650, minWidth: 22 }}>
                  {n}
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <div className="legend">{LEVELS.slice().reverse().map(l => <span key={l}><i style={{ background: LEVEL_HEX[l] }} />{l}</span>)}</div>
    </div>
  );
}

// ---------------------------------------------------------------------
// Barras de subrayador y cuadrícula de requisitos
// ---------------------------------------------------------------------
export function HlBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="hlbar">
      <div className="track"><div className="fill" style={{ width: `${Math.max(2, value * 100)}%`, background: color.length === 9 ? color.slice(0, 7) : color }} /></div>
      <div className="lbl">{Math.round(value * 100)}%</div>
    </div>
  );
}
export function ReqGrid({ items }: { items: { id: string; label: string; score: number; applicable: boolean }[] }) {
  const tip = useTip();
  return (
    <div className="reqgrid">
      {items.map(it => (
        <div key={it.id} className="sq"
          style={{ background: !it.applicable ? 'repeating-linear-gradient(45deg,#e3e7ee 0 3px,#fff 3px 6px)' : it.score >= 1 ? LEVEL_HEX.Bajo : it.score > 0 ? LEVEL_HEX.Medio : LEVEL_HEX['Crítico'] }}
          onMouseMove={e => tip.show(e, <>{it.label}<br />{!it.applicable ? 'No aplica en nuestro nivel' : it.score >= 1 ? 'Cubierto' : it.score > 0 ? 'Parcialmente cubierto' : 'Sin cubrir'}</>)}
          onMouseLeave={tip.hide} />
      ))}
      {tip.node}
    </div>
  );
}

// ---------------------------------------------------------------------
// Gofre de controles
// ---------------------------------------------------------------------
export function Waffle({ items }: { items: { id: string; label: string; color: string; mark?: boolean }[] }) {
  const tip = useTip();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 32px)', gap: 5 }}>
      {items.map(it => (
        <div key={it.id} style={{ width: 32, height: 32, background: it.color, borderRadius: 6, display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 600, color: '#121826' }}
          onMouseMove={e => tip.show(e, it.label)} onMouseLeave={tip.hide}>{it.id.replace('UCC-', '')}{it.mark ? '✓' : ''}</div>
      ))}
      {tip.node}
    </div>
  );
}

// ---------------------------------------------------------------------
// Pequeño recorrido inherente → residual → objetivo de un riesgo
// ---------------------------------------------------------------------
export function RiskPath({ r }: { r: Risk }) {
  const pts = [
    ['Inherente', r.inh_likelihood, r.inh_impact_eff, r.inh_score, r.inh_level],
    ['Residual', r.res_likelihood, r.res_impact, r.res_score, r.res_level],
    ['Objetivo', r.target_likelihood, r.target_impact, r.target_score, r.target_level],
  ] as const;
  const cs = 34, pad = 22, W = pad + cs * 5 + 8, H = pad + cs * 5 + 8;
  const cx = (p: number) => pad + (p - 1) * cs + cs / 2, cy = (i: number) => (5 - i) * cs + cs / 2 + 4;
  const valid = pts.filter(p => p[1] && p[2]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }}>
      <defs><marker id="arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#4a5468" /></marker></defs>
      {[1, 2, 3, 4, 5].map(p => [1, 2, 3, 4, 5].map(i => (
        <rect key={`${p}${i}`} x={pad + (p - 1) * cs} y={(5 - i) * cs + 4} width={cs} height={cs} fill={LEVEL_SOFT[levelOf(p * i)!]} stroke="#fff" strokeWidth={2} />
      )))}
      {valid.slice(1).map((p, k) => {
        const a = valid[k];
        return <line key={k} x1={cx(a[1]!)} y1={cy(a[2]!)} x2={cx(p[1]!)} y2={cy(p[2]!)} stroke="#4a5468" strokeWidth={1.4} strokeDasharray={k === 1 ? '4 3' : ''} markerEnd="url(#arr2)" />;
      })}
      {valid.map((p, k) => (
        <g key={p[0]}>
          <circle cx={cx(p[1]!)} cy={cy(p[2]!)} r={9} fill={k === 0 ? '#fff' : k === 1 ? '#3156d3' : '#2f9e62'} stroke={k === 0 ? '#4a5468' : 'none'} strokeWidth={1.5} />
          <text x={cx(p[1]!)} y={cy(p[2]!) + 3.5} textAnchor="middle" fontSize="9" style={{ fill: k === 0 ? '#121826' : '#fff' }} fontWeight="700">{['I', 'R', 'O'][k]}</text>
        </g>
      ))}
      <text x={pad + cs * 2.5} y={H} textAnchor="middle" fontSize="9.5">Probabilidad</text>
      <text x={8} y={cs * 2.5} textAnchor="middle" fontSize="9.5" transform={`rotate(-90 8 ${cs * 2.5})`}>Impacto</text>
    </svg>
  );
}

// Mini barras C-I-D-A-T
export function CidatBars({ v }: { v: (number | null)[] }) {
  const L = ['C', 'I', 'D', 'A', 'T'];
  return (
    <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 30 }}>
      {v.map((x, k) => (
        <div key={k} title={`${L[k]} = ${x ?? '—'}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
          <div style={{ width: 11, height: x ? x * 5 : 2, borderRadius: 2, background: x == null ? '#e3e7ee' : x >= 5 ? LEVEL_HEX['Crítico'] : x >= 4 ? LEVEL_HEX.Alto : x >= 3 ? LEVEL_HEX.Medio : LEVEL_HEX.Bajo }} />
          <span style={{ fontSize: 9, fontFamily: 'var(--mono)', color: '#8a8f99' }}>{L[k]}</span>
        </div>
      ))}
    </div>
  );
}
