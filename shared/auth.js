// Comptes de jugador amb Supabase Auth, comuns a tots els jocs.
// Cada jugador és un usuari d'Auth amb un email intern derivat del nom (p-<hex>@<domini>):
// el jugador només tria el nom i escriu la contrasenya. La sessió només viu en memòria.
// Els errors es rebutgen amb error.code: 'wrongPassword', 'nameTaken', 'network',
// 'emailConfirmationRequired' o 'server'.
window.Auth = ( () => {
  const DEFAULT_EMAIL_DOMAIN = 'jugadors.invalid';

  function requireClient() {
    if ( !Db.client ) throw authError( 'network', new Error( Db.configError ) );
    return Db.client;
  }

  function authError( code, cause ) {
    const error = new Error( code );
    error.code = code;
    error.cause = cause;
    return error;
  }

  // Els noms poden tenir accents i espais: es codifiquen en hexadecimal (UTF-8) perquè
  // la part local de l'email sigui vàlida. 10 caràcters → com a màxim 60 xifres.
  function syntheticEmail( name ) {
    const config = window.SUPABASE_CONFIG || {};
    const domain = config.authEmailDomain || DEFAULT_EMAIL_DOMAIN;
    const bytes = new TextEncoder().encode( name.toLowerCase() );
    const hex = Array.from( bytes, ( byte ) => byte.toString( 16 ).padStart( 2, '0' ) ).join( '' );
    return `p-${ hex }@${ domain }`;
  }

  function classify( error, invalidCredentialsCode = 'wrongPassword' ) {
    const message = String( error && error.message || '' );
    if ( error && error.code === 'invalid_credentials' ) return authError( invalidCredentialsCode, error );
    if ( message.includes( 'name_taken' ) ) return authError( 'nameTaken', error );
    if ( error && ( error.name === 'AuthRetryableFetchError' || error.status === 0 ) || /fetch/i.test( message ) ) {
      return authError( 'network', error );
    }
    return authError( 'server', error );
  }

  // Inicia la sessió del jugador i en retorna la grafia registrada
  async function signIn( name, password ) {
    const client = requireClient();
    const { error } = await client.auth.signInWithPassword( { email: syntheticEmail( name ), password } );
    if ( error ) throw classify( error );
    const { data: registeredName, error: rpcError } = await client.rpc( 'touch_player' );
    if ( rpcError ) throw classify( rpcError );
    return registeredName;
  }

  // Crea el compte i el vincula al nom (jugador nou o reclamació d'un d'existent sense compte).
  // Si un intent anterior va crear el compte però no el va vincular, s'inicia sessió i es continua.
  async function createAccount( name, email, password ) {
    const client = requireClient();
    const authEmail = syntheticEmail( name );
    const { data, error } = await client.auth.signUp( { email: authEmail, password } );
    if ( error ) {
      if ( error.code !== 'user_already_exists' ) throw classify( error );
      // el compte ja existeix: si la contrasenya no és la seva, el nom és d'algú altre
      const { error: signInError } = await client.auth.signInWithPassword( { email: authEmail, password } );
      if ( signInError ) throw classify( signInError, 'nameTaken' );
    } else if ( !data.session ) {
      throw authError( 'emailConfirmationRequired' );
    }
    const { data: registeredName, error: rpcError } = await client.rpc( 'link_player', { p_name: name, p_email: email } );
    if ( rpcError ) throw classify( rpcError );
    return registeredName;
  }

  // Tanca la sessió en aquest navegador; no falla mai cap a fora
  async function signOut() {
    if ( !Db.client ) return;
    try {
      await Db.client.auth.signOut( { scope: 'local' } );
    } catch ( error ) {
      // sense sessió o sense xarxa: no hi ha res a fer
    }
  }

  return { signIn, createAccount, signOut };
} )();
