import { useEffect, useState, type ReactNode } from 'react';
import type { Level } from '../lib/risk';

export function LevelChip({ level, score }: { level: Level | string | null | undefined; score?: number | null }) {
  if (!level) return <span className="hl none">sin evaluar</span>;
  return <span className="nowrap"><span className={`hl ${level}`}>{level}</span>{score != null && <span className="score">{score}</span>}</span>;
}

// Color fuerte (puntos, barras) y suave (celdas, fondos) por nivel
export const LEVEL_HEX: Record<string, string> = { Bajo: '#2f9e62', Medio: '#c99a06', Alto: '#e0741f', 'Crítico': '#d9363e' };
export const LEVEL_SOFT: Record<string, string> = { Bajo: '#d6efe0', Medio: '#fbefc2', Alto: '#fbdcc2', 'Crítico': '#f8cfd1' };
export const LEVEL_COLOR = LEVEL_HEX;

export function StatusTag({ status }: { status: string }) {
  const cls = status === 'Cerrado' || status === 'Completado' || status === 'Validado' ? 'green'
    : status === 'Pendiente de validación' ? 'pen'
      : status === 'Rechazado' ? 'red' : status === 'Aceptado' ? '' : '';
  return <span className={`tag dot ${cls}`}>{status}</span>;
}

export function Card({ title, sub, right, children, className = '' }: { title?: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode; taped?: boolean; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || right) && <div className="card-head">{title && <h2>{title}</h2>}{right && <div className="right">{right}</div>}</div>}
      {sub && <div className="card-sub">{sub}</div>}
      {children}
    </section>
  );
}

export function Modal({ title, onClose, children, foot }: { title: string; onClose: () => void; children: ReactNode; foot?: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
        {foot && <div className="foot">{foot}</div>}
      </div>
    </div>
  );
}

export function Field({ label, en, children, full }: { label: string; en?: string; children: ReactNode; full?: boolean }) {
  return <label className={`field ${full ? 'full' : ''}`}><span>{label}{en && <span className="en">{en}</span>}</span>{children}</label>;
}

export function Scale({ value, onChange, disabled }: { value: number | null; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="scale">
      {[1, 2, 3, 4, 5].map(v => (
        <button type="button" key={v} className={value === v ? 'on' : ''} disabled={disabled} onClick={() => onChange(v)}>{v}</button>
      ))}
    </div>
  );
}

// Tooltip sencillo que sigue al ratón
export function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; html: ReactNode } | null>(null);
  const node = tip ? <div className="tip" style={{ left: tip.x + 14, top: tip.y + 14 }}>{tip.html}</div> : null;
  return {
    node,
    show: (e: React.MouseEvent, html: ReactNode) => setTip({ x: e.clientX, y: e.clientY, html }),
    hide: () => setTip(null),
  };
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="faint" style={{ padding: '22px 4px', textAlign: 'center' }}>{children}</div>;
}
