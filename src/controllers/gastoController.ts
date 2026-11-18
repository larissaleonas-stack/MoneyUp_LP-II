import type { Request, Response } from "express";
import gastoModel from "../models/gastoModel.js";
import type { GastoCreateInput, GastoUpdateInput } from "../types/gasto.js";
import { HttpError } from "../errors/HttpError.js";
import type { AuthRequest } from "../middlewares/authMiddleware.js";
import { removeStoredImage } from "../middlewares/uploadImage.js";
import PDFDocument from "pdfkit";

const gastoController = {
  async listar(_req: Request, res: Response): Promise<void> {
    const query = (res.locals.validated?.query ?? {}) as {
      page?: number;
      limit?: number;
      mes?: number;
      ano?: number;
    };
    const options =
      query.page !== undefined || query.limit !== undefined
        ? {
            skip: ((query.page ?? 1) - 1) * (query.limit ?? 20),
            take: query.limit ?? 20,
          }
        : undefined;
    const dateRange =
      query.mes !== undefined && query.ano !== undefined
        ? {
            start: new Date(Date.UTC(query.ano, query.mes - 1, 1)),
            end: new Date(Date.UTC(query.ano, query.mes, 1)),
          }
        : undefined;
    const dados = await gastoModel.listar(options, dateRange);
    res.status(200).json(dados);
  },

  async baixarExtratoPdf(_req: Request, res: Response): Promise<void> {
    const query = res.locals.validated.query as {
      mes?: number;
      ano?: number;
    };
    if (query.mes === undefined || query.ano === undefined) {
      throw new HttpError(400, "Informe mês e ano para gerar o extrato");
    }

    const { mes, ano } = query;
    const dados = await gastoModel.listar(undefined, {
      start: new Date(Date.UTC(ano, mes - 1, 1)),
      end: new Date(Date.UTC(ano, mes, 1)),
    });
    const nomeMes = new Intl.DateTimeFormat("pt-BR", {
      month: "long",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(ano, mes - 1, 1)));
    const formatarData = (data: Date | null) => {
      if (!data) return "Data nao informada";
      const dia = String(data.getUTCDate()).padStart(2, "0");
      const mesData = String(data.getUTCMonth() + 1).padStart(2, "0");
      return `${dia}/${mesData}/${data.getUTCFullYear()}`;
    };
    const moeda = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    const total = dados.reduce((soma, gasto) => soma + gasto.valor, 0);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="extrato-${ano}-${String(mes).padStart(2, "0")}.pdf"`,
    );

    const pdf = new PDFDocument({ size: "A4", margin: 48 });
    pdf.pipe(res);
    pdf.fontSize(20).text("MoneyUp - Extrato de gastos");
    pdf.moveDown(0.35);
    pdf.fontSize(12).text(`Periodo: ${nomeMes} de ${ano}`);
    pdf.moveDown();

    if (dados.length === 0) {
      pdf.text("Nenhum gasto neste periodo.");
    } else {
      for (const gasto of dados) {
        pdf.fontSize(12).text(`${formatarData(gasto.data)}  |  ${gasto.nome}`, {
          continued: false,
        });
        pdf
          .fontSize(10)
          .text(
            `Valor: ${moeda.format(gasto.valor)}  |  Categoria: ${gasto.categoria.nome}  |  Pagamento: ${gasto.formaPagamento.nome}`,
          );
        pdf.moveDown(0.6);
      }
    }

    pdf.moveDown();
    pdf.fontSize(14).text(`Total do periodo: ${moeda.format(total)}`);
    pdf.end();
  },

  async criar(req: AuthRequest, res: Response): Promise<void> {
    const data = req.body as Omit<GastoCreateInput, "usuario" | "usuarioId">;

    const gasto = await gastoModel.criar({
      ...data,
      data: data.data ?? new Date(),
      usuarioId: req.user!.id,
    });
    res.status(201).json(gasto);
  },

  async atualizar(req: AuthRequest, res: Response): Promise<void> {
    const id = res.locals.validated.params.id as number;

    const data = req.body as GastoUpdateInput;

    // Ownership check
    const existente = await gastoModel.findById(id);
    if (!existente) throw new HttpError(404, "Gasto não encontrado");
    if (!req.user || req.user.id !== existente.usuario?.id)
      throw new HttpError(403, "Não autorizado");

    const gasto = await gastoModel.atualizar(id, data);
    res.status(200).json(gasto);
  },

  async uploadImagem(req: AuthRequest, res: Response): Promise<void> {
    const id = res.locals.validated.params.id as number;
    const existente = await gastoModel.findById(id);
    if (!existente) {
      if (req.file) await removeStoredImage(`/uploads/${req.file.filename}`);
      throw new HttpError(404, "Gasto não encontrado");
    }
    if (!req.user || req.user.id !== existente.usuario?.id) {
      if (req.file) await removeStoredImage(`/uploads/${req.file.filename}`);
      throw new HttpError(403, "Não autorizado");
    }
    if (!req.file)
      throw new HttpError(400, "O arquivo 'arquivo' é obrigatório");

    const imagePath = `/uploads/${req.file.filename}`;
    let gasto;
    try {
      gasto = await gastoModel.atualizarImagem(id, imagePath);
    } catch (error) {
      await removeStoredImage(imagePath);
      throw error;
    }
    await removeStoredImage(existente.imagem);
    res.status(req.method === "POST" ? 201 : 200).json(gasto);
  },

  async deletar(req: AuthRequest, res: Response): Promise<void> {
    const id = res.locals.validated.params.id as number;

    const existente = await gastoModel.findById(id);
    if (!existente) throw new HttpError(404, "Gasto não encontrado");
    if (!req.user || req.user.id !== existente.usuario?.id)
      throw new HttpError(403, "Não autorizado");

    await gastoModel.deletar(id);
    await removeStoredImage(existente.imagem);
    res.status(200).json({ mensagem: "Removido" });
  },
};

export default gastoController;
