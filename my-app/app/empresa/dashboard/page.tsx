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
