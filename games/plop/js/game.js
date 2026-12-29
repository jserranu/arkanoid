const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const FPS = 60;
const TILE_SIZE = 40;
const SKY_TOP_COLOR = '#87ceeb';
const SKY_BOTTOM_COLOR = '#d8f0ff';
const DIRT_COLOR = '#8d5a2b';
const DIRT_DARK_COLOR = '#6b4220';
const GRASS_COLOR = '#5cb85c';
const GRASS_HEIGHT = 8;
const GRAVITY = 0.5;                      // px/frame²
const MAX_FALL_SPEED = 12;                // < TILE_SIZE: no es pot travessar cap rajola en un frame
const JUMP_SPEED = 12;                    // ~144 px d'alçada (3,6 rajoles): arriba amb marge a 3 rajoles
const JUMP_CUT_FACTOR = 0.4;              // en deixar anar la tecla de salt mentre puja
const FLOAT_FALL_SPEED = 1;               // velocitat màxima de caiguda flotant (sense límit de durada)
const PLAYER_SPEED = 4;
const PLAYER_HITBOX = { width: 30, height: 44 };
const SPRITE_SIZE = 64;
const SPRITE_FOOT_Y = 62;                 // fila del frame on el personatge toca a terra
const SPRITESHEET_URL = 'assets/spritesheet-plop.png';
// fila per direcció, nombre de frames i frames de joc que dura cada frame d'animació
const ANIMATIONS = {
  idle: { right: 0, left: 5, frames: 4, ticks: 12 },
  walk: { right: 1, left: 6, frames: 6, ticks: 6 },
  jump: { right: 2, left: 7, frames: 3, ticks: 8 },
  float: { right: 3, left: 8, frames: 4, ticks: 8 },
  death: { row: 4, frames: 6, ticks: 10 }
};
// Cabells del poder del foc: substitueixen el barret, que ocupa les files del frame per sobre de HAT_LINES
const HAT_LINES = {
  idle: [ 32, 32, 34, 32 ],
  walk: [ 32, 30, 32, 32, 30, 32 ],
  jump: [ 30, 28, 32 ],
  float: [ 38, 38, 38, 38 ]
};
const HAT_TOP = 8;                        // primera fila del barret al primer frame de quiet
const HEAD_CENTER_X = { right: 33, left: 31 };
const FLOAT_LEAF_BOTTOM = 20;             // la fulla de flotar acaba just a sobre del barret
const SPRITE_PIXEL = 2;                   // cada píxel del dibuix original en fa 2 a l'spritesheet
const HAIR_BASE_ROW = 17;                 // fila de HAIR_PIXELS que coincideix amb HAT_LINES
const HAIR_COLORS = { k: '#4a0a0a', r: '#e5261f', l: '#ff7a5c', d: '#a81414' };   // contorn, base, llum i ombra
const HAIR_PIXELS = [
  '.............k..............',
  '............kk..............',
  '............kk..............',
  '.....k.....klrk.....k.......',
  '.....kk....klrk...kkk.......',
  '.....krk...klrrk.krrk.......',
  '.....krrk.krllrrkrrlk.......',
  '......krrkrlllrrrrllk....k..',
  '......klrrrlllrrrrlrk.kkkk..',
  '.kkkkkllrrrlllrdrrlrrkddk...',
  '..klrrlllrrllrddrllrddddk...',
  '...klrlllrlllrddrllrdddk....',
  '....kllllrlllrdddllrddk.....',
  '.....klllrlllrdddllrddrk....',
  '....krlrrrrrrrrrrrrrdrrdkkk.',
  '..kkrrrdddrrrrrrrrdddrdddk..',
  '...krrrddddddddddddddrddk...',
  '....kkddkkddkdddkddkkdrk....',
  '......kk..kk.krk.kk..kk.....',
  '..............k.............'
];
const FLYING_HAT_FRAMES = 45;             // el barret que salta en agafar el foc
const FLYING_HAT_SPEED = 9;
const JUMP_APEX_SPEED = 2;                // |vy| per sota del qual es mostra el frame del punt més alt
// tecles per e.code, independents de la distribució del teclat
const MOVE_KEYS = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const JUMP_KEYS = [ 'Space', 'ArrowUp', 'KeyW' ];
const INITIAL_LIVES = 3;
const LEVEL_TIME_FRAMES = 200 * FPS;
const TOTAL_LEVELS = 5;
const COIN_POINTS = 10;
const GOAL_POINTS = 500;
const TIME_BONUS_PER_SECOND = 10;
const OVERLAY_COLOR = 'rgba(0, 0, 0, 0.6)';
const COIN_RADIUS = 10;
const COIN_COLOR = '#ffd54f';
const COIN_EDGE_COLOR = '#c79100';
const GOAL_POLE_HEIGHT = 3 * TILE_SIZE;   // el pal s'alça 3 rajoles des de la base de la rajola 'F'
const GOAL_POLE_WIDTH = 6;
const GOAL_HIT_WIDTH = 16;                // amplada de la zona que cal tocar, centrada al pal
const GOAL_POLE_COLOR = '#eeeeee';
const GOAL_FLAG_COLOR = '#e53935';
const HUD_MARGIN = 16;
const HUD_FONT = 'bold 20px Arial';
const HUD_TEXT_COLOR = '#fff';
const HUD_OUTLINE_COLOR = '#1a237e';
const LIFE_ICON_SIZE = 32;                // frame de quiet a mida 1/2
const ENEMY_WIDTH = 32;
const ENEMY_HEIGHT = 26;
const ENEMY_SPEED = 1.2;
const ENEMY_POINTS = 50;
const STOMP_BOUNCE_SPEED = 8;
const ENEMY_BODY_COLOR = '#7e57c2';
const ENEMY_SHELL_COLOR = '#512da8';
const ENEMY_FEET_COLOR = '#311b92';
const ENEMY_STEP_FRAMES = 10;             // canvi de peu de l'animació de caminar
const DEATH_HOLD_FRAMES = 30;            // pausa després de l'animació de mort abans de reprendre
const SPIKE_INSET = 4;                    // marge lateral de la zona mortal de les punxes, més permissiva que el dibuix
const SPIKE_COUNT = 3;                    // punxes dibuixades per rajola
const SPIKE_COLOR = '#b0bec5';
const SPIKE_EDGE_COLOR = '#455a64';
// Power-up de fulla: el deixen anar els enemics eliminats (a l'atzar) i les caselles '!'
const POWER_UP_DROP_CHANCE = 0.25;
const POWER_UP_SIZE = 24;
const POWER_UP_POP_SPEED = 6;
const POWER_UP_LIFETIME_FRAMES = 8 * FPS;
const POWER_UP_BLINK_FRAMES = 3 * FPS;    // darrers frames en què parpelleja abans de desaparèixer
const LEAF_DURATION_FRAMES = 10 * FPS;
const LEAF_WARNING_FRAMES = 2 * FPS;      // l'aura parpelleja quan queda menys d'aquest temps
// Enemics voladors: van i vénen en una franja fixa fent ones i travessen les rajoles
const FLYER_WIDTH = 32;
const FLYER_HEIGHT = 24;
const FLYER_SPEED = 1.5;
const FLYER_RANGE = 3 * TILE_SIZE;        // distància màxima a cada costat del punt inicial
const FLYER_AMPLITUDE = 20;
const FLYER_WAVE_FRAMES = 90;             // període de l'ona vertical
const FLYER_POINTS = 100;
const FLYER_FLAP_SPEED = 0.5;             // radians per frame del batec de les ales
const FLYER_BODY_COLOR = '#ff8a3d';
const FLYER_STRIPE_COLOR = '#5d2e0c';
const FLYER_WING_COLOR = 'rgba(225, 245, 254, 0.75)';
const FLYER_EDGE_COLOR = '#4e342e';
// Caselles sorpresa ('?' monedes, '!' power-up), sòlides
const COIN_BOX_HITS = 5;
const BOX_BUMP_FRAMES = 8;
const BOX_BUMP_HEIGHT = 6;
const BOX_COIN_FRAMES = 0.5 * FPS;
const BOX_COLOR = '#f9a825';
const BOX_EDGE_COLOR = '#c17900';
const BOX_MARK_COLOR = '#fff8e1';
const BOX_EMPTY_COLOR = '#8d6e63';
const BOX_EMPTY_EDGE_COLOR = '#5d4037';
// Capses de fusta: sòlides, es poden absorbir (fins a MAX_CARRIED_CRATES) i llançar contra els enemics
const ABSORB_KEY = 'KeyX';
const THROW_KEY = 'KeyC';
const MAX_CARRIED_CRATES = 2;
const ABSORB_RANGE = 3 * TILE_SIZE;       // distància horitzontal màxima entre vores
const ABSORB_FRAMES = 12;
const THROWN_CRATE_SIZE = 28;
const THROWN_CRATE_SPEED = 10;            // px/frame
const CRATE_BREAK_FRAMES = 20;
const CARRIED_CRATE_SCALE = 0.5;          // amplada extra del dibuix del personatge per capsa
const CRATE_ICON_SIZE = 24;               // icona del HUD
const CRATE_COLOR = '#e0b070';
const CRATE_FRAME_COLOR = '#b9803f';
const CRATE_EDGE_COLOR = '#6d4520';
// Troncs tallats: el d'entrada porta al túnel i pel de sortida es torna a la superfície. Sòlids, de 2x1 rajoles.
const ENTER_KEYS = [ 'ArrowDown', 'KeyS' ];
const TRUNK_WIDTH = 2 * TILE_SIZE;
const TRUNK_BARK_COLOR = '#7a4a24';
const TRUNK_BARK_DARK_COLOR = '#4a2a12';
const TRUNK_WOOD_COLOR = '#e3b778';
const TRUNK_RING_COLOR = '#b07d42';
const TRUNK_HOLE_COLOR = '#1c0f06';
const TRUNK_SPROUT_COLOR = '#66bb6a';
const TRUNK_TOP_RADIUS_Y = 7;             // mig eix vertical de la cara tallada
const TRUNK_PLANK_COLOR = '#c99a5b';      // fustes que tapen el tronc d'entrada un cop usat
const MUSHROOM_CAP_COLOR = '#e53935';
const MUSHROOM_CAP_EDGE_COLOR = '#8e1b1b';
const MUSHROOM_STEM_COLOR = '#f3e3c8';
const MUSHROOM_STEM_EDGE_COLOR = '#b89b72';
const TRANSITION_FRAMES = 1 * FPS;        // canvi de zona amb fosa: la zona canvia a la meitat, amb la pantalla negra
const TRANSITION_SINK_SPEED = 2.4;        // el personatge s'enfonsa sencer al tronc durant la primera meitat
const TRANSITION_RISE_SPEED = 18;         // i surt per dalt de la pantalla des del bolet en el mateix temps
// Cucs dels túnels: caminen com els escarabats, més lents
const WORM_WIDTH = 36;
const WORM_HEIGHT = 26;                   // la meitat fa més de MAX_FALL_SPEED: un trepig ràpid no compta com a contacte lateral
const WORM_SPEED = 0.7;
const WORM_POINTS = 100;
const WORM_STRETCH_FRAMES = 50;           // període de l'animació d'estirar-se i encongir-se
const WORM_SEGMENTS = 5;
const WORM_SEGMENT_RADIUS = 9;
const WORM_COLOR = '#f48fb1';
const WORM_EDGE_COLOR = '#ad4a6c';
// Talps dels túnels: fixos en un munt de terra, surten i s'amaguen. Només es poden tocar a la fase 'out'.
const MOLE_WIDTH = 32;
const MOLE_HEIGHT = 30;
const MOLE_POINTS = 200;
const MOLE_PHASES = {
  hidden: { frames: 1.5 * FPS, next: 'warning' },
  warning: { frames: 0.5 * FPS, next: 'out' },   // el munt tremola per avisar
  out: { frames: 1.5 * FPS, next: 'hidden' }
};
const MOLE_COLUMN_OFFSET = 67;            // frames de cicle entre columnes veïnes, perquè no vagin sincronitzats
const MOLE_RISE_FRAMES = 8;               // animació de sortir i d'amagar-se, dins de la fase 'out'
const MOLE_COLOR = '#6d5a55';
const MOLE_EDGE_COLOR = '#3b2f2c';
const MOLE_SNOUT_COLOR = '#f4a6a0';
const MOUND_COLOR = '#94683f';
const MOUND_EDGE_COLOR = '#5a3b20';
const MOUND_HEIGHT = 12;
const TUNNEL_TOP_COLOR = '#1b1410';
const TUNNEL_BOTTOM_COLOR = '#3a2a20';
const TUNNEL_DIRT_COLOR = '#6b4a30';
const TUNNEL_DIRT_DARK_COLOR = '#432c1b';
const LEAF_COLOR = '#43a047';
const LEAF_EDGE_COLOR = '#1b5e20';
const FIRE_COLOR = '#ff7a1a';
const FIRE_EDGE_COLOR = '#bf360c';
const FIRE_INNER_COLOR = '#ffe04a';
const POWER_UP_BLINK_TICKS = 8;           // frames visible / invisible del parpelleig (fulla i aura)
const LEAF_AURA_RADIUS = 36;
const LEAF_AURA_INNER_COLOR = 'rgba(102, 187, 106, 0.55)';
const LEAF_AURA_OUTER_COLOR = 'rgba(102, 187, 106, 0)';
const FIRE_DURATION_FRAMES = 15 * FPS;
const FIRE_WARNING_FRAMES = 2 * FPS;      // l'aura parpelleja quan queda menys d'aquest temps
const FIRE_KEY = 'KeyF';
const FIREBALL_SIZE = 16;
const FIREBALL_SPEED = 9;                 // px/frame
const FIREBALL_HIT_FRAMES = 12;           // esclat en apagar-se
const FIRE_AURA_RADIUS = 48;              // més gran que la de fulla, perquè es vegin totes dues alhora
// parades del degradat radial (0 = un terç del radi, 1 = vora); la del foc és un anell buit per deixar veure la de fulla
const LEAF_AURA_STOPS = [ [ 0, LEAF_AURA_INNER_COLOR ], [ 1, LEAF_AURA_OUTER_COLOR ] ];
const FIRE_AURA_STOPS = [ [ 0.35, 'rgba(255, 122, 26, 0)' ], [ 0.7, 'rgba(255, 122, 26, 0.75)' ], [ 1, 'rgba(255, 122, 26, 0)' ] ];
const HUD_LINE_HEIGHT = 32;               // segona línia del HUD: efecte de fulla; tercera: capses que porta; quarta: poder del foc
// Identificador del joc a la taula scores de Supabase (ha de coincidir amb shared/games.js)
const RANKING_GAME_ID = 'plop';
const RANKING_TABLE_TOP = 150;
const GAME_MENU_URL = '../../index.html';
const GAMES_BUTTON = { x: 664, y: 52, width: 120, height: 36, label: 'Jocs' };   // sota les vides del HUD

let canvas;
let ctx;
let spritesheet = null;   // Image un cop carregada
let hairImage = null;     // canvas amb els cabells del poder del foc, creat el primer cop que es dibuixen
const keysPressed = new Set();
let jumpRequested = false;   // s'ha premut una tecla de salt (no autorepetició) des de l'últim update
let gamesButtonHovered = false;
let playerName = '';
let playerIsGuest = false;       // el convidat juga sense compte i no desa la puntuació
const ranking = Ranking.create( {
  gameId: RANKING_GAME_ID,
  extraField: 'level',
  extraLabel: 'Nivell'
} );
let lastRankingEntry = null;
// Llista de jugadors comuna a tots els jocs (shared/players.js)
const players = Players.create();
let saveStatus = null;           // null | 'saving' | 'saved' | 'error' | 'guest' (desat de la partida acabada)
const SAVE_STATUS_MESSAGES = {
  saving: 'Desant puntuació…',
  error: 'No s\'ha pogut desar la puntuació (R per reintentar)',
  guest: 'Partida de convidat: la puntuació no es desa'
};
const SAVE_STATUS_COLORS = { saving: '#fff', error: '#ff6b6b', guest: '#aaa' };
let currentRun = 0;              // s'incrementa a cada partida nova
let loadErrorMessage = '';
let playerSelect;

// 'loading', 'loadError', 'choosePlayer', 'playing', 'paused', 'transition', 'dying', 'levelComplete', 'won', 'lost'
let gameState = 'loading';
let dyingFrames = 0;   // frames transcorreguts de l'animació de mort
let level = 1;
let score = 0;
let lives = INITIAL_LIVES;
let levelFrames = 0;   // frames jugats al nivell actual (el temps restant en surt)
let lastTimeBonus = null;   // { seconds, points } del darrer nivell superat
let tiles;          // [fila][columna] → true si la rajola és sòlida
let levelWidth;     // amplada del nivell en px
let coins;          // { x, y, collected }, x/y = cantonada superior esquerra de la rajola
let enemies;        // { x, y, vx, alive }; després de loadLevel, x/y = cantonada superior esquerra de l'enemic
let spikes;         // { x, y }
let playerStart;    // { x, y }
let goal;           // { x, y }
let flyers;         // { x, y, startX, baseY, vx, waveFrame, alive }; x/y = cantonada superior esquerra
let boxes;          // { col, row, type: 'coins' | 'powerUp' | 'fire', hitsLeft, bumpFrames }; també són rajoles sòlides
let boxCoins;       // { x, y, frames } monedes que surten d'una casella (només visuals)
let powerUps;       // { x, y, vy, frames, type: 'leaf' | 'fire' } fulles i insígnies de foc al món
let leafFrames = 0; // frames restants de l'efecte de fulla (0 = inactiu)
let fireFrames = 0; // frames restants del poder del foc (0 = inactiu)
let flyingHat;      // { x, y, vx, vy, frames } barret que salta en agafar el foc (només visual), o null; x/y = centre
let fireballs;      // { x, y, vx }; x/y = cantonada superior esquerra
let fireballHits;   // { x, y, frames } esclat en apagar-se (només visual); x/y = centre
let fireRequests;   // pulsacions de FIRE_KEY (sense autorepetició) des de l'últim update
let crates;         // { col, row, offsetY, vy }; offsetY <= 0: desplaçament visual mentre cau
let carriedCrates;  // 0..MAX_CARRIED_CRATES
let thrownCrates;   // { x, y, vx }; x/y = cantonada superior esquerra
let absorbedCrates; // { x, y, frames } animació de xuclat (només visual)
let crateBreaks;    // { x, y, frames } fragments (només visual); x/y = centre
let absorbRequested;   // s'ha premut ABSORB_KEY (no autorepetició) des de l'últim update
let throwRequested;    // s'ha premut THROW_KEY (no autorepetició) des de l'últim update
let area = 'surface';      // 'surface' | 'tunnel'
let surfaceState = null;   // estat de la superfície (captureAreaState) mentre s'és al túnel
let transition = null;     // { type: 'enter' | 'exit', frames } canvi de zona en curs (gameState 'transition')
let enterRequested;        // s'ha premut una tecla d'ENTER_KEYS (no autorepetició) des de l'últim update
let entryTrunk;     // { col, row, used } o null; col = primera de les dues columnes
let exitTrunk;      // { col, row } o null
let mushroom;       // { col, row } o null: bolet del final del túnel, de dues columnes
let worms;          // { x, y, vx, alive } cucs dels túnels; mateixes convencions que enemies
let moles;          // { x, y, phase, phaseFrames, alive } talps dels túnels; phase: clau de MOLE_PHASES
let cameraX = 0;
// x/y = cantonada superior esquerra de la hitbox; animation: 'idle' | 'walk' | 'jump' | 'float'
let player;

// Selecció de jugador (llista o entrada del nom) delegada al component comú
function promptForPlayer() {
  gameState = 'choosePlayer';
  playerSelect.start();
}

function startWithPlayer( name, { guest } ) {
  playerName = name;
  playerIsGuest = guest;
  gameState = 'playing';
}

// la partida acabada (guanyada o perduda) es desa amb el nivell on s'ha acabat
function endGame( state ) {
  gameState = state;
  saveScore();
}

// Desa la partida acabada a Supabase. currentRun evita que la resposta d'una partida
// anterior modifiqui la taula o els missatges de la partida nova
function saveScore() {
  if ( playerIsGuest ) {
    saveStatus = 'guest';
    return;
  }
  const run = currentRun;
  saveStatus = 'saving';
  ranking.add( { score, extra: level } )
    .then( ( entry ) => {
      if ( run !== currentRun ) return;
      lastRankingEntry = entry;
      saveStatus = 'saved';
    } )
    .catch( ( error ) => {
      if ( run !== currentRun ) return;
      console.error( error );
      saveStatus = 'error';
    } );
}

// Si ja s'ha carregat en un intent anterior no es torna a demanar
function loadSpritesheet() {
  if ( spritesheet ) return Promise.resolve();
  return new Promise( ( resolve, reject ) => {
    const image = new Image();
    image.onload = () => {
      spritesheet = image;
      resolve();
    };
    image.onerror = () => {
      const error = new Error( 'No s\'ha pogut carregar ' + SPRITESHEET_URL );
      error.spritesheet = true;
      reject( error );
    };
    image.src = SPRITESHEET_URL;
  } );
}

// Carrega el rànquing, els jugadors i l'spritesheet abans de la selecció de jugador
function loadData() {
  gameState = 'loading';
  Promise.all( [ ranking.load(), players.load(), loadSpritesheet() ] )
    .then( promptForPlayer )
    .catch( ( error ) => {
      console.error( error );
      if ( error.spritesheet ) loadErrorMessage = 'No s\'han pogut carregar els gràfics del joc';
      else loadErrorMessage = Db.configError || 'No s\'ha pogut connectar amb el servidor';
      gameState = 'loadError';
    } );
}

function createInitialState() {
  lastRankingEntry = null;
  saveStatus = null;
  currentRun += 1;
  score = 0;
  lives = INITIAL_LIVES;
  level = 1;
  lastTimeBonus = null;
  loadLevel();
}

// Converteix el mapa de text d'un nivell o d'un túnel en rajoles sòlides i en les llistes d'elements
function parseLevel( map ) {
  const parsed = { tiles: [], coins: [], enemies: [], spikes: [], flyers: [], boxes: [], crates: [], powerUps: [], worms: [], moles: [],
    entryTrunk: null, exitTrunk: null, mushroom: null, start: null, goal: null };
  map.forEach( ( line, row ) => {
    parsed.tiles.push( [] );
    [ ...line ].forEach( ( ch, col ) => {
      const position = { x: col * TILE_SIZE, y: row * TILE_SIZE };
      parsed.tiles[ row ].push( '#?!*TSB'.includes( ch ) );
      if ( ch === 'o' ) parsed.coins.push( { ...position, collected: false } );
      else if ( ch === '?' ) parsed.boxes.push( { col, row, type: 'coins', hitsLeft: COIN_BOX_HITS, bumpFrames: 0 } );
      else if ( ch === '!' ) parsed.boxes.push( { col, row, type: 'powerUp', hitsLeft: 1, bumpFrames: 0 } );
      else if ( ch === '*' ) parsed.boxes.push( { col, row, type: 'fire', hitsLeft: 1, bumpFrames: 0 } );
      // les capses no es marquen a tiles perquè es mouen i desapareixen: les té en compte isSolidTile()
      else if ( ch === 'c' ) parsed.crates.push( { col, row, offsetY: 0, vy: 0 } );
      else if ( ch === 'v' ) {
        // centrat a la seva rajola; startX és el centre de la franja per on anirà i vindrà
        const x = position.x + ( TILE_SIZE - FLYER_WIDTH ) / 2;
        const y = position.y + ( TILE_SIZE - FLYER_HEIGHT ) / 2;
        parsed.flyers.push( { x, y, startX: x, baseY: y, vx: -FLYER_SPEED, waveFrame: 0, alive: true } );
      }
      // els troncs i el bolet ocupen dues cel·les seguides: només compta la primera
      else if ( ch === 'T' ) parsed.entryTrunk = parsed.entryTrunk || { col, row, used: false };
      else if ( ch === 'S' ) parsed.exitTrunk = parsed.exitTrunk || { col, row };
      else if ( ch === 'B' ) parsed.mushroom = parsed.mushroom || { col, row };
      else if ( ch === 'e' ) parsed.enemies.push( { ...position, vx: 0, alive: true } );
      else if ( ch === 'w' ) parsed.worms.push( { ...position, vx: 0, alive: true } );
      else if ( ch === 't' ) parsed.moles.push( createMole( position, col ) );
      else if ( ch === '^' ) parsed.spikes.push( position );
      else if ( ch === 'P' ) parsed.start = position;
      else if ( ch === 'F' ) parsed.goal = position;
    } );
  } );
  parsed.width = map[ 0 ].length * TILE_SIZE;
  return parsed;
}

// Sempre comença a la superfície, amb el túnel sense visitar
function loadLevel() {
  area = 'surface';
  surfaceState = null;
  transition = null;
  applyAreaState( parseLevel( LEVELS[ level - 1 ] ) );
  leafFrames = 0;
  fireFrames = 0;
  carriedCrates = 0;
  absorbRequested = false;
  throwRequested = false;
  enterRequested = false;
  fireRequests = 0;
  enemies.forEach( ( enemy ) => placeWalker( enemy, ENEMY_WIDTH, ENEMY_HEIGHT, ENEMY_SPEED ) );
  levelFrames = 0;
  resetPlayer();
  updateCamera();
}

// Posa en joc una zona (superfície o túnel): un mapa acabat de llegir o l'estat de captureAreaState().
// El que encara vola i les animacions no passen d'una zona a l'altra.
function applyAreaState( state ) {
  tiles = state.tiles;
  levelWidth = state.width;
  coins = state.coins;
  enemies = state.enemies;
  spikes = state.spikes;
  playerStart = state.start;
  goal = state.goal;
  flyers = state.flyers;
  boxes = state.boxes;
  crates = state.crates;
  powerUps = state.powerUps;
  entryTrunk = state.entryTrunk;
  exitTrunk = state.exitTrunk;
  mushroom = state.mushroom;
  worms = state.worms;
  moles = state.moles;
  boxCoins = [];
  flyingHat = null;
  fireballs = [];
  fireballHits = [];
  thrownCrates = [];
  absorbedCrates = [];
  crateBreaks = [];
}

// Mateixa forma que el resultat de parseLevel()
function captureAreaState() {
  return { tiles, width: levelWidth, coins, enemies, spikes, start: playerStart, goal, flyers, boxes, crates, powerUps,
    entryTrunk, exitTrunk, mushroom, worms, moles };
}

// A terra i amb el centre dins de l'amplada de l'element (tronc o bolet, de dues columnes)
function isStandingOn( element ) {
  const centerX = player.x + PLAYER_HITBOX.width / 2;
  const left = element.col * TILE_SIZE;
  return player.onGround && player.y + PLAYER_HITBOX.height === element.row * TILE_SIZE &&
    centerX >= left && centerX <= left + TRUNK_WIDTH;
}

// Baixa al túnel si s'ha demanat a sobre del tronc d'entrada. Retorna si comença la transició.
function handleEnterRequest() {
  const requested = enterRequested;
  enterRequested = false;
  if ( !requested || !entryTrunk || entryTrunk.used || !isStandingOn( entryTrunk ) ) return false;
  startTransition( 'enter' );
  return true;
}

// Atura el joc, també el rellotge i els comptadors dels efectes, mentre dura el canvi de zona
function startTransition( type ) {
  gameState = 'transition';
  transition = { type, frames: 0 };
  absorbRequested = false;
  throwRequested = false;
  fireRequests = 0;
  flyingHat = null;
  player.vx = 0;
  player.vy = 0;
  player.floating = false;
  player.animation = type === 'enter' ? 'idle' : 'jump';
  player.animFrame = 0;
  player.animTicks = 0;
}

function isTransitionFirstHalf() {
  return transition.frames < TRANSITION_FRAMES / 2;
}

function updateTransition() {
  if ( isTransitionFirstHalf() ) {
    // baixa pel forat del tronc o puja pel pou del bolet mentre s'hi centra
    const element = transition.type === 'enter' ? entryTrunk : mushroom;
    const centeredX = element.col * TILE_SIZE + ( TRUNK_WIDTH - PLAYER_HITBOX.width ) / 2;
    player.x += ( centeredX - player.x ) * 0.2;
    player.y += transition.type === 'enter' ? TRANSITION_SINK_SPEED : -TRANSITION_RISE_SPEED;
  }
  transition.frames++;
  if ( transition.frames === TRANSITION_FRAMES / 2 ) {
    if ( transition.type === 'enter' ) enterTunnel();
    else exitTunnel();
  }
  if ( transition.frames < TRANSITION_FRAMES ) return;
  // l'impuls es dona al final: així deixar anar la tecla de salt durant la fosa no el talla
  if ( transition.type === 'exit' ) player.vy = -JUMP_SPEED;
  transition = null;
  gameState = 'playing';
}

// La superfície queda congelada a surfaceState. L'efecte de fulla, el poder del foc i les capses que porta es conserven.
function enterTunnel() {
  entryTrunk.used = true;
  surfaceState = captureAreaState();
  area = 'tunnel';
  applyAreaState( parseLevel( TUNNELS[ level ] ) );
  worms.forEach( ( worm ) => placeWalker( worm, WORM_WIDTH, WORM_HEIGHT, WORM_SPEED ) );
  moles.forEach( ( mole ) => placeWalker( mole, MOLE_WIDTH, MOLE_HEIGHT, 0 ) );
  resetPlayer();
  updateCamera();
}

// El bolet impulsa el personatge en posar-s'hi a sobre, sense cap tecla. Retorna si comença la transició.
function handleMushroom() {
  if ( !mushroom || !isStandingOn( mushroom ) ) return false;
  startTransition( 'exit' );
  return true;
}

// Restaura la superfície tal com havia quedat, amb el personatge al tronc de sortida, d'on surt disparat en acabar la transició
function exitTunnel() {
  applyAreaState( surfaceState );
  surfaceState = null;
  area = 'surface';
  player.x = exitTrunk.col * TILE_SIZE + ( TRUNK_WIDTH - PLAYER_HITBOX.width ) / 2;
  player.y = exitTrunk.row * TILE_SIZE - PLAYER_HITBOX.height;
  player.onGround = false;
  updateCamera();
}

// Enemics de terra (escarabats, cucs i talps, que no caminen): neixen centrats a la seva rajola i cauen fins al primer terra que tenen a sota; després ja no cauen
function placeWalker( enemy, width, height, speed ) {
  const col = Math.floor( enemy.x / TILE_SIZE );
  let row = Math.floor( enemy.y / TILE_SIZE );
  while ( row < tiles.length - 1 && !isSolidTile( row + 1, col ) ) row++;
  enemy.x += ( TILE_SIZE - width ) / 2;
  enemy.y = ( row + 1 ) * TILE_SIZE - height;
  enemy.vx = -speed;   // comencen caminant cap a l'esquerra, cap al personatge
}

// Giren davant d'una paret, de la vora d'una plataforma o del límit del nivell
function moveWalkers( list, width, height ) {
  for ( const enemy of list ) {
    if ( !enemy.alive ) continue;
    const nextX = enemy.x + enemy.vx;
    const frontX = enemy.vx > 0 ? nextX + width : nextX;
    const frontCol = Math.floor( frontX / TILE_SIZE );
    const bodyRow = Math.floor( enemy.y / TILE_SIZE );
    const floorRow = Math.round( ( enemy.y + height ) / TILE_SIZE );
    const blocked = frontX < 0 || frontX > levelWidth || isSolidTile( bodyRow, frontCol ) || !isSolidTile( floorRow, frontCol );
    if ( blocked ) enemy.vx = -enemy.vx;
    else enemy.x = nextX;
  }
}

function updateEnemies() {
  moveWalkers( enemies, ENEMY_WIDTH, ENEMY_HEIGHT );
}

function updateWorms() {
  moveWalkers( worms, WORM_WIDTH, WORM_HEIGHT );
}

// El punt inicial del cicle depèn de la columna
function createMole( position, col ) {
  const mole = { ...position, phase: 'hidden', phaseFrames: 0, alive: true };
  const cycleFrames = Object.values( MOLE_PHASES ).reduce( ( total, phase ) => total + phase.frames, 0 );
  for ( let i = 0; i < col * MOLE_COLUMN_OFFSET % cycleFrames; i++ ) advanceMole( mole );
  return mole;
}

function advanceMole( mole ) {
  if ( ++mole.phaseFrames < MOLE_PHASES[ mole.phase ].frames ) return;
  mole.phase = MOLE_PHASES[ mole.phase ].next;
  mole.phaseFrames = 0;
}

function updateMoles() {
  for ( const mole of moles ) {
    if ( mole.alive ) advanceMole( mole );
  }
}

// Ni fa mal ni se'l pot eliminar: mort, o un talp que no ha sortit
function isUntouchable( enemy ) {
  return !enemy.alive || ( enemy.phase !== undefined && enemy.phase !== 'out' );
}

// Elimina un enemic de qualsevol tipus, en suma els punts i, a l'atzar, deixa anar una fulla al seu centre
function defeatEnemy( enemy, width, height, points ) {
  enemy.alive = false;
  score += points;
  if ( Math.random() < POWER_UP_DROP_CHANCE ) spawnPowerUp( enemy.x + width / 2, enemy.y + height / 2, 'leaf' );
}

// Trepitjar: el personatge baixa i té la base per sobre de la meitat de l'enemic. Qualsevol altre contacte
// el mata, tret que tingui l'efecte de fulla: llavors mor l'enemic, sense rebot. Retorna si el personatge ha mort.
function checkEnemyContacts( list, width, height, points ) {
  for ( const enemy of list ) {
    if ( isUntouchable( enemy ) || !playerOverlaps( enemy.x, enemy.y, width, height ) ) continue;
    if ( player.vy > 0 && player.y + PLAYER_HITBOX.height < enemy.y + height / 2 ) {
      defeatEnemy( enemy, width, height, points );
      player.vy = -STOMP_BOUNCE_SPEED;
    } else if ( leafFrames > 0 ) {
      defeatEnemy( enemy, width, height, points );
    } else {
      killPlayer();
      return true;
    }
  }
  return false;
}

function checkEnemies() {
  if ( checkEnemyContacts( enemies, ENEMY_WIDTH, ENEMY_HEIGHT, ENEMY_POINTS ) ) return;
  if ( checkEnemyContacts( worms, WORM_WIDTH, WORM_HEIGHT, WORM_POINTS ) ) return;
  if ( checkEnemyContacts( moles, MOLE_WIDTH, MOLE_HEIGHT, MOLE_POINTS ) ) return;
  checkEnemyContacts( flyers, FLYER_WIDTH, FLYER_HEIGHT, FLYER_POINTS );
}

// Voladors: van i vénen dins de la seva franja (retallada al nivell) i fan una ona vertical; travessen les rajoles
function updateFlyers() {
  for ( const flyer of flyers ) {
    if ( !flyer.alive ) continue;
    const minX = Math.max( 0, flyer.startX - FLYER_RANGE );
    const maxX = Math.min( levelWidth - FLYER_WIDTH, flyer.startX + FLYER_RANGE );
    flyer.x += flyer.vx;
    if ( flyer.x <= minX || flyer.x >= maxX ) {
      flyer.x = Math.max( minX, Math.min( flyer.x, maxX ) );
      flyer.vx = -flyer.vx;
    }
    flyer.waveFrame++;
    flyer.y = flyer.baseY + FLYER_AMPLITUDE * Math.sin( 2 * Math.PI * flyer.waveFrame / FLYER_WAVE_FRAMES );
  }
}

function getRemainingSeconds() {
  return Math.ceil( Math.max( 0, LEVEL_TIME_FRAMES - levelFrames ) / FPS );
}

// Solapament de la hitbox del personatge amb un rectangle del món
function playerOverlaps( x, y, width, height ) {
  return player.x < x + width && player.x + PLAYER_HITBOX.width > x &&
    player.y < y + height && player.y + PLAYER_HITBOX.height > y;
}

function updateCoins() {
  for ( const coin of coins ) {
    if ( coin.collected ) continue;
    const centerX = coin.x + TILE_SIZE / 2;
    const centerY = coin.y + TILE_SIZE / 2;
    if ( playerOverlaps( centerX - COIN_RADIUS, centerY - COIN_RADIUS, COIN_RADIUS * 2, COIN_RADIUS * 2 ) ) {
      coin.collected = true;
      score += COIN_POINTS;
    }
  }
}

function getGoalHitbox() {
  return {
    x: goal.x + ( TILE_SIZE - GOAL_HIT_WIDTH ) / 2,
    y: goal.y + TILE_SIZE - GOAL_POLE_HEIGHT,
    width: GOAL_HIT_WIDTH,
    height: GOAL_POLE_HEIGHT
  };
}

function checkGoal() {
  if ( !goal ) return;   // als túnels no hi ha meta
  const hitbox = getGoalHitbox();
  if ( playerOverlaps( hitbox.x, hitbox.y, hitbox.width, hitbox.height ) ) completeLevel();
}

// Meta: +GOAL_POINTS i +TIME_BONUS_PER_SECOND per segon sencer restant. L'últim nivell porta a 'won'.
function completeLevel() {
  const remainingSeconds = Math.floor( Math.max( 0, LEVEL_TIME_FRAMES - levelFrames ) / FPS );
  lastTimeBonus = { seconds: remainingSeconds, points: remainingSeconds * TIME_BONUS_PER_SECOND };
  score += GOAL_POINTS + lastTimeBonus.points;
  if ( level === TOTAL_LEVELS ) endGame( 'won' );
  else gameState = 'levelComplete';
}

function startNextLevel() {
  level++;
  loadLevel();
  gameState = 'playing';
}

function isGamesButtonVisible() {
  return gameState === 'paused' || gameState === 'won' || gameState === 'lost'
    || ( gameState === 'choosePlayer' && !playerSelect.isPending() );
}

// Abandona la partida en curs (no es desa al rànquing) i torna al menú de jocs
function returnToGameSelector() {
  window.location.href = GAME_MENU_URL;
}

function isOverGamesButton( x, y ) {
  return x >= GAMES_BUTTON.x && x <= GAMES_BUTTON.x + GAMES_BUTTON.width &&
    y >= GAMES_BUTTON.y && y <= GAMES_BUTTON.y + GAMES_BUTTON.height;
}

// El personatge apareix centrat sobre la rajola 'P', amb els peus a la base de la rajola
function resetPlayer() {
  player = {
    x: playerStart.x + ( TILE_SIZE - PLAYER_HITBOX.width ) / 2,
    y: playerStart.y + TILE_SIZE - PLAYER_HITBOX.height,
    vx: 0,
    vy: 0,
    onGround: false,
    floating: false,
    facing: 'right',
    animation: 'idle',
    animFrame: 0,
    animTicks: 0
  };
}

function isJumpHeld() {
  return JUMP_KEYS.some( ( code ) => keysPressed.has( code ) );
}

function getHorizontalInput() {
  let direction = 0;
  for ( const code of keysPressed ) direction += MOVE_KEYS[ code ] || 0;
  return Math.sign( direction );   // fletxa i lletra de la mateixa direcció no sumen
}

// Rang de rajoles que toca la hitbox del personatge. Amb ceil, una penetració de menys d'1 px
// (posicions fraccionàries) també compta; tocar la vora exacta no.
function getOverlappingTiles() {
  return {
    firstRow: Math.floor( player.y / TILE_SIZE ),
    lastRow: Math.ceil( ( player.y + PLAYER_HITBOX.height ) / TILE_SIZE ) - 1,
    firstCol: Math.floor( player.x / TILE_SIZE ),
    lastCol: Math.ceil( ( player.x + PLAYER_HITBOX.width ) / TILE_SIZE ) - 1
  };
}

function collidesWithTiles() {
  const r = getOverlappingTiles();
  for ( let row = r.firstRow; row <= r.lastRow; row++ ) {
    for ( let col = r.firstCol; col <= r.lastCol; col++ ) {
      if ( isSolidTile( row, col ) ) return true;
    }
  }
  return false;
}

// Cop de cap contra el sostre: si hi ha caselles a la fila tocada, només compta la més propera
// al centre horitzontal del personatge
function hitBoxFromBelow( r ) {
  const centerX = player.x + PLAYER_HITBOX.width / 2;
  let target = null;
  for ( let col = r.firstCol; col <= r.lastCol; col++ ) {
    const box = findBox( r.firstRow, col );
    if ( box && ( !target || Math.abs( ( col + 0.5 ) * TILE_SIZE - centerX ) < Math.abs( ( target.col + 0.5 ) * TILE_SIZE - centerX ) ) ) {
      target = box;
    }
  }
  if ( !target || target.hitsLeft <= 0 ) return;   // una casella buida és un sostre normal
  target.hitsLeft--;
  target.bumpFrames = BOX_BUMP_FRAMES;
  if ( target.type === 'coins' ) {
    score += COIN_POINTS;
    boxCoins.push( { x: ( target.col + 0.5 ) * TILE_SIZE, y: target.row * TILE_SIZE, frames: 0 } );
  } else {
    spawnPowerUp( ( target.col + 0.5 ) * TILE_SIZE, target.row * TILE_SIZE - POWER_UP_SIZE / 2,
      target.type === 'fire' ? 'fire' : 'leaf' );
  }
}

// isSolid( row, col ) decideix què compta com a sòlid; per defecte, rajoles, caselles i capses
function rectTouchesSolid( x, y, width, height, isSolid = isSolidTile ) {
  for ( let row = Math.floor( y / TILE_SIZE ); row <= Math.ceil( ( y + height ) / TILE_SIZE ) - 1; row++ ) {
    for ( let col = Math.floor( x / TILE_SIZE ); col <= Math.ceil( ( x + width ) / TILE_SIZE ) - 1; col++ ) {
      if ( isSolid( row, col ) ) return true;
    }
  }
  return false;
}

// Crea un power-up ('leaf' o 'fire') centrat a (centerX, centerY) que surt amb un saltet; si neix dins d'una rajola,
// es puja a sobre
function spawnPowerUp( centerX, centerY, type ) {
  const powerUp = { x: centerX - POWER_UP_SIZE / 2, y: centerY - POWER_UP_SIZE / 2, vy: -POWER_UP_POP_SPEED, frames: 0, type };
  for ( let i = 0; i < tiles.length && rectTouchesSolid( powerUp.x, powerUp.y, POWER_UP_SIZE, POWER_UP_SIZE ); i++ ) {
    powerUp.y = ( Math.ceil( ( powerUp.y + POWER_UP_SIZE ) / TILE_SIZE ) - 1 ) * TILE_SIZE - POWER_UP_SIZE;
  }
  powerUps.push( powerUp );
}

// Gravetat i col·lisió vertical amb les rajoles; desapareix en caure per un forat, en esgotar-se o en recollir-la
function updatePowerUps() {
  for ( const powerUp of powerUps ) {
    powerUp.frames++;
    powerUp.vy = Math.min( powerUp.vy + GRAVITY, MAX_FALL_SPEED );
    powerUp.y += powerUp.vy;
    if ( rectTouchesSolid( powerUp.x, powerUp.y, POWER_UP_SIZE, POWER_UP_SIZE ) ) {
      powerUp.y = powerUp.vy > 0
        ? ( Math.ceil( ( powerUp.y + POWER_UP_SIZE ) / TILE_SIZE ) - 1 ) * TILE_SIZE - POWER_UP_SIZE
        : ( Math.floor( powerUp.y / TILE_SIZE ) + 1 ) * TILE_SIZE;
      powerUp.vy = 0;
    }
    if ( playerOverlaps( powerUp.x, powerUp.y, POWER_UP_SIZE, POWER_UP_SIZE ) ) {
      // tornar-ne a agafar un del mateix tipus en reinicia la durada; els dos efectes conviuen
      if ( powerUp.type === 'fire' ) {
        if ( fireFrames <= 0 ) throwHat();   // amb el poder actiu ja no porta barret
        fireFrames = FIRE_DURATION_FRAMES;
      } else leafFrames = LEAF_DURATION_FRAMES;
      powerUp.frames = POWER_UP_LIFETIME_FRAMES;
    }
  }
  powerUps = powerUps.filter( ( p ) => p.frames < POWER_UP_LIFETIME_FRAMES && p.y < CANVAS_HEIGHT );
}

// Capsa que s'absorbiria ara: davant del personatge, a l'abast, amb prou solapament vertical i sense cap rajola
// ni casella entremig. La més propera i, a la mateixa distància, la de més solapament. null si no n'hi ha cap.
function findAbsorbableCrate() {
  const right = player.x + PLAYER_HITBOX.width;
  let best = null;
  for ( const crate of crates ) {
    if ( crate.row >= tiles.length ) continue;   // està caient per sota del mapa
    const x = crate.col * TILE_SIZE;
    const y = crate.row * TILE_SIZE;
    const distance = player.facing === 'right' ? x - right : player.x - ( x + TILE_SIZE );
    if ( distance < 0 || distance > ABSORB_RANGE ) continue;
    const overlap = Math.min( player.y + PLAYER_HITBOX.height, y + TILE_SIZE ) - Math.max( player.y, y );
    if ( overlap < TILE_SIZE / 2 ) continue;
    // columnes entre el personatge i la capsa, sense incloure la de la capsa
    const firstCol = player.facing === 'right' ? Math.floor( right / TILE_SIZE ) : crate.col + 1;
    const lastCol = player.facing === 'right' ? crate.col - 1 : Math.ceil( player.x / TILE_SIZE ) - 1;
    if ( tiles[ crate.row ].slice( firstCol, lastCol + 1 ).includes( true ) ) continue;
    if ( !best || distance < best.distance || ( distance === best.distance && overlap > best.overlap ) ) {
      best = { crate, distance, overlap };
    }
  }
  return best && best.crate;
}

// La capsa deixa de ser sòlida i compta com a portada de seguida; el xuclat que es veu és només visual
function handleCrateRequests() {
  if ( absorbRequested && carriedCrates < MAX_CARRIED_CRATES ) {
    const crate = findAbsorbableCrate();
    if ( crate ) {
      crates = crates.filter( ( other ) => other !== crate );
      carriedCrates++;
      absorbedCrates.push( { x: crate.col * TILE_SIZE, y: crate.row * TILE_SIZE + crate.offsetY, frames: 0 } );
    }
  }
  absorbRequested = false;
  if ( throwRequested && carriedCrates > 0 ) {
    carriedCrates--;
    thrownCrates.push( {
      x: player.x + ( PLAYER_HITBOX.width - THROWN_CRATE_SIZE ) / 2,
      y: player.y + ( PLAYER_HITBOX.height - THROWN_CRATE_SIZE ) / 2,
      vx: player.facing === 'right' ? THROWN_CRATE_SPEED : -THROWN_CRATE_SPEED
    } );
  }
  throwRequested = false;
}

function breakThrownCrate( crate ) {
  crateBreaks.push( { x: crate.x + THROWN_CRATE_SIZE / 2, y: crate.y + THROWN_CRATE_SIZE / 2, frames: 0 } );
}

// Elimina el primer enemic viu i visible que toca el projectil (capsa llançada o bola de foc, quadrat de costat size),
// segons la direcció en què va. Retorna si n'ha tocat cap.
function hitEnemyWithProjectile( projectile, size ) {
  let hit = null;
  const search = ( list, width, height, points ) => {
    for ( const enemy of list ) {
      if ( isUntouchable( enemy ) || !isVisible( enemy.x, width ) ) continue;
      if ( enemy.x >= projectile.x + size || enemy.x + width <= projectile.x ||
        enemy.y >= projectile.y + size || enemy.y + height <= projectile.y ) continue;
      const distance = ( enemy.x + width / 2 - projectile.x ) * Math.sign( projectile.vx );
      if ( !hit || distance < hit.distance ) hit = { enemy, width, height, points, distance };
    }
  };
  search( enemies, ENEMY_WIDTH, ENEMY_HEIGHT, ENEMY_POINTS );
  search( worms, WORM_WIDTH, WORM_HEIGHT, WORM_POINTS );
  search( moles, MOLE_WIDTH, MOLE_HEIGHT, MOLE_POINTS );
  search( flyers, FLYER_WIDTH, FLYER_HEIGHT, FLYER_POINTS );
  if ( hit ) defeatEnemy( hit.enemy, hit.width, hit.height, hit.points );
  return hit !== null;
}

// Línia recta sense gravetat fins que toca un enemic (l'elimina), toca un sòlid (només es trenca la capsa llançada)
// o surt de la zona visible
function updateThrownCrates() {
  crateBreaks.forEach( ( crateBreak ) => crateBreak.frames++ );
  crateBreaks = crateBreaks.filter( ( crateBreak ) => crateBreak.frames < CRATE_BREAK_FRAMES );
  thrownCrates = thrownCrates.filter( ( crate ) => {
    if ( rectTouchesSolid( crate.x + crate.vx, crate.y, THROWN_CRATE_SIZE, THROWN_CRATE_SIZE ) ) {
      breakThrownCrate( crate );
      return false;
    }
    crate.x += crate.vx;
    if ( !isVisible( crate.x, THROWN_CRATE_SIZE ) ) return false;
    if ( hitEnemyWithProjectile( crate, THROWN_CRATE_SIZE ) ) {
      breakThrownCrate( crate );
      return false;
    }
    return true;
  } );
}

function throwHat() {
  flyingHat = {
    x: player.x + PLAYER_HITBOX.width / 2,
    y: player.y + PLAYER_HITBOX.height - SPRITE_FOOT_Y + ( HAT_TOP + HAT_LINES.idle[ 0 ] ) / 2,
    vx: player.facing === 'right' ? -2 : 2,   // cap enrere
    vy: -FLYING_HAT_SPEED,
    frames: 0
  };
}

function updateFlyingHat() {
  if ( !flyingHat ) return;
  flyingHat.vy += GRAVITY;
  flyingHat.x += flyingHat.vx;
  flyingHat.y += flyingHat.vy;
  if ( ++flyingHat.frames >= FLYING_HAT_FRAMES ) flyingHat = null;
}

// Una bola per pulsació, sense límit; surt del centre del personatge cap on mira
function handleFireRequests() {
  for ( ; fireRequests > 0; fireRequests-- ) {
    if ( fireFrames <= 0 ) continue;
    fireballs.push( {
      x: player.x + ( PLAYER_HITBOX.width - FIREBALL_SIZE ) / 2,
      y: player.y + ( PLAYER_HITBOX.height - FIREBALL_SIZE ) / 2,
      vx: player.facing === 'right' ? FIREBALL_SPEED : -FIREBALL_SPEED
    } );
  }
}

// Línia recta sense gravetat fins que toca un enemic (l'elimina), una rajola o una casella, i s'apaga, o surt de la
// zona visible.
// Les capses no l'aturen: hi passa per davant.
function updateFireballs() {
  fireballHits.forEach( ( hit ) => hit.frames++ );
  fireballHits = fireballHits.filter( ( hit ) => hit.frames < FIREBALL_HIT_FRAMES );
  fireballs = fireballs.filter( ( fireball ) => {
    if ( rectTouchesSolid( fireball.x + fireball.vx, fireball.y, FIREBALL_SIZE, FIREBALL_SIZE, isFixedTile ) ) {
      extinguishFireball( fireball );
      return false;
    }
    fireball.x += fireball.vx;
    if ( !isVisible( fireball.x, FIREBALL_SIZE ) ) return false;
    if ( hitEnemyWithProjectile( fireball, FIREBALL_SIZE ) ) {
      extinguishFireball( fireball );
      return false;
    }
    return true;
  } );
}

function extinguishFireball( fireball ) {
  fireballHits.push( { x: fireball.x + FIREBALL_SIZE / 2, y: fireball.y + FIREBALL_SIZE / 2, frames: 0 } );
}

// La cel·la de sota ha d'estar lliure de rajoles, de capses, del personatge i d'escarabats vius: una capsa mai no aixafa ningú
function canCrateFall( crate ) {
  if ( isSolidTile( crate.row + 1, crate.col ) ) return false;
  const x = crate.col * TILE_SIZE;
  const y = ( crate.row + 1 ) * TILE_SIZE;
  if ( playerOverlaps( x, y, TILE_SIZE, TILE_SIZE ) ) return false;
  return !enemies.some( ( enemy ) => enemy.alive && enemy.x < x + TILE_SIZE && enemy.x + ENEMY_WIDTH > x &&
    enemy.y < y + TILE_SIZE && enemy.y + ENEMY_HEIGHT > y );
}

// Les fulles de la cel·la que ocupa la capsa passen a sobre: a dins no es podrien recollir
function liftPowerUps( crate ) {
  const x = crate.col * TILE_SIZE;
  const y = crate.row * TILE_SIZE;
  for ( const powerUp of powerUps ) {
    if ( powerUp.x < x + TILE_SIZE && powerUp.x + POWER_UP_SIZE > x && powerUp.y < y + TILE_SIZE && powerUp.y + POWER_UP_SIZE > y ) {
      powerUp.y = y - POWER_UP_SIZE;
      powerUp.vy = 0;
    }
  }
}

// Gravetat per cel·les: la capsa ocupa de seguida la cel·la de sota i offsetY anima el recorregut
function updateCrates() {
  crates.sort( ( a, b ) => b.row - a.row );   // de baix a dalt, perquè una pila caigui sencera alhora
  for ( const crate of crates ) {
    if ( crate.offsetY < 0 ) {
      crate.vy = Math.min( crate.vy + GRAVITY, MAX_FALL_SPEED );
      crate.offsetY += crate.vy;
      if ( crate.offsetY < 0 ) continue;
    }
    if ( canCrateFall( crate ) ) {
      crate.row++;
      crate.offsetY -= TILE_SIZE;
      liftPowerUps( crate );
    } else {
      crate.offsetY = 0;
      crate.vy = 0;
    }
  }
  crates = crates.filter( ( crate ) => crate.row * TILE_SIZE + crate.offsetY < CANVAS_HEIGHT );
}

function updateAbsorbedCrates() {
  absorbedCrates.forEach( ( crate ) => crate.frames++ );
  absorbedCrates = absorbedCrates.filter( ( crate ) => crate.frames < ABSORB_FRAMES );
}

function updateBoxes() {
  for ( const box of boxes ) {
    if ( box.bumpFrames > 0 ) box.bumpFrames--;
  }
  boxCoins.forEach( ( coin ) => coin.frames++ );
  boxCoins = boxCoins.filter( ( coin ) => coin.frames < BOX_COIN_FRAMES );
}

// Moviment per eixos: primer X i després Y, i en cada eix es recol·loca contra la rajola tocada
function movePlayer() {
  player.x += player.vx;
  if ( player.vx !== 0 && collidesWithTiles() ) {
    const r = getOverlappingTiles();
    player.x = player.vx > 0 ? r.lastCol * TILE_SIZE - PLAYER_HITBOX.width : ( r.firstCol + 1 ) * TILE_SIZE;
  }

  player.y += player.vy;
  player.onGround = false;
  if ( collidesWithTiles() ) {
    const r = getOverlappingTiles();
    if ( player.vy > 0 ) {
      player.y = r.lastRow * TILE_SIZE - PLAYER_HITBOX.height;
      player.onGround = true;
    } else {
      if ( player.vy < 0 ) hitBoxFromBelow( r );
      player.y = ( r.firstRow + 1 ) * TILE_SIZE;   // cop de cap al sostre
    }
    player.vy = 0;
  }
}

function updatePlayer() {
  const direction = getHorizontalInput();
  player.vx = direction * PLAYER_SPEED;
  if ( direction !== 0 ) player.facing = direction > 0 ? 'right' : 'left';

  if ( jumpRequested && player.onGround ) player.vy = -JUMP_SPEED;
  jumpRequested = false;
  player.vy = Math.min( player.vy + GRAVITY, MAX_FALL_SPEED );
  // flotar: tecla de salt premuda a l'aire mentre baixa; frena la caiguda però no fa pujar.
  // Portant capses no es pot flotar.
  player.floating = !player.onGround && player.vy > 0 && isJumpHeld() && carriedCrates === 0;
  if ( player.floating ) player.vy = Math.min( player.vy, FLOAT_FALL_SPEED );

  movePlayer();
  if ( player.onGround ) player.floating = false;
  // límits laterals del nivell (per dalt pot sortir del canvas; per baix és un forat)
  player.x = Math.max( 0, Math.min( player.x, levelWidth - PLAYER_HITBOX.width ) );

  updatePlayerAnimation();
}

// Zona mortal de les punxes: la meitat inferior de la rajola, una mica més estreta que el dibuix
function touchesSpikes() {
  return spikes.some( ( spike ) => playerOverlaps( spike.x + SPIKE_INSET, spike.y + TILE_SIZE / 2,
    TILE_SIZE - SPIKE_INSET * 2, TILE_SIZE / 2 ) );
}

function checkDeath() {
  const fellInHole = player.y > CANVAS_HEIGHT;
  if ( fellInHole || touchesSpikes() || levelFrames >= LEVEL_TIME_FRAMES ) {
    // en un forat, l'animació es veu arran de la vora inferior del canvas
    if ( fellInHole ) player.y = CANVAS_HEIGHT - PLAYER_HITBOX.height;
    killPlayer();
  }
}

// Atura el joc i comença l'animació de mort; la vida es resta en acabar-la (updateDying)
function killPlayer() {
  gameState = 'dying';
  leafFrames = 0;   // l'efecte de fulla, el poder del foc i les capses que porta es perden en morir
  fireFrames = 0;
  flyingHat = null;   // torna a portar el barret
  carriedCrates = 0;
  absorbedCrates = [];
  dyingFrames = 0;
  player.vx = 0;
  player.vy = 0;
  player.animation = 'death';
  player.animFrame = 0;
}

function updateDying() {
  dyingFrames++;
  const config = ANIMATIONS.death;
  player.animFrame = Math.min( config.frames - 1, Math.floor( dyingFrames / config.ticks ) );
  if ( dyingFrames < config.frames * config.ticks + DEATH_HOLD_FRAMES ) return;
  lives--;
  if ( lives > 0 ) {
    // el nivell torna a començar sencer (monedes, enemics i temps); la puntuació es manté
    loadLevel();
    gameState = 'playing';
  } else {
    endGame( 'lost' );
  }
}

function updatePlayerAnimation() {
  let animation = player.floating ? 'float' : 'jump';
  if ( player.onGround ) animation = player.vx !== 0 ? 'walk' : 'idle';
  if ( animation !== player.animation ) {
    player.animation = animation;
    player.animFrame = 0;
    player.animTicks = 0;
  }
  if ( animation === 'jump' ) {
    // el salt no es cicla: pujada, punt més alt i baixada segons la velocitat vertical
    player.animFrame = player.vy < -JUMP_APEX_SPEED ? 0 : ( player.vy > JUMP_APEX_SPEED ? 2 : 1 );
    return;
  }
  const config = ANIMATIONS[ animation ];
  if ( ++player.animTicks >= config.ticks ) {
    player.animTicks = 0;
    player.animFrame = ( player.animFrame + 1 ) % config.frames;
  }
}

// La càmera centra el personatge en horitzontal sense mostrar res fora del nivell
function updateCamera() {
  const centered = player.x + PLAYER_HITBOX.width / 2 - CANVAS_WIDTH / 2;
  // arrodonida perquè rajoles i personatge es desplacin el mateix nombre de píxels (sense tremolor)
  cameraX = Math.round( Math.max( 0, Math.min( centered, levelWidth - CANVAS_WIDTH ) ) );
}

function update() {
  if ( gameState === 'dying' ) {
    updateDying();
    return;
  }
  if ( gameState === 'transition' ) {
    updateTransition();
    return;
  }
  if ( gameState !== 'playing' ) return;
  levelFrames++;
  if ( leafFrames > 0 ) leafFrames--;
  if ( fireFrames > 0 ) fireFrames--;
  updatePlayer();
  if ( handleEnterRequest() || handleMushroom() ) return;
  handleCrateRequests();
  handleFireRequests();
  updateAbsorbedCrates();
  updateCrates();
  updateBoxes();
  updateEnemies();
  updateWorms();
  updateMoles();
  updateFlyers();
  updateThrownCrates();
  updateFireballs();
  updateFlyingHat();
  updatePowerUps();
  updateCoins();
  checkGoal();
  if ( gameState === 'playing' ) checkEnemies();
  if ( gameState === 'playing' ) checkDeath();
  updateCamera();
}

function isSolidTile( row, col ) {
  return row >= 0 && row < tiles.length && col >= 0 && col < tiles[ row ].length &&
    ( tiles[ row ][ col ] || findCrate( row, col ) !== null );
}

// Rajola o casella, sense comptar les capses
function isFixedTile( row, col ) {
  return row >= 0 && row < tiles.length && tiles[ row ][ col ] === true;
}

function findCrate( row, col ) {
  return crates.find( ( crate ) => crate.row === row && crate.col === col ) || null;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient( 0, 0, 0, CANVAS_HEIGHT );
  gradient.addColorStop( 0, area === 'tunnel' ? TUNNEL_TOP_COLOR : SKY_TOP_COLOR );
  gradient.addColorStop( 1, area === 'tunnel' ? TUNNEL_BOTTOM_COLOR : SKY_BOTTOM_COLOR );
  ctx.fillStyle = gradient;
  ctx.fillRect( 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT );
}

// Només es dibuixen les columnes visibles; l'herba, només a la superfície, va a les rajoles sense cap altra rajola a sobre (les capses no compten)
function drawTiles() {
  const firstCol = Math.max( 0, Math.floor( cameraX / TILE_SIZE ) );
  const lastCol = Math.min( tiles[ 0 ].length - 1, Math.floor( ( cameraX + CANVAS_WIDTH ) / TILE_SIZE ) );
  for ( let row = 0; row < tiles.length; row++ ) {
    for ( let col = firstCol; col <= lastCol; col++ ) {
      if ( !tiles[ row ][ col ] || findBox( row, col ) || isTrunkOrMushroomTile( row, col ) ) continue;   // tenen dibuix propi
      const x = Math.round( col * TILE_SIZE - cameraX );
      const y = row * TILE_SIZE;
      ctx.fillStyle = area === 'tunnel' ? TUNNEL_DIRT_COLOR : DIRT_COLOR;
      ctx.fillRect( x, y, TILE_SIZE, TILE_SIZE );
      ctx.strokeStyle = area === 'tunnel' ? TUNNEL_DIRT_DARK_COLOR : DIRT_DARK_COLOR;
      ctx.strokeRect( x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1 );
      if ( area === 'surface' && ( row === 0 || !tiles[ row - 1 ][ col ] ) ) {
        ctx.fillStyle = GRASS_COLOR;
        ctx.fillRect( x, y, TILE_SIZE, GRASS_HEIGHT );
      }
    }
  }
}

function isTrunkOrMushroomTile( row, col ) {
  return [ entryTrunk, exitTrunk, mushroom ].some( ( element ) => element && element.row === row &&
    ( element.col === col || element.col + 1 === col ) );
}

function drawTrunks() {
  if ( entryTrunk ) drawTrunk( entryTrunk, true );
  if ( exitTrunk ) drawTrunk( exitTrunk, false );
}

// Tronc tallat amb la cara de dalt en perspectiva: la d'entrada té un forat fosc; la de sortida, anells i brots verds
function drawTrunk( trunk, isEntry ) {
  if ( !isVisible( trunk.col * TILE_SIZE, TRUNK_WIDTH ) ) return;
  ctx.save();
  ctx.translate( Math.round( trunk.col * TILE_SIZE - cameraX ), trunk.row * TILE_SIZE );
  const centerX = TRUNK_WIDTH / 2;
  const fillEllipse = ( radiusX, radiusY, color ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse( centerX, TRUNK_TOP_RADIUS_Y, radiusX, radiusY, 0, 0, Math.PI * 2 );
    ctx.fill();
  };
  ctx.fillStyle = TRUNK_BARK_COLOR;
  ctx.fillRect( 2, TRUNK_TOP_RADIUS_Y, TRUNK_WIDTH - 4, TILE_SIZE - TRUNK_TOP_RADIUS_Y );
  ctx.strokeStyle = TRUNK_BARK_DARK_COLOR;
  ctx.lineWidth = 2;
  ctx.strokeRect( 3, TRUNK_TOP_RADIUS_Y, TRUNK_WIDTH - 6, TILE_SIZE - TRUNK_TOP_RADIUS_Y - 1 );
  ctx.beginPath();
  for ( const [ x, top, bottom ] of [ [ 14, 18, 34 ], [ 27, 20, 28 ], [ 40, 18, 36 ], [ 53, 22, 32 ], [ 66, 17, 30 ] ] ) {
    ctx.moveTo( x, top );
    ctx.lineTo( x, bottom );
  }
  ctx.stroke();
  fillEllipse( centerX - 1, TRUNK_TOP_RADIUS_Y, TRUNK_BARK_DARK_COLOR );
  fillEllipse( centerX - 4, TRUNK_TOP_RADIUS_Y - 1.5, TRUNK_WOOD_COLOR );
  if ( isEntry ) {
    fillEllipse( centerX - 11, TRUNK_TOP_RADIUS_Y - 3, TRUNK_HOLE_COLOR );
    if ( trunk.used ) drawTrunkPlanks();
  } else {
    ctx.strokeStyle = TRUNK_RING_COLOR;
    ctx.lineWidth = 1;
    for ( const scale of [ 0.7, 0.4, 0.15 ] ) {
      ctx.beginPath();
      ctx.ellipse( centerX, TRUNK_TOP_RADIUS_Y, ( centerX - 4 ) * scale, ( TRUNK_TOP_RADIUS_Y - 1.5 ) * scale, 0, 0, Math.PI * 2 );
      ctx.stroke();
    }
    ctx.fillStyle = TRUNK_SPROUT_COLOR;
    for ( const [ x, y, angle ] of [ [ 4, 14, -0.7 ], [ 9, 11, -2.2 ], [ 76, 16, -2.4 ], [ 71, 12, -0.9 ] ] ) {
      ctx.beginPath();
      ctx.ellipse( x + 7 * Math.cos( angle ), y + 7 * Math.sin( angle ), 8, 3.5, angle, 0, Math.PI * 2 );
      ctx.fill();
    }
  }
  ctx.restore();
}

// Dues fustes clavades en diagonal davant del forat, en coordenades del tronc
function drawTrunkPlanks() {
  for ( const angle of [ 0.2, -0.2 ] ) {
    ctx.save();
    ctx.translate( TRUNK_WIDTH / 2, TRUNK_TOP_RADIUS_Y + 3 );
    ctx.rotate( angle );
    ctx.fillStyle = TRUNK_PLANK_COLOR;
    ctx.fillRect( -38, -5, 76, 10 );
    ctx.strokeStyle = TRUNK_BARK_DARK_COLOR;
    ctx.lineWidth = 1.5;
    ctx.strokeRect( -38, -5, 76, 10 );
    ctx.fillStyle = TRUNK_BARK_DARK_COLOR;
    ctx.fillRect( -34, -1.5, 3, 3 );
    ctx.fillRect( 31, -1.5, 3, 3 );
    ctx.restore();
  }
}

// Barret vermell amb taques blanques, gairebé pla a dalt perquè s'hi vegi el personatge ben recolzat
function drawMushroom() {
  if ( !mushroom || !isVisible( mushroom.col * TILE_SIZE, TRUNK_WIDTH ) ) return;
  ctx.save();
  ctx.translate( Math.round( mushroom.col * TILE_SIZE - cameraX ), mushroom.row * TILE_SIZE );
  ctx.lineWidth = 2;
  ctx.fillStyle = MUSHROOM_STEM_COLOR;
  ctx.strokeStyle = MUSHROOM_STEM_EDGE_COLOR;
  ctx.fillRect( 28, 20, 24, 20 );
  ctx.strokeRect( 28, 20, 24, 19 );
  ctx.beginPath();
  ctx.moveTo( 2, 25 );
  ctx.bezierCurveTo( 2, 5, 14, 1, 28, 1 );
  ctx.lineTo( 52, 1 );
  ctx.bezierCurveTo( 66, 1, 78, 5, 78, 25 );
  ctx.quadraticCurveTo( 40, 31, 2, 25 );
  ctx.closePath();
  ctx.fillStyle = MUSHROOM_CAP_COLOR;
  ctx.fill();
  ctx.strokeStyle = MUSHROOM_CAP_EDGE_COLOR;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  for ( const [ x, y, radius ] of [ [ 17, 15, 5 ], [ 39, 10, 6 ], [ 61, 16, 5 ], [ 50, 22, 3 ], [ 28, 22, 3 ] ] ) {
    ctx.beginPath();
    ctx.ellipse( x, y, radius, radius * 0.75, 0, 0, Math.PI * 2 );
    ctx.fill();
  }
  ctx.restore();
}

function findBox( row, col ) {
  return boxes.find( box => box.row === row && box.col === col ) || null;
}

// Plena: daurada amb un '?' (també les de power-up, perquè el contingut sigui una sorpresa). Buida: marró, sense signe.
function drawBoxes() {
  for ( const box of boxes ) {
    if ( !isVisible( box.col * TILE_SIZE, TILE_SIZE ) ) continue;
    const x = Math.round( box.col * TILE_SIZE - cameraX );
    // en picar-la puja BOX_BUMP_HEIGHT i torna, en BOX_BUMP_FRAMES
    const y = box.row * TILE_SIZE - Math.round( BOX_BUMP_HEIGHT * Math.sin( Math.PI * box.bumpFrames / BOX_BUMP_FRAMES ) );
    const full = box.hitsLeft > 0;
    ctx.fillStyle = full ? BOX_COLOR : BOX_EMPTY_COLOR;
    ctx.fillRect( x, y, TILE_SIZE, TILE_SIZE );
    ctx.strokeStyle = full ? BOX_EDGE_COLOR : BOX_EMPTY_EDGE_COLOR;
    ctx.lineWidth = 2;
    ctx.strokeRect( x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2 );
    if ( full ) {
      ctx.fillStyle = BOX_MARK_COLOR;
      ctx.font = 'bold 26px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText( '?', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 1 );
    }
  }
}

// Capsa de fusta clara amb marc i un travesser en diagonal, centrada a (centerX, centerY). També s'usa al HUD.
function drawCrateIcon( centerX, centerY, size ) {
  ctx.save();
  ctx.translate( centerX, centerY );
  ctx.scale( size / TILE_SIZE, size / TILE_SIZE );   // el dibuix es defineix per a una rajola de 40 px
  ctx.translate( -TILE_SIZE / 2, -TILE_SIZE / 2 );
  ctx.fillStyle = CRATE_COLOR;
  ctx.fillRect( 0, 0, TILE_SIZE, TILE_SIZE );
  for ( const [ color, width ] of [ [ CRATE_EDGE_COLOR, 9 ], [ CRATE_FRAME_COLOR, 6 ] ] ) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo( 7, TILE_SIZE - 7 );
    ctx.lineTo( TILE_SIZE - 7, 7 );
    ctx.stroke();
  }
  ctx.strokeRect( 4, 4, TILE_SIZE - 8, TILE_SIZE - 8 );
  ctx.strokeStyle = CRATE_EDGE_COLOR;
  ctx.lineWidth = 1;
  ctx.strokeRect( 0.5, 0.5, TILE_SIZE - 1, TILE_SIZE - 1 );
  ctx.strokeRect( 7.5, 7.5, TILE_SIZE - 15, TILE_SIZE - 15 );
  ctx.restore();
}

function drawCrates() {
  for ( const crate of crates ) {
    if ( !isVisible( crate.col * TILE_SIZE, TILE_SIZE ) ) continue;
    drawCrateIcon( Math.round( ( crate.col + 0.5 ) * TILE_SIZE - cameraX ),
      Math.round( ( crate.row + 0.5 ) * TILE_SIZE + crate.offsetY ), TILE_SIZE );
  }
}

function drawThrownCrates() {
  for ( const crate of thrownCrates ) {
    drawCrateIcon( crate.x + THROWN_CRATE_SIZE / 2 - cameraX, crate.y + THROWN_CRATE_SIZE / 2, THROWN_CRATE_SIZE );
  }
}

// Quatre estelles que se separen girant, cauen una mica i s'esvaeixen
function drawCrateBreaks() {
  for ( const crateBreak of crateBreaks ) {
    const progress = crateBreak.frames / CRATE_BREAK_FRAMES;
    for ( const [ dirX, dirY ] of [ [ -1, -1 ], [ 1, -1 ], [ -1, 1 ], [ 1, 1 ] ] ) {
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.translate( crateBreak.x - cameraX + dirX * ( 7 + 18 * progress ), crateBreak.y + dirY * ( 7 + 8 * progress ) + 24 * progress * progress );
      ctx.rotate( dirX * progress * Math.PI );
      ctx.fillStyle = CRATE_COLOR;
      ctx.fillRect( -6, -4, 12, 8 );
      ctx.strokeStyle = CRATE_EDGE_COLOR;
      ctx.lineWidth = 1;
      ctx.strokeRect( -6, -4, 12, 8 );
      ctx.restore();
    }
  }
}

// Bola amb el nucli groc i una cua de dues boletes cada cop més petites
function drawFireballs() {
  const radius = FIREBALL_SIZE / 2;
  const drawCircle = ( x, y, r, color ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc( x, y, r, 0, Math.PI * 2 );
    ctx.fill();
  };
  for ( const fireball of fireballs ) {
    const x = fireball.x + radius - cameraX;
    const y = fireball.y + radius;
    const back = -Math.sign( fireball.vx );
    drawCircle( x + back * 14, y, radius * 0.4, FIRE_COLOR );
    drawCircle( x + back * 8, y, radius * 0.7, FIRE_COLOR );
    drawCircle( x, y, radius, FIRE_COLOR );
    drawCircle( x, y, radius * 0.55, FIRE_INNER_COLOR );
  }
}

// Anell que creix i s'esvaeix
function drawFireballHits() {
  ctx.save();
  ctx.strokeStyle = FIRE_COLOR;
  ctx.lineWidth = 4;
  for ( const hit of fireballHits ) {
    const progress = hit.frames / FIREBALL_HIT_FRAMES;
    ctx.globalAlpha = 1 - progress;
    ctx.beginPath();
    ctx.arc( hit.x - cameraX, hit.y, FIREBALL_SIZE / 2 * ( 1 + progress ), 0, Math.PI * 2 );
    ctx.stroke();
  }
  ctx.restore();
}

// Xuclat: la capsa s'encongeix mentre va cap al centre del personatge
function drawAbsorbedCrates() {
  for ( const crate of absorbedCrates ) {
    const progress = crate.frames / ABSORB_FRAMES;
    const fromX = crate.x + TILE_SIZE / 2;
    const fromY = crate.y + TILE_SIZE / 2;
    const toX = player.x + PLAYER_HITBOX.width / 2;
    const toY = player.y + PLAYER_HITBOX.height / 2;
    drawCrateIcon( fromX + ( toX - fromX ) * progress - cameraX, fromY + ( toY - fromY ) * progress, TILE_SIZE * ( 1 - progress ) );
  }
}

// Moneda que surt d'una casella: puja girant (amplada variable) i desapareix; els punts ja s'han sumat
function drawBoxCoins() {
  for ( const coin of boxCoins ) {
    const progress = coin.frames / BOX_COIN_FRAMES;
    const centerX = coin.x - cameraX;
    const centerY = coin.y - COIN_RADIUS - progress * TILE_SIZE * 1.5;
    ctx.fillStyle = COIN_COLOR;
    ctx.strokeStyle = COIN_EDGE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse( centerX, centerY, Math.max( 1, COIN_RADIUS * 0.8 * Math.abs( Math.cos( progress * Math.PI * 3 ) ) ), COIN_RADIUS, 0, 0, Math.PI * 2 );
    ctx.fill();
    ctx.stroke();
  }
}

// Fulla de roure inclinada: limbe amb tres parells de lòbuls, nervi central i pecíol. També s'usa al HUD.
function drawLeafIcon( centerX, centerY, size ) {
  const s = size / 24;   // el dibuix es defineix per a una mida de 24 px
  ctx.save();
  ctx.translate( centerX, centerY );
  ctx.rotate( -Math.PI / 6 );
  ctx.scale( s, s );
  ctx.fillStyle = LEAF_COLOR;
  ctx.strokeStyle = LEAF_EDGE_COLOR;
  ctx.lineWidth = 1.5 / s;
  ctx.beginPath();
  ctx.ellipse( 0, -1, 5, 10, 0, 0, Math.PI * 2 );
  for ( const [ y, r ] of [ [ -7, 3 ], [ -1, 4 ], [ 5, 3.5 ] ] ) {
    ctx.moveTo( -4 + r, y );
    ctx.arc( -4, y, r, 0, Math.PI * 2 );
    ctx.moveTo( 4 + r, y );
    ctx.arc( 4, y, r, 0, Math.PI * 2 );
  }
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo( 0, -10 );
  ctx.lineTo( 0, 12 );   // nervi central i pecíol
  ctx.stroke();
  ctx.restore();
}

// Flama taronja amb l'interior groc, centrada a (centerX, centerY). També s'usa al HUD.
function drawFireIcon( centerX, centerY, size ) {
  const s = size / 24;   // el dibuix es defineix per a una mida de 24 px
  ctx.save();
  ctx.translate( centerX, centerY );
  ctx.scale( s, s );
  ctx.fillStyle = FIRE_COLOR;
  ctx.strokeStyle = FIRE_EDGE_COLOR;
  ctx.lineWidth = 1.5 / s;
  ctx.beginPath();
  ctx.moveTo( 1, -12 );
  ctx.bezierCurveTo( 2, -6, 9, -3, 9, 4 );
  ctx.bezierCurveTo( 9, 9, 5, 12, 0, 12 );
  ctx.bezierCurveTo( -5, 12, -9, 9, -9, 4 );
  ctx.bezierCurveTo( -9, 0, -7, -3, -5, -6 );   // punta petita de l'esquerra
  ctx.bezierCurveTo( -4, -3, -3, -2, -2, -2 );
  ctx.bezierCurveTo( -1, -5, -1, -9, 1, -12 );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = FIRE_INNER_COLOR;
  ctx.beginPath();
  ctx.moveTo( 1, -1 );
  ctx.bezierCurveTo( 2, 2, 5, 3, 5, 6 );
  ctx.bezierCurveTo( 5, 9, 3, 11, 0, 11 );
  ctx.bezierCurveTo( -3, 11, -5, 9, -5, 6 );
  ctx.bezierCurveTo( -5, 3, -1, 2, 1, -1 );
  ctx.fill();
  ctx.restore();
}

function drawPowerUps() {
  for ( const powerUp of powerUps ) {
    if ( !isVisible( powerUp.x, POWER_UP_SIZE ) ) continue;
    const blinking = powerUp.frames >= POWER_UP_LIFETIME_FRAMES - POWER_UP_BLINK_FRAMES;
    if ( blinking && Math.floor( powerUp.frames / POWER_UP_BLINK_TICKS ) % 2 === 1 ) continue;
    const drawIcon = powerUp.type === 'fire' ? drawFireIcon : drawLeafIcon;
    drawIcon( powerUp.x + POWER_UP_SIZE / 2 - cameraX, powerUp.y + POWER_UP_SIZE / 2, POWER_UP_SIZE );
  }
}

function isVisible( worldX, width ) {
  return worldX + width > cameraX && worldX < cameraX + CANVAS_WIDTH;
}

function drawCoins() {
  for ( const coin of coins ) {
    if ( coin.collected || !isVisible( coin.x, TILE_SIZE ) ) continue;
    const centerX = coin.x + TILE_SIZE / 2 - cameraX;
    const centerY = coin.y + TILE_SIZE / 2;
    ctx.fillStyle = COIN_COLOR;
    ctx.strokeStyle = COIN_EDGE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse( centerX, centerY, COIN_RADIUS * 0.8, COIN_RADIUS, 0, 0, Math.PI * 2 );
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COIN_EDGE_COLOR;   // ratlla central
    ctx.fillRect( centerX - 1, centerY - COIN_RADIUS / 2, 2, COIN_RADIUS );
  }
  ctx.lineWidth = 1;
}

// Escarabat lila: closca en forma de cúpula, ulls que miren cap on camina i dues potes que alternen
function drawEnemies() {
  const step = Math.floor( levelFrames / ENEMY_STEP_FRAMES ) % 2;
  for ( const enemy of enemies ) {
    if ( !enemy.alive || !isVisible( enemy.x, ENEMY_WIDTH ) ) continue;
    const left = Math.round( enemy.x - cameraX );
    const top = Math.round( enemy.y );
    const centerX = left + ENEMY_WIDTH / 2;
    const bottom = top + ENEMY_HEIGHT;
    const facing = enemy.vx > 0 ? 1 : -1;
    ctx.fillStyle = ENEMY_FEET_COLOR;
    ctx.fillRect( left + 5 + step * 2, bottom - 5, 8, 5 );
    ctx.fillRect( left + ENEMY_WIDTH - 13 - step * 2, bottom - 5, 8, 5 );
    ctx.fillStyle = ENEMY_BODY_COLOR;
    ctx.beginPath();
    ctx.ellipse( centerX, bottom - 5, ENEMY_WIDTH / 2, ENEMY_HEIGHT - 5, 0, Math.PI, 0 );
    ctx.fill();
    ctx.strokeStyle = ENEMY_SHELL_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo( centerX, top + 2 );
    ctx.lineTo( centerX, bottom - 6 );
    ctx.stroke();
    ctx.lineWidth = 1;
    for ( const side of [ -1, 1 ] ) {
      const eyeX = centerX + facing * 6 + side * 5;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc( eyeX, top + 11, 4, 0, Math.PI * 2 );
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc( eyeX + facing * 1.5, top + 11, 2, 0, Math.PI * 2 );
      ctx.fill();
    }
  }
}

// Volador: cos taronja amb ratlles, ales translúcides que bateguen i un ull cap on vola
// Fila de segments que s'estira i s'encongeix fent gepa; el del davant és el cap
function drawWorms() {
  for ( const worm of worms ) {
    if ( !worm.alive || !isVisible( worm.x, WORM_WIDTH ) ) continue;
    const centerX = Math.round( worm.x - cameraX ) + WORM_WIDTH / 2;
    const bottom = worm.y + WORM_HEIGHT;
    const facing = worm.vx > 0 ? 1 : -1;
    const shrink = ( 1 + Math.sin( 2 * Math.PI * levelFrames / WORM_STRETCH_FRAMES ) ) / 2;   // 0 estirat, 1 encongit
    const spacing = 6.5 - 2 * shrink;
    const last = WORM_SEGMENTS - 1;
    ctx.lineWidth = 1.5;
    let x;
    let y;
    for ( let i = 0; i <= last; i++ ) {   // de la cua al cap, que queda a sobre
      x = centerX + facing * ( i - last / 2 ) * spacing;
      y = bottom - WORM_SEGMENT_RADIUS - 8 * shrink * Math.sin( Math.PI * i / last );
      ctx.fillStyle = WORM_COLOR;
      ctx.strokeStyle = WORM_EDGE_COLOR;
      ctx.beginPath();
      ctx.arc( x, y, WORM_SEGMENT_RADIUS - 1, 0, Math.PI * 2 );
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc( x + facing * 3, y - 2, 2, 0, Math.PI * 2 );
    ctx.fill();
  }
}

// El talp puja per darrere del munt; el munt es queda encara que el talp hagi mort
function drawMoles() {
  for ( const mole of moles ) {
    if ( !isVisible( mole.x - 8, MOLE_WIDTH + 16 ) ) continue;
    const centerX = Math.round( mole.x - cameraX ) + MOLE_WIDTH / 2;
    const bottom = mole.y + MOLE_HEIGHT;
    if ( mole.alive && mole.phase === 'out' ) {
      const remaining = MOLE_PHASES.out.frames - mole.phaseFrames;
      const visible = Math.min( 1, ( mole.phaseFrames + 1 ) / MOLE_RISE_FRAMES, remaining / MOLE_RISE_FRAMES );
      drawMole( centerX, bottom, visible );
    }
    const shake = mole.alive && mole.phase === 'warning' ? ( mole.phaseFrames % 6 < 3 ? -2 : 2 ) : 0;
    ctx.fillStyle = MOUND_COLOR;
    ctx.strokeStyle = MOUND_EDGE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse( centerX + shake, bottom, MOLE_WIDTH / 2 + 6, MOUND_HEIGHT, 0, Math.PI, 0 );
    ctx.fill();
    ctx.stroke();
  }
}

// visible (0..1): part del cos que ha sortit; la que és sota terra no es dibuixa
function drawMole( centerX, bottom, visible ) {
  ctx.save();
  ctx.beginPath();
  ctx.rect( centerX - TILE_SIZE, bottom - TILE_SIZE, TILE_SIZE * 2, TILE_SIZE );
  ctx.clip();
  ctx.translate( centerX, bottom + MOLE_HEIGHT * ( 1 - visible ) );
  const fillEllipse = ( x, y, radiusX, radiusY, color ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse( x, y, radiusX, radiusY, 0, 0, Math.PI * 2 );
    ctx.fill();
  };
  fillEllipse( 0, -13, MOLE_WIDTH / 2, MOLE_HEIGHT - 13, MOLE_EDGE_COLOR );
  fillEllipse( 0, -13, MOLE_WIDTH / 2 - 2, MOLE_HEIGHT - 15, MOLE_COLOR );
  for ( const side of [ -1, 1 ] ) {
    fillEllipse( side * 6, -20, 2, 2.5, '#000' );
    fillEllipse( side * 12, -10, 4.5, 3.5, MOLE_SNOUT_COLOR );   // potes recolzades al munt
  }
  fillEllipse( 0, -15, 5, 3.5, MOLE_SNOUT_COLOR );
  fillEllipse( 0, -16.5, 2, 1.5, MOLE_EDGE_COLOR );
  ctx.restore();
}

function drawFlyers() {
  for ( const flyer of flyers ) {
    if ( !flyer.alive || !isVisible( flyer.x, FLYER_WIDTH ) ) continue;
    const centerX = Math.round( flyer.x - cameraX ) + FLYER_WIDTH / 2;
    const centerY = Math.round( flyer.y ) + FLYER_HEIGHT / 2 + 3;
    const facing = flyer.vx > 0 ? 1 : -1;
    const flap = Math.abs( Math.sin( flyer.waveFrame * FLYER_FLAP_SPEED ) );
    ctx.fillStyle = FLYER_WING_COLOR;
    ctx.strokeStyle = FLYER_EDGE_COLOR;
    ctx.lineWidth = 1;
    for ( const side of [ -1, 1 ] ) {
      ctx.beginPath();
      ctx.ellipse( centerX + side * 5, centerY - 8, 5, 3 + 7 * flap, side * 0.4, 0, Math.PI * 2 );
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = FLYER_BODY_COLOR;
    ctx.beginPath();
    ctx.ellipse( centerX, centerY, FLYER_WIDTH / 2 - 2, FLYER_HEIGHT / 2 - 4, 0, 0, Math.PI * 2 );
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = FLYER_STRIPE_COLOR;
    ctx.lineWidth = 3;
    for ( const offset of [ -4, 3 ] ) {
      ctx.beginPath();
      ctx.moveTo( centerX - facing * offset, centerY - 6 );
      ctx.lineTo( centerX - facing * offset, centerY + 6 );
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    const eyeX = centerX + facing * 9;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc( eyeX, centerY - 2, 3.5, 0, Math.PI * 2 );
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc( eyeX + facing * 1.2, centerY - 2, 1.8, 0, Math.PI * 2 );
    ctx.fill();
  }
}

// Punxes: triangles grisos a la meitat inferior de la rajola
function drawSpikes() {
  const spikeWidth = TILE_SIZE / SPIKE_COUNT;
  ctx.fillStyle = SPIKE_COLOR;
  ctx.strokeStyle = SPIKE_EDGE_COLOR;
  for ( const spike of spikes ) {
    if ( !isVisible( spike.x, TILE_SIZE ) ) continue;
    const left = spike.x - cameraX;
    const base = spike.y + TILE_SIZE;
    ctx.beginPath();
    for ( let i = 0; i < SPIKE_COUNT; i++ ) {
      ctx.moveTo( left + i * spikeWidth, base );
      ctx.lineTo( left + ( i + 0.5 ) * spikeWidth, base - TILE_SIZE / 2 );
      ctx.lineTo( left + ( i + 1 ) * spikeWidth, base );
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// Bandera: pal vertical des de la base de la rajola 'F' i un banderí triangular a dalt
function drawGoal() {
  if ( !goal ) return;
  const hitbox = getGoalHitbox();
  if ( !isVisible( hitbox.x - TILE_SIZE, TILE_SIZE * 2 ) ) return;
  const poleX = goal.x + TILE_SIZE / 2 - cameraX;
  ctx.fillStyle = GOAL_POLE_COLOR;
  ctx.fillRect( poleX - GOAL_POLE_WIDTH / 2, hitbox.y, GOAL_POLE_WIDTH, GOAL_POLE_HEIGHT );
  ctx.beginPath();
  ctx.arc( poleX, hitbox.y, GOAL_POLE_WIDTH, 0, Math.PI * 2 );
  ctx.fill();
  ctx.fillStyle = GOAL_FLAG_COLOR;
  ctx.beginPath();
  ctx.moveTo( poleX + GOAL_POLE_WIDTH / 2, hitbox.y + 6 );
  ctx.lineTo( poleX + GOAL_POLE_WIDTH / 2 + 36, hitbox.y + 20 );
  ctx.lineTo( poleX + GOAL_POLE_WIDTH / 2, hitbox.y + 34 );
  ctx.closePath();
  ctx.fill();
}

function drawHudText( text, x, y, align ) {
  ctx.font = HUD_FONT;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = HUD_OUTLINE_COLOR;
  ctx.strokeText( text, x, y );
  ctx.fillStyle = HUD_TEXT_COLOR;
  ctx.fillText( text, x, y );
  ctx.lineWidth = 1;
}

// HUD fix a la pantalla: puntuació a l'esquerra, nivell i temps al centre, vides a la dreta
function drawHUD() {
  const y = HUD_MARGIN + 10;
  drawHudText( 'Punts: ' + score, HUD_MARGIN, y, 'left' );
  drawHudText( 'Nivell ' + level + ' · ' + getRemainingSeconds() + ' s', CANVAS_WIDTH / 2, y, 'center' );
  if ( leafFrames > 0 ) {
    // efecte de fulla: icona i segons restants arrodonits cap amunt, sota la puntuació
    const leafY = y + HUD_LINE_HEIGHT;
    drawLeafIcon( HUD_MARGIN + POWER_UP_SIZE / 2, leafY, POWER_UP_SIZE );
    drawHudText( Math.ceil( leafFrames / FPS ) + ' s', HUD_MARGIN + POWER_UP_SIZE + 6, leafY, 'left' );
  }
  for ( let i = 0; i < carriedCrates; i++ ) {
    drawCrateIcon( HUD_MARGIN + CRATE_ICON_SIZE / 2 + i * ( CRATE_ICON_SIZE + 6 ), y + HUD_LINE_HEIGHT * 2, CRATE_ICON_SIZE );
  }
  if ( fireFrames > 0 ) {
    const fireY = y + HUD_LINE_HEIGHT * 3;
    drawFireIcon( HUD_MARGIN + POWER_UP_SIZE / 2, fireY, POWER_UP_SIZE );
    drawHudText( Math.ceil( fireFrames / FPS ) + ' s', HUD_MARGIN + POWER_UP_SIZE + 6, fireY, 'left' );
  }
  if ( !spritesheet ) return;
  for ( let i = 0; i < lives; i++ ) {
    const x = CANVAS_WIDTH - HUD_MARGIN - ( i + 1 ) * LIFE_ICON_SIZE;
    ctx.drawImage( spritesheet, 0, ANIMATIONS.idle.right * SPRITE_SIZE, SPRITE_SIZE, SPRITE_SIZE,
      x, y - LIFE_ICON_SIZE / 2, LIFE_ICON_SIZE, LIFE_ICON_SIZE );
  }
}

// Overlay amb un títol i línies de text centrades
function drawOverlayText( title, lines ) {
  ctx.fillStyle = OVERLAY_COLOR;
  ctx.fillRect( 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT );
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px Arial';
  ctx.fillText( title, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 60 );
  ctx.font = '22px Arial';
  lines.forEach( ( line, i ) => ctx.fillText( line, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + i * 34 ) );
}

function drawGamesButton() {
  const { x, y, width, height, label } = GAMES_BUTTON;
  ctx.fillStyle = gamesButtonHovered ? 'rgba(255, 235, 59, 0.2)' : 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect( x, y, width, height );
  ctx.strokeStyle = gamesButtonHovered ? '#ffeb3b' : '#fff';
  ctx.lineWidth = 2;
  ctx.strokeRect( x, y, width, height );
  ctx.lineWidth = 1;
  ctx.fillStyle = gamesButtonHovered ? '#ffeb3b' : '#fff';
  ctx.font = '20px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText( label, x + width / 2, y + height / 2 );
}

function drawRankingScreen( message ) {
  ctx.fillStyle = 'rgba( 0, 0, 0, 0.85 )';
  ctx.fillRect( 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT );
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px Arial';
  ctx.fillText( message, CANVAS_WIDTH / 2, 50 );
  ctx.font = '22px Arial';
  ctx.fillText( 'Puntuació: ' + score, CANVAS_WIDTH / 2, 95 );

  ranking.drawTable( ctx, 200, RANKING_TABLE_TOP, lastRankingEntry );

  ctx.textAlign = 'center';
  if ( saveStatus !== null && saveStatus !== 'saved' ) {
    ctx.font = '18px Arial';
    ctx.fillStyle = SAVE_STATUS_COLORS[ saveStatus ];
    ctx.fillText( SAVE_STATUS_MESSAGES[ saveStatus ], CANVAS_WIDTH / 2, CANVAS_HEIGHT - 75 );
  }

  ctx.fillStyle = '#fff';
  ctx.font = '20px Arial';
  ctx.fillText( 'Prem Espai o Enter per tornar a jugar', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 40 );
}

function drawLoadingScreen() {
  ctx.fillStyle = 'rgba( 0, 0, 0, 0.85 )';
  ctx.fillRect( 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT );
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 56px Arial';
  ctx.fillText( 'PLOP', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 80 );
  ctx.font = '22px Arial';
  if ( gameState === 'loading' ) {
    ctx.fillText( 'Connectant…', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 );
    return;
  }
  ctx.fillStyle = '#ff6b6b';
  ctx.fillText( loadErrorMessage, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 );
  ctx.fillStyle = '#fff';
  ctx.font = '18px Arial';
  ctx.fillText( 'Prem Enter per reintentar', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40 );
}

function drawOverlay() {
  if ( gameState === 'loading' || gameState === 'loadError' ) {
    drawLoadingScreen();
  } else if ( gameState === 'choosePlayer' ) {
    ctx.fillStyle = 'rgba( 0, 0, 0, 0.85 )';
    ctx.fillRect( 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT );
    playerSelect.draw();
  } else if ( gameState === 'won' ) {
    drawRankingScreen( 'Has guanyat!' );
  } else if ( gameState === 'lost' ) {
    drawRankingScreen( 'Game Over' );
  } else if ( gameState === 'paused' ) {
    drawOverlayText( 'PAUSA', [ 'Prem Espai o Enter per continuar' ] );
  } else if ( gameState === 'levelComplete' ) {
    drawOverlayText( 'Nivell ' + level + ' superat', [
      'Meta: +' + GOAL_POINTS,
      'Temps: ' + lastTimeBonus.seconds + ' s × ' + TIME_BONUS_PER_SECOND + ' = +' + lastTimeBonus.points,
      '',
      'Prem Espai o Enter per continuar'
    ] );
  }
  if ( isGamesButtonVisible() ) drawGamesButton();
}

// Aura al voltant de la hitbox mentre dura un efecte (frames restants); parpelleja quan en queden menys de warningFrames
function drawAura( frames, warningFrames, radius, stops ) {
  if ( frames <= 0 ) return;
  if ( frames < warningFrames && Math.floor( frames / POWER_UP_BLINK_TICKS ) % 2 === 1 ) return;
  const centerX = player.x + PLAYER_HITBOX.width / 2 - cameraX;
  const centerY = player.y + PLAYER_HITBOX.height / 2;
  const gradient = ctx.createRadialGradient( centerX, centerY, radius / 3, centerX, centerY, radius );
  for ( const [ offset, color ] of stops ) gradient.addColorStop( offset, color );
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc( centerX, centerY, radius, 0, Math.PI * 2 );
  ctx.fill();
}

function createHairImage() {
  const image = document.createElement( 'canvas' );
  image.width = HAIR_PIXELS[ 0 ].length * SPRITE_PIXEL;
  image.height = HAIR_PIXELS.length * SPRITE_PIXEL;
  const imageCtx = image.getContext( '2d' );
  HAIR_PIXELS.forEach( ( line, row ) => [ ...line ].forEach( ( ch, col ) => {
    if ( ch === '.' ) return;
    imageCtx.fillStyle = HAIR_COLORS[ ch ];
    imageCtx.fillRect( col * SPRITE_PIXEL, row * SPRITE_PIXEL, SPRITE_PIXEL, SPRITE_PIXEL );
  } ) );
  return image;
}

// Frame sense barret i amb els cabells vermells de punta, amb l'origen a la cantonada superior esquerra del frame.
// Flotant, la fulla es dibuixa a sobre dels cabells.
function drawFireHairFrame( sourceX, sourceY ) {
  const hatLine = HAT_LINES[ player.animation ][ player.animFrame ];
  ctx.drawImage( spritesheet, sourceX, sourceY + hatLine, SPRITE_SIZE, SPRITE_SIZE - hatLine,
    0, hatLine, SPRITE_SIZE, SPRITE_SIZE - hatLine );
  if ( !hairImage ) hairImage = createHairImage();
  ctx.save();
  ctx.translate( HEAD_CENTER_X[ player.facing ], hatLine - HAIR_BASE_ROW * SPRITE_PIXEL );
  if ( player.facing === 'left' ) ctx.scale( -1, 1 );
  ctx.drawImage( hairImage, -hairImage.width / 2, 0 );
  ctx.restore();
  if ( player.animation === 'float' ) {
    ctx.drawImage( spritesheet, sourceX, sourceY, SPRITE_SIZE, FLOAT_LEAF_BOTTOM, 0, 0, SPRITE_SIZE, FLOAT_LEAF_BOTTOM );
  }
}

// Barret retallat del primer frame de quiet, girant i esvaint-se
function drawFlyingHat() {
  if ( !flyingHat || !spritesheet ) return;
  const height = HAT_LINES.idle[ 0 ] - HAT_TOP;
  ctx.save();
  ctx.globalAlpha = 1 - flyingHat.frames / FLYING_HAT_FRAMES;
  ctx.translate( flyingHat.x - cameraX, flyingHat.y );
  ctx.rotate( Math.sign( flyingHat.vx ) * flyingHat.frames * 0.12 );
  ctx.drawImage( spritesheet, 0, ANIMATIONS.idle.right * SPRITE_SIZE + HAT_TOP, SPRITE_SIZE, height,
    -HEAD_CENTER_X.right, -height / 2, SPRITE_SIZE, height );
  ctx.restore();
}

// El frame de 64×64 es dibuixa a mida real, centrat en horitzontal sobre la hitbox i amb els peus a la seva base.
// Cada capsa que porta l'eixampla (només el dibuix: la hitbox no canvia).
function drawPlayer() {
  if ( !spritesheet ) return;
  const config = ANIMATIONS[ player.animation ];
  const row = config.row !== undefined ? config.row : config[ player.facing ];
  const width = Math.round( SPRITE_SIZE * ( 1 + CARRIED_CRATE_SCALE * carriedCrates ) );
  const dx = Math.round( player.x + PLAYER_HITBOX.width / 2 - width / 2 - cameraX );
  const dy = Math.round( player.y + PLAYER_HITBOX.height - SPRITE_FOOT_Y );
  // la del foc primer: queda a sota i envolta la de fulla
  drawAura( fireFrames, FIRE_WARNING_FRAMES, FIRE_AURA_RADIUS, FIRE_AURA_STOPS );
  drawAura( leafFrames, LEAF_WARNING_FRAMES, LEAF_AURA_RADIUS, LEAF_AURA_STOPS );
  const sourceX = player.animFrame * SPRITE_SIZE;
  const sourceY = row * SPRITE_SIZE;
  if ( fireFrames > 0 ) {
    ctx.save();
    ctx.translate( dx, dy );
    ctx.scale( width / SPRITE_SIZE, 1 );
    drawFireHairFrame( sourceX, sourceY );
    ctx.restore();
  } else {
    ctx.drawImage( spritesheet, sourceX, sourceY, SPRITE_SIZE, SPRITE_SIZE, dx, dy, width, SPRITE_SIZE );
  }
  drawFlyingHat();
}

// Durant un canvi de zona: en entrar, la part que ja és dins del tronc no es veu; en sortir, no apareix fins a l'impuls
function drawTransitionPlayer() {
  if ( transition.type === 'exit' ) {
    if ( isTransitionFirstHalf() ) drawPlayer();
    return;
  }
  ctx.save();
  if ( isTransitionFirstHalf() ) {
    ctx.beginPath();
    ctx.rect( 0, 0, CANVAS_WIDTH, entryTrunk.row * TILE_SIZE + TRUNK_TOP_RADIUS_Y );
    ctx.clip();
  }
  drawPlayer();
  ctx.restore();
}

// Fosa a negre fins a la meitat de la transició i de negre fins al final; més lenta al principi, perquè es vegi l'animació
function drawTransitionFade() {
  const progress = Math.abs( transition.frames / ( TRANSITION_FRAMES / 2 ) - 1 );   // 1 als extrems, 0 a la meitat
  ctx.fillStyle = 'rgba(0, 0, 0, ' + ( 1 - progress ) ** 2 + ')';
  ctx.fillRect( 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT );
}

function gameLoop() {
  update();

  ctx.clearRect( 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT );

  drawBackground();
  drawTiles();
  drawTrunks();
  drawMushroom();
  drawBoxCoins();   // abans de les caselles: la moneda en surt per darrere
  drawBoxes();
  drawCrates();
  drawGoal();
  drawSpikes();
  drawCoins();
  drawEnemies();
  drawMoles();
  drawWorms();
  drawFlyers();
  drawPowerUps();
  drawThrownCrates();
  drawCrateBreaks();
  drawFireballs();   // després de les capses: hi passen per davant
  drawFireballHits();
  if ( transition ) drawTransitionPlayer();
  else drawPlayer();
  drawAbsorbedCrates();
  if ( transition ) drawTransitionFade();
  drawHUD();
  drawOverlay();

  requestAnimationFrame( gameLoop );
}

function getCanvasCoordinates( e ) {
  const rect = canvas.getBoundingClientRect();
  return [
    ( e.clientX - rect.left ) * canvas.width / rect.width,
    ( e.clientY - rect.top ) * canvas.height / rect.height
  ];
}

function setupInput() {
  window.addEventListener( 'keydown', ( e ) => {
    if ( gameState === 'choosePlayer' ) {
      playerSelect.handleKey( e );
      return;
    }
    if ( gameState === 'loading' ) return;
    if ( gameState === 'loadError' ) {
      if ( e.code === 'Enter' ) loadData();
      return;
    }

    if ( MOVE_KEYS[ e.code ] || JUMP_KEYS.includes( e.code ) || ENTER_KEYS.includes( e.code ) ) e.preventDefault();
    // només en joc: l'Espai que treu la pausa no ha de fer saltar el personatge en reprendre
    if ( gameState === 'playing' && JUMP_KEYS.includes( e.code ) && !e.repeat ) jumpRequested = true;
    if ( gameState === 'playing' && ENTER_KEYS.includes( e.code ) && !e.repeat ) enterRequested = true;
    if ( gameState === 'playing' && e.code === ABSORB_KEY && !e.repeat ) absorbRequested = true;
    if ( gameState === 'playing' && e.code === THROW_KEY && !e.repeat ) throwRequested = true;
    if ( gameState === 'playing' && e.code === FIRE_KEY && !e.repeat ) fireRequests++;
    keysPressed.add( e.code );
    // e.repeat: si es manté Espai en tocar la meta, l'autorepetició no salta la pantalla de nivell superat
    const confirm = !e.repeat && ( e.code === 'Space' || e.code === 'Enter' );
    if ( gameState === 'playing' && ( e.code === 'KeyP' || e.code === 'Escape' ) ) {
      gameState = 'paused';
    } else if ( gameState === 'paused' && confirm ) {
      gameState = 'playing';
    } else if ( gameState === 'levelComplete' && confirm ) {
      startNextLevel();
    } else if ( ( gameState === 'won' || gameState === 'lost' ) && confirm ) {
      createInitialState();
      promptForPlayer();
    } else if ( ( gameState === 'won' || gameState === 'lost' ) && e.code === 'KeyR' && saveStatus === 'error' ) {
      saveScore();
    }
  } );
  window.addEventListener( 'keyup', ( e ) => {
    keysPressed.delete( e.code );
    // salt variable: deixar anar la tecla mentre puja talla la pujada
    if ( JUMP_KEYS.includes( e.code ) && !isJumpHeld() && player.vy < 0 ) player.vy *= JUMP_CUT_FACTOR;
  } );
  // si la finestra perd el focus no arriben els keyup: s'evita que el personatge continuï movent-se
  window.addEventListener( 'blur', () => keysPressed.clear() );

  canvas.addEventListener( 'mousemove', ( e ) => {
    gamesButtonHovered = isGamesButtonVisible() && isOverGamesButton( ...getCanvasCoordinates( e ) );
    if ( gameState === 'choosePlayer' ) playerSelect.handleMouseMove( ...getCanvasCoordinates( e ) );
  } );
  canvas.addEventListener( 'click', ( e ) => {
    if ( isGamesButtonVisible() && isOverGamesButton( ...getCanvasCoordinates( e ) ) ) {
      returnToGameSelector();
      return;
    }
    if ( gameState === 'choosePlayer' ) playerSelect.handleClick( ...getCanvasCoordinates( e ) );
  } );

  // Roda del ratolí: desplaça la llista de jugadors sense desplaçar la pàgina
  canvas.addEventListener( 'wheel', ( e ) => {
    if ( gameState === 'choosePlayer' && playerSelect.handleWheel( e.deltaY ) ) e.preventDefault();
  }, { passive: false } );
}

function initGame() {
  canvas = document.getElementById( 'game' );
  ctx = canvas.getContext( '2d' );
  ctx.imageSmoothingEnabled = false;   // pixel art nítid

  playerSelect = PlayerSelect.create( {
    ctx,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    title: 'PLOP',
    ranking,
    players,
    onPlayerChosen: startWithPlayer,
    onExit: returnToGameSelector
  } );
  createInitialState();
  loadData();
  setupInput();
  requestAnimationFrame( gameLoop );
}
