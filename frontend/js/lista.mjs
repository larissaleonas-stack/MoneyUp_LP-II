import { authFetch, getUser } from "./auth.mjs";

const lista = document.getElementById("lista");
const filtros = document.getElementById("extratoFiltros");
const mesInput = document.getElementById("mesExtrato");
const anoInput = document.getElementById("anoExtrato");
const resumo = document.getElementById("extratoResumo");
const salvarPdfBtn = document.getElementById("salvarPdfBtn");
const compartilharBtn = document.getElementById("compartilharBtn");
const compartilharStatus = document.getElementById("compartilharStatus");

if (
  !lista ||
  !filtros ||
  !mesInput ||
  !anoInput ||
  !resumo ||
  !salvarPdfBtn ||
  !compartilharBtn ||
  !compartilharStatus
) {
  throw new Error("Elementos do extrato não foram encontrados");
}

const hoje = new Date();
const meses = Array.from({ length: 12 }, (_, index) => {
  const nome = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2020, index, 1)));
  return { valor: String(index + 1), nome };
});

mesInput.innerHTML = meses
  .map((mes) => `<option value="${mes.valor}">${mes.nome}</option>`)
  .join("");
const parametrosIniciais = new URLSearchParams(window.location.search);
const mesInicial = Number(parametrosIniciais.get("mes"));
const anoInicial = Number(parametrosIniciais.get("ano"));
mesInput.value = String(
  mesInicial >= 1 && mesInicial <= 12 ? mesInicial : hoje.getMonth() + 1,
);
anoInput.value = String(
  anoInicial >= 1900 && anoInicial <= 9999 ? anoInicial : hoje.getFullYear(),
);

const currentUser = getUser();
const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatarData(data) {
  if (!data) return "Data não informada";
  const date = new Date(data);
  const dia = String(date.getUTCDate()).padStart(2, "0");
  const mes = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${dia}/${mes}/${date.getUTCFullYear()}`;
}

async function carregarExtrato(event) {
  event?.preventDefault();
  salvarPdfBtn.disabled = true;
  compartilharBtn.disabled = true;
  compartilharStatus.textContent = "";
  textoCompartilhamento = "";
  const mes = Number(mesInput.value);
  const ano = Number(anoInput.value);
  if (!Number.isInteger(ano) || ano < 1900 || ano > 9999) {
    resumo.textContent = "Informe um ano válido.";
    return;
  }

  lista.replaceChildren();
  compartilharStatus.textContent = "";
  textoCompartilhamento = "";
  resumo.textContent = "Carregando extrato...";
  const parametros = new URLSearchParams({
    mes: String(mes),
    ano: String(ano),
  });
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}?${parametros}`,
  );
  const resposta = await authFetch(
    `http://localhost:3000/gastos?${parametros}`,
  );
  if (!resposta.ok) {
    resumo.textContent = "Não foi possível carregar este extrato.";
    return;
  }

  const dados = await resposta.json();
  if (!Array.isArray(dados) || dados.length === 0) {
    resumo.textContent = `Nenhum gasto em ${meses[mes - 1].nome} de ${ano}. Total: ${moeda.format(0)}`;
    textoCompartilhamento = resumo.textContent;
    lista.innerHTML = `<p class="empty-message">Nenhum gasto neste período.</p>`;
    salvarPdfBtn.disabled = false;
    compartilharBtn.disabled = false;
    return;
  }

  const total = dados.reduce((soma, gasto) => soma + gasto.valor, 0);
  resumo.textContent = `${dados.length} ${dados.length === 1 ? "gasto" : "gastos"} em ${meses[mes - 1].nome} de ${ano}. Total: ${moeda.format(total)}`;
  textoCompartilhamento = [
    `MoneyUp - Extrato de ${meses[mes - 1].nome} de ${ano}`,
    ...dados.map(
      (gasto) =>
        `${formatarData(gasto.data)} - ${gasto.nome}: ${moeda.format(gasto.valor)}`,
    ),
    `Total: ${moeda.format(total)}`,
  ].join("\n");
  salvarPdfBtn.disabled = false;
  compartilharBtn.disabled = false;

  dados.forEach((gasto) => {
    const div = document.createElement("div");
    div.className = "expense-card";

    div.innerHTML = `
      <h3>${gasto.nome}</h3>
      <p>Valor: R$ ${gasto.valor}</p>
      <p>Data: ${formatarData(gasto.data)}</p>
      <p>Usuário: ${gasto.usuario?.nome ?? "-"}</p>
      ${gasto.imagem ? `<img class="expense-image" src="http://localhost:3000${gasto.imagem}" alt="Comprovante de ${gasto.nome}">` : ""}
      <div class="badges-row">
        <span class="badge">Categoria: ${gasto.categoria?.nome ?? "-"}</span>
        <span class="badge">Pagamento: ${gasto.formaPagamento?.nome ?? "-"}</span>
      </div>
      <div class="expense-actions">
        <button class="editar">Editar</button>
        <button class="excluir">Excluir</button>
      </div>
    `;

    const botaoEditar = div.querySelector(".editar");
    const botaoExcluir = div.querySelector(".excluir");

    // Only show edit/delete if user is authenticated and is the owner
    if (!currentUser || currentUser.id !== gasto.usuario?.id) {
      botaoEditar?.remove();
      botaoExcluir?.remove();
    } else {
      botaoEditar?.addEventListener("click", () => {
        window.location.href = `tela2.html?id=${gasto.id}`;
      });

      botaoExcluir?.addEventListener("click", async () => {
        const confirmar = confirm("Deseja realmente excluir este gasto?");

        if (!confirmar) return;

        await authFetch(`http://localhost:3000/gastos/${gasto.id}`, {
          method: "DELETE",
        });

        await carregarExtrato();
      });
    }

    lista.appendChild(div);
  });
}

filtros.addEventListener("submit", carregarExtrato);
salvarPdfBtn.addEventListener("click", async () => {
  salvarPdfBtn.disabled = true;
  compartilharStatus.textContent = "Gerando PDF...";
  try {
    const mes = mesInput.value.padStart(2, "0");
    const ano = anoInput.value;
    const resposta = await authFetch(
      `http://localhost:3000/gastos/extrato.pdf?mes=${Number(mes)}&ano=${ano}`,
    );
    if (!resposta.ok) throw new Error("Não foi possível gerar o PDF.");

    const arquivo = await resposta.blob();
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement("a");
    link.href = url;
    link.download = `extrato-${ano}-${mes}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    compartilharStatus.textContent = "PDF baixado.";
  } catch (error) {
    compartilharStatus.textContent =
      error instanceof Error ? error.message : "Erro ao gerar PDF.";
  } finally {
    salvarPdfBtn.disabled = false;
  }
});
let textoCompartilhamento = "";
compartilharBtn.addEventListener("click", async () => {
  const shareData = {
    title: "Extrato de gastos MoneyUp",
    text:
      textoCompartilhamento ||
      resumo.textContent ||
      "Extrato de gastos MoneyUp.",
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
      compartilharStatus.textContent = "Extrato compartilhado.";
      return;
    }

    await navigator.clipboard.writeText(shareData.text);
    compartilharStatus.textContent = "Extrato copiado para compartilhar.";
  } catch (error) {
    if (error.name !== "AbortError") {
      compartilharStatus.textContent =
        "Não foi possível compartilhar neste navegador.";
    }
  }
});
await carregarExtrato();
