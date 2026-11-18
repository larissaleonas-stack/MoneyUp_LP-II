import prisma from "../database/prisma.js";
import type {
  GastoCreateInput,
  GastoUpdateInput,
  GastoResponse,
  AuthenticatedGastoCreateInput,
} from "../types/gasto.js";

const gastoModel = {
  async listar(
    pagination?: {
      skip: number;
      take: number;
    },
    dateRange?: { start: Date; end: Date },
  ): Promise<GastoResponse[]> {
    return await prisma.gasto.findMany({
      ...(pagination ?? {}),
      where: dateRange
        ? { data: { gte: dateRange.start, lt: dateRange.end } }
        : undefined,
      orderBy: [{ data: "desc" }, { id: "desc" }],
      include: {
        usuario: { select: { id: true, nome: true, email: true } },
        categoria: true,
        formaPagamento: true,
      },
    });
  },

  async findById(id: number): Promise<GastoResponse | null> {
    return prisma.gasto.findUnique({
      where: { id },
      include: {
        usuario: { select: { id: true, nome: true, email: true } },
        categoria: true,
        formaPagamento: true,
      },
    });
  },

  async criar(data: AuthenticatedGastoCreateInput): Promise<GastoResponse> {
    return await prisma.gasto.create({
      data: {
        nome: data.nome,
        valor: data.valor,
        usuarioId: data.usuarioId,
        categoriaId: data.categoriaId,
        formaPagamentoId: data.formaPagamentoId,
        data: data.data,
      },
      include: {
        usuario: { select: { id: true, nome: true, email: true } },
        categoria: true,
        formaPagamento: true,
      },
    });
  },

  async atualizarImagem(id: number, imagem: string): Promise<GastoResponse> {
    return await prisma.gasto.update({
      where: { id },
      data: { imagem },
      include: {
        usuario: { select: { id: true, nome: true, email: true } },
        categoria: true,
        formaPagamento: true,
      },
    });
  },

  async atualizar(id: number, data: GastoUpdateInput): Promise<GastoResponse> {
    return await prisma.gasto.update({
      where: { id },
      data: {
        nome: data.nome,
        valor: data.valor,
        imagem: data.imagem,
        data: data.data,
      },
      include: {
        usuario: { select: { id: true, nome: true, email: true } },
        categoria: true,
        formaPagamento: true,
      },
    });
  },

  async deletar(id: number): Promise<void> {
    await prisma.gasto.delete({
      where: { id },
    });
  },
};

export default gastoModel;
