"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { entregasApi, produtosApi, type Empresa, type Entrega, type Produto } from "@/lib/api";

function statusBadgeClass(status: string) {
  const s = status.toLowerCase();
  if (s.includes("transito") || s.includes("trânsito")) return "badge badge-transito";
  if (s.includes("entregue") || s.includes("conclu")) return "badge badge-entregue";
  if (s.includes("cancel")) return "badge badge-cancelado";
  return "badge badge-pendente";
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

export default function EmpresaDashboardPage() {
  const router = useRouter();
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [entregas, setEntregas] = useState<Entrega[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"entregas" | "produtos">("entregas");

  const carregarDados = useCallback(async (emp: Empresa) => {
    setLoading(true);
    setError(null);
    try {
      const [todasEntregas, todosProdutos] = await Promise.all([
        entregasApi.listar(),
        produtosApi.listar(),
      ]);
      setEntregas(todasEntregas.filter((e) => e.id_empresa === emp.id_empresa));
      setProdutos(todosProdutos.filter((p) => p.id_empresa === emp.id_empresa));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao carregar dados.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem("empresa");
    if (!raw) {
      router.replace("/empresa/login");
      return;
    }
    const emp: Empresa = JSON.parse(raw);
    setEmpresa(emp);
    carregarDados(emp);
  }, [router, carregarDados]);

  function handleLogout() {
    sessionStorage.removeItem("empresa");
    router.push("/");
  }

  if (!empresa) return null;

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--bg)", paddingBottom: "3rem" }}
    >
      {/* Header */}
      <header
        style={{
          background: "var(--card)",
          borderBottom: "1px solid var(--card-border)",
          padding: "1rem 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div>
          <p
            style={{
              fontSize: "0.6875rem",
              fontWeight: 700,
              color: "var(--accent)",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
            }}
          >
            Drone Express
          </p>
          <h1
            style={{
              fontSize: "1.0625rem",
              fontWeight: 800,
              letterSpacing: "-0.015em",
              margin: 0,
            }}
          >
            {empresa.nome_empresa}
          </h1>
        </div>
        <button className="btn btn-outline" onClick={handleLogout} style={{ padding: "0.5rem 1rem", fontSize: "0.8125rem" }}>
          Sair
        </button>
      </header>

      <div style={{ maxWidth: "52rem", margin: "0 auto", padding: "1.5rem 1rem" }}>
        {/* Stats */}
        <div
          className="animate-fade-up"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "0.875rem",
            marginBottom: "1.5rem",
          }}
        >
          {[
            { label: "Entregas", value: entregas.length, icon: "🚁" },
            { label: "Produtos", value: produtos.length, icon: "📦" },
            {
              label: "Entregues",
              value: entregas.filter((e) =>
                e.status.toLowerCase().includes("entregue") ||
                e.status.toLowerCase().includes("conclu")
              ).length,
              icon: "✅",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="card"
              style={{ padding: "1rem", textAlign: "center" }}
            >
              <p style={{ fontSize: "1.25rem", marginBottom: "0.25rem" }}>{s.icon}</p>
              <p
                style={{
                  fontSize: "1.625rem",
                  fontWeight: 900,
                  letterSpacing: "-0.03em",
                  lineHeight: 1,
                }}
              >
                {loading ? "—" : s.value}
              </p>
              <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginTop: "0.125rem" }}>
                {s.label}
              </p>
            </div>
          ))}
        </div>

        {/* Info empresa */}
        <div
          className="card animate-fade-up animate-fade-up-delay-1"
          style={{ marginBottom: "1.5rem", padding: "1rem 1.25rem" }}
        >
          <p style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.625rem" }}>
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
                <span style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  {k}
                </span>
                <p style={{ fontWeight: 600, fontSize: "0.875rem", marginTop: "0.1rem" }}>{v}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div
          className="animate-fade-up animate-fade-up-delay-2"
          style={{
            display: "flex",
            gap: "0.5rem",
            marginBottom: "1rem",
            background: "var(--card)",
            border: "1px solid var(--card-border)",
            borderRadius: "var(--radius-full)",
            padding: "0.25rem",
            width: "fit-content",
          }}
        >
          {(["entregas", "produtos"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: "0.5rem 1.25rem",
                borderRadius: "var(--radius-full)",
                border: "none",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "0.875rem",
                background: tab === t ? "var(--primary)" : "transparent",
                color: tab === t ? "var(--primary-text)" : "var(--muted)",
                transition: "all 0.18s",
                textTransform: "capitalize",
              }}
            >
              {t === "entregas" ? "🚁 Entregas" : "📦 Produtos"}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div
            style={{
              padding: "0.75rem 1rem",
              background: "#fee2e2",
              color: "#991b1b",
              borderRadius: "0.5rem",
              fontSize: "0.875rem",
              fontWeight: 500,
              marginBottom: "1rem",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <p style={{ color: "var(--muted)", textAlign: "center", padding: "2rem" }}>
            Carregando dados…
          </p>
        )}

        {/* Entregas list */}
        {!loading && tab === "entregas" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {entregas.length === 0 && (
              <p style={{ color: "var(--muted)", textAlign: "center", padding: "2rem" }}>
                Nenhuma entrega encontrada para esta empresa.
              </p>
            )}
            {entregas.map((ent) => (
              <div key={ent.id_entrega} className="card animate-fade-up" style={{ padding: "1rem 1.25rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
                  <div>
                    <p style={{ fontSize: "0.75rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Entrega #{ent.id_entrega}
                    </p>
                  </div>
                  <span className={statusBadgeClass(ent.status)}>
                    {ent.status}
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  <div>
                    <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Início</p>
                    <p style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{formatDate(ent.datahorainicio)}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>Conclusão</p>
                    <p style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{formatDate(ent.datahoraconclusao)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Produtos list */}
        {!loading && tab === "produtos" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {produtos.length === 0 && (
              <p style={{ color: "var(--muted)", textAlign: "center", padding: "2rem" }}>
                Nenhum produto encontrado para esta empresa.
              </p>
            )}
            {produtos.map((p) => (
              <div key={p.id_produto} className="card animate-fade-up" style={{ padding: "1rem 1.25rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <p style={{ fontWeight: 800, fontSize: "1rem" }}>{p.nome_produto}</p>
                    <p style={{ fontSize: "0.8125rem", color: "var(--muted)", marginTop: "0.125rem" }}>
                      {p.categoria} · {p.peso} kg
                    </p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <p style={{ fontSize: "0.6875rem", color: "var(--muted)", fontWeight: 600, textTransform: "uppercase" }}>
                      Entrega
                    </p>
                    <p style={{ fontWeight: 700, fontSize: "0.875rem" }}>#{p.id_entrega}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
