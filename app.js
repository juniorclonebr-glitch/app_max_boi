let produtos = [];
let carrinho = [];
let categoriaAtiva = "Todos";
let bannerIndex = 0;
let bannerTotal = 0;
let bannerTimer = null;

// ===== Inicialização =====
async function iniciarHome() {
  await carregarEnderecoCliente();
  await carregarProdutos();
  atualizarBarraCarrinho();
}

// ===== Endereço no topo =====
async function carregarEnderecoCliente() {
  const cliente = obterCliente();
  const el = document.getElementById("enderecoCliente");
  if (cliente && cliente.endereco) {
    el.textContent = cliente.endereco;
  } else {
    el.textContent = "Definir endereço";
  }
}

// ===== Produtos =====
async function carregarProdutos() {
  const { data, error } = await supabaseClient
    .from("produtos")
    .select("*")
    .order("nome", { ascending: true });

  if (error) {
    console.error(error);
    return;
  }

  const agora = new Date().toISOString();
  const { data: promos } = await supabaseClient
    .from("promocoes_agendadas")
    .select("*")
    .lte("inicio", agora)
    .gte("fim", agora);

  const mapaPromos = {};
  (promos || []).forEach(p => { mapaPromos[p.produto_id] = p; });

  produtos = data.map(p => {
    const promo = mapaPromos[p.id];
    if (promo) {
      return { ...p, oferta: true, preco_oferta: promo.preco_oferta };
    }
    return p;
  });

  renderizarCategorias();
  renderizarHome();
}

// ===== Categorias =====
function renderizarCategorias() {
  const container = document.getElementById("listaCategorias");
  const categorias = ["Todos", ...new Set(produtos.map(p => p.categoria || "Geral"))];

  const icones = {
    Todos: "🛒",
    Frutas: "🍎",
    Bebidas: "🥤",
    Carnes: "🥩",
    Limpeza: "🧼",
    Bebês: "🍼",
    Alimentos: "🥫",
    Geral: "📦",
  };

  container.innerHTML = "";
  categorias.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = "categoria" + (cat === categoriaAtiva ? " ativa" : "");
    btn.innerHTML = `
      <div class="icone">${icones[cat] || "📦"}</div>
      <small>${cat}</small>
    `;
    btn.onclick = () => {
      categoriaAtiva = cat;
      renderizarCategorias();
      renderizarHome();
    };
    container.appendChild(btn);
  });
}

// ===== Home com seções =====
function renderizarHome() {
  const main = document.getElementById("conteudoHome");
  const busca = (document.getElementById("campoBusca")?.value || "").toLowerCase();

  let filtrados = produtos.filter(p => {
    const matchCategoria = categoriaAtiva === "Todos" || (p.categoria || "Geral") === categoriaAtiva;
    const matchBusca = !busca || p.nome.toLowerCase().includes(busca);
    return matchCategoria && matchBusca;
  });

  // Atualiza o banner com os destaques do banco
  renderizarBanner(produtos);

  if (filtrados.length === 0) {
    main.innerHTML = '<div class="vazio">Nenhum produto encontrado.</div>';
    return;
  }

  const ofertas = filtrados.filter(p => p.oferta && p.preco_oferta);
  const destaques = filtrados.filter(p => p.destaque && !(p.oferta && p.preco_oferta));
  const demais = filtrados.filter(p => !p.oferta && !p.destaque);

  let html = "";

  if (ofertas.length > 0) {
    html += `
      <section class="secao">
        <div class="secao-cabecalho">
          <h3>Promoções</h3>
        </div>
        <div class="linha-produtos">
          ${ofertas.map(p => cardProdutoHTML(p)).join("")}
        </div>
      </section>
    `;
  }

  if (destaques.length > 0) {
    html += `
      <section class="secao">
        <div class="secao-cabecalho">
          <h3>Destaques</h3>
        </div>
        <div class="linha-produtos">
          ${destaques.map(p => cardProdutoHTML(p)).join("")}
        </div>
      </section>
    `;
  }

  html += `
    <section class="secao">
      <div class="secao-cabecalho">
        <h3>Todos os produtos</h3>
      </div>
      <div class="linha-produtos">
        ${demais.map(p => cardProdutoHTML(p)).join("")}
      </div>
    </section>
  `;

  main.innerHTML = html;
}

function cardProdutoHTML(p) {
  const precoFinal = p.oferta && p.preco_oferta ? p.preco_oferta : p.preco;
  const desconto = p.oferta && p.preco_oferta
    ? Math.round((1 - p.preco_oferta / p.preco) * 100)
    : null;

  const imagem = p.imagem_url
    ? `<img src="${p.imagem_url}" alt="${p.nome}" style="width:100%; height:90px; object-fit:contain;">`
    : `<div class="imagem">${p.emoji || "📦"}</div>`;

  return `
    <div class="card-produto">
      ${desconto ? `<span class="desconto">-${desconto}%</span>` : ""}
      ${imagem}
      <div class="nome">${p.nome}</div>
      <div class="preco-linha">
        ${p.oferta && p.preco_oferta ? `<span class="preco-antigo">R$ ${Number(p.preco).toFixed(2).replace(".", ",")}</span>` : ""}
        <span class="preco">R$ ${Number(precoFinal).toFixed(2).replace(".", ",")}</span>
      </div>
      <button class="btn-add" onclick="adicionarAoCarrinho(${p.id})">+</button>
    </div>
  `;
}

function filtrarProdutos() {
  renderizarHome();
}

function irParaHome() {
  document.getElementById("campoBusca").value = "";
  categoriaAtiva = "Todos";
  renderizarCategorias();
  renderizarHome();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ===== Carrinho =====
function adicionarAoCarrinho(id) {
  const produto = produtos.find(p => p.id === id);
  const precoFinal = produto.oferta && produto.preco_oferta ? produto.preco_oferta : produto.preco;
  const existente = carrinho.find(i => i.id === id);
  if (existente) {
    existente.qtd++;
  } else {
    carrinho.push({ ...produto, preco: precoFinal, qtd: 1 });
  }
  atualizarBarraCarrinho();
}

function calcularTotal() {
  return carrinho.reduce((soma, item) => soma + item.preco * item.qtd, 0);
}

function atualizarBarraCarrinho() {
  const total = calcularTotal();
  const qtd = carrinho.reduce((s, i) => s + i.qtd, 0);
  document.getElementById("totalBarra").textContent =
    "R$ " + total.toFixed(2).replace(".", ",");
  document.getElementById("qtdItens").textContent =
    qtd === 1 ? "1 item" : `${qtd} itens`;
}

// ===== Modal do carrinho =====
function abrirCarrinho() {
  renderizarCarrinho();
  document.getElementById("modalFundo").classList.add("aberto");
}

function fecharCarrinho() {
  document.getElementById("modalFundo").classList.remove("aberto");
}

function renderizarCarrinho() {
  const container = document.getElementById("itensCarrinho");
  if (carrinho.length === 0) {
    container.innerHTML = "<p>Seu carrinho está vazio.</p>";
    return;
  }
  container.innerHTML = "";
  carrinho.forEach(item => {
    const div = document.createElement("div");
    div.className = "item-carrinho";
    div.innerHTML = `
      <span>${item.emoji || "📦"} ${item.nome}</span>
      <div class="qtd">
        <button onclick="alterarQtd(${item.id}, -1)">−</button>
        <span>${item.qtd}</span>
        <button onclick="alterarQtd(${item.id}, 1)">+</button>
        <strong>R$ ${(item.preco * item.qtd).toFixed(2).replace(".", ",")}</strong>
        <button class="btn-remover-item" onclick="removerItem(${item.id})" title="Remover item">🗑️</button>
      </div>
    `;
    container.appendChild(div);
  });
}

function removerItem(id) {
  carrinho = carrinho.filter(i => i.id !== id);
  renderizarCarrinho();
  atualizarBarraCarrinho();
}

function limparCarrinho() {
  if (carrinho.length === 0) return;
  if (!confirm("Tem certeza que quer limpar o carrinho?")) return;
  carrinho = [];
  renderizarCarrinho();
  atualizarBarraCarrinho();
}

function alterarQtd(id, delta) {
  const item = carrinho.find(i => i.id === id);
  if (!item) return;
  item.qtd += delta;
  if (item.qtd <= 0) carrinho = carrinho.filter(i => i.id !== id);
  renderizarCarrinho();
  atualizarBarraCarrinho();
}

// ===== Cliente / pedido =====
function obterCliente() {
  const dados = localStorage.getItem("clienteSupermercado");
  return dados ? JSON.parse(dados) : null;
}

function fecharCadastro() {
  document.getElementById("modalCadastro").classList.remove("aberto");
}

document.getElementById("formCadastro").addEventListener("submit", function (e) {
  e.preventDefault();
  const cliente = {
    nome: document.getElementById("campoNome").value.trim(),
    telefone: document.getElementById("campoTelefone").value.trim(),
    endereco: document.getElementById("campoEndereco").value.trim(),
  };
  localStorage.setItem("clienteSupermercado", JSON.stringify(cliente));
  fecharCadastro();
  carregarEnderecoCliente();
  enviarPedido(cliente);
});

function finalizarPedido() {
  if (carrinho.length === 0) {
    alert("Seu carrinho está vazio!");
    return;
  }
  const cliente = obterCliente();
  if (cliente) {
    enviarPedido(cliente);
  } else {
    document.getElementById("modalCadastro").classList.add("aberto");
  }
}

async function enviarPedido(cliente) {
  const user = await obterUsuario();
  const pedido = {
    cliente_nome: cliente.nome,
    cliente_telefone: cliente.telefone,
    cliente_endereco: cliente.endereco,
    cliente_user_id: user ? user.id : null,
    itens: carrinho.map(item => ({
      nome: item.nome,
      preco: item.preco,
      qtd: item.qtd,
    })),
    total: calcularTotal(),
    status: "pendente",
  };

  const { error } = await supabaseClient.from("pedidos").insert(pedido);
  if (error) {
    alert("Erro ao enviar o pedido: " + error.message);
    return;
  }

  alert(`Pedido enviado!\n\nCliente: ${cliente.nome}\nTotal: R$ ${pedido.total.toFixed(2).replace(".", ",")}\n\nA loja já recebeu seu pedido.`);

  carrinho = [];
  atualizarBarraCarrinho();
  fecharCarrinho();
}

// ===== Meus pedidos =====
async function abrirMeusPedidos() {
  document.getElementById("modalMeusPedidos").classList.add("aberto");
  await carregarMeusPedidos();
}

function fecharMeusPedidos() {
  document.getElementById("modalMeusPedidos").classList.remove("aberto");
}

async function carregarMeusPedidos() {
  const container = document.getElementById("listaMeusPedidos");
  const user = await obterUsuario();
  if (!user) return;

  const { data, error } = await supabaseClient
    .from("pedidos")
    .select("*")
    .eq("cliente_user_id", user.id)
    .order("criado_em", { ascending: false });

  if (error) {
    container.innerHTML = "<p>Erro ao carregar pedidos.</p>";
    return;
  }

  if (data.length === 0) {
    container.innerHTML = "<p>Você ainda não fez pedidos.</p>";
    return;
  }

  const mapaStatus = {
    pendente: "⏳ Pendente",
    em_separacao: "📦 Em separação",
    separado: "✅ Separado — aguardando entregador",
    a_caminho: "🛵 A caminho",
    entregue: "🎉 Entregue",
  };

  container.innerHTML = "";
  data.forEach(pedido => {
    const div = document.createElement("div");
    div.className = "item-carrinho";
    div.innerHTML = `
      <div>
        <strong>Pedido #${pedido.id}</strong><br>
        <span>R$ ${Number(pedido.total).toFixed(2).replace(".", ",")}</span><br>
        <small>${mapaStatus[pedido.status] || pedido.status}</small>
      </div>
    `;
    container.appendChild(div);
  });
}

// ===== Perfil =====
async function abrirPerfil() {
  document.getElementById("modalPerfil").classList.add("aberto");
  const container = document.getElementById("dadosPerfil");
  const user = await obterUsuario();
  const { data } = await supabaseClient
    .from("perfis")
    .select("nome, papel")
    .eq("user_id", user.id)
    .single();

  const cliente = obterCliente();
  container.innerHTML = `
    <p><strong>Nome:</strong> ${data?.nome || "—"}</p>
    <p><strong>E-mail:</strong> ${user.email || "—"}</p>
    <p><strong>Telefone:</strong> ${cliente?.telefone || "—"}</p>
    <p><strong>Endereço:</strong> ${cliente?.endereco || "—"}</p>
  `;
}

function fecharPerfil() {
  document.getElementById("modalPerfil").classList.remove("aberto");
}
// ===== Carrossel do banner =====
function renderizarBanner(listaProdutos) {
  const track = document.getElementById("bannerTrack");
  const dots = document.getElementById("bannerDots");
  if (!track) return;

  // Só produtos marcados como destaque no gestor
  const destaques = (listaProdutos || []).filter(p => p.destaque);

  if (destaques.length === 0) {
    // Fallback: banner institucional se o gestor não marcou nenhum destaque
    track.innerHTML = `
      <div class="banner-slide">
        <div class="info">
          <span class="selo">OFERTAS DA SEMANA</span>
          <h2>Preços especiais só no MaxBoi</h2>
          <p style="font-size:.8rem; opacity:.9;">Produtos selecionados com desconto</p>
        </div>
      </div>
    `;
    dots.innerHTML = "";
    bannerTotal = 0;
    clearInterval(bannerTimer);
    return;
  }

  bannerTotal = destaques.length;
  bannerIndex = 0;

  track.innerHTML = destaques.map(p => {
    const temOferta = p.oferta && p.preco_oferta;
    const precoFinal = temOferta ? p.preco_oferta : p.preco;
    const desconto = temOferta ? Math.round((1 - p.preco_oferta / p.preco) * 100) : null;

    const selo = temOferta
      ? (desconto ? `OFERTA -${desconto}%` : "OFERTA")
      : "DESTAQUE";

    const imagemHtml = p.imagem_url
      ? `<img src="${p.imagem_url}" alt="${p.nome}">`
      : `<span class="emoji">${p.emoji || "📦"}</span>`;

    return `
      <div class="banner-slide" onclick="adicionarAoCarrinho(${p.id})">
        <div class="info">
          <span class="selo">${selo}</span>
          <h2>${p.nome}</h2>
          <div class="precos">
            ${temOferta ? `<span class="preco-antigo">R$ ${Number(p.preco).toFixed(2).replace(".", ",")}</span>` : ""}
            <span class="preco">R$ ${Number(precoFinal).toFixed(2).replace(".", ",")}</span>
          </div>
        </div>
        <div class="img-box">${imagemHtml}</div>
      </div>
    `;
  }).join("");

  dots.innerHTML = destaques.map((_, i) =>
    `<span class="${i === 0 ? "ativo" : ""}" onclick="irParaBanner(${i})"></span>`
  ).join("");

  atualizarBanner();

  clearInterval(bannerTimer);
  if (bannerTotal > 1) {
    bannerTimer = setInterval(() => moverBanner(1), 4500);
  }
}

function atualizarBanner() {
  const track = document.getElementById("bannerTrack");
  const dots = document.getElementById("bannerDots");
  if (!track) return;
  track.style.transform = `translateX(-${bannerIndex * 100}%)`;
  dots.querySelectorAll("span").forEach((dot, i) => {
    dot.classList.toggle("ativo", i === bannerIndex);
  });
}

function moverBanner(direcao) {
  if (bannerTotal <= 1) return;
  bannerIndex = (bannerIndex + direcao + bannerTotal) % bannerTotal;
  atualizarBanner();
  clearInterval(bannerTimer);
  bannerTimer = setInterval(() => moverBanner(1), 4500);
}

function irParaBanner(indice) {
  bannerIndex = indice;
  atualizarBanner();
  clearInterval(bannerTimer);
  bannerTimer = setInterval(() => moverBanner(1), 4500);
}