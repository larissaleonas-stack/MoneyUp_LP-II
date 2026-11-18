import { z } from "zod";

const positiveId = z.coerce
  .number()
  .int("Informe um número inteiro")
  .positive("O valor deve ser positivo");
const positiveAmount = z.coerce
  .number()
  .finite()
  .positive("O valor do gasto deve ser positivo");
const expenseDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "Informe uma data válida")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const gastoIdRequestSchema = z.object({
  params: z.object({ id: positiveId }),
});

export const gastoListRequestSchema = z.object({
  query: z
    .object({
      page: z
        .string()
        .regex(/^[1-9]\d*$/, "A página deve ser um inteiro positivo")
        .transform(Number)
        .optional(),
      limit: z
        .string()
        .regex(/^[1-9]\d*$/, "O limite deve ser um inteiro positivo")
        .transform(Number)
        .pipe(z.number().max(100, "O limite máximo é 100"))
        .optional(),
      mes: z
        .string()
        .regex(/^\d{1,2}$/, "O mês deve ser um inteiro entre 1 e 12")
        .transform(Number)
        .pipe(z.number().int().min(1).max(12))
        .optional(),
      ano: z
        .string()
        .regex(/^\d{4}$/, "O ano deve ter quatro dígitos")
        .transform(Number)
        .pipe(z.number().int().min(1900).max(9999))
        .optional(),
    })
    .strict()
    .refine(
      (query) => (query.mes === undefined) === (query.ano === undefined),
      {
        message: "Informe mês e ano juntos",
      },
    ),
});

export const createGastoRequestSchema = z.object({
  body: z.object({
    nome: z.string().trim().min(1, "Nome do gasto é obrigatório").max(100),
    valor: positiveAmount,
    categoriaId: positiveId,
    formaPagamentoId: positiveId,
    data: expenseDate.optional(),
  }),
});

export const updateGastoRequestSchema = z.object({
  ...gastoIdRequestSchema.shape,
  body: z
    .object({
      nome: z
        .string()
        .trim()
        .min(1, "Nome do gasto não pode ficar vazio")
        .max(100)
        .optional(),
      valor: positiveAmount.optional(),
      data: expenseDate.optional(),
    })
    .refine(
      (data) => Object.keys(data).length > 0,
      "Informe ao menos um campo para atualizar",
    ),
});
