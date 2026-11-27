// Client de Supabase comú a tots els jocs.
// Necessita carregats abans la llibreria supabase-js (CDN) i shared/supabase-config.js.
// Si falta alguna de les dues, client és null i configError en diu el motiu.
window.Db = ( () => {
  const config = window.SUPABASE_CONFIG;
  let client = null;
  let configError = null;

  if ( !window.supabase || typeof window.supabase.createClient !== 'function' ) {
    configError = 'No s\'ha pogut carregar la llibreria de Supabase';
  } else if ( !config || !config.url || !config.publishableKey ) {
    configError = 'Falta la configuració de Supabase (shared/supabase-config.js)';
  } else {
    try {
      client = window.supabase.createClient( config.url, config.publishableKey, { auth: { persistSession: false } } );
    } catch ( error ) {
      configError = 'La configuració de Supabase no és vàlida';
    }
  }

  return { client, configError };
} )();
