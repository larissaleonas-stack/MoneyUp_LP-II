# B4.2 - Testes automatizados

Roteiro para apresentar um caso verde e a regressão simulada: [docs/roteiro-teste-autorizacao.md](roteiro-teste-autorizacao.md).

## Estratégia

A suíte foi separada por responsabilidade:

- `tests/unit/`: funções puras, Zod, validação de data, filtro mensal e `HttpError`.
- `tests/frontend/`: módulo de autenticação no navegador com jsdom e mocks de `fetch`.
- `tests/gastos.test.ts` e `tests/auth-validation.test.ts`: testes de API com Supertest e banco SQLite descartável.
- `tests/e2e/`: fluxo completo no Chromium com Playwright.

## Testes de unidade

```powershell
npm run test:unit
```

Cobre regras de cadastro, login, gasto, data impossível, mês/ano e atualizações parciais.

## Testes front-end com Mocks

```powershell
npm run test:frontend
```

Mocka `fetch`, `sessionStorage` e `Authorization`; não abre o navegador real.

## Testes da API

```powershell
npm run test:api
```

Cobre criação, listagem, filtro, atualização, exclusão, upload, PDF, token, propriedade e respostas 400/401/403/404/409.

## Relatório de cobertura

Na raiz do projeto (a pasta que contém `package.json`), execute:

```powershell
npm run coverage
```

O Vitest executa os testes automatizados e imprime no terminal uma tabela por arquivo com linhas não cobertas. O relatório HTML detalhado fica em `coverage/index.html`. A medição inclui `src/` e `frontend/js/`, sem os pontos de inicialização do servidor e do seed. O comando falha se a cobertura global ficar abaixo do piso configurado: 60% de statements e linhas, 65% de branches e 75% de funções.

## Teste ponta a ponta

Instale o Chromium uma vez:

```powershell
npx playwright install chromium
```

Execute:

```powershell
npm run test:e2e
```

O Playwright inicia API e frontend em banco isolado, cria o usuário, entra automaticamente, cadastra um gasto datado, filtra novembro e baixa o PDF.

O relatório visual é gerado em `playwright-report/`.

## Suíte completa

```powershell
npm run build
npm run test:unit
npm run test:frontend
npm run test:api
npm run test:e2e
npx prisma validate
```

`npm test` também executa Vitest em modo serial, sem incluir os arquivos Playwright.

## Cobertura prática

- Unidade: validação isolada de regras e classes de erro.
- Front-end: armazenamento do token, login, registro e cabeçalho Authorization.
- API: integração com Express, Prisma, autenticação, upload, PDF e banco SQLite.
- Navegador: cadastro, login automático, gasto, extrato mensal e download.

## Verificação realizada

- Unitários: 11 testes aprovados.
- Front-end DOM com mocks: 4 testes aprovados.
- API com Supertest: 25 testes aprovados.
- Playwright ponta a ponta: 1 fluxo completo aprovado no Chromium.
- Cobertura Vitest consolidada: 40 testes aprovados.
- Cobertura consolidada incluindo Playwright: 41 testes aprovados.

O Playwright confirmou cadastro com login automático, abertura do formulário de gasto, seleção de categoria/pagamento, criação datada, consulta mensal, exibição da data e download do nome `extrato-2026-11.pdf`.

## Comando para todos os testes

```powershell
npm run test:all
```

Executa `test:unit`, `test:frontend`, `test:api` e `test:e2e` em sequência.
