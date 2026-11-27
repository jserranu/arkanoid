// Pantalles de selecció de jugador ('list': rànquing + jugadors existents), d'entrada
// del nom ('name'), d'inici de sessió ('password'), de creació del compte ('email',
// 'newPassword', 'repeatPassword') i de recuperació de la contrasenya ('resetCode',
// 'resetPassword', 'resetRepeat'), comunes a tots els jocs. Es dibuixen al canvas del joc.
// Els comptes els gestiona shared/auth.js; el convidat juga sense contrasenya i el joc
// no en desa la puntuació.
window.PlayerSelect = ( () => {
  const LIST_ROW_HEIGHT = 30;
  const LIST_WIDTH = 300;
  const LIST_RIGHT_MARGIN = 330;   // a 800 px d'ample, la llista comença a x=470
  const LIST_HEADER_Y = 150;
  const TABLE_LEFT = 30;
  const GUEST_LABEL = 'Convidat';
  const NEW_PLAYER_LABEL = 'Nou jugador';
  const LIST_VISIBLE_ROWS = 11;    // files visibles (jugadors + «Convidat» + «Nou jugador»); la resta es desplaça
  const SCROLL_INDICATOR_COLOR = '#aaa';
  const PASSWORD_MIN_LENGTH = 6;   // mínim per defecte de Supabase Auth
  const PASSWORD_MAX_LENGTH = 72;  // límit de bcrypt a Supabase Auth
  const EMAIL_MAX_LENGTH = 254;
  const EMAIL_VISIBLE_CHARS = 30;  // l'email llarg es mostra pel final perquè hi càpiga
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const RESET_CODE_LENGTH = 6;
  const ERROR_COLOR = '#ff6b6b';
  const ERROR_MESSAGES = {
    wrongPassword: 'Contrasenya incorrecta',
    nameTaken: 'Aquest nom ja té propietari',
    network: 'No s\'ha pogut connectar amb el servidor',
    emailConfirmationRequired: 'Cal desactivar «Confirm email» al panell de Supabase',
    server: 'Error del servidor',
    invalidEmail: 'L\'email no és vàlid',
    shortPassword: `La contrasenya ha de tenir almenys ${ PASSWORD_MIN_LENGTH } caràcters`,
    passwordMismatch: 'Les contrasenyes no coincideixen',
    invalidCode: 'Codi incorrecte o caducat',
    tooManyRequests: 'Massa peticions: espera una mica i torna-ho a provar',
    invalidPassword: `La contrasenya ha de tenir almenys ${ PASSWORD_MIN_LENGTH } caràcters`
  };

  function create( {
    ctx,
    width,
    height,
    title,
    ranking,
    players,
    nameMaxLength = 10,
    defaultName = 'ANÒNIM',
    onPlayerChosen,
    onExit                           // Escape a la primera pantalla: el joc torna al seu menú
  } ) {
    const listLeft = width - LIST_RIGHT_MARGIN;
    let screen = 'list';
    let playerOptions = [];
    let selectedIndex = 0;
    let scrollOffset = 0;            // índex de la primera fila visible de la llista
    let nameInput = '';
    let passwordInput = '';
    let passwordPlayer = '';         // jugador que inicia sessió a la pantalla 'password'
    let accountName = '';            // jugador del compte que es crea
    let accountClaim = false;        // true: jugador existent sense compte que es reclama
    let accountOrigin = 'list';      // pantalla on torna Escape des de la creació del compte
    let emailInput = '';
    let newPasswordInput = '';
    let repeatPasswordInput = '';
    let pending = false;             // s'està esperant el servidor
    let errorMessage = null;
    let resetCodeInput = '';         // recuperació de la contrasenya de passwordPlayer
    let resetPasswordInput = '';
    let resetRepeatInput = '';

    function guestIndex() {
      return playerOptions.length;
    }

    function newPlayerIndex() {
      return playerOptions.length + 1;
    }

    function optionCount() {
      return playerOptions.length + 2;
    }

    function maxScrollOffset() {
      return Math.max( 0, optionCount() - LIST_VISIBLE_ROWS );
    }

    // Desplaça la finestra el mínim necessari perquè la selecció es vegi
    function ensureSelectionVisible() {
      if ( selectedIndex < scrollOffset ) {
        scrollOffset = selectedIndex;
      } else if ( selectedIndex >= scrollOffset + LIST_VISIBLE_ROWS ) {
        scrollOffset = selectedIndex - LIST_VISIBLE_ROWS + 1;
      }
    }

    function enterList() {
      playerOptions = players.names;
      selectedIndex = 0;
      scrollOffset = 0;
      nameInput = '';
      errorMessage = null;
      screen = 'list';
    }

    function enterName() {
      nameInput = '';
      errorMessage = null;
      screen = 'name';
    }

    function enterPassword( name ) {
      passwordPlayer = name;
      passwordInput = '';
      errorMessage = null;
      screen = 'password';
    }

    // Comença la creació del compte d'un jugador nou o d'un d'existent sense compte
    function enterAccount( name, claim ) {
      accountName = name;
      accountClaim = claim;
      accountOrigin = screen;
      emailInput = '';
      newPasswordInput = '';
      repeatPasswordInput = '';
      errorMessage = null;
      screen = 'email';
    }

    function returnToAccountOrigin() {
      if ( accountOrigin === 'name' ) enterName(); else enterList();
    }

    function enterResetCode() {
      resetCodeInput = '';
      resetPasswordInput = '';
      resetRepeatInput = '';
      errorMessage = null;
      screen = 'resetCode';
    }

    function returnToPassword() {
      enterPassword( passwordPlayer );
    }

    // Tanca la sessió de la partida anterior: cada partida torna a demanar la contrasenya
    function start() {
      pending = false;
      Auth.signOut();
      if ( players.isEmpty() ) {
        enterName();
      } else {
        enterList();
      }
    }

    function playAsGuest() {
      onPlayerChosen( defaultName, { guest: true } );
    }

    function playAs( registeredName ) {
      players.touch( registeredName );
      onPlayerChosen( registeredName, { guest: false } );
    }

    function chooseExisting( name ) {
      if ( players.hasAccount( name ) ) {
        enterPassword( name );
      } else {
        enterAccount( name, true );
      }
    }

    function confirmSelection() {
      if ( selectedIndex < playerOptions.length ) {
        chooseExisting( playerOptions[ selectedIndex ] );
      } else if ( selectedIndex === guestIndex() ) {
        playAsGuest();
      } else {
        enterName();
      }
    }

    // Nom buit: convidat. Nom existent amb compte: ja té propietari. Nom existent
    // sense compte: es reclama amb la grafia registrada. Nom nou: es crea.
    function confirmName() {
      const name = nameInput.trim();
      if ( name === '' ) {
        playAsGuest();
        return;
      }
      const registeredName = players.registeredName( name );
      if ( registeredName !== null && players.hasAccount( registeredName ) ) {
        nameInput = '';
        errorMessage = ERROR_MESSAGES.nameTaken;
        return;
      }
      enterAccount( registeredName || name, registeredName !== null );
    }

    // Resposta d'error del servidor: es mostra i es pot tornar a provar des de la mateixa pantalla
    function showServerError( error ) {
      console.error( error );
      pending = false;
      errorMessage = ERROR_MESSAGES[ error.code ] || ERROR_MESSAGES.server;
    }

    function confirmPassword() {
      if ( passwordInput === '' ) return;
      pending = true;
      errorMessage = null;
      Auth.signIn( passwordPlayer, passwordInput )
        .then( ( registeredName ) => {
          pending = false;
          playAs( registeredName );
        } )
        .catch( ( error ) => {
          passwordInput = '';
          showServerError( error );
        } );
    }

    function confirmEmail() {
      if ( !EMAIL_PATTERN.test( emailInput.trim() ) ) {
        errorMessage = ERROR_MESSAGES.invalidEmail;
        return;
      }
      errorMessage = null;
      screen = 'newPassword';
    }

    function confirmNewPassword() {
      if ( newPasswordInput.length < PASSWORD_MIN_LENGTH ) {
        errorMessage = ERROR_MESSAGES.shortPassword;
        return;
      }
      repeatPasswordInput = '';
      errorMessage = null;
      screen = 'repeatPassword';
    }

    // Si les dues contrasenyes no coincideixen es tornen a demanar totes dues.
    // Si el nom ja té propietari es torna a la pantalla d'origen.
    function confirmRepeatPassword() {
      if ( repeatPasswordInput !== newPasswordInput ) {
        newPasswordInput = '';
        repeatPasswordInput = '';
        screen = 'newPassword';
        errorMessage = ERROR_MESSAGES.passwordMismatch;
        return;
      }
      pending = true;
      errorMessage = null;
      Auth.createAccount( accountName, emailInput.trim(), newPasswordInput )
        .then( ( registeredName ) => {
          pending = false;
          playAs( registeredName );
        } )
        .catch( ( error ) => {
          if ( error.code === 'nameTaken' ) returnToAccountOrigin();
          showServerError( error );
        } );
    }

    // Demana un codi de recuperació (F2). Si ja se n'han demanat massa, també es passa a la
    // pantalla del codi: el darrer codi enviat continua valent.
    function requestReset() {
      pending = true;
      errorMessage = null;
      Auth.requestPasswordReset( passwordPlayer )
        .then( () => {
          pending = false;
          enterResetCode();
        } )
        .catch( ( error ) => {
          if ( error.code === 'tooManyRequests' && screen === 'password' ) enterResetCode();
          showServerError( error );
        } );
    }

    function confirmResetCode() {
      if ( resetCodeInput.length !== RESET_CODE_LENGTH ) return;
      errorMessage = null;
      screen = 'resetPassword';
    }

    function confirmResetPassword() {
      if ( resetPasswordInput.length < PASSWORD_MIN_LENGTH ) {
        errorMessage = ERROR_MESSAGES.shortPassword;
        return;
      }
      resetRepeatInput = '';
      errorMessage = null;
      screen = 'resetRepeat';
    }

    // Si el codi no val, es torna a demanar el codi; amb qualsevol altre error, Enter ho torna a provar
    function confirmResetRepeat() {
      if ( resetRepeatInput !== resetPasswordInput ) {
        resetPasswordInput = '';
        resetRepeatInput = '';
        screen = 'resetPassword';
        errorMessage = ERROR_MESSAGES.passwordMismatch;
        return;
      }
      pending = true;
      errorMessage = null;
      Auth.resetPassword( passwordPlayer, resetCodeInput, resetPasswordInput )
        .then( ( registeredName ) => {
          pending = false;
          playAs( registeredName );
        } )
        .catch( ( error ) => {
          if ( error.code === 'invalidCode' ) enterResetCode();
          showServerError( error );
        } );
    }

    function getListRowAt( x, y ) {
      if ( x < listLeft || x > listLeft + LIST_WIDTH ) return -1;
      const firstRowTop = LIST_HEADER_Y + LIST_ROW_HEIGHT / 2;
      const row = Math.floor( ( y - firstRowTop ) / LIST_ROW_HEIGHT );
      const visibleRows = Math.min( LIST_VISIBLE_ROWS, optionCount() - scrollOffset );
      return row >= 0 && row < visibleRows ? scrollOffset + row : -1;
    }

    function optionLabel( index ) {
      if ( index === guestIndex() ) return GUEST_LABEL;
      if ( index === newPlayerIndex() ) return NEW_PLAYER_LABEL;
      return playerOptions[ index ];
    }

    function drawList() {
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText( title, width / 2, 50 );
      ctx.font = '22px sans-serif';
      ctx.fillText( 'Tria jugador', width / 2, 95 );

      ctx.fillStyle = '#fff';
      ranking.drawTable( ctx, TABLE_LEFT, LIST_HEADER_Y, null );

      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText( 'Jugadors', listLeft, LIST_HEADER_Y );

      ctx.font = '18px monospace';
      const lastVisible = Math.min( optionCount(), scrollOffset + LIST_VISIBLE_ROWS ) - 1;
      for ( let i = scrollOffset; i <= lastVisible; i++ ) {
        const isFixedOption = i >= playerOptions.length;
        const y = LIST_HEADER_Y + ( i - scrollOffset + 1 ) * LIST_ROW_HEIGHT;
        const selected = i === selectedIndex;
        if ( selected ) {
          ctx.fillStyle = 'rgba(255, 235, 59, 0.2)';
          ctx.fillRect( listLeft - 8, y - LIST_ROW_HEIGHT / 2, LIST_WIDTH, LIST_ROW_HEIGHT );
        }
        ctx.fillStyle = selected ? '#ffeb3b' : ( isFixedOption ? '#aaa' : '#fff' );
        ctx.textAlign = 'left';
        ctx.fillText( ( selected ? '> ' : '  ' ) + optionLabel( i ), listLeft, y );
      }

      // Indicadors de files amagades: ▲ a la capçalera, ▼ sota l'última fila visible
      ctx.fillStyle = SCROLL_INDICATOR_COLOR;
      ctx.textAlign = 'right';
      const indicatorX = listLeft + LIST_WIDTH - 16;
      if ( scrollOffset > 0 ) {
        ctx.fillText( '▲', indicatorX, LIST_HEADER_Y );
      }
      if ( scrollOffset < maxScrollOffset() ) {
        ctx.fillText( '▼', indicatorX, LIST_HEADER_Y + ( LIST_VISIBLE_ROWS + 1 ) * LIST_ROW_HEIGHT );
      }

      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.font = '16px sans-serif';
      ctx.fillText( '↑↓ per triar · Enter o clic per jugar · Esc per tornar als jocs', width / 2, height - 40 );
    }

    // Pantalla amb un camp de text: títol del joc, introducció opcional, etiqueta,
    // valor amb cursor i ajudes
    function drawInputScreen( label, value, hints, intro = null ) {
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = 'bold 56px sans-serif';
      ctx.fillText( title, width / 2, height / 2 - 120 );

      if ( intro !== null ) {
        ctx.font = '20px sans-serif';
        ctx.fillStyle = '#aaa';
        ctx.fillText( intro, width / 2, height / 2 - 70 );
        ctx.fillStyle = '#fff';
      }

      ctx.font = '24px sans-serif';
      ctx.fillText( label, width / 2, height / 2 - 30 );

      const cursorVisible = Math.floor( performance.now() / 500 ) % 2 === 0;
      ctx.font = 'bold 36px monospace';
      ctx.fillText( value + ( cursorVisible ? '_' : ' ' ), width / 2, height / 2 + 20 );

      ctx.font = '16px sans-serif';
      hints.forEach( ( hint, index ) => ctx.fillText( hint, width / 2, height / 2 + 80 + index * 28 ) );
    }

    function masked( value ) {
      return '•'.repeat( value.length );
    }

    function visibleEmail() {
      return emailInput.length > EMAIL_VISIBLE_CHARS
        ? '…' + emailInput.slice( -( EMAIL_VISIBLE_CHARS - 1 ) )
        : emailInput;
    }

    function drawName() {
      drawInputScreen( 'Escriu el teu nom', nameInput, [
        'Prem Enter per començar (sense nom, com a convidat)',
        players.isEmpty() ? 'Esc per tornar als jocs' : 'Esc per tornar'
      ] );
    }

    function drawPassword() {
      drawInputScreen( `Contrasenya de ${ passwordPlayer }`, masked( passwordInput ), [
        'Prem Enter per començar',
        'F2: he oblidat la contrasenya',
        'Esc per tornar'
      ] );
    }

    function drawResetCode() {
      drawInputScreen( `Escriu el codi de ${ RESET_CODE_LENGTH } xifres`, resetCodeInput, [
        'Prem Enter per continuar',
        'F2: envia un altre codi',
        'Esc per tornar'
      ], `Si ${ passwordPlayer } té email, s\'hi ha enviat un codi` );
    }

    function drawResetPasswordScreen( label, value ) {
      drawInputScreen( label, value, [ 'Prem Enter per continuar', 'Esc per tornar' ],
        `Nova contrasenya de ${ passwordPlayer }` );
    }

    function drawAccountScreen( label, value ) {
      const intro = accountClaim
        ? `${ accountName } encara no té contrasenya: crea-la`
        : `Nou jugador: ${ accountName }`;
      drawInputScreen( label, value, [ 'Prem Enter per continuar', 'Esc per tornar' ], intro );
    }

    function drawStatus() {
      if ( !pending && errorMessage === null ) return;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '18px sans-serif';
      ctx.fillStyle = pending ? '#fff' : ERROR_COLOR;
      ctx.fillText( pending ? 'Connectant…' : errorMessage, width / 2, height - 70 );
    }

    function handleListKey( e ) {
      const count = optionCount();
      if ( e.key === 'ArrowUp' ) {
        e.preventDefault();
        selectedIndex = ( selectedIndex - 1 + count ) % count;
        ensureSelectionVisible();
      } else if ( e.key === 'ArrowDown' ) {
        e.preventDefault();
        selectedIndex = ( selectedIndex + 1 ) % count;
        ensureSelectionVisible();
      } else if ( e.key === 'Enter' ) {
        e.preventDefault();
        confirmSelection();
      } else if ( e.key === 'Escape' ) {
        onExit();
      }
    }

    function handleNameKey( e ) {
      if ( e.key === 'Escape' ) {
        // sense jugadors no hi ha llista: l'entrada del nom és la primera pantalla
        if ( players.isEmpty() ) onExit(); else enterList();
      } else if ( e.key === 'Backspace' ) {
        e.preventDefault();
        nameInput = nameInput.slice( 0, -1 );
      } else if ( e.key === 'Enter' ) {
        e.preventDefault();
        confirmName();
      } else if ( e.key === ' ' ) {
        e.preventDefault();
        if ( nameInput.length > 0 && nameInput.length < nameMaxLength ) {
          nameInput += ' ';
        }
      } else if ( !e.ctrlKey && !e.metaKey && !e.altKey && /^[\p{L}\p{N}]$/u.test( e.key ) ) {
        if ( nameInput.length < nameMaxLength ) {
          nameInput += e.key;
        }
      }
    }

    const acceptsAny = () => true;
    const acceptsEmailChar = ( key ) => key !== ' ';
    const acceptsDigit = ( key ) => /^[0-9]$/.test( key );

    // Camps de text de les pantalles de contrasenya i de creació del compte.
    // Accepten un sol caràcter imprimible per tecla (e.key d'un sol caràcter).
    const TEXT_FIELDS = {
      password: {
        get: () => passwordInput, set: ( value ) => { passwordInput = value; },
        maxLength: PASSWORD_MAX_LENGTH, accepts: acceptsAny, onEnter: confirmPassword, onEscape: enterList,
        onF2: requestReset
      },
      email: {
        get: () => emailInput, set: ( value ) => { emailInput = value; },
        maxLength: EMAIL_MAX_LENGTH, accepts: acceptsEmailChar, onEnter: confirmEmail, onEscape: returnToAccountOrigin
      },
      newPassword: {
        get: () => newPasswordInput, set: ( value ) => { newPasswordInput = value; },
        maxLength: PASSWORD_MAX_LENGTH, accepts: acceptsAny, onEnter: confirmNewPassword, onEscape: returnToAccountOrigin
      },
      repeatPassword: {
        get: () => repeatPasswordInput, set: ( value ) => { repeatPasswordInput = value; },
        maxLength: PASSWORD_MAX_LENGTH, accepts: acceptsAny, onEnter: confirmRepeatPassword, onEscape: returnToAccountOrigin
      },
      resetCode: {
        get: () => resetCodeInput, set: ( value ) => { resetCodeInput = value; },
        maxLength: RESET_CODE_LENGTH, accepts: acceptsDigit, onEnter: confirmResetCode, onEscape: returnToPassword,
        onF2: requestReset
      },
      resetPassword: {
        get: () => resetPasswordInput, set: ( value ) => { resetPasswordInput = value; },
        maxLength: PASSWORD_MAX_LENGTH, accepts: acceptsAny, onEnter: confirmResetPassword, onEscape: returnToPassword
      },
      resetRepeat: {
        get: () => resetRepeatInput, set: ( value ) => { resetRepeatInput = value; },
        maxLength: PASSWORD_MAX_LENGTH, accepts: acceptsAny, onEnter: confirmResetRepeat, onEscape: returnToPassword
      }
    };

    function handleTextFieldKey( e ) {
      const field = TEXT_FIELDS[ screen ];
      if ( e.key === 'Escape' ) {
        field.onEscape();
      } else if ( e.key === 'Enter' ) {
        e.preventDefault();
        field.onEnter();
      } else if ( e.key === 'Backspace' ) {
        e.preventDefault();
        field.set( field.get().slice( 0, -1 ) );
      } else if ( e.key === 'F2' && field.onF2 ) {
        e.preventDefault();
        field.onF2();
      } else if ( !e.ctrlKey && !e.metaKey && !e.altKey && [ ...e.key ].length === 1 && field.accepts( e.key ) ) {
        e.preventDefault();
        if ( field.get().length < field.maxLength ) field.set( field.get() + e.key );
      }
    }

    const KEY_HANDLERS = {
      list: handleListKey,
      name: handleNameKey,
      password: handleTextFieldKey,
      email: handleTextFieldKey,
      newPassword: handleTextFieldKey,
      repeatPassword: handleTextFieldKey,
      resetCode: handleTextFieldKey,
      resetPassword: handleTextFieldKey,
      resetRepeat: handleTextFieldKey
    };
    const DRAWERS = {
      list: drawList,
      name: drawName,
      password: drawPassword,
      email: () => drawAccountScreen( 'El teu email (per recuperar la contrasenya)', visibleEmail() ),
      newPassword: () => drawAccountScreen( `Tria una contrasenya (mínim ${ PASSWORD_MIN_LENGTH } caràcters)`, masked( newPasswordInput ) ),
      repeatPassword: () => drawAccountScreen( 'Repeteix la contrasenya', masked( repeatPasswordInput ) ),
      resetCode: drawResetCode,
      resetPassword: () => drawResetPasswordScreen( `Tria una contrasenya (mínim ${ PASSWORD_MIN_LENGTH } caràcters)`, masked( resetPasswordInput ) ),
      resetRepeat: () => drawResetPasswordScreen( 'Repeteix la contrasenya', masked( resetRepeatInput ) )
    };

    return {
      start,
      // true mentre s'espera el servidor: el joc no ha d'atendre el botó «Jocs»
      isPending: () => pending,
      draw() {
        DRAWERS[ screen ]();
        drawStatus();
      },
      // Mentre s'espera el servidor s'ignoren el teclat i el ratolí
      handleKey( e ) {
        if ( pending ) return;
        KEY_HANDLERS[ screen ]( e );
      },
      // Retorna true si el moviment s'ha consumit (llista de jugadors); a les pantalles
      // de text el joc el pot continuar fent servir
      handleMouseMove( x, y ) {
        if ( pending ) return true;
        if ( screen !== 'list' ) return false;
        const row = getListRowAt( x, y );
        if ( row !== -1 ) selectedIndex = row;
        return true;
      },
      handleClick( x, y ) {
        if ( pending || screen !== 'list' ) return;
        const row = getListRowAt( x, y );
        if ( row === -1 ) return;
        selectedIndex = row;
        confirmSelection();
      },
      // Desplaça la llista una fila per pas sense canviar la selecció.
      // Retorna true si l'event s'ha consumit (llista de jugadors)
      handleWheel( deltaY ) {
        if ( pending ) return true;
        if ( screen !== 'list' ) return false;
        const step = Math.sign( deltaY );
        scrollOffset = Math.min( maxScrollOffset(), Math.max( 0, scrollOffset + step ) );
        return true;
      }
    };
  }

  return { create };
} )();
