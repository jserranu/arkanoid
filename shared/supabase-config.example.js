// Plantilla de la configuració de Supabase.
// Copiar-la a shared/supabase-config.js (versionat i publicat) i omplir-hi els valors del projecte
// (panell de Supabase → Project Settings → API Keys, clau «publishable» sb_publishable_…).
// authEmailDomain: domini dels emails interns dels comptes de jugador (no reben mai correus).
window.SUPABASE_CONFIG = {
  url: 'https://<projecte>.supabase.co',
  publishableKey: '<clau-publishable>',
  authEmailDomain: 'jugadors.invalid'
};
