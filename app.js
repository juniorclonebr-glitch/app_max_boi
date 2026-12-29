let produtos = [];
let carrinho = [];
let categoriaAtiva = "Todos";
let bannerIndex = 0;
let bannerTotal = 0;
let bannerTimer = null;
let produtosVisiveis = 12;

// ===== Inicialização =====
async function iniciarHome() {
  const ativa = await verificarLojaAtiva();
  if (!ativa) {
    const overlay = document.getElementById("overlayLojaPausada");
    if (overlay) overlay.style.display = "flex";
    document.body.classList.add("loja-pausada");
    return;
  }
  await carregarEnderecoCliente();
  await carregarProdutos();
  atualizarBarraCarrinho();
}

async function verificarLojaAtiva() {
  const { data, error } = await supabaseClient
    .from("configuracoes")
    .select("valor")
    .eq("chave", "loja_ativa")
    .single();

  if (error || !data) return true;
  return data.valor === "true";
}

// ===== Menu lateral =====
function abrirMenuLateral() {
  const m = document.getElementById("menuLateral");
  const f = document.getElementById("menuLateralFundo");
  if (m) m.classList.add("aberto");
  if (f) f.classList.add("aberto");
}

function fecharMenuLateral() {
  const m = document.getElementById("menuLateral");
  const f = document.getElementById("menuLateralFundo");
  if (m) m.classList.remove("aberto");
  if (f) f.classList.remove("aberto");
}

// ===== Endereço =====
async function carregarEnderecoCliente() {
  const cliente = obterCliente();
  const el = document.getElementById("enderecoCliente");
  if (!el) return;
  if (cliente && cliente.endereco) {
    el.textContent = cliente.endereco;
  } else {
    el.textContent = "Definir endereço";
  }
}

function abrirCadastroEndereco() {
  const modal = document.getElementById("modalCadastro");
  if (modal) modal.classList.add("aberto");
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

// ===== Categorias fixas (5 principais) =====
function renderizarCategorias() {
  const container = document.getElementById("listaCategorias");
  if (!container) return;

  const categorias = [
    { nome: "Açougue", arquivo: "acougue.png" },
    { nome: "Hortifruti", arquivo: "hortifruti.png" },
    { nome: "Padaria", arquivo: "padaria.png" },
    { nome: "Mercearia", arquivo: "cesta.png" },
    { nome: "Bebidas", arquivo: "cerveja.png" },
  ];

  container.innerHTML = "";
  categorias.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = "categoria" + (cat.nome === categoriaAtiva ? " ativa" : "");

    btn.innerHTML = `
      <div class="icone">
        <img src="icones/${cat.arquivo}" alt="${cat.nome}"
             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        <span style="display:none; font-size:1.8rem;">📦</span>
      </div>
      <small>${cat.nome}</small>
    `;

    btn.onclick = () => {
      categoriaAtiva = (categoriaAtiva === cat.nome) ? "Todos" : cat.nome;
      produtosVisiveis = 12;
      renderizarCategorias();
      renderizarHome();
    };
    container.appendChild(btn);
  });
}

// ===== Filtro de categoria (agrupa Mercearia) =====
function produtoPertenceCategoria(p, cat) {
  if (cat === "Todos") return true;
  const c = String(p.categoria || "Geral").trim();
  const normal = s => String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

  if (cat === "Mercearia") {
    return ["mercearia", "alimentos", "limpeza", "laticinios", "bazar", "geral", "mercearia seca"]
      .includes(normal(c));
  }
  if (cat === "Bebidas") {
    return ["bebidas", "cerveja", "mercearia liquida"].includes(normal(c));
  }
  return normal(c) === normal(cat);
}

// ===== Home =====
function renderizarHome() {
  const main = document.getElementById("conteudoHome");
  const busca = (document.getElementById("campoBusca")?.value || "").toLowerCase();

  let filtrados = produtos.filter(p => {
    const matchCategoria = produtoPertenceCategoria(p, categoriaAtiva);
    const matchBusca = !busca || p.nome.toLowerCase().includes(busca);
    return matchCategoria && matchBusca;
  });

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
          <h3>Ofertas em Destaque</h3>
          <button onclick="filtrarOfertas()">Ver todas ›</button>
        </div>
        <div class="linha-produtos">
          ${ofertas.slice(0, produtosVisiveis).map(p => cardProdutoHTML(p)).join("")}
        </div>
        ${ofertas.length > produtosVisiveis ? `
          <div class="ver-mais-container">
            <button class="btn-ver-mais" onclick="mostrarMaisProdutos()">Ver mais</button>
          </div>
        ` : ""}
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

  const demaisVisiveis = demais.slice(0, produtosVisiveis);

  html += `
    <section class="secao">
      <div class="secao-cabecalho">
        <h3>Todos os produtos</h3>
      </div>
      <div class="linha-produtos">
        ${demaisVisiveis.map(p => cardProdutoHTML(p)).join("")}
      </div>
      ${demais.length > produtosVisiveis ? `
        <div class="ver-mais-container">
          <button class="btn-ver-mais" onclick="mostrarMaisProdutos()">Ver mais</button>
        </div>
      ` : ""}
    </section>
  `;

  main.innerHTML = html;
}

function mostrarMaisProdutos() {
  produtosVisiveis += 12;
  renderizarHome();
}

function cardProdutoHTML(p) {
  const precoFinal = p.oferta && p.preco_oferta ? p.preco_oferta : p.preco;
  const desconto = p.oferta && p.preco_oferta
    ? Math.round((1 - p.preco_oferta / p.preco) * 100)
    : null;

  const imagem = p.imagem_url
    ? `<img src="${p.imagem_url}" alt="${p.nome}">`
    : `<div class="imagem">${p.emoji || "📦"}</div>`;

  return `
    <div class="card-produto">
      ${desconto ? `<span class="desconto">-${desconto}%</span>` : ""}
      ${imagem}
      <div class="nome">${p.nome}</div>
      <div class="preco-linha">
        <span class="preco">R$ ${Number(precoFinal).toFixed(2).replace(".", ",")}</span>
      </div>
      <button class="btn-add" onclick="adicionarAoCarrinho(${p.id})">+</button>
    </div>
  `;
}

function filtrarProdutos() {
  produtosVisiveis = 12;
  renderizarHome();
}

function irParaHome() {
  const campo = document.getElementById("campoBusca");
  if (campo) campo.value = "";
  categoriaAtiva = "Todos";
  produtosVisiveis = 12;
  renderizarCategorias();
  renderizarHome();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function filtrarOfertas() {
  const ofertas = produtos.filter(p => p.oferta && p.preco_oferta);
  const main = document.getElementById("conteudoHome");
  if (ofertas.length === 0) {
    main.innerHTML = '<div class="vazio">Nenhuma oferta no momento.</div>';
    return;
  }
  main.innerHTML = `
    <section class="secao">
      <div class="secao-cabecalho"><h3>Ofertas</h3></div>
      <div class="linha-produtos">
        ${ofertas.map(p => cardProdutoHTML(p)).join("")}
      </div>
    </section>
  `;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function irParaOfertas() {
  filtrarOfertas();
}

function irParaCategorias() {
  const el = document.getElementById("listaCategorias");
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

function irParaClube() {
  alert("Clube de Ofertas em breve!");
}

// ===== Carrinho =====
function adicionarAoCarrinho(id) {
  const produto = produtos.find(p => p.id === id);
  if (!produto) return;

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
  const totalEl = document.getElementById("totalBarra");
  const qtdEl = document.getElementById("qtdItens");
  if (totalEl) totalEl.textContent = "R$ " + total.toFixed(2).replace(".", ",");
  if (qtdEl) qtdEl.textContent = qtd === 1 ? "1 item" : `${qtd} itens`;
}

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

// ===== Banner carrossel =====
function renderizarBanner(listaProdutos) {
  const track = document.getElementById("bannerTrack");
  const dots = document.getElementById("bannerDots");
  if (!track) return;

  const nomes = ["banner-1", "banner-2", "banner-3", "banner-4", "banner-5"];
  const extensoes = ["png", "jpg", "jpeg", "webp"];

  carregarBannersPorExtensao(nomes, extensoes).then(imagens => {
    if (imagens.length > 0) {
      montarBannerImagens(imagens, track, dots);
    } else {
      montarBannerProdutos(listaProdutos, track, dots);
    }
  });
}

async function carregarBannersPorExtensao(nomes, extensoes) {
  const encontrados = [];

  for (const nome of nomes) {
    let achou = false;
    for (const ext of extensoes) {
      const caminho = `banners/${nome}.${ext}`;
      const ok = await imagemExiste(caminho);
      if (ok) {
        encontrados.push(caminho);
        achou = true;
        break;
      }
    }
    if (!achou && encontrados.length === 0) break;
  }
  return encontrados;
}

function imagemExiste(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = src + "?v=" + Date.now();
  });
}

function montarBannerImagens(imagens, track, dots) {
  bannerTotal = imagens.length;
  bannerIndex = 0;

  track.innerHTML = imagens.map(src => `
    <div class="banner-slide banner-imagem">
      <img src="${src}" alt="Oferta MaxBoi">
    </div>
  `).join("");

  if (dots) {
    dots.innerHTML = imagens.map((_, i) =>
      `<span class="${i === 0 ? "ativo" : ""}" onclick="irParaBanner(${i})"></span>`
    ).join("");
  }

  atualizarBanner();

  clearInterval(bannerTimer);
  if (bannerTotal > 1) {
    bannerTimer = setInterval(() => moverBanner(1), 4500);
  }
}

function montarBannerProdutos(listaProdutos, track, dots) {
  let destaques = (listaProdutos || []).filter(p => p.destaque);

  if (destaques.length === 0) {
    destaques = (listaProdutos || []).filter(p => p.oferta && p.preco_oferta).slice(0, 5);
  }

  if (destaques.length === 0) {
    destaques = (listaProdutos || []).slice(0, 5);
  }

  if (destaques.length === 0) {
    track.innerHTML = `
      <div class="banner-slide">
        <div class="info">
          <span class="selo">MAXBOI</span>
          <h2>Preços especiais só no MaxBoi</h2>
          <p style="font-size:.8rem; opacity:.9;">Produtos selecionados com desconto</p>
        </div>
      </div>
    `;
    if (dots) dots.innerHTML = "";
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

  if (dots) {
    dots.innerHTML = destaques.map((_, i) =>
      `<span class="${i === 0 ? "ativo" : ""}" onclick="irParaBanner(${i})"></span>`
    ).join("");
  }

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
  if (dots) {
    dots.querySelectorAll("span").forEach((dot, i) => {
      dot.classList.toggle("ativo", i === bannerIndex);
    });
  }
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