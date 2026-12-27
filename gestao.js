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

    const thumb = p.imagem_url
      ? `<div class="thumb"><img src="${p.imagem_url}" alt="${p.nome}"></div>`
      : `<div class="thumb">${p.emoji || "📦"}</div>`;

    div.innerHTML = `
      <div class="info">
        ${thumb}
        <div>
          <div class="nome">${p.nome}</div>
          <div class="preco">R$ ${Number(p.preco).toFixed(2).replace(".", ",")}</div>
          <div class="tags">${tags.join(" · ")}</div>
        </div>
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
// ===== PEDIDOS FINALIZADOS E RELATÓRIO =====

async function carregarFinalizados() {
  const lista = document.getElementById("listaFinalizados");
  lista.innerHTML = '<div class="vazio">Carregando pedidos finalizados...</div>';

  const { data, error } = await supabaseClient
    .from("pedidos")
    .select("*")
    .eq("status", "entregue")
    .order("criado_em", { ascending: false });

  if (error) {
    console.error(error);
    lista.innerHTML = '<div class="vazio">Erro ao carregar pedidos.</div>';
    return;
  }

  if (!data || data.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhum pedido finalizado ainda.</div>';
    return;
  }

  lista.innerHTML = "";
  data.forEach(pedido => {
    const div = document.createElement("div");
    div.className = "pedido-card";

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
        <span class="status-badge entregue">Entregue</span>
      </div>
      <div class="pedido-cliente">
        <div><strong>${pedido.cliente_nome}</strong></div>
        <div>📞 ${pedido.cliente_telefone}</div>
        <div>📍 ${pedido.cliente_endereco}</div>
      </div>
      <ul class="pedido-itens">${itens}</ul>
      <div class="pedido-rodape">
        <div class="pedido-total">Total: <strong>R$ ${Number(pedido.total).toFixed(2).replace(".", ",")}</strong></div>
      </div>
    `;
    lista.appendChild(div);
  });
}

async function gerarRelatorio() {
  const box = document.getElementById("resultadoRelatorio");
  box.innerHTML = "<p>Calculando...</p>";

  const { data, error } = await supabaseClient
    .from("pedidos")
    .select("*")
    .eq("status", "entregue");

  if (error) {
    box.innerHTML = "<p>Erro ao gerar relatório.</p>";
    return;
  }

  if (!data || data.length === 0) {
    box.innerHTML = "<p>Nenhum pedido entregue para gerar relatório.</p>";
    return;
  }

  const totalPedidos = data.length;
  const faturamento = data.reduce((s, p) => s + Number(p.total || 0), 0);
  const ticketMedio = faturamento / totalPedidos;

  // Produtos mais vendidos
  const contagem = {};
  data.forEach(p => {
    (p.itens || []).forEach(item => {
      const chave = item.nome;
      if (!contagem[chave]) {
        contagem[chave] = { qtd: 0, total: 0 };
      }
      contagem[chave].qtd += item.qtd;
      contagem[chave].total += item.preco * item.qtd;
    });
  });

  const topProdutos = Object.entries(contagem)
    .sort((a, b) => b[1].qtd - a[1].qtd)
    .slice(0, 10);

  const topHtml = topProdutos.map(([nome, info]) =>
    `<li><span>${info.qtd}x ${nome}</span><strong>R$ ${info.total.toFixed(2).replace(".", ",")}</strong></li>`
  ).join("");

  box.innerHTML = `
    <div class="relatorio-resumo">
      <div class="relatorio-item">
        <small>Pedidos entregues</small>
        <strong>${totalPedidos}</strong>
      </div>
      <div class="relatorio-item">
        <small>Faturamento</small>
        <strong>R$ ${faturamento.toFixed(2).replace(".", ",")}</strong>
      </div>
      <div class="relatorio-item">
        <small>Ticket médio</small>
        <strong>R$ ${ticketMedio.toFixed(2).replace(".", ",")}</strong>
      </div>
    </div>
    <h3>Produtos mais vendidos</h3>
    <ul class="pedido-itens">${topHtml || "<li>Sem dados</li>"}</ul>
  `;
}
// ===== IMPORTAÇÃO EM BLOCO (CSV) =====

function baixarModeloCsv() {
  const cabecalho = "nome,preco,emoji,categoria,destaque,oferta,preco_oferta,imagem_url,codigo\n";
  const exemplo = "Arroz 5kg,24.90,🍚,Alimentos,true,false,,imagens/arroz.jpg,7891234567890\n";
  const blob = new Blob([cabecalho + exemplo], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "modelo_produtos_maxboi.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function parseCsv(texto) {
  // Remove BOM, se existir
  if (texto.charCodeAt(0) === 0xFEFF) texto = texto.slice(1);

  const linhas = [];
  let campo = "";
  let linhaAtual = [];
  let dentroAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    const proximo = texto[i + 1];

    if (dentroAspas) {
      if (c === '"' && proximo === '"') {
        campo += '"';
        i++;
      } else if (c === '"') {
        dentroAspas = false;
      } else {
        campo += c;
      }
    } else {
      if (c === '"') {
        dentroAspas = true;
      } else if (c === "," || c === ";") {
        linhaAtual.push(campo);
        campo = "";
      } else if (c === "\n") {
        linhaAtual.push(campo);
        linhas.push(linhaAtual);
        linhaAtual = [];
        campo = "";
      } else if (c === "\r") {
        // ignora \r; o \n cuida da quebra
      } else {
        campo += c;
      }
    }
  }

  // Última linha (se não terminou com \n)
  if (campo !== "" || linhaAtual.length > 0) {
    linhaAtual.push(campo);
    linhas.push(linhaAtual);
  }

  // Remove linhas vazias
  const linhasValidas = linhas.filter(l => l.some(v => String(v).trim() !== ""));
  if (linhasValidas.length < 2) return [];

  const cabecalho = linhasValidas[0].map(c => c.trim().toLowerCase());

  const resultado = [];
  for (let i = 1; i < linhasValidas.length; i++) {
    const valores = linhasValidas[i];
    const obj = {};
    cabecalho.forEach((col, idx) => {
      obj[col] = (valores[idx] || "").trim();
    });
    resultado.push(obj);
  }
  return resultado;
}

function paraBooleano(valor) {
  if (typeof valor === "boolean") return valor;
  const v = String(valor || "").toLowerCase().trim();
  return ["true", "1", "sim", "s", "yes", "y"].includes(v);
}

async function importarCsv() {
  const input = document.getElementById("arquivoCsv");
  const status = document.getElementById("statusImportacao");
  status.textContent = "";

  if (!input.files || input.files.length === 0) {
    alert("Selecione um arquivo CSV primeiro.");
    return;
  }

  const arquivo = input.files[0];
  const texto = await arquivo.text();
  const linhas = parseCsv(texto);

  if (linhas.length === 0) {
    status.textContent = "Nenhuma linha de produto encontrada no CSV.";
    return;
  }

  const produtosParaInserir = [];
  let ignorados = 0;

  for (const linha of linhas) {
    const nome = (linha.nome || "").trim();
    const preco = parseFloat(String(linha.preco || "").replace(",", "."));

    if (!nome || isNaN(preco)) {
      ignorados++;
      continue;
    }

    const precoOfertaRaw = String(linha.preco_oferta || "").replace(",", ".");
    const precoOferta = precoOfertaRaw ? parseFloat(precoOfertaRaw) : null;

    produtosParaInserir.push({
      nome,
      preco,
      emoji: linha.emoji || "📦",
      categoria: linha.categoria || "Geral",
      destaque: paraBooleano(linha.destaque),
      oferta: paraBooleano(linha.oferta),
      preco_oferta: isNaN(precoOferta) ? null : precoOferta,
      imagem_url: linha.imagem_url || null,
      codigo: linha.codigo || null,
      descricao: linha.descricao || "",
    });
  }

  if (produtosParaInserir.length === 0) {
    status.textContent = "Nenhum produto válido para importar (verifique nome e preço).";
    return;
  }

  status.textContent = `Importando ${produtosParaInserir.length} produtos...`;

  let inseridos = 0;
  for (let i = 0; i < produtosParaInserir.length; i += 100) {
    const lote = produtosParaInserir.slice(i, i + 100);

    const { error } = await supabaseClient
      .from("produtos")
      .upsert(lote, { onConflict: "codigo" });

    if (error) {
      status.textContent = `Erro no lote ${i + 1}: ${error.message}`;
      return;
    }
    inseridos += lote.length;
  }

  status.textContent = `✅ ${inseridos} produtos importados/atualizados com sucesso!` +
    (ignorados ? ` (${ignorados} linhas ignoradas por falta de nome/preço)` : "");

  input.value = "";
  renderizarProdutosAdmin();
  carregarSelectProdutos();
}