async function obterPedidos() {
  const { data, error } = await supabaseClient
    .from("pedidos")
    .select("*")
    .order("criado_em", { ascending: false });
  if (error) { console.error(error); return []; }
  return data;
}

async function renderizarPedidos() {
  const lista = document.getElementById("listaPedidos");
  const pedidos = await obterPedidos();

  if (pedidos.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhum pedido recebido ainda.</div>';
    return;
  }

  lista.innerHTML = "";
  pedidos.forEach(pedido => {
    const div = document.createElement("div");
    div.className = "pedido";

    const textoStatus =
      pedido.status === "em_separacao" ? "Em separação" :
      pedido.status === "separado" ? "Separado" :
      pedido.status === "a_caminho" ? "A caminho" :
      pedido.status === "entregue" ? "Entregue" : "Pendente";

    const classeStatus =
      pedido.status === "em_separacao" ? "em-separacao" :
      pedido.status === "separado" ? "em-separacao" :
      pedido.status === "a_caminho" ? "em-separacao" :
      pedido.status === "entregue" ? "enviado" : "";

    const itensTexto = (pedido.itens || [])
      .map(i => `${i.qtd}x ${i.nome}`)
      .join(", ");

    div.innerHTML = `
      <div class="cabecalho">
        <span class="cliente">${pedido.cliente_nome}</span>
        <span class="status ${classeStatus}">${textoStatus}</span>
      </div>
      <div>📞 ${pedido.cliente_telefone}</div>
      <div>📍 ${pedido.cliente_endereco}</div>
      <div class="itens">🛒 ${itensTexto}</div>
      <div class="total">Total: R$ ${Number(pedido.total).toFixed(2).replace(".", ",")}</div>
      <div class="acoes">
        ${pedido.status === "pendente" ? `<button class="btn-separar" onclick="marcarSeparacao(${pedido.id})">Iniciar separação</button>` : ""}
        ${pedido.status === "em_separacao" ? `<button class="btn-enviar" onclick="marcarSeparado(${pedido.id})">Pedido separado</button>` : ""}
      </div>
    `;
    lista.appendChild(div);
  });
}

async function atualizarStatus(id, novoStatus) {
  const { error } = await supabaseClient
    .from("pedidos")
    .update({ status: novoStatus })
    .eq("id", id);
  if (error) { alert("Erro ao atualizar: " + error.message); return; }
  renderizarPedidos();
}

function marcarSeparacao(id) { atualizarStatus(id, "em_separacao"); }
function marcarSeparado(id) { atualizarStatus(id, "separado"); }

renderizarPedidos();