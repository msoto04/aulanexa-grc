import { useState } from 'react';
import { fwColor } from '../components/charts';
import { TraceGraph } from '../components/TraceGraph';
import { Card, LEVEL_HEX } from '../components/ui';
import { useStore } from '../lib/store';

export default function Traceability() {
  const { catalog, risks } = useStore();
  const [fw, setFw] = useState('all');
  const [dom, setDom] = useState('D1');
  if (!catalog) return null;
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Trazabilidad</h1>
          <div className="lead">Del requisito normativo al tratamiento validado. Pasa el ratón por cualquier elemento para iluminar su cadena completa; haz clic para abrirlo.</div></div>
      </div>
      <div className="filters">
        <div className="chipset">
          <button className={`chip ${fw === 'all' ? 'on' : ''}`} onClick={() => setFw('all')}>Todos los marcos</button>
          {catalog.frameworks.map(f => <button key={f.id} className={`chip ${fw === f.id ? 'on' : ''}`} onClick={() => setFw(f.id)}>{f.id}</button>)}
        </div>
        <select value={dom} onChange={e => setDom(e.target.value)}>
          <option value="all">Todos los dominios</option>{catalog.domains.map(d => <option key={d.id} value={d.id}>{d.id} · {d.name}</option>)}
        </select>
      </div>
      <Card>
        <TraceGraph catalog={catalog} risks={risks} framework={fw} domain={dom} />
        <div className="legend" style={{ marginTop: 10 }}>
          {catalog.frameworks.map(f => <span key={f.id}><i style={{ background: fwColor(f.id) }} />{f.id}</span>)}
          <span><i style={{ background: LEVEL_HEX.Bajo }} />control implantado</span><span><i style={{ background: LEVEL_HEX.Medio }} />parcial</span>
          <span><i style={{ background: LEVEL_HEX['Crítico'] }} />no implantado</span><span>— control existente · - - tratamiento previsto</span>
          <span><i style={{ background: '#2f7d52' }} />tratamiento validado</span><span><i style={{ background: '#2547a8' }} />pendiente de validar</span>
        </div>
      </Card>
    </div>
  );
}
