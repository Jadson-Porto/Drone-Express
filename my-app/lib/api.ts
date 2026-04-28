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

export interface Consumidor {
  id_consumidor: number;
  nome:     string;
  telefone: string;
  email:    string | null;
}

export interface Empresa {
  id_empresa:   number;
  nome_empresa: string;
  email:        string;
  cnpj:         string;
  telefone:     string;
}

export interface Produto {
  id_produto:    number;
  nome_produto:  string;
  peso:          number;
  categoria:     string;
  id_consumidor: number;
  id_entrega:    number | null;  // null = produto livre, ainda não despachado
  id_empresa:    number;
}

export interface Entrega {
  id_entrega:        number;
  codigo_rastreio:   string;
  datahorainicio:    string;
  datahoraconclusao: string | null;
  status:            string;
  id_empresa:        number;
  nome_empresa:      string;   // já vem resolvido do backend
}

export interface RastreioPublic {
  codigo_rastreio:   string;
  status:            string;
  nome_empresa:      string;
  datahorainicio:    string;
  datahoraconclusao: string | null;
  produtos: { nome_produto: string; peso: number; categoria: string }[];
}

// ─── Input types ──────────────────────────────────────────────────────────────

export type ConsumidorInput  = { nome: string; telefone: string; email?: string };
export type ConsumidorUpdate = Partial<ConsumidorInput>;

export type EmpresaInput  = { nome_empresa: string; email: string; cnpj: string; telefone: string; senha: string };
export type EmpresaUpdate = Partial<EmpresaInput>;

// Produto não recebe id_entrega na criação — nasce livre
export type ProdutoInput  = { nome_produto: string; peso: number; categoria: string; id_consumidor: number; id_empresa: number };
export type ProdutoUpdate = Partial<Omit<ProdutoInput, "id_empresa">>;

// Entrega recebe lista de produto_ids para já associar na criação
export type EntregaInput  = { datahorainicio: string; status: string; id_empresa: number; produto_ids: number[] };
export type EntregaUpdate = Partial<{ datahorainicio: string; datahoraconclusao: string; status: string }>;

// ─── Consumidores ─────────────────────────────────────────────────────────────

export const consumidoresApi = {
  listar:    ()                               => request<{ consumidores: Consumidor[] }>("/consumidores/").then(r => r.consumidores),
  criar:     (b: ConsumidorInput)             => request<Consumidor>("/consumidores/", { method: "POST",  body: JSON.stringify(b) }),
  atualizar: (id: number, b: ConsumidorInput) => request<Consumidor>(`/consumidores/${id}`, { method: "PUT",   body: JSON.stringify(b) }),
  patch:     (id: number, b: ConsumidorUpdate)=> request<Consumidor>(`/consumidores/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  deletar:   (id: number)                     => request<{ message: string }>(`/consumidores/${id}`, { method: "DELETE" }),
};

// ─── Empresas ─────────────────────────────────────────────────────────────────

export const empresasApi = {
  listar:    ()                              => request<{ empresas: Empresa[] }>("/empresas/").then(r => r.empresas),
  criar:     (b: EmpresaInput)               => request<Empresa>("/empresas/", { method: "POST",  body: JSON.stringify(b) }),
  atualizar: (id: number, b: EmpresaInput)   => request<Empresa>(`/empresas/${id}`, { method: "PUT",   body: JSON.stringify(b) }),
  patch:     (id: number, b: EmpresaUpdate)  => request<Empresa>(`/empresas/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  deletar:   (id: number)                    => request<{ message: string }>(`/empresas/${id}`, { method: "DELETE" }),
  login: async (email: string, _senha: string): Promise<Empresa> => {
    const lista = await empresasApi.listar();
    const empresa = lista.find(e => e.email === email);
    if (!empresa) throw new Error("Empresa não encontrada");
    return empresa;
  },
};

// ─── Produtos ─────────────────────────────────────────────────────────────────

export const produtosApi = {
  listar:    ()                               => request<{ Produtos: Produto[] }>("/produtos/").then(r => r.Produtos),
  livres:    (empresa_id: number)             => request<{ Produtos: Produto[] }>(`/produtos/?empresa_id=${empresa_id}&livres=true`).then(r => r.Produtos),
  criar:     (b: ProdutoInput)                => request<Produto>("/produtos/", { method: "POST",  body: JSON.stringify(b) }),
  atualizar: (id: number, b: ProdutoInput)    => request<Produto>(`/produtos/${id}`, { method: "PUT",   body: JSON.stringify(b) }),
  patch:     (id: number, b: ProdutoUpdate)   => request<Produto>(`/produtos/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  deletar:   (id: number)                     => request<{ message: string }>(`/produtos/${id}`, { method: "DELETE" }),
};

// ─── Entregas ─────────────────────────────────────────────────────────────────

export const entregasApi = {
  listar:           ()                                  => request<{ entregas: Entrega[] }>("/entregas/").then(r => r.entregas),
  criar:            (b: EntregaInput)                   => request<Entrega>("/entregas/", { method: "POST",  body: JSON.stringify(b) }),
  patch:            (id: number, b: EntregaUpdate)      => request<Entrega>(`/entregas/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  deletar:          (id: number)                        => request<{ message: string }>(`/entregas/${id}`, { method: "DELETE" }),
  associarProdutos: (id: number, produto_ids: number[]) => request<Entrega>(`/entregas/${id}/produtos`, { method: "POST", body: JSON.stringify({ produto_ids }) }),
  rastrear:         (codigo: string)                    => request<RastreioPublic>(`/entregas/rastrear/${codigo.toUpperCase()}`),
};