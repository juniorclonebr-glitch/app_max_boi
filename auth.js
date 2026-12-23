// ===== Funções compartilhadas de autenticação =====

// Retorna o usuário logado (ou null)
async function obterUsuario() {
  const { data } = await supabaseClient.auth.getUser();
  return data.user || null;
}

// Retorna o papel do usuário logado (ou null)
async function obterPapel() {
  const user = await obterUsuario();
  if (!user) return null;
  const { data, error } = await supabaseClient
    .from("perfis")
    .select("papel")
    .eq("user_id", user.id)
    .single();
  if (error || !data) return null;
  return data.papel;
}

// Protege uma página: exige login e (opcionalmente) um papel
// Uso: await protegerPagina("funcionario");
async function protegerPagina(papelExigido) {
  const user = await obterUsuario();
  if (!user) {
    window.location.href = "login.html";
    return null;
  }
  const papel = await obterPapel();
  if (papelExigido && papel !== papelExigido) {
    alert("Você não tem permissão para acessar esta página.");
    window.location.href = "login.html";
    return null;
  }
  return { user, papel };
}

// Sai da conta
async function sair() {
  await supabaseClient.auth.signOut();
  window.location.href = "login.html";
}