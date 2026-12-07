# Roteiro de apresentação - B4.1 e B4.2

## Preparação rápida

```powershell
npm install
npx prisma db push
npx prisma generate
npm run dev
```

Em outro terminal:

```powershell
py -m http.server 5500
```

## Demonstração B4.1

1. Abra `http://localhost:5500/frontend/cadastro.html`.
2. Crie uma conta; o sistema deve entrar automaticamente.
3. Crie um gasto, informe a data real e selecione uma imagem aceita.
4. Mostre a prévia do comprovante antes de salvar.
5. Abra `http://localhost:5500/frontend/tela3.html`.
6. Selecione mês e ano e consulte o extrato.
7. Mostre a data em `dd/mm/aaaa`, os gastos, o total e o comprovante.
8. Clique em **Salvar em PDF** e abra o arquivo baixado.
9. Use **Compartilhar** ou mostre que o navegador copia o extrato.

Arquivos para explicar:

- `src/middlewares/uploadImage.ts`: Multer, limites e tipos.
- `src/routes/gastoRoutes.ts`: autenticação e rotas.
- `src/controllers/gastoController.ts`: propriedade, PDF e associação.
- `prisma/schema.prisma`: campos `data` e `imagem`.
- `frontend/js/cadastro.mjs`: envio JSON e multipart.
- `frontend/js/lista.mjs`: filtro, total, compartilhamento e PDF.

## Demonstração B4.2

Explique os cinco tópicos antes de executar:

1. Unidade com `npm run test:unit`.
2. Front-end mockado com `npm run test:frontend`.
3. API com `npm run test:api`.
4. Navegador real com `npm run test:e2e`.
5. Scripts, configurações e relatório em `package.json`, `vitest.config.ts`, `playwright.config.ts` e `docs/testes-b42.md`.

Comando completo para uma validação rápida:

```powershell
npm run build
npm run test:unit
npm run test:frontend
npm run test:api
npx playwright install chromium
npm run test:e2e
```

Ou:

```powershell
npm run test:all
```

## Evidências esperadas

- 40 testes Vitest aprovados.
- 1 fluxo Playwright aprovado no Chromium.
- PDF baixado com nome `extrato-AAAA-MM.pdf`.
- Data exibida como `dd/mm/aaaa`.
- Upload aceito e substituído somente pelo proprietário autenticado.
