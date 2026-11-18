export interface GastoCreateInput {
  nome: string;
  valor: number;
  usuario?: string;
  usuarioId?: number;
  categoriaId: number;
  formaPagamentoId: number;
  data: Date;
}

export type AuthenticatedGastoCreateInput = Omit<
  GastoCreateInput,
  "usuario" | "usuarioId"
> & { usuarioId: number };

export interface GastoUpdateInput {
  nome?: string;
  valor?: number;
  imagem?: string | null;
  data?: Date;
}

export interface GastoResponse {
  id: number;
  nome: string;
  valor: number;
  imagem: string | null;
  data: Date | null;
  usuario: {
    id: number;
    nome: string;
    email?: string | null;
  };
  categoria: {
    id: number;
    nome: string;
  };
  formaPagamento: {
    id: number;
    nome: string;
  };
}
