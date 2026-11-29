// Iconos de línea propios (24×24, trazo 1.8) para no depender de librerías.
const P: Record<string, string> = {
  panel: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z',
  registro: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  tareas: 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11',
  controles: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z M9 12l2 2 4-4',
  mapeo: 'M7 7h10M7 7l3-3M7 7l3 3M17 17H7M17 17l-3-3M17 17l-3 3',
  traza: 'M5 6a2 2 0 1 0 0-.01M19 12a2 2 0 1 0 0-.01M5 18a2 2 0 1 0 0-.01M7 6c6 0 6 6 10 6M7 18c6 0 6-6 10-6',
  cumplimiento: 'M12 3a9 9 0 1 0 9 9h-9z M15 3.5A9 9 0 0 1 20.5 9H15z',
  simulador: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0 M14 4v4M8 10v4M16 16v4',
  activos: 'M4 7l8-4 8 4-8 4zM4 12l8 4 8-4M4 17l8 4 8-4',
  informe: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  auditoria: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  campana: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  riesgo: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  exposicion: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  check: 'M20 6L9 17l-5-5',
  mas: 'M12 5v14M5 12h14',
};
export function Icon({ name, size = 18, className = 'ic' }: { name: keyof typeof P | string; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={P[name] ?? ''} />
    </svg>
  );
}
