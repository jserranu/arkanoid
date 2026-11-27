// Llista de jugadors comuna a tots els jocs, desada a Supabase (taula players).
// Ordenada per última partida; els noms es comparen sense distingir majúscules al servidor.
// load i register són asíncrons; isEmpty i names treballen sobre la còpia en memòria.
window.Players = ( () => {
  function requireClient() {
    if ( !Db.client ) throw new Error( Db.configError );
    return Db.client;
  }

  function create() {
    let names = [];

    // Rebutja la promesa si no hi ha connexió o configuració; en aquest cas la llista no canvia
    async function load() {
      const { data, error } = await requireClient()
        .from( 'players' )
        .select( 'name' )
        .order( 'last_played', { ascending: false } );
      if ( error ) throw error;
      names = data.map( ( row ) => row.name );
    }

    // Registra el jugador (o n'actualitza l'última partida) i retorna la grafia registrada,
    // que passa a ser la primera de la llista
    async function register( name ) {
      const { data: registeredName, error } = await requireClient().rpc( 'register_player', { p_name: name } );
      if ( error ) throw error;
      names = [ registeredName, ...names.filter( ( item ) => item !== registeredName ) ];
      return registeredName;
    }

    return {
      load,
      register,
      isEmpty: () => names.length === 0,
      get names() {
        return names.slice();
      }
    };
  }

  return { create };
} )();
