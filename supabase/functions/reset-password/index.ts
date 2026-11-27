// Edge Function reset-password: canvia la contrasenya d'un jugador amb el codi de 6 xifres
// que li ha enviat request-password-reset.
// Cos: { name, code, password }. Respostes: 200 { ok: true }, 400 { error: 'invalid_code' }
// (incorrecte, caducat, esgotat o inexistent, sense distingir-los) o 400 { error: 'invalid_password' }.
// Es desplega des de l'editor d'Edge Functions del panell, amb «Verify JWT» desactivat.
// És autònoma (no comparteix fitxers amb request-password-reset) perquè es pugui enganxar a l'editor.
import { createClient } from 'npm:@supabase/supabase-js@2.118.0';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',   // des de file:// l'origen és null
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const NAME_MAX_LENGTH = 10;
const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_MAX_LENGTH = 72;         // límit de bcrypt a Supabase Auth
const MAX_ATTEMPTS = 5;
const CODE_PATTERN = /^\d{6}$/;

function json( body: unknown, status = 200 ): Response {
  return new Response( JSON.stringify( body ), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
  } );
}

const invalidCode = () => json( { error: 'invalid_code' }, 400 );
const invalidPassword = () => json( { error: 'invalid_password' }, 400 );

async function sha256Hex( text: string ): Promise<string> {
  const digest = await crypto.subtle.digest( 'SHA-256', new TextEncoder().encode( text ) );
  return Array.from( new Uint8Array( digest ), ( byte ) => byte.toString( 16 ).padStart( 2, '0' ) ).join( '' );
}

function requireEnv( name: string ): string {
  const value = Deno.env.get( name );
  if ( !value ) throw new Error( `Falta el secret ${ name }` );
  return value;
}

Deno.serve( async ( req: Request ) => {
  if ( req.method === 'OPTIONS' ) return new Response( 'ok', { headers: CORS_HEADERS } );
  if ( req.method !== 'POST' ) return json( { error: 'method_not_allowed' }, 405 );

  try {
    const { name, code, password } = await req.json().catch( () => ( {} ) );
    if ( typeof password !== 'string'
      || password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH ) return invalidPassword();
    if ( typeof name !== 'string' || name.length > NAME_MAX_LENGTH
      || typeof code !== 'string' || !CODE_PATTERN.test( code ) ) return invalidCode();

    const admin = createClient( requireEnv( 'SUPABASE_URL' ), requireEnv( 'SUPABASE_SERVICE_ROLE_KEY' ), {
      auth: { persistSession: false, autoRefreshToken: false }
    } );

    const { data: targets, error: targetError } = await admin.rpc( 'password_reset_target', { p_name: name } );
    if ( targetError ) throw targetError;
    const target = targets && targets[ 0 ];
    if ( !target || !target.user_id ) return invalidCode();

    const { data: reset, error: resetError } = await admin
      .from( 'password_resets' )
      .select( 'code_hash, expires_at, attempts' )
      .eq( 'player_id', target.player_id )
      .maybeSingle();
    if ( resetError ) throw resetError;
    if ( !reset || Date.parse( reset.expires_at ) < Date.now() || reset.attempts >= MAX_ATTEMPTS ) return invalidCode();

    if ( await sha256Hex( `${ target.player_id }:${ code }` ) !== reset.code_hash ) {
      const { error: attemptError } = await admin
        .from( 'password_resets' )
        .update( { attempts: reset.attempts + 1 } )
        .eq( 'player_id', target.player_id );
      if ( attemptError ) throw attemptError;
      return invalidCode();
    }

    // codi correcte: si Auth rebutja la contrasenya, el codi continua vigent per tornar-ho a provar
    const { error: updateError } = await admin.auth.admin.updateUserById( target.user_id, { password } );
    if ( updateError ) {
      if ( updateError.code === 'weak_password' ) return invalidPassword();
      throw updateError;
    }

    const { error: deleteError } = await admin.from( 'password_resets' ).delete().eq( 'player_id', target.player_id );
    if ( deleteError ) throw deleteError;
    return json( { ok: true } );
  } catch ( error ) {
    console.error( error );
    return json( { error: 'server' }, 500 );
  }
} );
