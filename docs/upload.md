# B4.1 - Upload de Arquivos

O MoneyUp recebe imagens de comprovantes vinculadas a gastos autenticados. Os formatos aceitos são JPEG, PNG, GIF e WebP; o tamanho máximo é 2 MB. Cada gasto também possui uma data de ocorrência, usada no [extrato mensal](extrato.md).

## 1. Configuração do upload com Multer

`src/middlewares/uploadImage.ts` usa `multer.diskStorage` para gravar em `uploads/`, renomeia cada arquivo com UUID e extensão derivada do MIME aceito, limita a um arquivo e a 2 MB e rejeita tipos não permitidos. O nome original do cliente não é usado no caminho. A pasta é ignorada pelo Git.

Arquivos grandes, tipo incorreto ou erro de campo recebem HTTP 400 com mensagem específica. O armazenamento só aceita o campo multipart `arquivo`.

## 2. Rotas de upload protegidas

- `POST /gastos/:id/imagem` envia a primeira imagem e responde 201.
- `PUT /gastos/:id/imagem` substitui a imagem existente e responde 200.

Ambas executam `requireAuth` antes do middleware Multer, validam o ID, conferem se o gasto pertence ao usuário autenticado e só então processam o arquivo. Sem token a resposta é 401; sem propriedade do recurso, 403; gasto inexistente, 404.

## 3. Persistência e associação ao usuário

O modelo Prisma `Gasto` tem `imagem String?` e `data DateTime?`; o caminho público e a data são salvos no mesmo registro do gasto. `PUT` atualiza as colunas do gasto, não cria outro. O arquivo anterior é removido após a troca, e o arquivo associado é removido ao apagar o gasto. As migrations estão em `prisma/migrations/20261027120000_add_gasto_imagem/migration.sql` e `prisma/migrations/20261104120000_add_data_gasto/migration.sql`.

O Express serve os arquivos de `uploads/` em `/uploads`, com `X-Content-Type-Options: nosniff`. A pasta é conteúdo estático; o acesso ao caminho não exige token.

Para sincronizar um banco de desenvolvimento já existente, seguindo o fluxo usado pelo projeto:

```bash
npx prisma db push
```

Em ambientes que já adotam histórico de migrations, aplique a migration nova uma única vez após alinhar o histórico do banco.

## 4. Testes das rotas

`tests/gastos.test.ts` valida token ausente (401), envio válido (201), substituição (200 e mesmo ID), leitura pública do caminho, rejeição de MIME não permitido (400) e limite de tamanho (400). A substituição também confirma que o arquivo anterior deixa de existir.

Execute:

```bash
npm test -- --run tests/gastos.test.ts
```

Os exemplos para REST Client no VS Code estão em `requests.http`. Execute primeiro o cadastro e o login nomeado `loginB32`; o token é obtido dinamicamente dessa resposta. Substitua os caminhos `./comprovante.png` e `./comprovante-atualizado.png` por imagens existentes e use o ID de um gasto pertencente ao usuário autenticado.

## 5. Upload e exibição no frontend

`frontend/tela2.html` apresenta a data do gasto e um seletor de arquivo com `accept` para os formatos permitidos. A data começa no dia atual e pode ser alterada. `frontend/js/cadastro.mjs` mostra uma prévia local, salva o gasto em JSON e, se uma imagem foi selecionada, envia `FormData` pelo endpoint de imagem com o token. O navegador define automaticamente o `Content-Type` multipart e seu boundary; o código não define esse cabeçalho manualmente. Ao editar, a data e a imagem atual são exibidas; uma nova imagem substitui a anterior. `frontend/js/lista.mjs` mostra data e comprovante junto ao gasto.

## 6. Relação com o extrato mensal

O campo `data` identifica o mês e ano do gasto; a imagem de comprovante não determina a data. A tela do extrato consulta `GET /gastos?mes=<mês>&ano=<ano>` e mostra os itens com seus comprovantes e a soma do período. A data, o caminho da imagem e o restante das informações pertencem ao mesmo registro `Gasto`.

## Resumo para apresentação

O formulário envia o comprovante no campo `arquivo`; `requireAuth` autentica e Multer valida e grava um arquivo com nome aleatório dentro de `uploads/`. O controller confere a propriedade do gasto e salva `/uploads/<UUID>.<extensão>` na coluna `Gasto.imagem`. O mesmo registro contém `Gasto.data`, que define em qual consulta mensal ele aparece. O Express publica a pasta, e o frontend usa o caminho retornado para exibir a imagem. As rotas JSON existentes permanecem compatíveis; se a data não vier no `POST`, o controller usa a data atual.
