'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase, isConfigured } from '../lib/supabase';
const BRL = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const STATUS_LABEL = { comprada: 'Comprada', em_conserto: 'Em conserto', pronta: 'Pronta', vendida: 'Vendida' };
function totalsFor(tv) { const exp = (tv.expenses || []).reduce((s, e) => s + Number(e.amount), 0); const sale = Array.isArray(tv.sales) ? (tv.sales[0] || null) : (tv.sales || null); return { exp, sale, custo: Number(tv.purchase_price) + exp, lucro: sale ? Number(sale.sale_price) - Number(tv.purchase_price) - exp : null }; }
export default function Home() {
 const [tvs, setTvs] = useState([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState('');
 const [search, setSearch] = useState('');
 async function load() { setLoading(true); const res = await supabase.from('tvs').select('*, expenses(*), sales(*)').order('created_at', { ascending: false }); if (res.error) { setError(res.error.message); } else { setTvs(res.data || []); setError(''); } setLoading(false); }
 useEffect(() => { if (isConfigured) { load(); } else { setLoading(false); setError('Banco nao configurado: defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY nas variaveis de ambiente da Vercel.'); } }, []);
 const filtered = useMemo(() => { const q = search.trim().toLowerCase(); if (!q) return tvs; return tvs.filter((t) => ((t.brand || '') + ' ' + (t.model || '')).toLowerCase().includes(q)); }, [tvs, search]);
 const kpi = useMemo(() => { let investido = 0; let vendas = 0; let lucro = 0; let estoque = 0; tvs.forEach((t) => { const r = totalsFor(t); investido += r.custo; if (t.status !== 'vendida') estoque += 1; if (r.sale) { vendas += Number(r.sale.sale_price); lucro += r.lucro; } }); return { investido, vendas, lucro, estoque }; }, [tvs]);
 async function addTv(e) { e.preventDefault(); const f = new FormData(e.target); const res = await supabase.from('tvs').insert({ brand: f.get('brand'), model: f.get('model'), screen_size_inches: f.get('screen_size_inches') ? Number(f.get('screen_size_inches')) : null, defect_description: f.get('defect_description') || null, purchase_price: Number(f.get('purchase_price')), purchase_date: f.get('purchase_date') || new Date().toISOString().slice(0, 10), status: 'comprada', notes: f.get('notes') || null }); if (res.error) { setError(res.error.message); } else { e.target.reset(); load(); } }
 async function addExpense(e) { e.preventDefault(); const f = new FormData(e.target); const res = await supabase.from('expenses').insert({ tv_id: f.get('tv_id'), description: f.get('description'), category: f.get('category'), amount: Number(f.get('amount')), expense_date: f.get('expense_date') || new Date().toISOString().slice(0, 10) }); if (res.error) { setError(res.error.message); } else { e.target.reset(); load(); } }
 async function addSale(e) { e.preventDefault(); const f = new FormData(e.target); const tvId = f.get('tv_id'); const res = await supabase.from('sales').insert({ tv_id: tvId, sale_price: Number(f.get('sale_price')), sale_date: f.get('sale_date') || new Date().toISOString().slice(0, 10), buyer_name: f.get('buyer_name') || null, payment_method: f.get('payment_method') || null, notes: f.get('notes') || null }); if (res.error) { setError(res.error.message); return; } await supabase.from('tvs').update({ status: 'vendida' }).eq('id', tvId); e.target.reset(); load(); }
 async function changeStatus(tv, status) { const res = await supabase.from('tvs').update({ status }).eq('id', tv.id); if (res.error) { setError(res.error.message); } else { load(); } }
 async function removeTv(tv) { if (!window.confirm('Excluir esta TV e todos os gastos e a venda dela?')) return; const res = await supabase.from('tvs').delete().eq('id', tv.id); if (res.error) { setError(res.error.message); } else { load(); } }
 return (
  <main className="container">
   <header className="header"><h1>Freitas Correia Eletronic</h1><p>Administracao interna — Anapolis-GO · Compra de TVs com defeito, conserto na oficina e revenda. Nao e conserto para cliente.</p></header>
   {error ? <div className="error">{error}</div> : null}
   <section className="grid">
    <div className="card"><div className="kpi-label">Investido (compra + pecas)</div><div className="kpi-value">{BRL(kpi.investido)}</div></div>
    <div className="card"><div className="kpi-label">Vendas</div><div className="kpi-value">{BRL(kpi.vendas)}</div></div>
    <div className="card"><div className="kpi-label">Lucro (vendas concluidas)</div><div className={'kpi-value ' + (kpi.lucro >= 0 ? 'positive' : 'negative')}>{BRL(kpi.lucro)}</div></div>
    <div className="card"><div className="kpi-label">Em estoque</div><div className="kpi-value">{kpi.estoque}</div></div>
    <div className="card"><div className="kpi-label">TVs cadastradas</div><div className="kpi-value">{tvs.length}</div></div>
   </section>
   <section className="card"><h2>Cadastrar TV comprada</h2><form onSubmit={addTv}>
    <label>Marca<input name="brand" required placeholder="Ex.: Samsung" /></label>
    <label>Modelo<input name="model" required placeholder="Ex.: UN55AU7700" /></label>
    <label>Tamanho (pol.)<input name="screen_size_inches" type="number" min="1" placeholder="55" /></label>
    <label>Preco de compra (R$)<input name="purchase_price" type="number" step="0.01" min="0" required placeholder="350.00" /></label>
    <label>Data da compra<input name="purchase_date" type="date" /></label>
    <label>Defeito<input name="defect_description" placeholder="Ex.: nao liga, tela quebrada" /></label>
    <label>Observacoes<input name="notes" placeholder="Opcional" /></label>
    <button type="submit">Cadastrar TV</button>
   </form></section>
   <input className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por marca ou modelo..." />
   {loading ? <p className="muted">Carregando...</p> : null}
   {!loading && filtered.length === 0 ? <p className="muted">Nenhuma TV encontrada. Cadastre a primeira TV acima.</p> : null}
   {filtered.map((tv) => { const r = totalsFor(tv); return (
    <article key={tv.id} className="card tv">
     <h3>{tv.brand} {tv.model}{tv.screen_size_inches ? ' — ' + tv.screen_size_inches + ' pol.' : ''}</h3>
     <p className="meta">Status: {STATUS_LABEL[tv.status]} · Compra: {BRL(tv.purchase_price)} em {tv.purchase_date} · Defeito: {tv.defect_description || '—'}</p>
     <p className="meta">Gastos com pecas e servicos: {BRL(r.exp)} · Custo total: {BRL(r.custo)}{r.sale ? ' · Venda: ' + BRL(r.sale.sale_price) + ' em ' + r.sale.sale_date + ' · Lucro: ' + BRL(r.lucro) : ' · Ainda nao vendida'}</p>
     {(tv.expenses || []).length > 0 ? <p className="meta">Gastos: {(tv.expenses || []).map((e) => e.description + ' (' + BRL(e.amount) + ')').join(' · ')}</p> : null}
     <div className="row">
      <label>Status<select value={tv.status} onChange={(e) => changeStatus(tv, e.target.value)}><option value="comprada">Comprada</option><option value="em_conserto">Em conserto</option><option value="pronta">Pronta</option><option value="vendida">Vendida</option></select></label>
      <button className="btn-danger btn-small" type="button" onClick={() => removeTv(tv)}>Excluir</button>
     </div>
     <details><summary>Adicionar gasto / peca</summary><form onSubmit={addExpense}>
      <input type="hidden" name="tv_id" value={tv.id} />
      <label>Descricao<input name="description" required placeholder="Ex.: placa principal" /></label>
      <label>Categoria<select name="category"><option value="peca">Peca</option><option value="mao_de_obra">Mao de obra</option><option value="outro">Outro</option></select></label>
      <label>Valor (R$)<input name="amount" type="number" step="0.01" min="0" required /></label>
      <label>Data<input name="expense_date" type="date" /></label>
      <button type="submit">Salvar gasto</button>
     </form></details>
     {tv.status !== 'vendida' ? <details><summary>Registrar venda</summary><form onSubmit={addSale}>
      <input type="hidden" name="tv_id" value={tv.id} />
      <label>Preco de venda (R$)<input name="sale_price" type="number" step="0.01" min="0.01" required /></label>
      <label>Data da venda<input name="sale_date" type="date" /></label>
      <label>Comprador<input name="buyer_name" placeholder="Nome do comprador" /></label>
      <label>Pagamento<input name="payment_method" placeholder="Ex.: Pix, dinheiro" /></label>
      <button type="submit">Registrar venda</button>
     </form></details> : null}
    </article>
   ); })}
  </main>
 );
}
