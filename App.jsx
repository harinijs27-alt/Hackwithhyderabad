import { useEffect, useState } from 'react'
import { api, conf, base } from './api'

const PAGES = ['Dashboard', 'Report', 'Investigation', 'History', 'Memory', 'Analytics', 'Settings']
const CATS = ['Database', 'API', 'Server', 'Deployment', 'Authentication', 'Other']
const DEMO = [
  ['Database connection failure', 'Orders service returns 500. Logs show "too many connections" from PostgreSQL after a traffic spike.', 'Database'],
  ['Payment API timeout', 'Checkout requests to the payment gateway time out after 30s; queue is growing.', 'API'],
  ['Server downtime', 'Web node unreachable; disk usage alert fired just before the outage.', 'Server'],
  ['Failed deployment', 'New release crash-loops on start with a missing environment variable.', 'Deployment'],
  ['Authentication service failure', 'Users get 401 on login since the signing key rotation.', 'Authentication'],
  ['DB connections exhausted again', 'Reporting API cannot get a PostgreSQL connection; pool timeout errors during peak load.', 'Database'],
]
const Bars = ({ title, items }) => {
  const c = {}; items.filter(Boolean).forEach(k => c[k] = (c[k] || 0) + 1)
  const max = Math.max(1, ...Object.values(c))
  return <div className="card"><h3 className="font-semibold">{title}</h3>{!items.length && <p>No data yet.</p>}
    {Object.entries(c).sort().map(([k, v]) => <div key={k}><div className="flex justify-between gap-2 text-sm"><span>{k}</span><span>{v}</span></div><div className="h-2 rounded bg-blue-500" style={{ width: `${v / max * 100}%` }} /></div>)}</div>
}

export default function App() {
  const [page, setPage] = useState('Dashboard'), [list, setList] = useState([]), [id, setId] = useState(), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const [form, setForm] = useState({ title: '', description: '', severity: 'High', category: 'Database' })
  const [fix, setFix] = useState({}), [q, setQ] = useState(''), [filter, setFilter] = useState('All'), [mem, setMem] = useState(), [status, setStatus] = useState()
  const run = async fn => { setBusy(true); setMsg(''); try { await fn() } catch (e) { setMsg(e.message) } setBusy(false) }
  const load = async () => setList(await api('incidents'))
  useEffect(() => { run(load) }, [])
  const x = list.find(i => i.id === id), a = x?.analysis
  const open = i => { setId(i); setFix({}); setPage('Investigation') }
  const investigate = i => run(async () => { try { await api(`incidents/${i}/investigate`, {}) } finally { await load() } })
  const submit = e => { e.preventDefault(); run(async () => { const n = await api('incidents', form); await load(); open(n.id); await api(`incidents/${n.id}/investigate`, {}); await load() }) }
  const resolve = e => { e.preventDefault(); run(async () => { await api(`incidents/${x.id}/resolve`, fix); await load(); setMsg('Resolved and saved to Hindsight memory.') }) }
  const field = (o, set, k, label, area) => { const C = area ? 'textarea' : 'input'; return <label className="block text-sm">{label}<C value={o[k] || ''} required={k !== 'lessons'} minLength={k === 'description' ? 10 : k === 'lessons' ? 0 : 3} onChange={e => set({ ...o, [k]: e.target.value })} /></label> }
  const row = i => <button key={i.id} onClick={() => open(i.id)} className="card block w-full text-left !bg-slate-900"><b>{i.title}</b><p className="text-sm text-slate-400">{i.severity}, {i.category}, {i.status}</p>{i.root_cause && <p className="text-sm">Cause: {i.root_cause}<br />Fix: {i.resolution}</p>}</button>
  const count = f => list.filter(f).length
  const shown = list.filter(i => (filter === 'All' || i.status === filter) && JSON.stringify([i.title, i.description, i.root_cause, i.resolution]).toLowerCase().includes(q.toLowerCase()))

  return <div className="md:flex min-h-screen">
    <nav className="flex gap-1 overflow-x-auto bg-[#0a1633] p-3 md:w-52 md:flex-col shrink-0">
      <b className="p-2 whitespace-nowrap">RecallOps AI</b>
      {PAGES.map(p => <button key={p} onClick={() => { setPage(p); setMsg('') }} className={`text-left ${page === p ? '' : '!bg-transparent'}`}>{p}</button>)}
    </nav>
    <main className="flex-1 max-w-3xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">{page}</h1>
      {busy && <p role="status" className="animate-pulse text-blue-300">Working… (a sleeping server can take about a minute)</p>}
      {msg && <p role="alert" className="card">{msg}</p>}

      {page === 'Dashboard' && <>
        <div className="grid grid-cols-2 gap-3">{[['Total', list.length], ['Active', count(i => i.status === 'Active')], ['Resolved', count(i => i.status === 'Resolved')], ['Critical', count(i => i.severity === 'Critical')], ['Saved to memory', count(i => i.memory_text)], ['Used past memory', count(i => i.similar?.length)]].map(([k, v]) => <div key={k} className="card"><p className="text-sm text-slate-400">{k}</p><p className="text-3xl font-bold">{v}</p></div>)}</div>
        <h2 className="font-semibold">Recent activity</h2>{list.length ? list.slice(0, 5).map(row) : <p>No incidents yet. Open Report to add one.</p>}</>}

      {page === 'Report' && <form onSubmit={submit} className="space-y-3">
        <select value="" onChange={e => { const d = DEMO[e.target.value]; setForm({ ...form, title: d[0], description: d[1], category: d[2] }) }}><option value="" disabled>Load a demo incident…</option>{DEMO.map((d, n) => <option key={n} value={n}>{d[0]}</option>)}</select>
        {field(form, setForm, 'title', 'Title')}{field(form, setForm, 'description', 'Description', true)}
        {[['severity', ['Low', 'Medium', 'High', 'Critical']], ['category', CATS]].map(([k, o]) => <select key={k} aria-label={k} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })}>{o.map(v => <option key={v}>{v}</option>)}</select>)}
        <button disabled={busy}>Submit and investigate</button></form>}

      {page === 'Investigation' && (!x ? <p>Pick an incident from History, or report a new one.</p> : <>
        <div className="card"><b>{x.title}</b><p>{x.description}</p><button disabled={busy} onClick={() => investigate(x.id)}>{a ? 'Investigate again' : 'Investigate'}</button></div>
        {a && <><div className="card">{[['Summary', a.summary], ['Probable root cause', a.root_cause], ['Recommended resolution', a.resolution], [`Confidence: ${a.confidence}`, a.confidence_reason], ['How memory influenced this', a.memory_influence]].map(([k, v]) => <div key={k}><h3 className="font-semibold text-blue-300">{k}</h3><p>{String(v)}</p></div>)}</div>
          <ol className="card list-decimal !pl-8">{a.steps?.map((s, n) => <li key={n}>{s.text} <span className="text-xs text-amber-300">{s.refs?.length ? `From memory ${s.refs.join(', ')}` : 'General knowledge'}</span></li>)}</ol>
          <div className="card"><h3 className="font-semibold">Recalled from Hindsight</h3>{!x.memories?.length && <p>No related memories found.</p>}{x.memories?.map(m => <p key={m.ref} className="text-sm"><b>{m.ref}</b> {m.text}</p>)}</div>
          {x.similar?.map(p => <div key={p.id} className="card"><b>Similar: {p.title}</b><p>Cause: {p.root_cause}<br />Fix: {p.resolution}</p></div>)}</>}
        {x.status === 'Active' ? <form onSubmit={resolve} className="card"><h3 className="font-semibold">Resolve with what actually happened</h3>{field(fix, setFix, 'root_cause', 'Actual root cause', true)}{field(fix, setFix, 'resolution', 'Actual resolution', true)}{field(fix, setFix, 'lessons', 'Lessons learned', true)}<button disabled={busy}>Resolve and save to memory</button></form>
          : <div className="card"><b>Resolved</b><p>{x.memory_text}</p></div>}</>)}

      {page === 'History' && <><input placeholder="Search incidents" value={q} onChange={e => setQ(e.target.value)} /><select value={filter} onChange={e => setFilter(e.target.value)}>{['All', 'Active', 'Resolved'].map(v => <option key={v}>{v}</option>)}</select>{shown.length ? shown.map(row) : <p>No matching incidents.</p>}</>}

      {page === 'Memory' && <><input placeholder="Ask memory, e.g. database connection errors" value={q} onChange={e => setQ(e.target.value)} />
        <div className="flex gap-2"><button disabled={busy || !q} onClick={() => run(async () => setMem(await api('memory?q=' + encodeURIComponent(q))))}>Recall</button><button disabled={busy || !q} onClick={() => run(async () => setMem([await api('reflect?q=' + encodeURIComponent(q))]))}>Reflect</button></div>
        {mem && (mem.length ? mem.map((m, n) => <p key={n} className="card whitespace-pre-wrap">{m.text}</p>) : <p>Nothing recalled.</p>)}
        <h2 className="font-semibold">Saved incident memories</h2>{list.filter(i => i.memory_text).map(i => <p key={i.id} className="card">{i.memory_text}</p>)}</>}

      {page === 'Analytics' && <><Bars title="Incidents by day" items={list.map(i => i.created.slice(0, 10))} /><Bars title="Frequent problem areas" items={list.map(i => i.category)} /><Bars title="Resolution status" items={list.map(i => i.status)} /><Bars title="Recorded root causes" items={list.map(i => i.root_cause)} /></>}

      {page === 'Settings' && <form className="space-y-3" onSubmit={e => { e.preventDefault(); const f = new FormData(e.target); ['api', 'token'].forEach(k => localStorage.setItem(k, f.get(k).trim())); run(async () => { setStatus(); setStatus(await api('status')); await load() }) }}>
        <label className="block">Backend URL<input name="api" defaultValue={base()} /></label><label className="block">App token<input name="token" type="password" defaultValue={conf('token')} /></label>
        <button disabled={busy}>Save and test connections</button>{status && Object.entries(status).map(([k, v]) => <p key={k} className="card">{k}: {v}</p>)}</form>}
    </main></div>
}
