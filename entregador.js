if (window.self !== window.top) {
  document.querySelector(".painel-header")?.style.setProperty("display", "none");
}
async function carregarEntregas() {
  const lista = document.getElementById("listaEntregas");
  lista.innerHTML = '<div class="vazio">Carregando entregas...</div>';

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

  if (!data || data.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhuma entrega pendente.</div>';
    return;
  }

  lista.innerHTML = "";
  data.forEach(pedido => {
    const div = document.createElement("div");
    div.className = "pedido-card";

    const status = pedido.status === "a_caminho"
      ? { texto: "A caminho", classe: "a-caminho" }
      : { texto: "Separado — aguardando entregador", classe: "separado" };

    const itens = (pedido.itens || []).map(i =>
      `<li><span>${i.qtd}x ${i.nome}</span><strong>R$ ${(i.preco * i.qtd).toFixed(2).replace(".", ",")}</strong></li>`
    ).join("");

    const dataFormatada = new Date(pedido.criado_em).toLocaleString("pt-BR");
    const endereco = encodeURIComponent(pedido.cliente_endereco);
    const linkMaps = `https://www.google.com/maps/dir/?api=1&destination=${endereco}`;

    div.innerHTML = `
      <div class="pedido-topo">
        <div>
          <span class="pedido-id">Pedido #${pedido.id}</span>
          <span class="pedido-data">${dataFormatada}</span>
        </div>
        <span class="status-badge ${status.classe}">${status.texto}</span>
      </div>

      <div class="pedido-cliente">
        <div><strong>${pedido.cliente_nome}</strong></div>
        <div>📞 ${pedido.cliente_telefone}</div>
        <div>📍 ${pedido.cliente_endereco}</div>
      </div>

      <ul class="pedido-itens">${itens}</ul>

      <div class="pedido-rodape">
        <div class="pedido-total">Total: <strong>R$ ${Number(pedido.total).toFixed(2).replace(".", ",")}</strong></div>
        <div class="pedido-acoes">
          <a class="btn-acao btn-maps" href="${linkMaps}" target="_blank">📍 Abrir no Maps</a>
          ${pedido.status === "separado" ? `<button class="btn-acao btn-iniciar" onclick="marcarACaminho(${pedido.id})">A caminho</button>` : ""}
          ${pedido.status === "a_caminho" ? `<button class="btn-acao btn-separar" onclick="marcarEntregue(${pedido.id})">Entregue</button>` : ""}
        </div>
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
  const sessao = await protegerPagina();
  if (!sessao) return;
  if (!["entregador", "master"].includes(sessao.papel)) {
    alert("Acesso restrito a entregadores.");
    window.location.href = "login.html";
    return;
  }
  carregarEntregas();
})();