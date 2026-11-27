// Rànquing Top N d'un joc, desat a Supabase (vista ranking_best: millor puntuació de cada jugador).
// Cada joc en crea una instància amb el seu gameId i, opcionalment, una columna extra.
// load i add són asíncrons; entries, isEmpty i drawTable treballen sobre la còpia en memòria.
window.Ranking = ( () => {
  const TABLE_ROW_HEIGHT = 30;

  function requireClient() {
    if ( !Db.client ) throw new Error( Db.configError );
    return Db.client;
  }

  function create( { gameId, maxEntries = 10, extraField = null, extraLabel = null } ) {
    let entries = [];

    function toEntry( row ) {
      const entry = { id: row.id, name: row.name, score: row.score, date: Date.parse( row.created_at ) };
      if ( extraField !== null ) entry[ extraField ] = row.extra;
      return entry;
    }

    // Rebutja la promesa si no hi ha connexió o configuració; en aquest cas entries no canvia
    async function load() {
      const { data, error } = await requireClient()
        .from( 'ranking_best' )
        .select( 'id, name, score, extra, created_at' )
        .eq( 'game_id', gameId )
        .order( 'score', { ascending: false } )
        .order( 'created_at', { ascending: true } )
        .limit( maxEntries );
      if ( error ) throw error;
      entries = data.map( toEntry );
    }

    // Desa la partida del jugador amb sessió iniciada (el servidor el treu de la sessió)
    // i torna a carregar el Top. Retorna l'entrada nova si hi ha entrat, o null si no hi ha entrat.
    async function add( { score, extra } ) {
      const { data: scoreId, error } = await requireClient().rpc( 'add_score', {
        p_game_id: gameId,
        p_score: score,
        p_extra: extra === undefined ? null : extra
      } );
      if ( error ) throw error;
      await load();
      return entries.find( ( entry ) => entry.id === scoreId ) || null;
    }

    function drawTable( ctx, left, top, highlightEntry ) {
      const columns = { position: left, name: left + 50, score: left + 320, extra: left + 400 };

      ctx.textBaseline = 'middle';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = '#aaa';
      ctx.textAlign = 'right';
      ctx.fillText( '#', columns.position, top );
      ctx.textAlign = 'left';
      ctx.fillText( 'Nom', columns.name, top );
      ctx.textAlign = 'right';
      ctx.fillText( 'Punts', columns.score, top );
      if ( extraField !== null ) ctx.fillText( extraLabel, columns.extra, top );

      ctx.font = '18px monospace';
      entries.forEach( ( entry, index ) => {
        const y = top + ( index + 1 ) * TABLE_ROW_HEIGHT;
        ctx.fillStyle = entry === highlightEntry ? '#ffeb3b' : '#fff';
        ctx.textAlign = 'right';
        ctx.fillText( `${ index + 1 }`, columns.position, y );
        ctx.textAlign = 'left';
        ctx.fillText( entry.name, columns.name, y );
        ctx.textAlign = 'right';
        ctx.fillText( `${ entry.score }`, columns.score, y );
        if ( extraField !== null ) ctx.fillText( `${ entry[ extraField ] }`, columns.extra, y );
      } );
    }

    return {
      load,
      add,
      drawTable,
      isEmpty: () => entries.length === 0,
      get entries() {
        return entries.slice();
      }
    };
  }

  return { create };
} )();
