async function carregarEntregas() {
  const lista = document.getElementById("listaEntregas");
  const { data, error } = await supabaseClient
    .from("pedidos")
    .select("*")
    .in("status", ["separado", "a_caminho"])
    .order("criado_em", { ascending: true });

  if (error) {
    console.error(error);
    lista.innerHTML = '<div class="vazio">Erro ao carregar entregas.</div>';
    return;
  }

  if (data.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhuma entrega pendente.</div>';
    return;
  }

  lista.innerHTML = "";
  data.forEach(pedido => {
    const div = document.createElement("div");
    div.className = "pedido";

    const classeStatus = pedido.status === "a_caminho" ? "em-separacao" : "";
    const textoStatus = pedido.status === "a_caminho"
      ? "A caminho"
      : "Separado — aguardando entregador";

    const endereco = encodeURIComponent(pedido.cliente_endereco);
    const linkMaps = `https://www.google.com/maps/dir/?api=1&destination=${endereco}`;

    div.innerHTML = `
      <div class="cabecalho">
        <span class="cliente">Pedido #${pedido.id}</span>
        <span class="status ${classeStatus}">${textoStatus}</span>
      </div>
      <div>👤 ${pedido.cliente_nome}</div>
      <div>📞 ${pedido.cliente_telefone}</div>
      <div>📍 ${pedido.cliente_endereco}</div>
      <div class="total">Total: R$ ${Number(pedido.total).toFixed(2).replace(".", ",")}</div>
      <div class="acoes">
        <a class="btn-maps" href="${linkMaps}" target="_blank">Abrir no Google Maps</a>
      </div>
      <div class="acoes">
        ${pedido.status === "separado" ? `<button class="btn-separar" onclick="marcarACaminho(${pedido.id})">A caminho</button>` : ""}
        ${pedido.status === "a_caminho" ? `<button class="btn-enviar" onclick="marcarEntregue(${pedido.id})">Entregue</button>` : ""}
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

  if (error) {
    alert("Erro ao atualizar: " + error.message);
    return;
  }
  carregarEntregas();
}

function marcarACaminho(id) { atualizarStatus(id, "a_caminho"); }
function marcarEntregue(id) { atualizarStatus(id, "entregue"); }

// ===== Inicialização =====
(async () => {
  const sessao = await protegerPagina("entregador");
  if (!sessao) return;
  carregarEntregas();
})();