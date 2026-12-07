# Roteiro de apresentação: teste de autorização

## Teste escolhido

**Nome:** `bloqueia usuário que não é dono do gasto`
**Tipo:** teste de API com Supertest
**Arquivo:** `tests/gastos.test.ts`

Esse caso cobre uma regra crítica da atividade B4.2: uma pessoa autenticada não pode alterar um gasto pertencente a outro usuário.

## Como explicar

> “Neste teste, a primeira conta cria um gasto. Depois, registro e autentico uma segunda conta. A segunda tenta alterar o gasto da primeira. Como ela não é a proprietária, a API deve recusar a operação com HTTP 403.”

O teste envia a atualização e verifica a resposta:

```ts
const res = await request(app)
  .put(`/gastos/${ownerGastoId}`)
  .set("Authorization", `Bearer ${login.body.token}`)
  .send({ valor: 99 });

expect(res.status).toBe(403);
```

## Versão correta: teste passando

No arquivo `src/controllers/gastoController.ts`, a regra de propriedade deve estar ativa:

```ts
if (!req.user || req.user.id !== existente.usuario?.id)
  throw new HttpError(403, "Não autorizado");
```

Execute no terminal, a partir da raiz do projeto:

```powershell
npx vitest run tests/gastos.test.ts -t "bloqueia usuário que não é dono do gasto"
```

Resultado esperado:

```text
Test Files  1 passed (1)
Tests       1 passed | 19 skipped (20)
```

Os outros casos aparecem como `skipped` porque o filtro `-t` executou somente este teste.

## Versão com falha simulada: teste detecta a regressão

Para demonstrar a utilidade do teste, comente **as duas linhas** da regra de propriedade no controller. No VS Code, selecione as duas linhas e pressione `Ctrl+/`:

```ts
// if (!req.user || req.user.id !== existente.usuario?.id)
//   throw new HttpError(403, "Não autorizado");
```

Rode novamente o mesmo comando. Sem a proteção, a API atualiza o gasto e responde `200`, mas o teste continua exigindo `403`.

Resultado esperado na simulação:

```text
AssertionError: expected 200 to be 403
Tests  1 failed | 19 skipped (20)
```

Explique ao professor: “O teste ficou vermelho porque simulamos a remoção da autorização. Assim ele prova que detectaria a regressão.”

## Restaurar após a demonstração

Selecione novamente as duas linhas comentadas e pressione `Ctrl+/`, ou remova `//` das duas. Confirme que o código voltou a ficar assim:

```ts
if (!req.user || req.user.id !== existente.usuario?.id)
  throw new HttpError(403, "Não autorizado");
```

Rode o comando mais uma vez e confirme `1 passed`. **Não salve nem envie ao GitHub a versão com a proteção comentada.**

## Observação sobre o aviso SMTP

Durante o cadastro da segunda conta, pode aparecer `ECONNREFUSED 127.0.0.1:1`. O ambiente de teste aponta deliberadamente para um SMTP indisponível. O cadastro continua, e esse aviso não representa a falha do teste de autorização.
