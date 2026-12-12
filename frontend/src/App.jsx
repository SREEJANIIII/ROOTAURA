import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Activity, AlertCircle, AlertTriangle, ArrowDownRight, ArrowRight, BarChart3,
  BookOpen, ChevronDown, Clock3, Database, FileText, Filter,
  LayoutDashboard, List, LoaderCircle, Menu, Search, Settings2, ShieldCheck,
  Sparkles, Upload, X, Zap,
} from 'lucide-react';

const SeverityChart = lazy(() => import('./SeverityChart.jsx'));

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const MAX_BYTES = 2_000_000;
const NAV = [
  { group: 'WORKSPACE', items: [{ id: 'overview', label: 'Overview', Icon: LayoutDashboard }, { id: 'analyze', label: 'Analyze Logs', Icon: Zap }, { id: 'history', label: 'Incident History', Icon: Clock3 }] },
  { group: 'INSIGHTS', items: [{ id: 'patterns', label: 'Error Patterns', Icon: BarChart3 }, { id: 'timeline', label: 'Timeline', Icon: Activity }] },
  { group: 'SYSTEM', items: [{ id: 'settings', label: 'Settings', Icon: Settings2 }, { id: 'docs', label: 'Documentation', Icon: BookOpen }] },
];
const TITLES = { overview: 'Incident Overview', analyze: 'Analyze Logs', history: 'Incident History', patterns: 'Error Patterns', timeline: 'Timeline', settings: 'Settings', docs: 'Documentation' };

function PageHeader({ title, subtitle, action }) {
  return <div className="page-heading"><div><p className="overline">ROOTAURA / INCIDENT INTELLIGENCE</p><h1>{title}</h1>{subtitle && <p className="page-subtitle">{subtitle}</p>}</div>{action}</div>;
}

function AppSidebar({ page, onNavigate, health, open, onClose }) {
  return <>
    {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={onClose}/>}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <button className="brand-lockup" onClick={() => onNavigate('overview')}><span className="brand-mark"><Activity size={19}/></span><span><strong>RootAura</strong><small>Incident Intelligence</small></span></button>
      <nav aria-label="Main navigation">{NAV.map(section => <div className="nav-section" key={section.group}><p className="nav-label">{section.group}</p>{section.items.map(({ id, label, Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => onNavigate(id)} aria-current={page === id ? 'page' : undefined}><Icon size={17}/><span>{label}</span></button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="workspace-user"><span className="avatar">RA</span><span><strong>Local workspace</strong><small>Incident operator</small></span><ChevronDown size={15}/></div><div className="connection-status"><span className={`status-dot ${health === 'online' ? 'online' : health === 'offline' ? 'offline' : ''}`}/><span>API {health === 'online' ? 'operational' : health === 'offline' ? 'unavailable' : 'checking'}</span><span className="version">v1.0</span></div></div>
    </aside>
  </>;
}

function Topbar({ page, onNavigate, query, setQuery, health, onMenu }) {
  const [profileOpen, setProfileOpen] = useState(false);
  return <div className="topbar"><button className="mobile-menu icon-button" aria-label="Open navigation" onClick={onMenu}><Menu size={19}/></button><div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{TITLES[page]}</strong></div><label className="global-search"><Search size={16}/><input aria-label="Search this view" placeholder="Search incidents, patterns…" value={query} onChange={e => setQuery(e.target.value)}/></label><span className="top-status"><i className={`status-dot ${health === 'online' ? 'online' : health === 'offline' ? 'offline' : ''}`}/>{health === 'online' ? 'Systems normal' : health === 'offline' ? 'API offline' : 'Checking API'}</span><div className="profile-wrap"><button className="profile-button" aria-label="Workspace menu" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}><span className="avatar avatar-small">RA</span><ChevronDown size={14}/></button>{profileOpen && <div className="profile-menu"><button onClick={() => { onNavigate('settings'); setProfileOpen(false); }}>Settings</button><button onClick={() => { onNavigate('docs'); setProfileOpen(false); }}>Documentation</button></div>}</div></div>;
}

function StatCard({ label, value, note, icon: Icon, accent }) {
  return <article className="stat-card"><div className={`stat-icon ${accent || ''}`}><Icon size={17}/></div><div className="stat-label">{label}</div><strong className="stat-value">{value}</strong><div className="stat-note">{note}</div></article>;
}

function EmptyState({ icon: Icon = FileText, title, body, action, onAction }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={22}/></span><h3>{title}</h3><p>{body}</p>{action && <button className="button button-primary button-small" onClick={onAction}>{action}<ArrowRight size={15}/></button>}</div>;
}

function SectionTitle({ children, action }) { return <div className="section-title"><h2>{children}</h2>{action}</div>; }

function SourceBadge({ source }) {
  const gemini = source === 'gemini';
  return <span className={`source-badge ${gemini ? 'source-gemini' : 'source-fallback'}`}><span className="badge-dot"/>{gemini ? 'Gemini AI analysis' : 'Local heuristic fallback'}</span>;
}

function LoadingState() {
  return <div className="loading-state"><LoaderCircle className="spin" size={19}/><span>Preprocessing logs and generating analysis…</span></div>;
}

function UploadPanel({ text, setText, mode, setMode, file, setFile, busy, error, onAnalyze }) {
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState('');
  const pasteTooLarge = new TextEncoder().encode(text).length > MAX_BYTES;
  function acceptFile(nextFile) {
    setFileError('');
    if (!nextFile) return;
    if (!/\.(log|txt)$/i.test(nextFile.name)) { setFileError('Choose a .log or .txt file.'); return; }
    if (nextFile.size > MAX_BYTES) { setFileError('File exceeds the 2 MB size limit.'); return; }
    setFile(nextFile);
  }
  return <section className="card upload-panel">
    <div className="upload-heading"><div><span className="step-label">INPUT SOURCE</span><h2>Bring in your logs</h2><p>Paste log lines or upload a file to begin an analysis.</p></div><div className="mode-switch" role="tablist" aria-label="Log input method"><button role="tab" aria-selected={mode === 'paste'} className={mode === 'paste' ? 'selected' : ''} onClick={() => setMode('paste')}>Paste logs</button><button role="tab" aria-selected={mode === 'file'} className={mode === 'file' ? 'selected' : ''} onClick={() => setMode('file')}>Upload file</button></div></div>
    {mode === 'paste' ? <div className="paste-wrap"><textarea value={text} onChange={e => setText(e.target.value)} placeholder={'Paste application logs here…\n\nExample: 2026-05-14T12:05:32Z ERROR database connection timeout'} aria-label="Log text"/><div className="paste-meta"><span>{text.split(/\r?\n/).filter(Boolean).length.toLocaleString()} non-empty lines</span><span>Maximum request size: 2 MB</span></div></div> : <div className={`dropzone ${dragging ? 'dragging' : ''}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); acceptFile(e.dataTransfer.files?.[0]); }}><input id="log-file" type="file" accept=".log,.txt,text/plain" onChange={e => { acceptFile(e.target.files?.[0]); e.target.value = ''; }}/>{file ? <div className="selected-file"><span className="file-icon"><FileText size={20}/></span><span className="file-info"><strong>{file.name}</strong><small>{(file.size / 1024).toFixed(1)} KB · .log / .txt</small></span><button className="icon-button remove-file" aria-label="Remove selected file" onClick={() => setFile(null)}><X size={17}/></button></div> : <><span className="drop-icon"><Upload size={21}/></span><strong>Drop a log file here, or <label htmlFor="log-file" className="browse-link">browse files</label></strong><small>Supports .log and .txt files · up to 2 MB</small></>}</div>}
    {(fileError || error || (mode === 'paste' && pasteTooLarge)) && <div className="inline-error"><AlertCircle size={16}/><span>{fileError || error || 'Pasted logs exceed the 2 MB request size limit.'}</span></div>}
    <div className="upload-actions"><span className="privacy-note"><ShieldCheck size={15}/> Logs are processed in memory and not stored on the server.</span><button className="button button-primary" disabled={busy || (mode === 'paste' ? !text.trim() || pasteTooLarge : !file)} onClick={onAnalyze}>{busy ? <><LoaderCircle className="spin" size={16}/>Analyzing</> : <>Analyze logs<ArrowRight size={16}/></>}</button></div>
  </section>;
}

function PreprocessingStats({ data }) {
  const stats = data.stats || {};
  const saved = Math.max(0, (stats.original_tokens_estimate || 0) - (stats.condensed_tokens_estimate || 0));
  return <div className="preprocessing-grid"><StatCard label="Original entries" value={(data.line_count || 0).toLocaleString()} note="Non-empty input lines" icon={List}/><StatCard label="Condensed patterns" value={(data.condensed_log_count ?? data.patterns?.length ?? 0).toLocaleString()} note={`${data.unique_error_patterns || 0} unique error patterns`} icon={Database}/><StatCard label="Token reduction" value={`${stats.reduction_percent ?? 0}%`} note={`${saved.toLocaleString()} estimated tokens saved`} icon={ArrowDownRight} accent="accent"/></div>;
}

function IncidentSummary({ data }) {
  const analysis = data.analysis;
  return <section className="card incident-summary"><div className="summary-top"><div><span className="step-label">INCIDENT SUMMARY</span><h2>{analysis.incident_summary}</h2></div><span className={`severity-pill severity-${(analysis.severity || 'INFO').toLowerCase()}`}>{analysis.severity}</span></div><p className="confidence-note"><Sparkles size={14}/> Confidence scores are investigation priorities, not calibrated probabilities.</p><div className="root-causes"><SectionTitle>Root cause hypotheses</SectionTitle>{[...(analysis.root_causes || [])].sort((a, b) => b.confidence - a.confidence).map((cause, i) => <RootCauseCard key={`${cause.title}-${i}`} cause={cause} rank={i + 1}/>)}</div>{analysis.immediate_mitigation?.length > 0 && <div className="mitigation-block"><SectionTitle>Immediate mitigation</SectionTitle><ul>{analysis.immediate_mitigation.map((step, i) => <li key={i}>{step}</li>)}</ul></div>}</section>;
}

function RootCauseCard({ cause, rank }) {
  return <article className="root-cause"><div className="cause-rank">{String(rank).padStart(2, '0')}</div><div className="cause-content"><div className="cause-title-row"><h3>{cause.title}</h3><strong>{cause.confidence}%</strong></div><div className="confidence-track"><span style={{ width: `${Math.max(0, Math.min(100, cause.confidence))}%` }}/></div><p>{cause.reasoning}</p>{cause.evidence?.length > 0 && <div className="evidence-block"><span>SUPPORTING EVIDENCE</span>{cause.evidence.map((item, i) => <blockquote key={i}>{item}</blockquote>)}</div>}{cause.recommended_checks?.length > 0 && <div className="recommended"><strong>Recommended checks</strong><ul>{cause.recommended_checks.map((check, i) => <li key={i}>{check}</li>)}</ul></div>}</div></article>;
}

function TimelineView({ events, compact = false }) {
  if (!events?.length) return <EmptyState icon={Clock3} title="No timeline events" body="Events from analyzed logs will appear here in chronological order."/>;
  return <div className={`timeline-list ${compact ? 'timeline-compact' : ''}`}>{[...events].sort((a, b) => (a.timestamp || '9999').localeCompare(b.timestamp || '9999') || (a.line || 0) - (b.line || 0)).map((event, i) => <div className="timeline-event" key={`${event.line}-${event.timestamp}-${i}`}><div className="timeline-marker"><span className={`severity-dot sev-${(event.severity || 'INFO').toLowerCase()}`}/>{i < events.length - 1 && <span className="timeline-connector"/>}</div><div className="timeline-body"><div className="timeline-meta"><time>{event.timestamp || 'Timestamp unavailable'}</time><span className={`severity-text sev-text-${(event.severity || 'INFO').toLowerCase()}`}>{event.severity}</span></div><p>{event.description}</p></div></div>)}</div>;
}

function ErrorPatternTable({ patterns, query = '' }) {
  const filtered = patterns.filter(p => `${p.pattern} ${p.level}`.toLowerCase().includes(query.toLowerCase()));
  if (!filtered.length) return <EmptyState icon={AlertTriangle} title={patterns.length ? 'No matching patterns' : 'No error patterns yet'} body={patterns.length ? 'Try a different search term.' : 'Patterns will be grouped here after you analyze logs.'}/>;
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>Error pattern</th><th>Severity</th><th className="numeric">Count</th><th>First seen</th><th>Last seen</th></tr></thead><tbody>{filtered.map((pattern, i) => <tr key={`${pattern.pattern}-${i}`}><td><code>{pattern.pattern}</code></td><td><span className={`severity-pill severity-${(pattern.level || 'INFO').toLowerCase()}`}>{pattern.level}</span></td><td className="numeric count-cell">{pattern.count}</td><td>{pattern.first_seen || 'Unknown'}</td><td>{pattern.last_seen || 'Unknown'}</td></tr>)}</tbody></table></div>;
}

function AnalysisResult({ entry }) {
  if (!entry) return null;
  const { data, createdAt } = entry;
  return <div className="analysis-result" id="analysis-result"><div className="result-heading"><div><span className="step-label">ANALYSIS RESULT</span><h2>Investigation findings</h2><p>Analyzed {new Date(createdAt).toLocaleString()}</p></div><SourceBadge source={data.analysis_source}/></div>{data.analysis_source !== 'gemini' && <div className="fallback-notice"><AlertTriangle size={17}/><span><strong>Local heuristic fallback is active.</strong> Gemini analysis was unavailable for this request. Treat these suggestions as leads and verify them with your service metrics.</span></div>}<IncidentSummary data={data}/><PreprocessingStats data={data}/><div className="result-grid"><section className="card"><SectionTitle>Incident timeline <span className="section-count">{data.timeline?.length || 0} events</span></SectionTitle><TimelineView events={data.timeline}/></section><section className="card"><SectionTitle>Top error patterns <span className="section-count">{data.patterns?.length || 0}</span></SectionTitle><ErrorPatternTable patterns={data.patterns || []}/></section></div><section className="card next-steps"><SectionTitle>Next investigation steps</SectionTitle><ol>{data.analysis.next_steps?.map((step, i) => <li key={i}><span>{String(i + 1).padStart(2, '0')}</span>{step}</li>)}</ol>{data.analysis.uncertainties?.length > 0 && <div className="uncertainty"><strong>Uncertainties</strong>{data.analysis.uncertainties.map((item, i) => <p key={i}>{item}</p>)}</div>}</section></div>;
}

function OverviewPage({ records, query, onNavigate, onOpenRecord, health }) {
  const events = records.flatMap(r => r.data.timeline || []);
  const patterns = aggregatePatterns(records);
  const lines = records.reduce((n, r) => n + (r.data.line_count || 0), 0);
  const critical = records.filter(r => r.data.analysis?.severity === 'CRITICAL').length;
  const originalTokens = records.reduce((n, r) => n + (r.data.stats?.original_tokens_estimate || 0), 0);
  const condensedTokens = records.reduce((n, r) => n + (r.data.stats?.condensed_tokens_estimate || 0), 0);
  const reduction = originalTokens ? Math.round((1 - condensedTokens / originalTokens) * 100) : 0;
  const recent = records.filter(r => `${r.data.analysis?.incident_summary} ${r.data.analysis_source}`.toLowerCase().includes(query.toLowerCase())).slice(0, 5);
  return <><PageHeader title="Incident Overview" subtitle="Monitor log activity and investigate application incidents." action={<button className="button button-primary" onClick={() => onNavigate('analyze')}><Zap size={16}/>Analyze logs</button>}/>{records.length === 0 ? <section className="card overview-empty"><EmptyState icon={Activity} title="Your workspace is ready" body="Analyze your first log file to see incident activity, recurring patterns, and root-cause findings here." action="Analyze your first logs" onAction={() => onNavigate('analyze')}/></section> : <>
    <div className="stat-grid"><StatCard label="Log entries analyzed" value={lines.toLocaleString()} note={`${records.length} session ${records.length === 1 ? 'analysis' : 'analyses'}`} icon={FileText}/><StatCard label="Unique error patterns" value={patterns.length.toLocaleString()} note="Across this session" icon={AlertTriangle} accent="amber"/><StatCard label="Critical incidents" value={critical.toLocaleString()} note="Analysis severity: critical" icon={ShieldCheck} accent="red"/><StatCard label="Log reduction" value={`${reduction}%`} note={`${Math.max(0, originalTokens - condensedTokens).toLocaleString()} estimated tokens saved`} icon={ArrowDownRight} accent="accent"/></div>
    <div className="overview-grid"><div className="overview-main"><section className="card overview-section"><SectionTitle action={<button className="text-button" onClick={() => onNavigate('timeline')}>View timeline<ArrowRight size={14}/></button>}>Recent incident activity</SectionTitle><TimelineView events={events.slice().sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || '')).slice(0, 6)} compact/></section><section className="card overview-section"><SectionTitle action={<button className="text-button" onClick={() => onNavigate('history')}>View history<ArrowRight size={14}/></button>}>Recent analyses</SectionTitle><RecentAnalysisList records={recent} onOpen={onOpenRecord} query={query}/></section></div><div className="overview-side"><section className="card overview-section"><SectionTitle>Error severity distribution</SectionTitle><SeverityChart events={events} compact/></section><section className="card overview-section"><SectionTitle action={<button className="text-button" onClick={() => onNavigate('patterns')}>All patterns<ArrowRight size={14}/></button>}>Top recurring patterns</SectionTitle><TopPatternList patterns={patterns.slice(0, 5)} query={query}/></section><section className="card system-card"><SectionTitle>System status</SectionTitle><div className="system-row"><span className={`status-dot ${health === 'online' ? 'online' : health === 'offline' ? 'offline' : ''}`}/><div><strong>Analysis API</strong><small>{health === 'online' ? 'Connected' : health === 'offline' ? 'Unable to connect' : 'Checking connection'}</small></div><span className={`system-state ${health}`}>{health === 'online' ? 'Operational' : health === 'offline' ? 'Offline' : 'Checking'}</span></div></section></div></div>
  </>}</>;
}

function RecentAnalysisList({ records, onOpen, query }) {
  if (!records.length) return <EmptyState title={query ? 'No matching analyses' : 'No analyses yet'} body={query ? 'Try a different search.' : 'Your completed log analyses will appear here.'}/>;
  return <div className="recent-list">{records.map(record => <button className="recent-row" key={record.id} onClick={() => onOpen(record)}><span className="recent-symbol"><FileText size={16}/></span><span className="recent-copy"><strong>{record.data.analysis?.incident_summary || 'Incident analysis'}</strong><small>{new Date(record.createdAt).toLocaleString()}</small></span><SourceBadge source={record.data.analysis_source}/><ArrowRight size={15}/></button>)}</div>;
}

function aggregatePatterns(records) {
  const map = new Map();
  records.forEach(({ data }) => (data.patterns || []).forEach(pattern => {
    const key = pattern.pattern;
    const current = map.get(key);
    if (!current) map.set(key, { ...pattern });
    else { current.count += pattern.count; current.first_seen = [current.first_seen, pattern.first_seen].filter(Boolean).sort()[0] || null; current.last_seen = [current.last_seen, pattern.last_seen].filter(Boolean).sort().at(-1) || null; if ((SEVERITY_COLORS[pattern.level] || '').localeCompare(SEVERITY_COLORS[current.level] || '') > 0) current.level = pattern.level; }
  }));
  const severityRank = { FATAL: 5, CRITICAL: 5, ERROR: 4, WARNING: 3, INFO: 2, DEBUG: 1 };
  return [...map.values()].sort((a, b) => b.count - a.count).map(pattern => {
    const levels = records.flatMap(record => record.data.patterns || []).filter(candidate => candidate.pattern === pattern.pattern).map(candidate => candidate.level);
    return { ...pattern, level: levels.sort((a, b) => (severityRank[b] || 0) - (severityRank[a] || 0))[0] || pattern.level };
  });
}

function AnalyzePage({ currentRecord, onAnalyze, busy, error, onSave }) {
  const [mode, setMode] = useState('paste');
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  return <><PageHeader title="Analyze Logs" subtitle="Upload application logs and uncover the patterns behind incidents."/><UploadPanel text={text} setText={setText} mode={mode} setMode={setMode} file={file} setFile={setFile} busy={busy} error={error} onAnalyze={() => onAnalyze({ mode, text, file, onSave: record => { onSave(record); setFile(null); } })}/>{busy && <LoadingState/>}{currentRecord && <AnalysisResult entry={currentRecord}/>}</>;
}

function HistoryPage({ records, query, selectedSeverity, setSelectedSeverity, onOpen }) {
  const filtered = records.filter(r => (selectedSeverity === 'ALL' || r.data.analysis?.severity === selectedSeverity) && `${r.data.analysis?.incident_summary} ${r.data.analysis_source} ${r.data.analysis?.severity}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageHeader title="Incident History" subtitle="Session history for analyses completed in this browser session."/><section className="card table-card"><div className="filter-bar"><label className="filter-select"><Filter size={15}/><select aria-label="Filter by severity" value={selectedSeverity} onChange={e => setSelectedSeverity(e.target.value)}><option value="ALL">All severities</option><option value="CRITICAL">Critical</option><option value="ERROR">Error</option><option value="WARNING">Warning</option><option value="INFO">Info</option></select></label><span className="table-count">{filtered.length} {filtered.length === 1 ? 'analysis' : 'analyses'}</span></div>{filtered.length ? <div className="table-scroll"><table className="data-table history-table"><thead><tr><th>Incident summary</th><th>Severity</th><th>Analysis source</th><th>Analyzed</th><th/></tr></thead><tbody>{filtered.map(record => <tr key={record.id}><td><button className="table-link" onClick={() => onOpen(record)}>{record.data.analysis?.incident_summary || 'Incident analysis'}</button></td><td><span className={`severity-pill severity-${(record.data.analysis?.severity || 'INFO').toLowerCase()}`}>{record.data.analysis?.severity}</span></td><td><SourceBadge source={record.data.analysis_source}/></td><td>{new Date(record.createdAt).toLocaleString()}</td><td><button className="icon-button" aria-label="Open analysis" onClick={() => onOpen(record)}><ArrowRight size={16}/></button></td></tr>)}</tbody></table></div> : <EmptyState icon={Clock3} title={records.length ? 'No matching incidents' : 'No session history yet'} body={records.length ? 'Adjust your search or severity filter.' : 'Completed analyses will be listed here for this session. RootAura does not store persistent incident history.'}/>}</section></>;
}

function PatternsPage({ records, query }) {
  const patterns = aggregatePatterns(records).filter(p => `${p.pattern} ${p.level}`.toLowerCase().includes(query.toLowerCase()));
  const events = records.flatMap(r => r.data.timeline || []);
  return <><PageHeader title="Error Patterns" subtitle="Recurring errors grouped from the log data analyzed in this session."/><section className="card pattern-chart-card"><SectionTitle>Severity distribution</SectionTitle><SeverityChart events={events}/></section><section className="card table-card"><SectionTitle>Recurring error patterns <span className="section-count">{patterns.length}</span></SectionTitle><ErrorPatternTable patterns={patterns}/></section></>;
}

function TimelinePage({ records, query }) {
  const events = records.flatMap(record => (record.data.timeline || []).map(event => ({ ...event, analysisSummary: record.data.analysis?.incident_summary, source: record.data.analysis_source, analyzedAt: record.createdAt })));
  const filtered = events.filter(event => `${event.description} ${event.severity} ${event.analysisSummary || ''}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => (a.timestamp || '9999').localeCompare(b.timestamp || '9999') || (a.line || 0) - (b.line || 0));
  return <><PageHeader title="Timeline" subtitle="Chronological events extracted from your session analyses."/><section className="card timeline-page-card"><SectionTitle>Incident activity <span className="section-count">{filtered.length} events</span></SectionTitle>{filtered.length ? <TimelineView events={filtered}/> : <EmptyState icon={Clock3} title={events.length ? 'No matching events' : 'No timeline data yet'} body={events.length ? 'Try a different search term.' : 'Timeline events will appear after analyzing logs.'}/>}</section></>;
}

function SettingsPage({ health, records }) {
  const latest = records[0]?.data;
  const geminiState = latest?.analysis_source === 'gemini' ? 'Gemini returned a successful analysis.' : latest?.analysis_source ? 'The latest analysis used heuristic fallback. The API does not expose whether this is due to key configuration, model access, or a provider error.' : 'Gemini configuration is not exposed by the health endpoint. Run an analysis to see which source responds.';
  return <><PageHeader title="Settings" subtitle="Configuration and service status for this RootAura workspace."/><div className="settings-grid"><section className="card settings-card"><SectionTitle>Service configuration</SectionTitle><div className="setting-row"><span>Backend API</span><strong className="setting-value"><i className={`status-dot ${health === 'online' ? 'online' : health === 'offline' ? 'offline' : ''}`}/>{health === 'online' ? 'Connected' : health === 'offline' ? 'Unavailable' : 'Checking'}</strong></div><div className="setting-row"><span>Gemini analysis</span><strong className="setting-value">{latest?.analysis_source === 'gemini' ? 'Last request succeeded' : latest?.analysis_source ? 'Last request used fallback' : 'Not yet verified'}</strong></div><p className="settings-explainer">{geminiState}</p><div className="callout-info"><ShieldCheck size={17}/><span>Server secrets stay on the backend. RootAura never exposes or edits the Gemini API key in this browser.</span></div></section><section className="card settings-card"><SectionTitle>Analysis behavior</SectionTitle><div className="setting-row"><span>Input limit</span><strong>2 MB per request</strong></div><div className="setting-row"><span>Accepted files</span><strong>.log, .txt</strong></div><div className="setting-row"><span>Fallback engine</span><strong>Local heuristics</strong></div><p className="settings-explainer">If Gemini is unavailable, RootAura returns local heuristic leads and labels their source clearly. Heuristic confidence values are investigation priorities, not probabilities.</p></section></div></>;
}

function DocsPage() {
  return <><PageHeader title="Documentation" subtitle="How RootAura turns application logs into investigation leads."/><div className="docs-grid"><section className="card docs-card"><span className="docs-index">01</span><h2>Preprocess</h2><p>The backend parses timestamps and severity, groups similar errors, keeps occurrence counts and time bounds, and condenses evidence before analysis. Raw logs are processed in memory for each request.</p></section><section className="card docs-card"><span className="docs-index">02</span><h2>Analyze</h2><p>When configured, Gemini receives the condensed summary, grouped error patterns, and timeline context. The response is validated before it reaches the dashboard.</p></section><section className="card docs-card"><span className="docs-index">03</span><h2>Fallback</h2><p>If Gemini is not configured or a provider request fails, local heuristics produce explicitly labeled investigation leads. Correlation in logs is not confirmation of causality.</p></section><section className="card docs-card"><span className="docs-index">04</span><h2>Confidence</h2><p>Root-cause confidence scores prioritize what to investigate. They are qualitative and are not calibrated probabilities. Verify findings against metrics, traces, and recent changes.</p></section></div></>;
}

export default function App() {
  const [page, setPage] = useState('overview');
  const [records, setRecords] = useState([]);
  const [currentRecord, setCurrentRecord] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [health, setHealth] = useState('checking');
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${API}/api/health`).then(response => { if (!response.ok) throw new Error('API unavailable'); return response.json(); }).then(body => { if (active) setHealth(body.status === 'ok' ? 'online' : 'offline'); }).catch(() => { if (active) setHealth('offline'); });
    return () => { active = false; };
  }, []);

  function navigate(next) { setPage(next); setSidebarOpen(false); setQuery(''); }
  function openRecord(record) { setCurrentRecord(record); setPage('analyze'); setQuery(''); }

  async function analyzeLogs({ mode, text, file, onSave }) {
    setBusy(true); setError('');
    try {
      let response;
      if (mode === 'file' && file) {
        const form = new FormData(); form.append('file', file);
        response = await fetch(`${API}/api/analyze-file`, { method: 'POST', body: form });
      } else {
        response = await fetch(`${API}/api/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
      }
      let body;
      try { body = await response.json(); } catch { throw new Error('The analysis service returned an unreadable response. Check that the backend is running.'); }
      if (!response.ok) throw new Error(body.detail || 'Analysis failed. Check the input and try again.');
      const record = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: new Date().toISOString(), data: body };
      setRecords(previous => [record, ...previous]); setCurrentRecord(record); setHealth('online'); onSave(record);
    } catch (e) { setError(e.message || 'Could not reach the analysis service. Check that the backend is running.'); }
    finally { setBusy(false); }
  }

  let content;
  if (page === 'overview') content = <OverviewPage records={records} query={query} onNavigate={navigate} onOpenRecord={openRecord} health={health}/>;
  else if (page === 'analyze') content = <AnalyzePage currentRecord={currentRecord} onAnalyze={analyzeLogs} busy={busy} error={error} onSave={setCurrentRecord}/>;
  else if (page === 'history') content = <HistoryPage records={records} query={query} selectedSeverity={severityFilter} setSelectedSeverity={setSeverityFilter} onOpen={openRecord}/>;
  else if (page === 'patterns') content = <PatternsPage records={records} query={query}/>;
  else if (page === 'timeline') content = <TimelinePage records={records} query={query}/>;
  else if (page === 'settings') content = <SettingsPage health={health} records={records}/>;
  else content = <DocsPage/>;

  return <div className="app-shell"><AppSidebar page={page} onNavigate={navigate} health={health} open={sidebarOpen} onClose={() => setSidebarOpen(false)}/><div className="app-main"><Topbar page={page} onNavigate={navigate} query={query} setQuery={setQuery} health={health} onMenu={() => setSidebarOpen(true)}/><main className="page-content"><Suspense fallback={<div className="card chart-loading"><LoaderCircle className="spin" size={18}/>Loading chart…</div>}>{content}</Suspense><footer className="app-footer"><span>RootAura <span className="footer-separator">·</span> Incident Intelligence</span><span>Analysis data is held for this browser session only.</span></footer></main></div></div>;
}
