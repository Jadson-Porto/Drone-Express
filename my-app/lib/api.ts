const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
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

export type ConsumidorInput = {
  nome: string; email: string; senha: string; contato: Contato;
};
export type ConsumidorUpdate = Partial<ConsumidorInput>;

export type EmpresaInput = {
  nome_empresa: string; email: string; cnpj: string; telefone: string; senha: string;
};
export type EmpresaUpdate = Partial<EmpresaInput>;

export type EntregaInput = {
  datahorainicio: string; status: string; id_empresa: number;
};
export type EntregaUpdate = Partial<{
  datahorainicio: string; datahoraconclusao: string; status: string;
}>;

export type ProdutoInput = {
  nome_produto: string; peso: number; categoria: string;
  id_consumidor: number; id_entrega: number; id_empresa: number;
};
export type ProdutoUpdate = Partial<ProdutoInput>;


export const consumidoresApi = {
  listar: () =>
    request<{ consumidores: Consumidor[] }>("/consumidores/").then((r) => r.consumidores),
  criar: (body: ConsumidorInput) =>
    request<Consumidor>("/consumidores/", { method: "POST", body: JSON.stringify(body) }),
  atualizar: (id: number, body: ConsumidorInput) =>
    request<Consumidor>(`/consumidores/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  patch: (id: number, body: ConsumidorUpdate) =>
    request<Consumidor>(`/consumidores/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deletar: (id: number) =>
    request<{ message: string }>(`/consumidores/${id}`, { method: "DELETE" }),
};

// ─── Produtos ────────────────────────────────────────────────────────────────────

export const produtosApi = {
  listar: () =>
    request<{ Produtos: Produto[] }>("/produtos/").then((r) => r.Produtos),
  porEntrega: async (id_entrega: number): Promise<Produto[]> => {
    const todos = await produtosApi.listar();
    return todos.filter((p) => p.id_entrega === id_entrega);
  },
  criar: (body: ProdutoInput) =>
    request<Produto>("/produtos/", { method: "POST", body: JSON.stringify(body) }),
  atualizar: (id: number, body: ProdutoInput) =>
    request<Produto>(`/produtos/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  patch: (id: number, body: ProdutoUpdate) =>
    request<Produto>(`/produtos/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deletar: (id: number) =>
    request<{ message: string }>(`/produtos/${id}`, { method: "DELETE" }),
};

// ─── Entregas ────────────────────────────────────────────────────────────────────
export const entregasApi = {
  listar: () =>
    request<{ entregas: Entrega[] }>("/entregas/").then((r) => r.entregas),
  buscarPorId: async (id: number): Promise<Entrega | null> => {
    const todas = await entregasApi.listar();
    return todas.find((e) => e.id_entrega === id) ?? null;
  },
  criar: (body: EntregaInput) =>
    request<Entrega>("/entregas/", { method: "POST", body: JSON.stringify(body) }),
  patch: (id: number, body: EntregaUpdate) =>
    request<Entrega>(`/entregas/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deletar: (id: number) =>
    request<{ message: string }>(`/entregas/${id}`, { method: "DELETE" }),
};
// ─── Empresa  ────────────────────────────────────────────────────────────────────

export const empresasApi = {
  listar: () =>
    request<{ empresas: Empresa[] }>("/empresas/").then((r) => r.empresas),
  criar: (body: EmpresaInput) =>
    request<Empresa>("/empresas/", { method: "POST", body: JSON.stringify(body) }),
  atualizar: (id: number, body: EmpresaInput) =>
    request<Empresa>(`/empresas/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  patch: (id: number, body: EmpresaUpdate) =>
    request<Empresa>(`/empresas/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deletar: (id: number) =>
    request<{ message: string }>(`/empresas/${id}`, { method: "DELETE" }),
  login: async (email: string, _senha: string): Promise<Empresa> => {
    const empresas = await empresasApi.listar();
    const empresa = empresas.find((e) => e.email === email);
    if (!empresa) throw new Error("Empresa não encontrada");
    return empresa;
  },
};