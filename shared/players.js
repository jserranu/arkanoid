// Llista de jugadors comuna a tots els jocs, desada a Supabase (taula players).
// Ordenada per última partida; els noms es comparen sense distingir majúscules.
// load és asíncron; la resta treballa sobre la còpia en memòria.
// El registre i l'inici de sessió dels jugadors els fa shared/auth.js.
window.Players = ( () => {
  function requireClient() {
    if ( !Db.client ) throw new Error( Db.configError );
    return Db.client;
  }

  function normalize( name ) {
    return name.toLowerCase();
  }

  function create() {
    let players = [];               // [{ name, hasAccount }]

    function find( name ) {
      const key = normalize( name );
      return players.find( ( player ) => normalize( player.name ) === key );
    }

    // Rebutja la promesa si no hi ha connexió o configuració; en aquest cas la llista no canvia
    async function load() {
      const { data, error } = await requireClient()
        .from( 'players' )
        .select( 'name, user_id' )
        .order( 'last_played', { ascending: false } );
      if ( error ) throw error;
      players = data.map( ( row ) => ( { name: row.name, hasAccount: row.user_id !== null } ) );
    }

    // Grafia registrada d'un nom (sense distingir majúscules), o null si no existeix
    function registeredName( name ) {
      const player = find( name );
      return player ? player.name : null;
    }

    // Mou el jugador a dalt de tot (acaba de jugar) i el marca amb compte
    function touch( name ) {
      const player = find( name ) || { name };
      player.hasAccount = true;
      players = [ player, ...players.filter( ( item ) => item !== player ) ];
    }

    return {
      load,
      registeredName,
      touch,
      hasAccount: ( name ) => Boolean( find( name ) && find( name ).hasAccount ),
      isEmpty: () => players.length === 0,
      get names() {
        return players.map( ( player ) => player.name );
      }
    };
  }

  return { create };
} )();
