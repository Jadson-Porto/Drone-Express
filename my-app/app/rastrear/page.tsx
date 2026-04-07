"use client";

import { useState } from "react";
import Link from "next/link";
import { entregasApi, produtosApi, type Entrega, type Produto } from "@/lib/api";

type StatusKey = "pendente" | "em transito" | "entregue" | "cancelado";

function statusBadgeClass(status: string) {
  const s = status.toLowerCase();
  if (s.includes("transito") || s.includes("trânsito")) return "badge badge-transito";
  if (s.includes("entregue") || s.includes("conclu")) return "badge badge-entregue";
  if (s.includes("cancel")) return "badge badge-cancelado";
  return "badge badge-pendente";
}

function statusLabel(status: string) {
  const s = status.toLowerCase();
  if (s.includes("transito") || s.includes("trânsito")) return "🚁 Em Trânsito";
  if (s.includes("entregue") || s.includes("conclu")) return "✅ Entregue";
  if (s.includes("cancel")) return "❌ Cancelado";
  return "⏳ Pendente";
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RastrearPage() {
  const [entregaId, setEntregaId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entrega, setEntrega] = useState<Entrega | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);

  async function handleBuscar(e: React.FormEvent) {
    e.preventDefault();
    const id = parseInt(entregaId, 10);
    if (isNaN(id) || id <= 0) {
      setError("Digite um número de pedido válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setEntrega(null);
    setProdutos([]);

    try {
      const result = await entregasApi.buscarPorId(id);
      if (!result) {
        setError("Nenhuma entrega encontrada com esse número.");
        return;
      }
      setEntrega(result);
      const prods = await produtosApi.porEntrega(id);
      setProdutos(prods);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao consultar a API.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-start p-4 pt-12"
      style={{ background: "var(--bg)" }}
    >
      {/* Back */}
      <div className="w-full max-w-md mb-6 animate-fade-up">
        <Link
          href="/"
          style={{
            color: "var(--muted)",
            fontSize: "0.875rem",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
            textDecoration: "none",
          }}
        >
          ← Voltar
        </Link>
      </div>

      {/* Search card */}
      <div className="card w-full max-w-md animate-fade-up animate-fade-up-delay-1">
        <h1
          style={{
            fontSize: "1.5rem",
            fontWeight: 900,
            letterSpacing: "-0.025em",
            marginBottom: "0.25rem",
          }}
        >
          📦 Rastrear Pedido
        </h1>
        <p style={{ color: "var(--muted)", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
          Informe o número da entrega para consultar o status.
        </p>

        <form onSubmit={handleBuscar} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label htmlFor="entregaId">Número do Pedido</label>
            <input
              id="entregaId"
              className="input"
              type="number"
              min={1}
              placeholder="Ex: 42"
              value={entregaId}
              onChange={(e) => setEntregaId(e.target.value)}
              required
            />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Buscando…" : "Buscar entrega"}
          </button>
        </form>

        {error && (
          <div
            style={{
              marginTop: "1rem",
              padding: "0.75rem 1rem",
              background: "#fee2e2",
              color: "#991b1b",
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
              fontWeight: 500,
            }}
          >
            ⚠️ {error}
          </div>
        )}
      </div>

      {/* Result */}
      {entrega && (
        <div
          className="card w-full max-w-md animate-fade-up"
          style={{ marginTop: "1.25rem" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "1rem",
              marginBottom: "1.25rem",
            }}
          >
            <div>
              <p style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Entrega #{entrega.id_entrega}
              </p>
              <p style={{ fontWeight: 800, fontSize: "1.125rem", marginTop: "0.125rem" }}>
                Empresa #{entrega.id_empresa}
              </p>
            </div>
            <span className={statusBadgeClass(entrega.status)}>
              {statusLabel(entrega.status)}
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.75rem",
              marginBottom: "1.25rem",
            }}
          >
            <div
              style={{
                background: "var(--bg)",
                borderRadius: "0.625rem",
                padding: "0.75rem",
              }}
            >
              <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Início
              </p>
              <p style={{ fontSize: "0.875rem", fontWeight: 600, marginTop: "0.25rem" }}>
                {formatDate(entrega.datahorainicio)}
              </p>
            </div>
            <div
              style={{
                background: "var(--bg)",
                borderRadius: "0.625rem",
                padding: "0.75rem",
              }}
            >
              <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Conclusão
              </p>
              <p style={{ fontSize: "0.875rem", fontWeight: 600, marginTop: "0.25rem" }}>
                {formatDate(entrega.datahoraconclusao)}
              </p>
            </div>
          </div>

          {/* Produtos */}
          {produtos.length > 0 && (
            <div>
              <p
                style={{
                  fontSize: "0.75rem",
                  color: "var(--muted)",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  marginBottom: "0.625rem",
                }}
              >
                Produtos ({produtos.length})
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {produtos.map((p) => (
                  <div
                    key={p.id_produto}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: "var(--bg)",
                      borderRadius: "0.625rem",
                      padding: "0.625rem 0.875rem",
                    }}
                  >
                    <div>
                      <p style={{ fontWeight: 700, fontSize: "0.9375rem" }}>{p.nome_produto}</p>
                      <p style={{ fontSize: "0.75rem", color: "var(--muted)" }}>{p.categoria}</p>
                    </div>
                    <p style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--accent)" }}>
                      {p.peso} kg
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {produtos.length === 0 && (
            <p style={{ fontSize: "0.875rem", color: "var(--muted)", textAlign: "center", paddingTop: "0.5rem" }}>
              Nenhum produto vinculado a essa entrega.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
