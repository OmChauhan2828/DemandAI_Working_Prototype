import React, { useEffect, useMemo, useState } from "react";
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, BarChart, Bar } from "recharts";

const API = "http://localhost:5000/api";
const money = n => new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", maximumFractionDigits:0 }).format(n || 0);

export default function App() {
  const [page, setPage] = useState("Overview");
  const [overview, setOverview] = useState(null);
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState("");
  const [horizon, setHorizon] = useState(30);
  const [forecast, setForecast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function api(path, options) {
    const r = await fetch(API + path, options);
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Request failed");
    return data;
  }
  async function refresh() {
    try {
      const [o,s,p] = await Promise.all([api("/overview"), api("/sales"), api("/products")]);
      setOverview(o); setSales(s); setProducts(p);
      if (!product && p.length) setProduct(p[0].name);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { refresh(); }, []);
  const monthly = useMemo(() => {
    const map = {};
    sales.forEach(s => {
      const d = new Date(s.date), key = d.toLocaleString("en-IN", { month:"short", year:"2-digit" });
      map[key] ||= { month:key, revenue:0, units:0 };
      map[key].revenue += s.price * s.quantity * (1 - (s.discount || 0)/100);
      map[key].units += s.quantity;
    });
    return Object.values(map);
  }, [sales]);
  const topProducts = useMemo(() => {
    const map = {};
    sales.forEach(s => map[s.product] = (map[s.product] || 0) + s.quantity);
    return Object.entries(map).map(([name, units]) => ({name, units})).sort((a,b)=>b.units-a.units).slice(0,6);
  }, [sales]);

  async function loadDemo() {
    setBusy(true); setError(""); setMessage("");
    try { const r = await api("/demo", {method:"POST"}); setMessage(`${r.products} demo products and ${r.sales} sample sales rows loaded.`); await refresh(); }
    catch(e) { setError(e.message); } finally { setBusy(false); }
  }
  async function runForecast(e) {
    e.preventDefault(); setBusy(true); setError(""); setForecast(null);
    try { setForecast(await api("/forecast", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({product,horizon})})); }
    catch(e) { setError(e.message); } finally { setBusy(false); }
  }
  async function uploadFile(e) {
    const file = e.target.files?.[0]; if (!file) return;
    const fd = new FormData(); fd.append("file", file); setBusy(true); setError(""); setMessage("");
    try { const r = await api("/upload", {method:"POST", body:fd}); setMessage(`${r.imported} sales rows imported.`); await refresh(); }
    catch(err) { setError(err.message); } finally { setBusy(false); e.target.value = ""; }
  }

  const nav = ["Overview","Sales Analytics","Forecast","Products","Inventory"];
  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><div className="brandIcon">D</div><div><b>DemandAI</b><small>SALES INTELLIGENCE</small></div></div>
      <div className="navLabel">WORKSPACE</div>
      {nav.map(n=><button key={n} className={`nav ${page===n?"active":""}`} onClick={()=>setPage(n)}><span>{({Overview:"▦","Sales Analytics":"▤",Forecast:"⌁",Products:"▣",Inventory:"◈"})[n]}</span>{n}</button>)}
      <div className="sideBottom"><div className="avatar">OC</div><div><b>Workspace Demo</b><small>Local prototype</small></div></div>
    </aside>
    <main className="main">
      <header><div><div className="eyebrow">BUSINESS INTELLIGENCE / {page.toUpperCase()}</div><h1>{page}</h1></div><div className="headerActions"><label className="uploadBtn">↑ Upload CSV<input type="file" accept=".csv" onChange={uploadFile}/></label><button className="primary" onClick={loadDemo} disabled={busy}>{busy?"Please wait…":"Load demo data"}</button></div></header>
      {message && <div className="notice success">{message}</div>}{error && <div className="notice error">{error} <button onClick={()=>setError("")}>×</button></div>}
      {!overview && <div className="empty"><h2>Welcome to DemandAI</h2><p>Start by loading sample data or uploading your sales CSV.</p><button className="primary" onClick={loadDemo}>Load demo data</button></div>}
      {overview && page==="Overview" && <>
        <p className="subtitle">Monitor business performance and understand what is driving your sales.</p>
        <div className="metrics">
          <Metric label="Total revenue" value={money(overview.revenue)} sub="After recorded discounts" icon="₹"/>
          <Metric label="Units sold" value={overview.units.toLocaleString("en-IN")} sub={`${overview.salesCount} sales records`} icon="↗"/>
          <Metric label="Products tracked" value={overview.productCount} sub="In your catalogue" icon="▣"/>
          <Metric label="Low stock items" value={overview.lowStock} sub="Stock below 25 units" icon="!" alert/>
        </div>
        <div className="grid2">
          <section className="panel"><div className="panelHead"><div><h3>Revenue trend</h3><p>Monthly revenue from uploaded sales</p></div><span className="tag">INR</span></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly}><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4f7cff" stopOpacity={.28}/><stop offset="95%" stopColor="#4f7cff" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9edf5"/><XAxis dataKey="month" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false} tickFormatter={v=>`${Math.round(v/1000)}k`}/><Tooltip formatter={v=>money(v)}/><Area type="monotone" dataKey="revenue" stroke="#4f7cff" strokeWidth={3} fill="url(#fill)"/></AreaChart></ResponsiveContainer></div></section>
          <section className="panel"><div className="panelHead"><div><h3>Top products</h3><p>Ranked by units sold</p></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={topProducts} layout="vertical" margin={{left:10}}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e9edf5"/><XAxis type="number" axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" width={105} axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="units" fill="#22b89a" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer></div></section>
        </div>
        <section className="panel"><div className="panelHead"><div><h3>Recent sales records</h3><p>Latest imported transactions</p></div><button className="textBtn" onClick={()=>setPage("Sales Analytics")}>View analytics →</button></div><SalesTable rows={[...sales].slice(-8).reverse()}/></section>
      </>}
      {overview && page==="Sales Analytics" && <><p className="subtitle">Explore revenue, sales volume and product performance from your dataset.</p><div className="metrics"><Metric label="Revenue" value={money(overview.revenue)} icon="₹"/><Metric label="Units sold" value={overview.units} icon="↗"/><Metric label="Transactions" value={overview.salesCount} icon="▤"/><Metric label="Products" value={overview.productCount} icon="▣"/></div><section className="panel"><div className="panelHead"><div><h3>Monthly revenue and units</h3><p>Aggregated from your imported records</p></div></div><div className="chart tall"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month"/><YAxis/><Tooltip/><Area dataKey="revenue" stroke="#4f7cff" fill="#dce6ff"/></AreaChart></ResponsiveContainer></div></section><section className="panel"><h3>All sales records</h3><SalesTable rows={[...sales].reverse()}/></section></>}
      {overview && page==="Forecast" && <><p className="subtitle">Estimate upcoming product demand using historical sales patterns.</p><section className="panel forecastPanel"><div><div className="aiIcon">✦</div><h2>Demand forecast</h2><p>Choose a product and forecast period. DemandAI sends the product's historical sales to its Python forecasting service.</p></div><form onSubmit={runForecast} className="forecastForm"><label>Product<select value={product} onChange={e=>setProduct(e.target.value)}>{products.map(p=><option key={p._id} value={p.name}>{p.name}</option>)}</select></label><label>Forecast horizon<select value={horizon} onChange={e=>setHorizon(Number(e.target.value))}><option value="7">Next 7 days</option><option value="30">Next 30 days</option><option value="90">Next 90 days</option></select></label><button className="primary" disabled={busy || !product}>{busy?"Calculating…":"Generate forecast →"}</button></form></section>{forecast && <section className="panel result"><div className="eyebrow">FORECAST RESULT</div><h2>{forecast.predictedDemand} <small>units</small></h2><p>Estimated demand for {forecast.product} over the next {forecast.horizonDays} days.</p><div className="resultGrid"><div><small>Current stock</small><b>{forecast.currentStock} units</b></div><div><small>Suggested stock gap</small><b className={forecast.stockGap>0?"red":""}>{forecast.stockGap} units</b></div><div><small>Forecast method</small><b>{forecast.method}</b></div></div><p className="caveat">{forecast.note}</p></section>}</>}
      {overview && page==="Products" && <><p className="subtitle">Your product catalogue and current stock levels.</p><section className="panel"><ProductTable products={products}/></section></>}
      {overview && page==="Inventory" && <><p className="subtitle">Monitor products that may need replenishment.</p><div className="metrics"><Metric label="Products tracked" value={products.length} icon="▣"/><Metric label="Low stock" value={products.filter(p=>p.stock<25).length} sub="Below 25 units" icon="!" alert/></div><section className="panel"><ProductTable products={products}/></section></>}
      <footer>DemandAI Prototype · Synthetic demo data · Forecasts are illustrative, not production recommendations.</footer>
    </main>
  </div>;
}
function Metric({label,value,sub,icon,alert}) { return <div className="metric"><div className={`metricIcon ${alert?"warn":""}`}>{icon}</div><div><small>{label}</small><h2>{value}</h2><p>{sub || "Based on current dataset"}</p></div></div>; }
function SalesTable({rows}) { return <div className="tableWrap"><table><thead><tr><th>Date</th><th>Product</th><th>Category</th><th>Quantity</th><th>Price</th><th>Region</th></tr></thead><tbody>{rows.map((r,i)=><tr key={r._id||i}><td>{new Date(r.date).toLocaleDateString("en-IN")}</td><td><b>{r.product}</b></td><td>{r.category}</td><td>{r.quantity}</td><td>{money(r.price)}</td><td>{r.region}</td></tr>)}</tbody></table>{!rows.length&&<p className="emptyText">No sales data yet. Load demo data or upload a CSV.</p>}</div>; }
function ProductTable({products}) { return <div className="tableWrap"><table><thead><tr><th>Product</th><th>Category</th><th>Unit price</th><th>Current stock</th><th>Status</th></tr></thead><tbody>{products.map(p=><tr key={p._id}><td><b>{p.name}</b></td><td>{p.category}</td><td>{money(p.price)}</td><td>{p.stock}</td><td><span className={`status ${p.stock<25?"low":"good"}`}>{p.stock<25?"Low stock":"Healthy"}</span></td></tr>)}</tbody></table>{!products.length&&<p className="emptyText">No products yet. Load demo data first.</p>}</div>; }
