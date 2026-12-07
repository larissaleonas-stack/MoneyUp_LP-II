# MoneyUp

Sistema de controle financeiro desenvolvido para a disciplina de Linguagem de Programação II, utilizando Node.js, Express.js, TypeScript, Prisma ORM e SQLite. O projeto inclui autenticação de usuários, upload de comprovantes e consulta de extrato por mês e ano.

## Tecnologias Utilizadas

- Node.js
- Express.js
- TypeScript
- Prisma ORM
- SQLite
- JWT (JSON Web Token)
- bcrypt
- HTML
- CSS
- JavaScript

## Estrutura do Projeto

- `src/` → controllers, models, routes, middlewares e servidor
- `frontend/` → páginas HTML e scripts JS para interface do usuário
- `prisma/` → schema do banco, migrations e seed
- `docs/` → documentação e diagramas
- `scripts/` → scripts auxiliares para testes e geração de documentação
- `tests/` → resultados de testes automáticos
- `requests.http` → testes manuais da API com REST Client

## Configuração do Projeto

### Instalar dependências

```bash
npm install
```

### Configurar variáveis de ambiente

Crie um arquivo `.env` na raiz com o conteúdo abaixo:

```env
DATABASE_URL="file:./moneyup.db"
PORT=3000
JWT_SECRET=sua_chave_secreta
JWT_EXPIRES_IN=1h
BCRYPT_SALT_ROUNDS=10
EMAIL_MODE=ethereal
```

Em desenvolvimento, `EMAIL_MODE=ethereal` cria uma conta de teste e imprime no terminal a URL de prévia da mensagem. Isso requer acesso à internet e certificados TLS confiáveis. Para envio real, configure `EMAIL_MODE=smtp` e as variáveis `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `SMTP_FROM`. Em testes automatizados, o envio fica desabilitado.

Não coloque credenciais reais no `.env.example` nem no controle de versão. O arquivo `.env` está ignorado pelo Git.

### Gerar cliente Prisma

```bash
npx prisma generate
```

### Criar/aplicar banco

```bash
npx prisma db push
npx prisma generate
```

Esse comando sincroniza o schema preservando os registros existentes. Gastos que já existiam antes do campo `data` permanecem sem data; edite-os para informar a data correta. `npm run seed` apaga gastos, categorias e formas de pagamento, então use-o apenas em banco descartável.

### Executar o projeto

```bash
npm run dev
```

Ou em modo normal:

```bash
npm start
```

A API ficará disponível em:

```txt
http://localhost:3000
```

## Funcionalidades

- Cadastro de usuários com validação de nome, e-mail e senha
- Login automático após cadastro bem-sucedido
- Login com autenticação e geração de token JWT
- Proteção de rotas autenticadas
- Cadastro, listagem, edição e exclusão de gastos
- Data de lançamento e extrato filtrado por mês e ano, com total, download direto em PDF e compartilhamento
- Associação do gasto com o usuário autenticado
- Controle de autorização para edição/exclusão
- Integração com banco SQLite via Prisma
- Frontend simples com páginas de login e registro
- Envio de e-mail de boas-vindas após cadastro
- Validação no backend e no frontend para evitar entradas inválidas
- Schemas Zod aplicados por middleware genérico em body, params e query
- Upload autenticado de comprovantes de gastos com Multer e limite de 2 MB

## Autenticação

### Endpoints

- `POST /auth/register` → cadastra um usuário
- `POST /auth/login` → autentica e retorna token
- `GET /me` → retorna dados do usuário autenticado

### Como usar o token

Depois do login, o backend retorna um JWT no corpo da resposta. Envie esse valor no header:

```http
Authorization: Bearer <token>
```

## Rotas principais

### Usuários

- `GET /usuarios`
- `GET /me`

### Gastos

- `GET /gastos`
- `GET /gastos?mes=11&ano=2026` → consulta extrato de um mês/ano
- `GET /gastos/extrato.pdf?mes=11&ano=2026` → baixa extrato em PDF (requer token)
- `POST /gastos` → cria gasto; `data` (`AAAA-MM-DD`) é opcional e assume a data atual se omitida
- `PUT /gastos/:id` → atualiza nome, valor ou data
- `DELETE /gastos/:id`
- `POST /gastos/:id/imagem` → envia/substitui imagem (`multipart/form-data`, campo `arquivo`)
- `PUT /gastos/:id/imagem` → substitui imagem do gasto existente

### Categorias e formas de pagamento

- `GET /categorias`
- `GET /formas-pagamento`

## Testes

### Atividade B3.2

O relatório com os cinco requisitos, os arquivos envolvidos e as instruções de demonstração está em [VALIDACAO_ATIVIDADE.md](VALIDACAO_ATIVIDADE.md). Os exemplos manuais correspondentes estão identificados no arquivo `requests.http`.

### Teste manual com REST Client

Abra `requests.http`. Execute o cadastro e o login nomeado `loginB32` primeiro para obter um token atual, depois teste as rotas protegidas. Use IDs de categoria e forma de pagamento existentes.

O arquivo tem exemplos de upload sem token (401), envio (201), substituição (200) e filtro de extrato por mês e ano. Para testar o upload, ajuste os caminhos para arquivos de imagem existentes.

### Script de autenticação automatizado

```bash
node scripts/test-auth-extended.mjs
```

Resultados salvos em:

```txt
tests/auth-results.txt
```

### Testes com Vitest

Use um banco descartável e execução serial dos arquivos de teste:

```powershell
$env:DATABASE_URL = "file:./test.db"
npm test -- --run --no-file-parallelism
Remove-Item Env:DATABASE_URL
```

### Atividade B4.1: upload de arquivos

A implementação, os cinco tópicos avaliados e instruções para testar com REST Client estão em [docs/upload.md](docs/upload.md). Os exemplos de upload autenticado e não autenticado estão no arquivo `requests.http`.

### Extrato mensal

Cada gasto tem data editável no cadastro. Na tela `tela3.html`, selecione mês e ano para ver lançamentos em ordem decrescente e o total. A API também aceita `GET /gastos?mes=11&ano=2026`; mês e ano devem ser enviados juntos. Veja [docs/extrato.md](docs/extrato.md).

### Abrir o frontend

A API e os arquivos HTML são servidos separadamente. Inicie `npm run dev` em um terminal e, na raiz do projeto, `py -m http.server 5500` em outro. Abra `http://localhost:5500/frontend/login.html` ou `http://localhost:5500/frontend/cadastro.html`.

## Frontend

As páginas do projeto estão em `frontend/`:

- `index.html`
- `login.html`
- `cadastro.html`
- `tela2.html`
- `tela3.html`

Os scripts estão em `frontend/js/`:

- `auth.mjs` → login, logout e token
- `cadastro.mjs` → cadastro de gastos
- `lista.mjs` → listagem e exclusão

## Modelagem do Banco

O diagrama ERD atualizado, incluindo a data do gasto e o caminho do comprovante, está em:

```txt
docs/erd.mermaid
```

## Autores

- Larissa Leona Sales
- Joyce Vitória Camilo

## Observações

- O projeto foi evoluído para incluir autenticação de usuários e controle de acesso.
- O token JWT é usado para proteger recursos sensíveis da aplicação.
- O arquivo `requests.http` é a forma mais simples de testar a API manualmente.
- O projeto também possui testes automatizados para validar fluxo de autenticação e autorização.

## Testes automatizados B4.2

O projeto separa os testes por responsabilidade:

```powershell
npm run test:unit
npm run test:frontend
npm run test:api
npm run coverage
npx playwright install chromium
npm run test:e2e
```

Os testes usam Vitest para unidade, API e DOM com jsdom, Supertest para integração HTTP e Playwright para o fluxo real no navegador. `npm run coverage` mostra a tabela por arquivo no terminal e gera o relatório HTML em `coverage/index.html`. A estratégia completa está em [docs/testes-b42.md](docs/testes-b42.md).

A suíte Vitest completa também pode ser executada com:

```powershell
npm test
```

## Guia Rápido para as Atividades B3.2 e B4.1

1. **Clone o repositório** e acesse a pasta do projeto.

   ```bash
   git clone <url-do-repositorio>
   cd moneyup
   ```

2. **Instale as dependências** do projeto.

   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente** no arquivo `.env` conforme descrito na seção de configuração do projeto.

4. **Gere o cliente Prisma** e **crie/aplique o banco de dados**.

   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Execute o projeto**.

   ```bash
   npm run dev
   ```

6. **Abra o frontend** em um servidor HTTP na porta 5500, como descrito na seção "Abrir o frontend".

7. **Realize os testes manuais** conforme descrito na seção "Teste manual com REST Client".

8. **Execute os testes automatizados** para validar a aplicação.

   ```bash
   npm run test
   ```

9. **Consulte a documentação** em `docs/` para detalhes sobre o modelo de banco de dados, testes e atividades específicas.

10. **Siga o roteiro visual** das atividades B3.2 e B4.1 disponível em `docs/` para uma orientação passo a passo.

---

## Roteiro Visual das Atividades B3.2 e B4.1

### Atividade B3.2

1. **Acesse a página de cadastro** (`frontend/cadastro.html`).
2. **Preencha o formulário** com nome, e-mail e senha válidos.
3. **Envie o formulário** e verifique se o usuário é cadastrado e redirecionado para a tela de login.
4. **Realize o login** com as credenciais cadastradas.
5. **Verifique o recebimento do e-mail de boas-vindas** na conta de e-mail utilizada no cadastro.
6. **Acesse a API** utilizando o token JWT recebido para testar as rotas autenticadas.

### Atividade B4.1

1. **Acesse a página de login** (`frontend/login.html`).
2. **Realize o login** com um usuário existente.
3. **Acesse a página de cadastro de gastos** (`frontend/cadastro.html`).
4. **Preencha o formulário** de cadastro de gastos com nome, valor e data (opcional).
5. **Envie o formulário** e verifique se o gasto é cadastrado corretamente.
6. **Acesse a lista de gastos** e verifique se o gasto cadastrado aparece na listagem.
7. **Edite e exclua gastos** para testar as funcionalidades de edição e exclusão.
8. **Teste o upload de comprovantes** de gastos, verificando o limite de tamanho e a substituição de arquivos.
9. **Consulte o extrato mensal** filtrando por mês e ano, e teste a geração do extrato em PDF.
10. **Realize testes de autorização**, tentando acessar rotas protegidas sem o token JWT e verificando as respostas da API.

---

Siga este guia rápido e o roteiro visual para completar as atividades B3.2 e B4.1 com sucesso. Consulte a documentação e os testes automatizados para garantir a qualidade e o funcionamento correto da aplicação.

---

## Roteiro Completo de Apresentação

1. **Introdução**
   - Apresentação do sistema MoneyUp: controle financeiro pessoal.
   - Tecnologias utilizadas: Node.js, Express.js, TypeScript, Prisma ORM e SQLite.

2. **Funcionalidades Principais**
   - Cadastro e autenticação de usuários.
   - Cadastro, edição e exclusão de gastos.
   - Geração de extrato mensal em PDF.

3. **Demonstração Prática**
   - Acesso ao sistema: `frontend/login.html` e `frontend/cadastro.html`.
   - Demonstração do fluxo de cadastro e login de usuário.
   - Demonstração do cadastro e gerenciamento de gastos.
   - Visualização do extrato mensal e geração do PDF.

4. **Estrutura do Projeto**
   - Visão geral das pastas e arquivos principais do projeto.
   - Destaque para a organização em `src/`, `frontend/`, `prisma/`, `docs/`, `scripts/` e `tests/`.

5. **Configuração do Ambiente**
   - Passos para instalação e configuração do projeto localmente.
   - Importância das variáveis de ambiente e do arquivo `.env`.

6. **Testes Automatizados**
   - Abordagem de testes no projeto: unitários, de integração e end-to-end.
   - Demonstração da execução dos testes e análise dos resultados.

7. **Considerações Finais**
   - Reforço sobre a importância do controle financeiro pessoal.
   - Agradecimentos e abertura para perguntas.

---

Este roteiro completo de apresentação deve guiar você por todos os aspectos importantes do sistema MoneyUp, garantindo uma demonstração clara e eficaz das suas funcionalidades e da sua estrutura técnica.
