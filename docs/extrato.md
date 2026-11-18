# Extrato mensal

Cada gasto possui uma data de lançamento, selecionada no formulário de cadastro ou edição. O campo começa preenchido com a data atual, mas pode ser alterado para registrar quando o gasto realmente ocorreu.

Na tela de gastos, escolha mês e ano e selecione **Consultar extrato**. A tela lista todos os gastos daquele período, do mais recente para o mais antigo, mostra a data em cada item e calcula o total mensal. Períodos sem lançamentos mostram total zero.

Depois da consulta, **Salvar em PDF** baixa diretamente um arquivo `extrato-AAAA-MM.pdf` do endpoint autenticado `GET /gastos/extrato.pdf?mes=11&ano=2026`. O PDF contém o período, os gastos ordenados por data e o total, sem abrir a caixa de impressão. **Compartilhar** envia o período, lançamentos e total pelo menu nativo do dispositivo. Em navegadores sem Web Share, copia o conteúdo do extrato para a área de transferência.

A API oferece a mesma consulta. O período é calculado como início do mês, inclusivo, até o início do mês seguinte, exclusivo:

```http
GET /gastos?mes=11&ano=2026
```

Os parâmetros `mes` e `ano` são obrigatórios em conjunto. O mês deve estar entre 1 e 12. Para consultar outro período, altere os dois valores. Também é possível incluir paginação, por exemplo `GET /gastos?mes=11&ano=2026&page=1&limit=20`.

A data de cada gasto é exibida explicitamente como `dd/mm/aaaa` (dia/mês/ano). Ao criar um lançamento, a interface começa com a data atual; no JSON da API, informe `data` em formato `AAAA-MM-DD`.

Para verificar manualmente, cadastre dois gastos com datas de meses diferentes, por exemplo `2026-11-04` e `2026-10-15`. Consulte novembro e outubro na tela para confirmar que cada item fica no período correto e que o total corresponde à soma dos itens mostrados. A mesma verificação pode ser feita no REST Client em `requests.http`.

Gastos antigos não tinham data de ocorrência, então a migração os mantém sem data em vez de inventar uma. Edite cada lançamento antigo e informe a data real para que apareça no mês correto do extrato.

Para atualizar um banco de desenvolvimento:

```bash
npx prisma db push
```
