"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  entregasApi, produtosApi, consumidoresApi,
  type Empresa, type Entrega, type Produto, type Consumidor,
  type EntregaInput, type EntregaUpdate,
  type ProdutoInput, type ProdutoUpdate,
  type ConsumidorInput,
} from "@/lib/api";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function statusClass(s: string) {
  const l = s.toLowerCase();
  if (l.includes("transito") || l.includes("trânsito")) return "badge badge-transito";
  if (l.includes("entregue") || l.includes("conclu"))   return "badge badge-entregue";
  if (l.includes("cancel"))                              return "badge badge-cancelado";
  return "badge badge-pendente";
}

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function toLocal(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const STATUS_OPTIONS = ["Pendente", "Em Trânsito", "Entregue", "Cancelado"];

// ─── UI Primitives ────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.48)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="card animate-fade-up"
        style={{ width: "100%", maxWidth: "30rem", maxHeight: "90dvh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <h2 style={{ fontWeight: 800, fontSize: "1.1rem", letterSpacing: "-0.02em" }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer",
            fontSize: "1.25rem", color: "var(--muted)", padding: "0.25rem" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Confirm({ msg, onConfirm, onCancel }: { msg: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,0.5)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
      <div className="card" style={{ maxWidth: "22rem", width: "100%", textAlign: "center" }}>
        <p style={{ fontWeight: 600, marginBottom: "1.25rem" }}>{msg}</p>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
          <button className="btn btn-outline" onClick={onCancel}>Cancelar</button>
          <button className="btn" style={{ background: "#c0392b", color: "#fff", border: "none" }} onClick={onConfirm}>Excluir</button>
        </div>
      </div>
    </div>
  );
}

function Toast({ msg, type }: { msg: string; type: "success" | "error" }) {
  return (
    <div style={{ position: "fixed", bottom: "1.5rem", right: "1.5rem", zIndex: 70,
      padding: "0.75rem 1.25rem",
      background: type === "success" ? "#166534" : "#991b1b",
      color: "#fff", borderRadius: "0.625rem", fontWeight: 600, fontSize: "0.875rem",
      boxShadow: "0 8px 24px rgba(0,0,0,0.22)", animation: "fadeUp 0.25s ease both" }}>
      {type === "success" ? "✅ " : "⚠️ "}{msg}
    </div>
  );
}

function FormRow({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>{children}</div>;
}

function BtnRow({ onCancel, saving, label }: { onCancel: () => void; saving: boolean; label: string }) {
  return (
    <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
      <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={onCancel}>Cancelar</button>
      <button className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
        {saving ? "Salvando…" : label}
      </button>
    </div>
  );
}

// ─── Consumidor Form ──────────────────────────────────────────────────────────

function ConsumidorForm({ initial, onSave, onClose }: {
  initial?: Consumidor; onSave: () => void; onClose: () => void;
}) {
  const [form, setForm] = useState({ nome: initial?.nome ?? "", telefone: initial?.telefone ?? "", email: initial?.email ?? "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null);
    const body: ConsumidorInput = { nome: form.nome, telefone: form.telefone, email: form.email || undefined };
    try {
      initial ? await consumidoresApi.atualizar(initial.id_consumidor, body) : await consumidoresApi.criar(body);
      onSave();
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : "Erro"); }
    finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FormRow>
        <div>
          <label>Nome completo</label>
          <input className="input" type="text" placeholder="João da Silva" required
            value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} />
        </div>
        <div>
          <label>Telefone</label>
          <input className="input" type="tel" placeholder="(11) 99999-9999" required
            value={form.telefone} onChange={e => setForm(p => ({ ...p, telefone: e.target.value }))} />
        </div>
        <div>
          <label>E-mail de contato <span style={{ color: "var(--muted)", fontWeight: 400 }}>(opcional)</span></label>
          <input className="input" type="email" placeholder="joao@email.com"
            value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
        </div>
        {err && <p style={{ color: "#991b1b", fontSize: "0.875rem" }}>⚠️ {err}</p>}
        <BtnRow onCancel={onClose} saving={saving} label={initial ? "Atualizar" : "Cadastrar"} />
      </FormRow>
    </form>
  );
}

// ─── Produto Form ─────────────────────────────────────────────────────────────

function ProdutoForm({ empresaId, consumidores, initial, onSave, onClose }: {
  empresaId: number; consumidores: Consumidor[]; initial?: Produto; onSave: () => void; onClose: () => void;
}) {
  const [form, setForm] = useState<ProdutoInput>({
    nome_produto:  initial?.nome_produto  ?? "",
    peso:          initial?.peso          ?? 0,
    categoria:     initial?.categoria     ?? "",
    id_consumidor: initial?.id_consumidor ?? (consumidores[0]?.id_consumidor ?? 0),
    id_empresa:    empresaId,
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null);
    try {
      initial ? await produtosApi.atualizar(initial.id_produto, form) : await produtosApi.criar(form);
      onSave();
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : "Erro"); }
    finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FormRow>
        <div>
          <label>Nome do Produto / Item</label>
          <input className="input" type="text" placeholder="Ex: Tablet Samsung A9" required
            value={form.nome_produto} onChange={e => setForm(p => ({ ...p, nome_produto: e.target.value }))} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <div>
            <label>Peso (kg)</label>
            <input className="input" type="number" step="0.01" min={0.01} required
              value={form.peso} onChange={e => setForm(p => ({ ...p, peso: parseFloat(e.target.value) }))} />
          </div>
          <div>
            <label>Categoria</label>
            <input className="input" type="text" placeholder="Eletrônico" required
              value={form.categoria} onChange={e => setForm(p => ({ ...p, categoria: e.target.value }))} />
          </div>
        </div>
        <div>
          <label>Destinatário (Consumidor)</label>
          {consumidores.length === 0
            ? <p style={{ color: "#991b1b", fontSize: "0.8125rem" }}>Cadastre um consumidor primeiro.</p>
            : <select className="input" value={form.id_consumidor}
                onChange={e => setForm(p => ({ ...p, id_consumidor: parseInt(e.target.value) }))}>
                {consumidores.map(c => (
                  <option key={c.id_consumidor} value={c.id_consumidor}>
                    {c.nome} — {c.telefone}
                  </option>
                ))}
              </select>
          }
        </div>
        {err && <p style={{ color: "#991b1b", fontSize: "0.875rem" }}>⚠️ {err}</p>}
        <BtnRow onCancel={onClose} saving={saving} label={initial ? "Atualizar" : "Cadastrar Produto"} />
      </FormRow>
    </form>
  );
}

// ─── Entrega Form ─────────────────────────────────────────────────────────────

function EntregaForm({ empresaId, initial, produtosLivres, onSave, onClose }: {
  empresaId: number; initial?: Entrega; produtosLivres: Produto[];
  consumidores: Consumidor[]; onSave: () => void; onClose: () => void;
}) {
  const [form, setForm] = useState({
    datahorainicio: initial ? toLocal(initial.datahorainicio) : new Date().toISOString().slice(0, 16),
    datahoraconclusao: initial?.datahoraconclusao ? toLocal(initial.datahoraconclusao) : "",
    status: initial?.status ?? "Pendente",
  });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function toggleProduto(id: number) {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null);
    try {
      if (initial) {
        const patch: EntregaUpdate = {
          datahorainicio: new Date(form.datahorainicio).toISOString(),
          status: form.status,
        };
        if (form.datahoraconclusao) patch.datahoraconclusao = new Date(form.datahoraconclusao).toISOString();
        await entregasApi.patch(initial.id_entrega, patch);
        // Associate new products if any selected
        if (selectedIds.length > 0) await entregasApi.associarProdutos(initial.id_entrega, selectedIds);
      } else {
        const body: EntregaInput = {
          datahorainicio: new Date(form.datahorainicio).toISOString(),
          status: form.status,
          id_empresa: empresaId,
          produto_ids: selectedIds,
        };
        await entregasApi.criar(body);
      }
      onSave();
    } catch (e: unknown) { setErr(e instanceof Error ? e.message : "Erro"); }
    finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FormRow>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <div>
            <label>Data/Hora Envio</label>
            <input className="input" type="datetime-local" required
              value={form.datahorainicio}
              onChange={e => setForm(p => ({ ...p, datahorainicio: e.target.value }))} />
          </div>
          <div>
            <label>Previsão Conclusão</label>
            <input className="input" type="datetime-local"
              value={form.datahoraconclusao}
              onChange={e => setForm(p => ({ ...p, datahoraconclusao: e.target.value }))} />
          </div>
        </div>
        <div>
          <label>Status</label>
          <select className="input" value={form.status}
            onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
            {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>

        {/* Produtos livres para selecionar */}
        <div>
          <label>
            {initial ? "Adicionar produtos livres a esta entrega" : "Selecionar produtos para despachar"}
            <span style={{ color: "var(--muted)", fontWeight: 400, marginLeft: "0.25rem" }}>(opcional)</span>
          </label>
          {produtosLivres.length === 0
            ? <div style={{ background: "var(--bg)", borderRadius: "0.5rem", padding: "0.75rem 1rem",
                color: "var(--muted)", fontSize: "0.875rem", textAlign: "center" }}>
                Nenhum produto livre disponível. Cadastre produtos primeiro.
              </div>
            : <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem", maxHeight: "12rem", overflowY: "auto" }}>
                {produtosLivres.map(p => {
                  const selected = selectedIds.includes(p.id_produto);
                  return (
                    <div key={p.id_produto}
                      onClick={() => toggleProduto(p.id_produto)}
                      style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        padding: "0.625rem 0.875rem", borderRadius: "0.5rem", cursor: "pointer",
                        border: `2px solid ${selected ? "var(--accent)" : "var(--card-border)"}`,
                        background: selected ? "var(--accent-light)" : "var(--bg)",
                        transition: "all 0.15s",
                      }}>
                      <div>
                        <p style={{ fontWeight: 700, fontSize: "0.9rem" }}>{p.nome_produto}</p>
                        <p style={{ fontSize: "0.75rem", color: "var(--muted)" }}>{p.categoria} · {p.peso} kg</p>
                      </div>
                      <div style={{ width: "1.25rem", height: "1.25rem", borderRadius: "50%",
                        background: selected ? "var(--accent)" : "transparent",
                        border: `2px solid ${selected ? "var(--accent)" : "var(--card-border)"}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "0.625rem", color: "#0d0d0d", fontWeight: 800 }}>
                        {selected && "✓"}
                      </div>
                    </div>
                  );
                })}
              </div>
          }
          {selectedIds.length > 0 && (
            <p style={{ fontSize: "0.8125rem", color: "var(--accent)", fontWeight: 700, marginTop: "0.375rem" }}>
              {selectedIds.length} produto{selectedIds.length > 1 ? "s" : ""} selecionado{selectedIds.length > 1 ? "s" : ""}
            </p>
          )}
        </div>

        {err && <p style={{ color: "#991b1b", fontSize: "0.875rem" }}>⚠️ {err}</p>}
        <BtnRow onCancel={onClose} saving={saving} label={initial ? "Atualizar" : "Criar Entrega"} />
      </FormRow>
    </form>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

type Tab = "entregas" | "produtos" | "consumidores";
type ModalState =
  | { type: "nova-entrega" }
  | { type: "editar-entrega";     entrega: Entrega }
  | { type: "novo-produto" }
  | { type: "editar-produto";     produto: Produto }
  | { type: "novo-consumidor" }
  | { type: "editar-consumidor";  consumidor: Consumidor };

export default function EmpresaDashboardPage() {
  const router = useRouter();
  const [empresa, setEmpresa]           = useState<Empresa | null>(null);
  const [entregas, setEntregas]         = useState<Entrega[]>([]);
  const [produtos, setProdutos]         = useState<Produto[]>([]);
  const [produtosLivres, setProdutosLivres] = useState<Produto[]>([]);
  const [consumidores, setConsumidores] = useState<Consumidor[]>([]);
  const [loading, setLoading]           = useState(true);
  const [tab, setTab]                   = useState<Tab>("entregas");
  const [modal, setModal]               = useState<ModalState | null>(null);
  const [confirm, setConfirm]           = useState<{ msg: string; action: () => void } | null>(null);
  const [toast, setToast]               = useState<{ msg: string; type: "success" | "error" } | null>(null);

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }

  const carregar = useCallback(async (emp: Empresa) => {
    setLoading(true);
    try {
      const [todasEntregas, todosProdutos, todosConsumidores, livres] = await Promise.all([
        entregasApi.listar(),
        produtosApi.listar(),
        consumidoresApi.listar(),
        produtosApi.livres(emp.id_empresa),
      ]);
      setEntregas(todasEntregas.filter(e => e.id_empresa === emp.id_empresa));
      setProdutos(todosProdutos.filter(p => p.id_empresa === emp.id_empresa));
      setProdutosLivres(livres);
      setConsumidores(todosConsumidores);
    } catch { showToast("Erro ao carregar dados.", "error"); }
    finally   { setLoading(false); }
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem("empresa");
    if (!raw) { router.replace("/empresa/login"); return; }
    const emp: Empresa = JSON.parse(raw);
    setEmpresa(emp);
    carregar(emp);
  }, [router, carregar]);

  function afterSave(msg = "Salvo com sucesso!") {
    setModal(null);
    showToast(msg);
    carregar(empresa!);
  }

  function askDelete(msg: string, action: () => void) {
    setConfirm({ msg, action });
  }

  async function doDelete(fn: () => Promise<unknown>, successMsg: string) {
    setConfirm(null);
    try { await fn(); showToast(successMsg); carregar(empresa!); }
    catch (e: unknown) { showToast(e instanceof Error ? e.message : "Erro.", "error"); }
  }

  if (!empresa) return null;

  // Derived
  const produtosPorEntrega = (id: number) => produtos.filter(p => p.id_entrega === id);
  const consumidorNome     = (id: number) => consumidores.find(c => c.id_consumidor === id)?.nome ?? `#${id}`;

  const tabCfg = [
    { key: "entregas"     as Tab, label: "🚁 Entregas",     count: entregas.length },
    { key: "produtos"     as Tab, label: "📦 Produtos",     count: produtos.length },
    { key: "consumidores" as Tab, label: "👤 Consumidores", count: consumidores.length },
  ];

  const addLabel: Record<Tab, string> = {
    entregas:      "+ Nova Entrega",
    produtos:      "+ Novo Produto",
    consumidores:  "+ Novo Consumidor",
  };

  // Hint shown when tab needs prerequisite
  const tabHint: Record<Tab, string | null> = {
    entregas:      produtosLivres.length === 0 && produtos.length === 0 ? "Cadastre produtos antes de criar uma entrega." : null,
    produtos:      consumidores.length === 0 ? "Cadastre um consumidor antes de adicionar produtos." : null,
    consumidores:  null,
  };

  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh", paddingBottom: "3rem" }}>

      {/* Header */}
      <header style={{ background: "var(--card)", borderBottom: "1px solid var(--card-border)",
        padding: "0.875rem 1.25rem", display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 10 }}>
        <div>
          <p style={{ fontSize: "0.625rem", fontWeight: 700, color: "var(--accent)",
            textTransform: "uppercase", letterSpacing: "0.12em" }}>Drone Express</p>
          <h1 style={{ fontSize: "1rem", fontWeight: 800, letterSpacing: "-0.015em", margin: 0 }}>
            {empresa.nome_empresa}
          </h1>
        </div>
        <button className="btn btn-outline" onClick={() => { sessionStorage.removeItem("empresa"); router.push("/"); }}
          style={{ padding: "0.45rem 1rem", fontSize: "0.8125rem" }}>Sair</button>
      </header>

      <div style={{ maxWidth: "56rem", margin: "0 auto", padding: "1.25rem 1rem" }}>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "0.75rem", marginBottom: "1.25rem" }}>
          {[
            { icon: "🚁", label: "Entregas",     val: entregas.length },
            { icon: "📦", label: "Produtos",     val: produtos.length },
            { icon: "📦", label: "Livres",        val: produtosLivres.length, accent: true },
          ].map(s => (
            <div key={s.label} className="card animate-fade-up" style={{ padding: "1rem", textAlign: "center" }}>
              <p style={{ fontSize: "1.125rem" }}>{s.icon}</p>
              <p style={{ fontSize: "1.75rem", fontWeight: 900, letterSpacing: "-0.035em", lineHeight: 1.1,
                color: s.accent ? "var(--accent)" : "var(--fg)" }}>
                {loading ? "—" : s.val}
              </p>
              <p style={{ fontSize: "0.625rem", color: "var(--muted)", fontWeight: 700,
                textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Fluxo orientativo */}
        <div className="card animate-fade-up animate-fade-up-delay-1"
          style={{ marginBottom: "1.25rem", padding: "0.875rem 1.125rem",
            background: "var(--accent-light)", border: "1px solid var(--accent)" }}>
          <p style={{ fontSize: "0.6875rem", fontWeight: 800, color: "var(--accent)",
            textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "0.5rem" }}>
            Fluxo de trabalho
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            {[
              { n: "1", label: "Cadastra Consumidor", tab: "consumidores" as Tab },
              { n: "2", label: "Cadastra Produto", tab: "produtos" as Tab },
              { n: "3", label: "Cria Entrega + seleciona produtos", tab: "entregas" as Tab },
            ].map((step, i, arr) => (
              <div key={step.n} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <button onClick={() => setTab(step.tab)} style={{
                  display: "inline-flex", alignItems: "center", gap: "0.375rem",
                  background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                  <span style={{ width: "1.375rem", height: "1.375rem", borderRadius: "50%",
                    background: "var(--primary)", color: "var(--primary-text)", display: "flex",
                    alignItems: "center", justifyContent: "center", fontSize: "0.6875rem", fontWeight: 900 }}>
                    {step.n}
                  </span>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--fg)",
                    textDecoration: "underline", textDecorationColor: "var(--accent)", textUnderlineOffset: "3px" }}>
                    {step.label}
                  </span>
                </button>
                {i < arr.length - 1 && <span style={{ color: "var(--muted)", fontSize: "0.75rem" }}>→</span>}
              </div>
            ))}
          </div>
        </div>

        {/* Tab bar + Add */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
          marginBottom: "1rem", gap: "0.75rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: "0.25rem", background: "var(--card)",
            border: "1px solid var(--card-border)", borderRadius: "var(--radius-full)", padding: "0.25rem" }}>
            {tabCfg.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                padding: "0.5rem 0.875rem", borderRadius: "var(--radius-full)", border: "none",
                cursor: "pointer", fontWeight: 700, fontSize: "0.8125rem",
                background: tab === t.key ? "var(--primary)" : "transparent",
                color: tab === t.key ? "var(--primary-text)" : "var(--muted)",
                transition: "all 0.15s", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                {t.label}
                <span style={{ background: tab === t.key ? "rgba(255,255,255,0.18)" : "var(--bg)",
                  borderRadius: "999px", padding: "0 0.35rem", fontSize: "0.6875rem", fontWeight: 800 }}>
                  {t.count}
                </span>
              </button>
            ))}
          </div>
          <button className="btn btn-accent" onClick={() => {
            if (tab === "entregas")     setModal({ type: "nova-entrega" });
            if (tab === "produtos")     setModal({ type: "novo-produto" });
            if (tab === "consumidores") setModal({ type: "novo-consumidor" });
          }} style={{ padding: "0.55rem 1.1rem", fontSize: "0.875rem" }}>
            {addLabel[tab]}
          </button>
        </div>

        {/* Hint */}
        {tabHint[tab] && (
          <div style={{ background: "#fdf3d8", border: "1px solid var(--accent)", borderRadius: "0.625rem",
            padding: "0.625rem 1rem", marginBottom: "1rem", fontSize: "0.875rem", fontWeight: 500 }}>
            💡 {tabHint[tab]}
          </div>
        )}

        {loading && <p style={{ color: "var(--muted)", textAlign: "center", padding: "3rem" }}>Carregando…</p>}

        {/* ── ENTREGAS ── */}
        {!loading && tab === "entregas" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {entregas.length === 0 && (
              <div className="card" style={{ textAlign: "center", padding: "3rem", color: "var(--muted)" }}>
                <p style={{ fontSize: "2rem" }}>🚁</p>
                <p style={{ fontWeight: 600, marginTop: "0.5rem" }}>Nenhuma entrega criada</p>
                <p style={{ fontSize: "0.875rem", marginTop: "0.25rem" }}>
                  {produtos.length === 0
                    ? "Cadastre consumidores e produtos primeiro."
                    : "Clique em "  + "+ Nova Entrega" + " para despachar os produtos livres."}
                </p>
              </div>
            )}
            {entregas.map(ent => {
              const itens = produtosPorEntrega(ent.id_entrega);
              return (
                <div key={ent.id_entrega} className="card animate-fade-up"
                  style={{ padding: "1rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.875rem" }}>

                  {/* Top row */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 700,
                        textTransform: "uppercase", letterSpacing: "0.05em" }}>Código de Rastreio</p>
                      <p style={{ fontFamily: "var(--font-geist-mono)", fontWeight: 800,
                        fontSize: "1rem", letterSpacing: "0.06em" }}>
                        {ent.codigo_rastreio}
                      </p>
                    </div>
                    <span className={statusClass(ent.status)}>{ent.status}</span>
                  </div>

                  {/* Datas */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                    <div style={{ background: "var(--bg)", borderRadius: "0.5rem", padding: "0.5rem 0.75rem" }}>
                      <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Envio</p>
                      <p style={{ fontSize: "0.875rem", fontWeight: 600 }}>{fmt(ent.datahorainicio)}</p>
                    </div>
                    <div style={{ background: "var(--bg)", borderRadius: "0.5rem", padding: "0.5rem 0.75rem" }}>
                      <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Conclusão</p>
                      <p style={{ fontSize: "0.875rem", fontWeight: 600 }}>{fmt(ent.datahoraconclusao)}</p>
                    </div>
                  </div>

                  {/* Itens vinculados */}
                  {itens.length > 0 && (
                    <div>
                      <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 700,
                        textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "0.375rem" }}>
                        Itens ({itens.length})
                      </p>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                        {itens.map(p => (
                          <div key={p.id_produto} style={{ display: "flex", justifyContent: "space-between",
                            alignItems: "center", background: "var(--bg)", borderRadius: "0.4rem",
                            padding: "0.4rem 0.75rem" }}>
                            <div>
                              <span style={{ fontWeight: 700, fontSize: "0.875rem" }}>{p.nome_produto}</span>
                              <span style={{ fontSize: "0.75rem", color: "var(--muted)", marginLeft: "0.5rem" }}>
                                {p.categoria}
                              </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                              <span style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                                → {consumidorNome(p.id_consumidor)}
                              </span>
                              <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--accent)" }}>
                                {p.peso} kg
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button className="btn btn-outline" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem" }}
                      onClick={() => setModal({ type: "editar-entrega", entrega: ent })}>
                      ✏️ Editar
                    </button>
                    <button className="btn" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem",
                      background: "#fee2e2", color: "#991b1b", border: "none" }}
                      onClick={() => askDelete(`Excluir entrega ${ent.codigo_rastreio}? Os produtos voltam para "livres".`,
                        () => doDelete(() => entregasApi.deletar(ent.id_entrega), "Entrega excluída."))}>
                      🗑️ Excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── PRODUTOS ── */}
        {!loading && tab === "produtos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {produtos.length === 0 && (
              <div className="card" style={{ textAlign: "center", padding: "3rem", color: "var(--muted)" }}>
                <p style={{ fontSize: "2rem" }}>📦</p>
                <p style={{ fontWeight: 600, marginTop: "0.5rem" }}>Nenhum produto cadastrado</p>
                <p style={{ fontSize: "0.875rem", marginTop: "0.25rem" }}>
                  Clique em "+ Novo Produto" para registrar um item para envio.
                </p>
              </div>
            )}
            {produtos.map(p => {
              const livre = p.id_entrega === null;
              return (
                <div key={p.id_produto} className="card animate-fade-up"
                  style={{ padding: "1rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <p style={{ fontWeight: 800, fontSize: "1rem" }}>{p.nome_produto}</p>
                      <p style={{ fontSize: "0.8125rem", color: "var(--muted)", marginTop: "0.1rem" }}>
                        {p.categoria} · {p.peso} kg
                      </p>
                    </div>
                    <span className={`badge ${livre ? "badge-pendente" : "badge-transito"}`}>
                      {livre ? "📦 Livre" : `🚁 Entrega #${p.id_entrega}`}
                    </span>
                  </div>
                  <div style={{ background: "var(--bg)", borderRadius: "0.5rem", padding: "0.5rem 0.75rem",
                    display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span style={{ fontSize: "0.875rem" }}>👤</span>
                    <div>
                      <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Destinatário</p>
                      <p style={{ fontSize: "0.875rem", fontWeight: 600 }}>{consumidorNome(p.id_consumidor)}</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button className="btn btn-outline" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem" }}
                      onClick={() => setModal({ type: "editar-produto", produto: p })}>
                      ✏️ Editar
                    </button>
                    <button className="btn" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem",
                      background: "#fee2e2", color: "#991b1b", border: "none" }}
                      onClick={() => askDelete(`Excluir produto "${p.nome_produto}"?`,
                        () => doDelete(() => produtosApi.deletar(p.id_produto), "Produto excluído."))}>
                      🗑️ Excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── CONSUMIDORES ── */}
        {!loading && tab === "consumidores" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {consumidores.length === 0 && (
              <div className="card" style={{ textAlign: "center", padding: "3rem", color: "var(--muted)" }}>
                <p style={{ fontSize: "2rem" }}>👤</p>
                <p style={{ fontWeight: 600, marginTop: "0.5rem" }}>Nenhum consumidor cadastrado</p>
                <p style={{ fontSize: "0.875rem", marginTop: "0.25rem" }}>
                  Cadastre os destinatários antes de registrar produtos.
                </p>
              </div>
            )}
            {consumidores.map(c => {
              const qtd = produtos.filter(p => p.id_consumidor === c.id_consumidor).length;
              return (
                <div key={c.id_consumidor} className="card animate-fade-up"
                  style={{ padding: "1rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <p style={{ fontWeight: 800, fontSize: "1rem" }}>{c.nome}</p>
                      {c.email && <p style={{ fontSize: "0.8125rem", color: "var(--muted)", marginTop: "0.1rem" }}>{c.email}</p>}
                    </div>
                    {qtd > 0 && (
                      <span className="badge badge-entregue">{qtd} produto{qtd > 1 ? "s" : ""}</span>
                    )}
                  </div>
                  <div style={{ background: "var(--bg)", borderRadius: "0.5rem", padding: "0.5rem 0.75rem",
                    display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span>📞</span>
                    <p style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{c.telefone}</p>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button className="btn btn-outline" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem" }}
                      onClick={() => setModal({ type: "editar-consumidor", consumidor: c })}>
                      ✏️ Editar
                    </button>
                    <button className="btn" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem",
                      background: "#fee2e2", color: "#991b1b", border: "none" }}
                      onClick={() => askDelete(`Excluir ${c.nome}? Os produtos vinculados também serão removidos.`,
                        () => doDelete(() => consumidoresApi.deletar(c.id_consumidor), "Consumidor excluído."))}>
                      🗑️ Excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {modal?.type === "nova-entrega" && (
        <Modal title="Nova Entrega" onClose={() => setModal(null)}>
          <EntregaForm empresaId={empresa.id_empresa} produtosLivres={produtosLivres}
            consumidores={consumidores} onSave={() => afterSave("Entrega criada!")} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "editar-entrega" && (
        <Modal title={`Editar · ${modal.entrega.codigo_rastreio}`} onClose={() => setModal(null)}>
          <EntregaForm empresaId={empresa.id_empresa} initial={modal.entrega}
            produtosLivres={produtosLivres} consumidores={consumidores}
            onSave={() => afterSave("Entrega atualizada!")} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "novo-produto" && (
        <Modal title="Novo Produto" onClose={() => setModal(null)}>
          <ProdutoForm empresaId={empresa.id_empresa} consumidores={consumidores}
            onSave={() => afterSave("Produto cadastrado!")} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "editar-produto" && (
        <Modal title={`Editar · ${modal.produto.nome_produto}`} onClose={() => setModal(null)}>
          <ProdutoForm empresaId={empresa.id_empresa} consumidores={consumidores}
            initial={modal.produto} onSave={() => afterSave("Produto atualizado!")} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "novo-consumidor" && (
        <Modal title="Novo Consumidor" onClose={() => setModal(null)}>
          <ConsumidorForm onSave={() => afterSave("Consumidor cadastrado!")} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "editar-consumidor" && (
        <Modal title={`Editar · ${modal.consumidor.nome}`} onClose={() => setModal(null)}>
          <ConsumidorForm initial={modal.consumidor}
            onSave={() => afterSave("Consumidor atualizado!")} onClose={() => setModal(null)} />
        </Modal>
      )}

      {confirm && <Confirm msg={confirm.msg} onConfirm={confirm.action} onCancel={() => setConfirm(null)} />}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  );
}