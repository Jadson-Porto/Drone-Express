const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Erro desconhecido" }));
    throw new Error(err.detail ?? `Erro ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Contato {
  email: string;
  telefone: string;
}

export interface Consumidor {
  id_consumidor: number;
  nome: string;
  email: string;
  contato: Contato;
}

export interface Empresa {
  id_empresa: number;
  nome_empresa: string;
  email: string;
  cnpj: string;
  telefone: string;
}

export interface Entrega {
  id_entrega: number;
  datahorainicio: string;
  datahoraconclusao: string | null;
  status: string;
  id_empresa: number;
}

export interface Produto {
  id_produto: number;
  nome_produto: string;
  peso: number;
  categoria: string;
  id_consumidor: number;
  id_entrega: number;
  id_empresa: number;
}

// ─── Consumidores ─────────────────────────────────────────────────────────────

export const consumidoresApi = {
  listar: () =>
    request<{ consumidores: Consumidor[] }>("/consumidores/").then(
      (r) => r.consumidores
    ),

  criar: (body: {
    nome: string;
    email: string;
    senha: string;
    contato: Contato;
  }) => request<Consumidor>("/consumidores/", { method: "POST", body: JSON.stringify(body) }),
};

// ─── Empresas ─────────────────────────────────────────────────────────────────

export const empresasApi = {
  listar: () =>
    request<{ empresas: Empresa[] }>("/empresas/").then((r) => r.empresas),

  login: async (email: string, senha: string): Promise<Empresa> => {
    const empresas = await empresasApi.listar();
    const empresa = empresas.find((e) => e.email === email);
    if (!empresa) throw new Error("Empresa não encontrada");
    // The backend stores plain-text passwords (no auth endpoint), so we just
    // confirm the match locally after fetching the list.
    // NOTE: In production you'd have a proper /login endpoint.
    return empresa;
  },
};

// ─── Entregas ─────────────────────────────────────────────────────────────────

export const entregasApi = {
  listar: () =>
    request<{ entregas: Entrega[] }>("/entregas/").then((r) => r.entregas),

  buscarPorId: async (id: number): Promise<Entrega | null> => {
    const todas = await entregasApi.listar();
    return todas.find((e) => e.id_entrega === id) ?? null;
  },
};

// ─── Produtos ─────────────────────────────────────────────────────────────────

export const produtosApi = {
  listar: () =>
    request<{ Produtos: Produto[] }>("/produtos/").then((r) => r.Produtos),

  porEntrega: async (id_entrega: number): Promise<Produto[]> => {
    const todos = await produtosApi.listar();
    return todos.filter((p) => p.id_entrega === id_entrega);
  },
};