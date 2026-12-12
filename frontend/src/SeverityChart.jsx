import { AlertTriangle } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = { CRITICAL: '#C44552', ERROR: '#D97858', WARNING: '#D59B3C', INFO: '#6684A8', DEBUG: '#A3ADBC' };

function EmptyChart() {
  return <div className="empty-state chart-empty"><span className="empty-icon"><AlertTriangle size={20}/></span><h3>No severity data</h3><p>Severity distribution will be available after an analysis.</p></div>;
}

export default function SeverityChart({ events = [], compact = false }) {
  const order = ['CRITICAL', 'ERROR', 'WARNING', 'INFO', 'DEBUG'];
  const counts = order.map(name => ({ name, value: events.filter(event => {
    const severity = event.severity?.toUpperCase();
    return severity === name || (name === 'CRITICAL' && severity === 'FATAL');
  }).length })).filter(row => row.value > 0);
  if (!counts.length) return <EmptyChart/>;
  const total = counts.reduce((sum, item) => sum + item.value, 0);
  return <div className={`severity-chart ${compact ? 'chart-compact' : ''}`} role="img" aria-label={`Log severity distribution. ${counts.map(c => `${c.name}: ${c.value}`).join(', ')}`}><div className="chart-plot"><ResponsiveContainer width="100%" height={compact ? 205 : 275}><PieChart><Pie data={counts} dataKey="value" nameKey="name" innerRadius={compact ? 52 : 70} outerRadius={compact ? 76 : 100} paddingAngle={3} stroke="none">{counts.map(item => <Cell key={item.name} fill={COLORS[item.name]}/>)}</Pie><Tooltip formatter={(value, name) => [`${value} events`, name]} contentStyle={{ border: '1px solid #e7eaf0', borderRadius: 8, fontSize: 12 }}/></PieChart></ResponsiveContainer><div className="chart-total"><strong>{total}</strong><span>events</span></div></div><div className="chart-legend">{counts.map(item => <div key={item.name}><span className="legend-swatch" style={{ background: COLORS[item.name] }}/><span>{item.name}</span><strong>{item.value}</strong></div>)}</div></div>;
}
