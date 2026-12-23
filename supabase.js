// ===== Configuração do Supabase =====
// Substitua pelos valores do seu projeto (Project Settings → API)
const SUPABASE_URL = "https://wbcjpfwwfytsomduwzpl.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_XHqnZs7jEpDMv-m_NmgpeA_xuP15vj4";

// Cliente Supabase (versão UMD, carregada via <script> no HTML)
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);