// ===== Troca de abas dentro do Master =====
function mostrarPainelMaster(nome, btn) {
  const paineis = {
    visao: "painelVisao",
    pedidos: "painelPedidos",
    gestao: "painelGestao",
    entregas: "painelEntregas",
    perfis: "painelPerfis",
  };

  Object.values(paineis).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });

  const alvo = document.getElementById(paineis[nome]);
  if (alvo) alvo.style.display = "block";

  document.querySelectorAll(".master-abas .aba").forEach(b => b.classList.remove("ativa"));
  if (btn) btn.classList.add("ativa");
}

// ===== Controle de status da loja =====
let lojaAtiva = true;

async function carregarStatusLoja() {
  const { data, error } = await supabaseClient
    .from("configuracoes")
    .select("valor")
    .eq("chave", "loja_ativa")
    .single();

  if (error || !data) {
    lojaAtiva = true;
  } else {
    lojaAtiva = data.valor === "true";
  }
  atualizarUIStatus();
}

function atualizarUIStatus() {
  const dot = document.getElementById("statusDot");
  const texto = document.getElementById("statusTexto");
  const btn = document.getElementById("btnToggleLoja");
  if (!dot) return;

  if (lojaAtiva) {
    dot.classList.remove("pausada");
    texto.textContent = "Loja ativa";
    btn.textContent = "Pausar loja";
    btn.className = "btn-pausar";
  } else {
    dot.classList.add("pausada");
    texto.textContent = "Loja pausada";
    btn.textContent = "Ativar loja";
    btn.className = "btn-ativar";
  }
}

async function alternarLoja() {
  const novoValor = !lojaAtiva ? "true" : "false";
  const acao = lojaAtiva ? "pausar" : "ativar";
  if (!confirm(`Tem certeza que quer ${acao} a loja para todos os clientes?`)) return;

  const { error } = await supabaseClient
    .from("configuracoes")
    .update({ valor: novoValor, atualizado_em: new Date().toISOString() })
    .eq("chave", "loja_ativa");

  if (error) {
    alert("Erro ao atualizar status da loja: " + error.message);
    return;
  }

  lojaAtiva = novoValor === "true";
  atualizarUIStatus();
}

// ===== Perfis =====
async function carregarPerfis() {
  const lista = document.getElementById("listaPerfis");
  lista.innerHTML = '<div class="vazio">Carregando usuários...</div>';

  const { data, error } = await supabaseClient
    .from("perfis")
    .select("*")
    .order("papel", { ascending: true });

  if (error) {
    lista.innerHTML = "<p>Erro ao carregar perfis: " + error.message + "</p>";
    return;
  }

  if (data.length === 0) {
    lista.innerHTML = '<div class="vazio">Nenhum perfil cadastrado.</div>';
    return;
  }

  lista.innerHTML = "";
  data.forEach(perfil => {
    const div = document.createElement("div");
    div.className = "item-produto-admin";

    div.innerHTML = `
      <div class="info">
        <div>
          <div class="nome">${perfil.nome || "Sem nome"} <span class="tags">(${perfil.papel})</span></div>
          <div class="tags" style="font-size:.72rem; color:#6e625c; word-break:break-all;">${perfil.user_id}</div>
        </div>
      </div>
      <div class="acoes">
        <button class="btn-editar" onclick="alterarPapel('${perfil.user_id}', '${perfil.papel}')">Alterar papel</button>
        <button class="btn-excluir" onclick="removerPerfil('${perfil.user_id}')">Remover</button>
      </div>
    `;
    lista.appendChild(div);
  });
}

document.getElementById("formPerfil").addEventListener("submit", async function (e) {
  e.preventDefault();

  const perfil = {
    user_id: document.getElementById("perfilUserId").value.trim(),
    nome: document.getElementById("perfilNome").value.trim(),
    papel: document.getElementById("perfilPapel").value,
  };

  const { error } = await supabaseClient.from("perfis").insert(perfil);
  if (error) {
    alert("Erro ao salvar perfil: " + error.message);
    return;
  }

  document.getElementById("formPerfil").reset();
  carregarPerfis();
});

async function alterarPapel(userId, papelAtual) {
  const novo = prompt("Novo papel (cliente, funcionario, gestor, entregador, master):", papelAtual);
  if (!novo) return;

  const papeisValidos = ["cliente", "funcionario", "gestor", "entregador", "master"];
  if (!papeisValidos.includes(novo)) {
    alert("Papel inválido.");
    return;
  }

  const { error } = await supabaseClient
    .from("perfis")
    .update({ papel: novo })
    .eq("user_id", userId);

  if (error) {
    alert("Erro ao alterar papel: " + error.message);
    return;
  }
  carregarPerfis();
}

async function removerPerfil(userId) {
  if (!confirm("Remover o acesso deste usuário ao app? (O usuário continua no Authentication)")) return;

  const { error } = await supabaseClient
    .from("perfis")
    .delete()
    .eq("user_id", userId);

  if (error) {
    alert("Erro ao remover: " + error.message);
    return;
  }
  carregarPerfis();
}

// ===== Inicialização =====
(async () => {
  const sessao = await protegerPagina("master");
  if (!sessao) return;
  await carregarStatusLoja();
  carregarPerfis();
})();