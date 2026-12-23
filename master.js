async function carregarPerfis() {
  const lista = document.getElementById("listaPerfis");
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
        <span class="nome">${perfil.nome || "Sem nome"} — ${perfil.papel}</span>
        <span class="tags">${perfil.user_id}</span>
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
  if (!["cliente", "funcionario", "gestor", "entregador", "master"].includes(novo)) {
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
  carregarPerfis();
})();