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

function statusClass(status: string) {
  const s = status.toLowerCase();
  if (s.includes("transito") || s.includes("trânsito")) return "badge badge-transito";
  if (s.includes("entregue") || s.includes("conclu")) return "badge badge-entregue";
  if (s.includes("cancel")) return "badge badge-cancelado";
  return "badge badge-pendente";
}

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function toLocalDatetime(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ─── Modal ────────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: {
  title: string; onClose: () => void; children: React.ReactNode;
}) {
  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 50,
        background: "rgba(0,0,0,0.45)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "1rem",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="card animate-fade-up"
        style={{ width: "100%", maxWidth: "28rem", maxHeight: "90dvh", overflowY: "auto" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <h2 style={{ fontWeight: 800, fontSize: "1.1rem", letterSpacing: "-0.02em" }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.25rem", color: "var(--muted)", padding: "0.25rem" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

function Confirm({ msg, onConfirm, onCancel }: {
  msg: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 60,
        background: "rgba(0,0,0,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem",
      }}
    >
      <div className="card" style={{ maxWidth: "22rem", width: "100%", textAlign: "center" }}>
        <p style={{ fontWeight: 600, marginBottom: "1.25rem" }}>{msg}</p>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
          <button className="btn btn-outline" onClick={onCancel}>Cancelar</button>
          <button
            className="btn"
            style={{ background: "#c0392b", color: "#fff" }}
            onClick={onConfirm}
          >
            Excluir
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ msg, type }: { msg: string; type: "success" | "error" }) {
  return (
    <div style={{
      position: "fixed", bottom: "1.5rem", right: "1.5rem", zIndex: 70,
      padding: "0.75rem 1.25rem",
      background: type === "success" ? "#166534" : "#991b1b",
      color: "#fff",
      borderRadius: "0.625rem",
      fontWeight: 600, fontSize: "0.875rem",
      boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
      animation: "fadeUp 0.25s ease both",
    }}>
      {type === "success" ? "✅ " : "⚠️ "}{msg}
    </div>
  );
}

// ─── Forms ────────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = ["Pendente", "Em Trânsito", "Entregue", "Cancelado"];

function EntregaForm({ empresaId, initial, onSave, onClose }: {
  empresaId: number;
  initial?: Entrega;
  onSave: () => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<EntregaInput>({
    datahorainicio: initial ? toLocalDatetime(initial.datahorainicio) : new Date().toISOString().slice(0, 16),
    status: initial?.status ?? "Pendente",
    id_empresa: empresaId,
  });
  const [conclusao, setConclusao] = useState(
    initial?.datahoraconclusao ? toLocalDatetime(initial.datahoraconclusao) : ""
  );
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setErr(null);
    try {
      if (initial) {
        const patch: EntregaUpdate = {
          datahorainicio: new Date(form.datahorainicio).toISOString(),
          status: form.status,
        };
        if (conclusao) patch.datahoraconclusao = new Date(conclusao).toISOString();
        await entregasApi.patch(initial.id_entrega, patch);
      } else {
        await entregasApi.criar({
          ...form,
          datahorainicio: new Date(form.datahorainicio).toISOString(),
        });
      }
      onSave();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Erro");
    } finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <label>Data/Hora de Início</label>
        <input className="input" type="datetime-local"
          value={form.datahorainicio}
          onChange={(e) => setForm((p) => ({ ...p, datahorainicio: e.target.value }))}
          required />
      </div>
      <div>
        <label>Data/Hora de Conclusão (opcional)</label>
        <input className="input" type="datetime-local"
          value={conclusao}
          onChange={(e) => setConclusao(e.target.value)} />
      </div>
      <div>
        <label>Status</label>
        <select className="input" value={form.status}
          onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} required>
          {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {err && <p style={{ color: "#991b1b", fontSize: "0.875rem" }}>⚠️ {err}</p>}
      <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
        <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
          {saving ? "Salvando…" : initial ? "Atualizar" : "Criar"}
        </button>
      </div>
    </form>
  );
}

function ProdutoForm({ empresaId, entregas, consumidores, initial, onSave, onClose }: {
  empresaId: number;
  entregas: Entrega[];
  consumidores: Consumidor[];
  initial?: Produto;
  onSave: () => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<ProdutoInput>({
    nome_produto: initial?.nome_produto ?? "",
    peso: initial?.peso ?? 0,
    categoria: initial?.categoria ?? "",
    id_consumidor: initial?.id_consumidor ?? (consumidores[0]?.id_consumidor ?? 0),
    id_entrega: initial?.id_entrega ?? (entregas[0]?.id_entrega ?? 0),
    id_empresa: empresaId,
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function set(k: keyof ProdutoInput, v: string | number) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setErr(null);
    try {
      if (initial) {
        await produtosApi.atualizar(initial.id_produto, form);
      } else {
        await produtosApi.criar(form);
      }
      onSave();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Erro");
    } finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <label>Nome do Produto</label>
        <input className="input" type="text" placeholder="Ex: Notebook Dell" required
          value={form.nome_produto} onChange={(e) => set("nome_produto", e.target.value)} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <div>
          <label>Peso (kg)</label>
          <input className="input" type="number" step="0.01" min={0} required
            value={form.peso} onChange={(e) => set("peso", parseFloat(e.target.value))} />
        </div>
        <div>
          <label>Categoria</label>
          <input className="input" type="text" placeholder="Eletrônico" required
            value={form.categoria} onChange={(e) => set("categoria", e.target.value)} />
        </div>
      </div>
      <div>
        <label>Consumidor</label>
        {consumidores.length === 0
          ? <p style={{ color: "#991b1b", fontSize: "0.8125rem" }}>Nenhum consumidor cadastrado.</p>
          : <select className="input" value={form.id_consumidor}
              onChange={(e) => set("id_consumidor", parseInt(e.target.value))}>
              {consumidores.map((c) => (
                <option key={c.id_consumidor} value={c.id_consumidor}>
                  #{c.id_consumidor} — {c.nome}
                </option>
              ))}
            </select>
        }
      </div>
      <div>
        <label>Entrega</label>
        {entregas.length === 0
          ? <p style={{ color: "#991b1b", fontSize: "0.8125rem" }}>Nenhuma entrega disponível.</p>
          : <select className="input" value={form.id_entrega}
              onChange={(e) => set("id_entrega", parseInt(e.target.value))}>
              {entregas.map((en) => (
                <option key={en.id_entrega} value={en.id_entrega}>
                  #{en.id_entrega} — {en.status}
                </option>
              ))}
            </select>
        }
      </div>
      {err && <p style={{ color: "#991b1b", fontSize: "0.875rem" }}>⚠️ {err}</p>}
      <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
        <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" style={{ flex: 1 }} disabled={saving || entregas.length === 0 || consumidores.length === 0}>
          {saving ? "Salvando…" : initial ? "Atualizar" : "Criar"}
        </button>
      </div>
    </form>
  );
}

function ConsumidorForm({ initial, onSave, onClose }: {
  initial?: Consumidor;
  onSave: () => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    nome: initial?.nome ?? "",
    email: initial?.email ?? "",
    senha: "",
    contato_email: initial?.contato.email ?? "",
    contato_telefone: initial?.contato.telefone ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function set(k: keyof typeof form, v: string) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setErr(null);
    const body: ConsumidorInput = {
      nome: form.nome,
      email: form.email,
      senha: form.senha || "sem_senha",
      contato: { email: form.contato_email, telefone: form.contato_telefone },
    };
    try {
      if (initial) {
        await consumidoresApi.atualizar(initial.id_consumidor, body);
      } else {
        await consumidoresApi.criar(body);
      }
      onSave();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Erro");
    } finally { setSaving(false); }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <label>Nome</label>
        <input className="input" type="text" placeholder="João Silva" required
          value={form.nome} onChange={(e) => set("nome", e.target.value)} />
      </div>
      <div>
        <label>E-mail (login)</label>
        <input className="input" type="email" placeholder="joao@email.com" required
          value={form.email} onChange={(e) => set("email", e.target.value)} />
      </div>
      {!initial && (
        <div>
          <label>Senha</label>
          <input className="input" type="password" placeholder="••••••••" required
            value={form.senha} onChange={(e) => set("senha", e.target.value)} />
        </div>
      )}
      <p style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em", margin: "0.25rem 0 -0.25rem" }}>
        Contato
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <div>
          <label>E-mail de Contato</label>
          <input className="input" type="email" placeholder="contato@email.com" required
            value={form.contato_email} onChange={(e) => set("contato_email", e.target.value)} />
        </div>
        <div>
          <label>Telefone</label>
          <input className="input" type="tel" placeholder="(11) 99999-9999" required
            value={form.contato_telefone} onChange={(e) => set("contato_telefone", e.target.value)} />
        </div>
      </div>
      {err && <p style={{ color: "#991b1b", fontSize: "0.875rem" }}>⚠️ {err}</p>}
      <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
        <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>Cancelar</button>
        <button className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
          {saving ? "Salvando…" : initial ? "Atualizar" : "Cadastrar"}
        </button>
      </div>
    </form>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

type Tab = "entregas" | "produtos" | "consumidores";
type ModalKind =
  | { type: "nova-entrega" }
  | { type: "editar-entrega"; entrega: Entrega }
  | { type: "novo-produto" }
  | { type: "editar-produto"; produto: Produto }
  | { type: "novo-consumidor" }
  | { type: "editar-consumidor"; consumidor: Consumidor };

export default function EmpresaDashboardPage() {
  const router = useRouter();
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [entregas, setEntregas] = useState<Entrega[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [consumidores, setConsumidores] = useState<Consumidor[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("entregas");
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [confirm, setConfirm] = useState<{ msg: string; action: () => void } | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  const carregar = useCallback(async (emp: Empresa) => {
    setLoading(true);
    try {
      const [todasEntregas, todosProdutos, todosConsumidores] = await Promise.all([
        entregasApi.listar(),
        produtosApi.listar(),
        consumidoresApi.listar(),
      ]);
      setEntregas(todasEntregas.filter((e) => e.id_empresa === emp.id_empresa));
      setProdutos(todosProdutos.filter((p) => p.id_empresa === emp.id_empresa));
      setConsumidores(todosConsumidores);
    } catch {
      showToast("Erro ao carregar dados da API.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem("empresa");
    if (!raw) { router.replace("/empresa/login"); return; }
    const emp: Empresa = JSON.parse(raw);
    setEmpresa(emp);
    carregar(emp);
  }, [router, carregar]);

  function handleLogout() {
    sessionStorage.removeItem("empresa");
    router.push("/");
  }

  async function handleDeleteEntrega(id: number) {
    setConfirm({
      msg: `Excluir entrega #${id}? Os produtos vinculados também serão removidos.`,
      action: async () => {
        setConfirm(null);
        try {
          await entregasApi.deletar(id);
          showToast("Entrega excluída com sucesso.");
          carregar(empresa!);
        } catch (e: unknown) {
          showToast(e instanceof Error ? e.message : "Erro ao excluir.", "error");
        }
      },
    });
  }

  async function handleDeleteProduto(id: number) {
    setConfirm({
      msg: `Excluir produto #${id}?`,
      action: async () => {
        setConfirm(null);
        try {
          await produtosApi.deletar(id);
          showToast("Produto excluído com sucesso.");
          carregar(empresa!);
        } catch (e: unknown) {
          showToast(e instanceof Error ? e.message : "Erro ao excluir.", "error");
        }
      },
    });
  }

  async function handleDeleteConsumidor(id: number) {
    setConfirm({
      msg: `Excluir consumidor #${id}? Seus produtos também serão removidos.`,
      action: async () => {
        setConfirm(null);
        try {
          await consumidoresApi.deletar(id);
          showToast("Consumidor excluído com sucesso.");
          carregar(empresa!);
        } catch (e: unknown) {
          showToast(e instanceof Error ? e.message : "Erro ao excluir.", "error");
        }
      },
    });
  }

  function afterSave() {
    setModal(null);
    showToast("Salvo com sucesso!");
    carregar(empresa!);
  }

  if (!empresa) return null;

  const tabCfg: { key: Tab; label: string; count: number }[] = [
    { key: "entregas",    label: "🚁 Entregas",    count: entregas.length },
    { key: "produtos",    label: "📦 Produtos",    count: produtos.length },
    { key: "consumidores",label: "👤 Consumidores",count: consumidores.length },
  ];

  const addLabel: Record<Tab, string> = {
    entregas: "+ Nova Entrega",
    produtos: "+ Novo Produto",
    consumidores: "+ Novo Consumidor",
  };

  function handleAdd() {
    if (tab === "entregas")     setModal({ type: "nova-entrega" });
    if (tab === "produtos")     setModal({ type: "novo-produto" });
    if (tab === "consumidores") setModal({ type: "novo-consumidor" });
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div style={{ background: "var(--bg)", minHeight: "100dvh", paddingBottom: "3rem" }}>

      {/* Header */}
      <header style={{
        background: "var(--card)", borderBottom: "1px solid var(--card-border)",
        padding: "0.875rem 1.25rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 10,
      }}>
        <div>
          <p style={{ fontSize: "0.625rem", fontWeight: 700, color: "var(--accent)", textTransform: "uppercase", letterSpacing: "0.12em" }}>
            Drone Express
          </p>
          <h1 style={{ fontSize: "1rem", fontWeight: 800, letterSpacing: "-0.015em", margin: 0 }}>
            {empresa.nome_empresa}
          </h1>
        </div>
        <button className="btn btn-outline" onClick={handleLogout}
          style={{ padding: "0.45rem 1rem", fontSize: "0.8125rem" }}>
          Sair
        </button>
      </header>

      <div style={{ maxWidth: "56rem", margin: "0 auto", padding: "1.25rem 1rem" }}>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "0.75rem", marginBottom: "1.25rem" }}>
          {[
            { icon: "🚁", label: "Entregas",    val: entregas.length },
            { icon: "📦", label: "Produtos",    val: produtos.length },
            { icon: "👤", label: "Consumidores",val: consumidores.length },
          ].map((s) => (
            <div key={s.label} className="card animate-fade-up" style={{ padding: "1rem", textAlign: "center" }}>
              <p style={{ fontSize: "1.25rem" }}>{s.icon}</p>
              <p style={{ fontSize: "1.75rem", fontWeight: 900, letterSpacing: "-0.035em", lineHeight: 1.1 }}>
                {loading ? "—" : s.val}
              </p>
              <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {s.label}
              </p>
            </div>
          ))}
        </div>

        {/* Info empresa */}
        <div className="card animate-fade-up animate-fade-up-delay-1" style={{ marginBottom: "1.25rem", padding: "1rem 1.25rem" }}>
          <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.625rem" }}>
            Dados da empresa
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem 1.5rem" }}>
            {[
              ["E-mail", empresa.email],
              ["CNPJ", empresa.cnpj],
              ["Telefone", empresa.telefone],
              ["ID", `#${empresa.id_empresa}`],
            ].map(([k, v]) => (
              <div key={k}>
                <span style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em" }}>{k}</span>
                <p style={{ fontWeight: 600, fontSize: "0.875rem", marginTop: "0.1rem" }}>{v}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tab bar + Add button */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem", gap: "0.75rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: "0.375rem", background: "var(--card)", border: "1px solid var(--card-border)", borderRadius: "var(--radius-full)", padding: "0.25rem" }}>
            {tabCfg.map((t) => (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                padding: "0.5rem 1rem", borderRadius: "var(--radius-full)", border: "none",
                cursor: "pointer", fontWeight: 700, fontSize: "0.8125rem",
                background: tab === t.key ? "var(--primary)" : "transparent",
                color: tab === t.key ? "var(--primary-text)" : "var(--muted)",
                transition: "all 0.15s",
                display: "flex", alignItems: "center", gap: "0.375rem",
              }}>
                {t.label}
                <span style={{
                  background: tab === t.key ? "rgba(255,255,255,0.2)" : "var(--bg)",
                  borderRadius: "999px", padding: "0 0.375rem", fontSize: "0.6875rem", fontWeight: 800,
                }}>
                  {t.count}
                </span>
              </button>
            ))}
          </div>
          <button className="btn btn-accent" onClick={handleAdd}
            style={{ padding: "0.55rem 1.1rem", fontSize: "0.875rem" }}>
            {addLabel[tab]}
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <p style={{ color: "var(--muted)", textAlign: "center", padding: "3rem" }}>Carregando…</p>
        )}

        {/* ── Entregas ── */}
        {!loading && tab === "entregas" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {entregas.length === 0 && (
              <div className="card" style={{ textAlign: "center", padding: "3rem", color: "var(--muted)" }}>
                <p style={{ fontSize: "2rem" }}>🚁</p>
                <p style={{ fontWeight: 600, marginTop: "0.5rem" }}>Nenhuma entrega registrada</p>
                <p style={{ fontSize: "0.875rem", marginTop: "0.25rem" }}>Clique em "+ Nova Entrega" para começar</p>
              </div>
            )}
            {entregas.map((ent) => (
              <div key={ent.id_entrega} className="card animate-fade-up"
                style={{ padding: "1rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Entrega #{ent.id_entrega}
                    </p>
                  </div>
                  <span className={statusClass(ent.status)}>{ent.status}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  <div>
                    <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Início</p>
                    <p style={{ fontSize: "0.875rem", fontWeight: 600 }}>{fmt(ent.datahorainicio)}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Conclusão</p>
                    <p style={{ fontSize: "0.875rem", fontWeight: 600 }}>{fmt(ent.datahoraconclusao)}</p>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button className="btn btn-outline" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem" }}
                    onClick={() => setModal({ type: "editar-entrega", entrega: ent })}>
                    ✏️ Editar
                  </button>
                  <button className="btn" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem", background: "#fee2e2", color: "#991b1b", border: "none" }}
                    onClick={() => handleDeleteEntrega(ent.id_entrega)}>
                    🗑️ Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Produtos ── */}
        {!loading && tab === "produtos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {produtos.length === 0 && (
              <div className="card" style={{ textAlign: "center", padding: "3rem", color: "var(--muted)" }}>
                <p style={{ fontSize: "2rem" }}>📦</p>
                <p style={{ fontWeight: 600, marginTop: "0.5rem" }}>Nenhum produto cadastrado</p>
                <p style={{ fontSize: "0.875rem", marginTop: "0.25rem" }}>Você precisa ter uma entrega e um consumidor antes de cadastrar produtos</p>
              </div>
            )}
            {produtos.map((p) => {
              const consumidor = consumidores.find((c) => c.id_consumidor === p.id_consumidor);
              return (
                <div key={p.id_produto} className="card animate-fade-up"
                  style={{ padding: "1rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <p style={{ fontWeight: 800, fontSize: "1rem" }}>{p.nome_produto}</p>
                      <p style={{ fontSize: "0.8125rem", color: "var(--muted)", marginTop: "0.125rem" }}>
                        {p.categoria} · {p.peso} kg
                      </p>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Entrega</p>
                      <p style={{ fontWeight: 700, fontSize: "0.875rem" }}>#{p.id_entrega}</p>
                    </div>
                  </div>
                  {consumidor && (
                    <div style={{ background: "var(--bg)", borderRadius: "0.5rem", padding: "0.5rem 0.75rem" }}>
                      <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Destinatário</p>
                      <p style={{ fontSize: "0.875rem", fontWeight: 600 }}>{consumidor.nome}</p>
                      <p style={{ fontSize: "0.8125rem", color: "var(--muted)" }}>{consumidor.contato.telefone}</p>
                    </div>
                  )}
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button className="btn btn-outline" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem" }}
                      onClick={() => setModal({ type: "editar-produto", produto: p })}>
                      ✏️ Editar
                    </button>
                    <button className="btn" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem", background: "#fee2e2", color: "#991b1b", border: "none" }}
                      onClick={() => handleDeleteProduto(p.id_produto)}>
                      🗑️ Excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Consumidores ── */}
        {!loading && tab === "consumidores" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {consumidores.length === 0 && (
              <div className="card" style={{ textAlign: "center", padding: "3rem", color: "var(--muted)" }}>
                <p style={{ fontSize: "2rem" }}>👤</p>
                <p style={{ fontWeight: 600, marginTop: "0.5rem" }}>Nenhum consumidor cadastrado</p>
              </div>
            )}
            {consumidores.map((c) => (
              <div key={c.id_consumidor} className="card animate-fade-up"
                style={{ padding: "1rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <p style={{ fontWeight: 800, fontSize: "1rem" }}>{c.nome}</p>
                    <p style={{ fontSize: "0.8125rem", color: "var(--muted)", marginTop: "0.125rem" }}>{c.email}</p>
                  </div>
                  <span style={{ fontSize: "0.6875rem", color: "var(--muted)", background: "var(--bg)", borderRadius: "999px", padding: "0.2rem 0.625rem", fontWeight: 700 }}>
                    #{c.id_consumidor}
                  </span>
                </div>
                <div style={{ background: "var(--bg)", borderRadius: "0.5rem", padding: "0.5rem 0.75rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.25rem" }}>
                  <div>
                    <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Email Contato</p>
                    <p style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{c.contato.email}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Telefone</p>
                    <p style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{c.contato.telefone}</p>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button className="btn btn-outline" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem" }}
                    onClick={() => setModal({ type: "editar-consumidor", consumidor: c })}>
                    ✏️ Editar
                  </button>
                  <button className="btn" style={{ flex: 1, fontSize: "0.8125rem", padding: "0.45rem", background: "#fee2e2", color: "#991b1b", border: "none" }}
                    onClick={() => handleDeleteConsumidor(c.id_consumidor)}>
                    🗑️ Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {modal?.type === "nova-entrega" && (
        <Modal title="Nova Entrega" onClose={() => setModal(null)}>
          <EntregaForm empresaId={empresa.id_empresa} onSave={afterSave} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "editar-entrega" && (
        <Modal title={`Editar Entrega #${modal.entrega.id_entrega}`} onClose={() => setModal(null)}>
          <EntregaForm empresaId={empresa.id_empresa} initial={modal.entrega} onSave={afterSave} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "novo-produto" && (
        <Modal title="Novo Produto" onClose={() => setModal(null)}>
          <ProdutoForm empresaId={empresa.id_empresa} entregas={entregas} consumidores={consumidores}
            onSave={afterSave} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "editar-produto" && (
        <Modal title={`Editar Produto #${modal.produto.id_produto}`} onClose={() => setModal(null)}>
          <ProdutoForm empresaId={empresa.id_empresa} entregas={entregas} consumidores={consumidores}
            initial={modal.produto} onSave={afterSave} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "novo-consumidor" && (
        <Modal title="Novo Consumidor" onClose={() => setModal(null)}>
          <ConsumidorForm onSave={afterSave} onClose={() => setModal(null)} />
        </Modal>
      )}
      {modal?.type === "editar-consumidor" && (
        <Modal title={`Editar Consumidor #${modal.consumidor.id_consumidor}`} onClose={() => setModal(null)}>
          <ConsumidorForm initial={modal.consumidor} onSave={afterSave} onClose={() => setModal(null)} />
        </Modal>
      )}

      {/* Confirm */}
      {confirm && (
        <Confirm msg={confirm.msg} onConfirm={confirm.action} onCancel={() => setConfirm(null)} />
      )}

      {/* Toast */}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  );
}
