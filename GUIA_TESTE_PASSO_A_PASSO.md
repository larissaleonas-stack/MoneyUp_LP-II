# Guia de teste: cadastro, comprovantes e extrato mensal

## 1. Preparar o projeto

Na pasta do projeto, instale as dependências e configure `.env` com seu banco SQLite, JWT e configurações de e-mail:

```env
DATABASE_URL="file:./moneyup.db"
PORT=3000
JWT_SECRET=defina-um-segredo-local
JWT_EXPIRES_IN=1h
BCRYPT_SALT_ROUNDS=10
EMAIL_MODE=ethereal
```

Sincronize o schema sem recriar as tabelas e gere o cliente Prisma:

```powershell
npm install
npx prisma db push
npx prisma generate
```

`db push` preserva os registros existentes. Os gastos criados antes do campo de data podem ficar sem data; edite-os e informe a data real para incluí-los no mês correto. O comando `npm run seed` apaga gastos, categorias e formas de pagamento, então use-o apenas em um banco descartável.

## 2. Iniciar API e frontend

No primeiro terminal:

```powershell
npm run dev
```

A API deve responder em `http://localhost:3000/`.

No segundo terminal, também na raiz do projeto:

```powershell
py -m http.server 5500
```

Abra `http://localhost:5500/frontend/cadastro.html` para criar uma conta. Após o cadastro, o sistema faz login automaticamente e abre o formulário de gasto. A página de login continua disponível para acessos posteriores. A API e o frontend são servidores separados. Se a porta 5500 estiver ocupada, use outra porta e ajuste o endereço no navegador.

## 3. Testar data, comprovante e extrato pela interface

1. Abra `http://localhost:5500/frontend/tela2.html` já autenticado.
2. Crie um gasto, informe a data real e selecione opcionalmente uma imagem JPEG, PNG, GIF ou WebP de até 2 MB.
3. Crie outro gasto com uma data em um mês diferente.
4. Abra `http://localhost:5500/frontend/tela3.html`, selecione mês e ano e consulte. A tela deve exibir somente os gastos desse período, ordenados do mais recente para o mais antigo, com a soma mensal.
5. Use **Salvar em PDF**; o arquivo `extrato-AAAA-MM.pdf` deve ser baixado diretamente. Use **Compartilhar** para abrir o menu do dispositivo ou copiar os lançamentos e o total.
6. Edite um gasto antigo sem data para atribuir a data correta; consulte novamente o período para confirmar que ele aparece.

## 4. Testar a API com REST Client

Abra `requests.http`. Execute o cadastro e o login identificados como B3.2 primeiro; as requisições protegidas usam o token retornado pelo login. Substitua IDs de categoria e forma de pagamento por IDs existentes.

O arquivo contém exemplos de `POST /gastos` com `data` no formato `AAAA-MM-DD`, consulta do extrato como `GET /gastos?mes=11&ano=2026`, download PDF autenticado, upload sem token (401), upload válido (201) e substituição (200). Para os exemplos de arquivo, ajuste os caminhos para imagens existentes no computador. Não defina o `Content-Type` manualmente no frontend ao enviar `FormData`; o navegador gera o boundary multipart.

Para verificar erros, tente enviar tipo fora da lista ou arquivo maior que 2 MB; ambos devem responder 400. A consulta mensal exige `mes` e `ano` juntos, e o mês deve estar entre 1 e 12.

## 5. Executar verificações automatizadas

```powershell
npm run build
npx prisma validate
$env:DATABASE_URL = "file:./test.db"
npm test -- --run --no-file-parallelism
Remove-Item Env:DATABASE_URL
```

Os testes usam um banco descartável e verificam autenticação, upload, substituição de imagem, validação do mês/ano e filtragem do extrato. Evite apontar `DATABASE_URL` de teste para um banco com dados importantes.

## 6. Executar todos os testes com um comando

Para facilitar a execução de todos os testes, você pode usar o seguinte comando:

```powershell
npm run test:all
```

Este comando executa as verificações de build, validação do Prisma e todos os testes automatizados em sequência.

## Referências

- [docs/upload.md](docs/upload.md): requisitos e implementação do comprovante.
- [docs/extrato.md](docs/extrato.md): campo de data e consulta mensal.
- [requests.http](requests.http): requisições para REST Client.
