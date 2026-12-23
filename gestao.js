// ===== PRODUTOS =====

async function obterProdutos() {
  const { data, error } = await supabaseClient
    .from("produtos")
    .select("*")
    .order("nome", { ascending: true });

  if (error) {
    console.error(error);
    return [];
  }
  return data;
}

async function renderizarProdutosAdmin() {
  const lista = document.getElementById("listaProdutosAdmin");
  const produtos = await obterProdutos();

  if (produtos.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhum produto cadastrado.</div>';
    return;
  }

  lista.innerHTML = "";
  produtos.forEach(p => {
    const div = document.createElement("div");
    div.className = "item-produto-admin";

    const tags = [];
    if (p.destaque) tags.push("⭐ Destaque");
    if (p.oferta) tags.push("🏷️ Oferta");
    if (p.categoria) tags.push(p.categoria);

    div.innerHTML = `
      <div class="info">
        <span class="nome">${p.emoji || "📦"} ${p.nome}</span>
        <span class="preco">R$ ${Number(p.preco).toFixed(2).replace(".", ",")}</span>
        <span class="tags">${tags.join(" · ")}</span>
      </div>
      <div class="acoes">
        <button class="btn-editar" onclick="editarProduto(${p.id})">Editar</button>
        <button class="btn-excluir" onclick="excluirProduto(${p.id})">Excluir</button>
      </div>
    `;
    lista.appendChild(div);
  });
}

document.getElementById("formProduto").addEventListener("submit", async function (e) {
  e.preventDefault();

  const id = document.getElementById("produtoId").value;
    const produto = {
    nome: document.getElementById("produtoNome").value.trim(),
    preco: parseFloat(document.getElementById("produtoPreco").value),
    emoji: document.getElementById("produtoEmoji").value.trim() || "📦",
    categoria: document.getElementById("produtoCategoria").value.trim() || "Geral",
    destaque: document.getElementById("produtoDestaque").checked,
    oferta: document.getElementById("produtoOferta").checked,
    preco_oferta: document.getElementById("produtoPrecoOferta").value
      ? parseFloat(document.getElementById("produtoPrecoOferta").value)
      : null,
    imagem_url: document.getElementById("produtoImagem").value.trim() || null,
  };
  

  let error;
  if (id) {
    ({ error } = await supabaseClient.from("produtos").update(produto).eq("id", id));
  } else {
    ({ error } = await supabaseClient.from("produtos").insert(produto));
  }

  if (error) {
    alert("Erro ao salvar produto: " + error.message);
    return;
  }

  limparFormProduto();
  renderizarProdutosAdmin();
});

async function editarProduto(id) {
  const { data, error } = await supabaseClient
    .from("produtos")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    alert("Erro ao carregar produto.");
    return;
  }

  document.getElementById("produtoId").value = data.id;
  document.getElementById("produtoNome").value = data.nome;
  document.getElementById("produtoPreco").value = data.preco;
  document.getElementById("produtoEmoji").value = data.emoji || "";
  document.getElementById("produtoCategoria").value = data.categoria || "";
  document.getElementById("produtoDestaque").checked = !!data.destaque;
  document.getElementById("produtoOferta").checked = !!data.oferta;
  document.getElementById("produtoPrecoOferta").value = data.preco_oferta || "";
  document.getElementById("produtoImagem").value = data.imagem_url || "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function excluirProduto(id) {
  if (!confirm("Tem certeza que quer excluir este produto?")) return;

  const { error } = await supabaseClient.from("produtos").delete().eq("id", id);
  if (error) {
    alert("Erro ao excluir: " + error.message);
    return;
  }
  renderizarProdutosAdmin();
}

function limparFormProduto() {
  document.getElementById("formProduto").reset();
  document.getElementById("produtoId").value = "";
}

// ===== AGENDAMENTO DE PROMOÇÕES =====

async function carregarSelectProdutos() {
  const produtos = await obterProdutos();
  const select = document.getElementById("promocaoProduto");
  select.innerHTML = '<option value="">Selecione...</option>';
  produtos.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.emoji || "📦"} ${p.nome}`;
    select.appendChild(opt);
  });
}

async function obterPromocoes() {
  const { data, error } = await supabaseClient
    .from("promocoes_agendadas")
    .select("*")
    .order("inicio", { ascending: true });

  if (error) {
    console.error(error);
    return [];
  }
  return data;
}

async function renderizarPromocoes() {
  const lista = document.getElementById("listaPromocoes");
  const promocoes = await obterPromocoes();
  const produtos = await obterProdutos();
  const mapaProdutos = Object.fromEntries(produtos.map(p => [p.id, p]));

  if (promocoes.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhuma promoção agendada.</div>';
    return;
  }

  lista.innerHTML = "";
  promocoes.forEach(promo => {
    const produto = mapaProdutos[promo.produto_id];
    const nomeProduto = produto
      ? `${produto.emoji || "📦"} ${produto.nome}`
      : "Produto excluído";
    const inicio = new Date(promo.inicio).toLocaleString("pt-BR");
    const fim = new Date(promo.fim).toLocaleString("pt-BR");

    const div = document.createElement("div");
    div.className = "item-promocao";
    div.innerHTML = `
      <div class="info">
        <span class="nome">${nomeProduto}</span>
        <span class="preco">R$ ${Number(promo.preco_oferta).toFixed(2).replace(".", ",")}</span>
        <span class="periodo">${inicio} → ${fim}</span>
      </div>
      <div class="acoes">
        <button onclick="excluirPromocao(${promo.id})">Excluir</button>
      </div>
    `;
    lista.appendChild(div);
  });
}

document.getElementById("formPromocao").addEventListener("submit", async function (e) {
  e.preventDefault();

  const promo = {
    produto_id: parseInt(document.getElementById("promocaoProduto").value),
    preco_oferta: parseFloat(document.getElementById("promocaoPreco").value),
    inicio: new Date(document.getElementById("promocaoInicio").value).toISOString(),
    fim: new Date(document.getElementById("promocaoFim").value).toISOString(),
    ativa: false,
  };

  const { error } = await supabaseClient.from("promocoes_agendadas").insert(promo);
  if (error) {
    alert("Erro ao agendar: " + error.message);
    return;
  }

  document.getElementById("formPromocao").reset();
  renderizarPromocoes();
});

async function excluirPromocao(id) {
  if (!confirm("Excluir esta promoção agendada?")) return;

  const { error } = await supabaseClient
    .from("promocoes_agendadas")
    .delete()
    .eq("id", id);

  if (error) {
    alert("Erro ao excluir: " + error.message);
    return;
  }
  renderizarPromocoes();
}

// ===== INICIALIZAÇÃO =====

function inicializarGestao() {
  renderizarProdutosAdmin();
  carregarSelectProdutos();
  renderizarPromocoes();
}