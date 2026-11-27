// Edge Function request-password-reset: envia per email un codi de 6 xifres per recuperar
// la contrasenya d'un jugador, a l'email privat desat a player_contacts.
// Cos: { name }. Respon sempre { ok: true } encara que el jugador no existeixi o no tingui
// email (no es revela res); 429 { error: 'too_many_requests' } si se supera el límit.
// Es desplega des de l'editor d'Edge Functions del panell, amb «Verify JWT» desactivat.
// Secrets: SMTP_HOST, SMTP_PORT (465), SMTP_USER, SMTP_PASSWORD, SMTP_FROM.
import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
import nodemailer from 'npm:nodemailer@6.9.16';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',   // des de file:// l'origen és null
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const NAME_MAX_LENGTH = 10;
const CODE_TTL_MS = 15 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const MAX_REQUESTS_PER_MINUTE = 1;
const MAX_REQUESTS_PER_HOUR = 5;

function json( body: unknown, status = 200 ): Response {
  return new Response( JSON.stringify( body ), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
  } );
}

async function sha256Hex( text: string ): Promise<string> {
  const digest = await crypto.subtle.digest( 'SHA-256', new TextEncoder().encode( text ) );
  return Array.from( new Uint8Array( digest ), ( byte ) => byte.toString( 16 ).padStart( 2, '0' ) ).join( '' );
}

function generateCode(): string {
  const values = new Uint32Array( 1 );
  crypto.getRandomValues( values );
  return String( values[ 0 ] % 1_000_000 ).padStart( 6, '0' );
}

function requireEnv( name: string ): string {
  const value = Deno.env.get( name );
  if ( !value ) throw new Error( `Falta el secret ${ name }` );
  return value;
}

async function sendCodeEmail( to: string, playerName: string, code: string ): Promise<void> {
  const transporter = nodemailer.createTransport( {
    host: requireEnv( 'SMTP_HOST' ),
    port: Number( requireEnv( 'SMTP_PORT' ) ),
    secure: true,                        // TLS directe pel 465: les Edge Functions no poden sortir pel 25 ni el 587
    auth: { user: requireEnv( 'SMTP_USER' ), pass: requireEnv( 'SMTP_PASSWORD' ) }
  } );
  await transporter.sendMail( {
    from: requireEnv( 'SMTP_FROM' ),
    to,
    subject: 'Codi per recuperar la contrasenya',
    text: `Hola ${ playerName }, el teu codi per canviar la contrasenya és ${ code }. `
      + 'Caduca en 15 minuts. Si no l\'has demanat, ignora aquest correu.'
  } );
}

Deno.serve( async ( req: Request ) => {
  if ( req.method === 'OPTIONS' ) return new Response( 'ok', { headers: CORS_HEADERS } );
  if ( req.method !== 'POST' ) return json( { error: 'method_not_allowed' }, 405 );

  try {
    const { name } = await req.json().catch( () => ( {} ) );
    if ( typeof name !== 'string' || name.trim() === '' || name.length > NAME_MAX_LENGTH ) return json( { ok: true } );

    const admin = createClient( requireEnv( 'SUPABASE_URL' ), requireEnv( 'SUPABASE_SERVICE_ROLE_KEY' ), {
      auth: { persistSession: false, autoRefreshToken: false }
    } );

    const { data: targets, error: targetError } = await admin.rpc( 'password_reset_target', { p_name: name } );
    if ( targetError ) throw targetError;
    const target = targets && targets[ 0 ];
    if ( !target || !target.user_id || !target.email ) return json( { ok: true } );

    // límit de peticions: 1 per minut i 5 per hora per jugador
    const now = Date.now();
    const { data: recent, error: recentError } = await admin
      .from( 'password_reset_requests' )
      .select( 'requested_at' )
      .eq( 'player_id', target.player_id )
      .gte( 'requested_at', new Date( now - HOUR_MS ).toISOString() );
    if ( recentError ) throw recentError;
    const lastMinute = recent.filter( ( row ) => Date.parse( row.requested_at ) > now - MINUTE_MS ).length;
    if ( recent.length >= MAX_REQUESTS_PER_HOUR || lastMinute >= MAX_REQUESTS_PER_MINUTE ) {
      return json( { error: 'too_many_requests' }, 429 );
    }

    const { error: logError } = await admin.from( 'password_reset_requests' ).insert( { player_id: target.player_id } );
    if ( logError ) throw logError;

    // un codi nou substitueix l'anterior; només se'n desa el hash
    const code = generateCode();
    const { error: resetError } = await admin.from( 'password_resets' ).upsert( {
      player_id: target.player_id,
      code_hash: await sha256Hex( `${ target.player_id }:${ code }` ),
      expires_at: new Date( now + CODE_TTL_MS ).toISOString(),
      attempts: 0
    }, { onConflict: 'player_id' } );
    if ( resetError ) throw resetError;

    await sendCodeEmail( target.email, target.name, code );
    return json( { ok: true } );
  } catch ( error ) {
    console.error( error );
    return json( { error: 'server' }, 500 );
  }
} );
