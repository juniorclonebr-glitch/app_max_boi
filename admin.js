let todosPedidos = [];
let filtroAtual = "ativos";

async function iniciarPedidos() {
  await carregarPedidos();
}

async function carregarPedidos() {
  const lista = document.getElementById("listaPedidos");
  lista.innerHTML = '<div class="vazio">Carregando pedidos...</div>';

  const { data, error } = await supabaseClient
    .from("pedidos")
    .select("*")
    .order("criado_em", { ascending: false });

  if (error) {
    console.error(error);
    lista.innerHTML = '<div class="vazio">Erro ao carregar pedidos.</div>';
    return;
  }

  todosPedidos = data || [];
  renderizarPedidos();
}

function filtrarStatus(status) {
  filtroAtual = status;
  document.querySelectorAll(".filtro").forEach(btn => {
    btn.classList.toggle("ativo", btn.dataset.filtro === status);
  });
  renderizarPedidos();
}

function renderizarPedidos() {
  const lista = document.getElementById("listaPedidos");

  const statusConcluidos = ["a_caminho", "entregue"];
  const statusAtivos = ["pendente", "em_separacao", "separado"];

  let pedidos = todosPedidos;

  if (filtroAtual === "ativos") {
    pedidos = pedidos.filter(p => statusAtivos.includes(p.status));
  } else if (filtroAtual === "concluidos") {
    pedidos = pedidos.filter(p => statusConcluidos.includes(p.status));
  } else {
    pedidos = pedidos.filter(p => p.status === filtroAtual);
  }

  if (pedidos.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhum pedido neste filtro.</div>';
    return;
  }

  lista.innerHTML = "";
  pedidos.forEach(pedido => {
    const div = document.createElement("div");
    div.className = "pedido-card";

    const mapaStatus = {
      pendente: { texto: "Pendente", classe: "pendente" },
      em_separacao: { texto: "Em separação", classe: "em-separacao" },
      separado: { texto: "Separado", classe: "separado" },
      a_caminho: { texto: "A caminho", classe: "a-caminho" },
      entregue: { texto: "Entregue", classe: "entregue" },
    };
    const status = mapaStatus[pedido.status] || { texto: pedido.status, classe: "" };

    const itens = (pedido.itens || []).map(i =>
      `<li><span>${i.qtd}x ${i.nome}</span><strong>R$ ${(i.preco * i.qtd).toFixed(2).replace(".", ",")}</strong></li>`
    ).join("");

    const dataFormatada = new Date(pedido.criado_em).toLocaleString("pt-BR");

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
          ${pedido.status === "pendente" ? `<button class="btn-acao btn-iniciar" onclick="marcarSeparacao(${pedido.id})">Iniciar separação</button>` : ""}
          ${pedido.status === "em_separacao" ? `<button class="btn-acao btn-separar" onclick="marcarSeparado(${pedido.id})">Pedido separado</button>` : ""}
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
  await carregarPedidos();
}

function marcarSeparacao(id) { atualizarStatus(id, "em_separacao"); }
function marcarSeparado(id) { atualizarStatus(id, "separado"); }

function filtrarStatus(status) {
  filtroAtual = status;
  document.querySelectorAll(".filtro").forEach(btn => {
    btn.classList.toggle("ativo", btn.dataset.filtro === status);
  });
  renderizarPedidos();
}

function renderizarPedidos() {
  const lista = document.getElementById("listaPedidos");
  let pedidos = todosPedidos;

  if (filtroAtual !== "todos") {
    pedidos = pedidos.filter(p => p.status === filtroAtual);
  }

  if (pedidos.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhum pedido neste filtro.</div>';
    return;
  }

  lista.innerHTML = "";
  pedidos.forEach(pedido => {
    const div = document.createElement("div");
    div.className = "pedido-card";

    const mapaStatus = {
      pendente: { texto: "Pendente", classe: "pendente" },
      em_separacao: { texto: "Em separação", classe: "em-separacao" },
      separado: { texto: "Separado", classe: "separado" },
      a_caminho: { texto: "A caminho", classe: "a-caminho" },
      entregue: { texto: "Entregue", classe: "entregue" },
    };
    const status = mapaStatus[pedido.status] || { texto: pedido.status, classe: "" };

    const itens = (pedido.itens || []).map(i =>
      `<li><span>${i.qtd}x ${i.nome}</span><strong>R$ ${(i.preco * i.qtd).toFixed(2).replace(".", ",")}</strong></li>`
    ).join("");

    const dataFormatada = new Date(pedido.criado_em).toLocaleString("pt-BR");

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
          ${pedido.status === "pendente" ? `<button class="btn-acao btn-iniciar" onclick="marcarSeparacao(${pedido.id})">Iniciar separação</button>` : ""}
          ${pedido.status === "em_separacao" ? `<button class="btn-acao btn-separar" onclick="marcarSeparado(${pedido.id})">Pedido separado</button>` : ""}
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
  await carregarPedidos();
}

function marcarSeparacao(id) { atualizarStatus(id, "em_separacao"); }
function marcarSeparado(id) { atualizarStatus(id, "separado"); }
