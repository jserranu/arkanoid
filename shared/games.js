// Llista de jocs del menú i configuració del seu rànquing (comú al menú i a la pàgina de puntuacions).
// Els gameId han de coincidir amb els que fa servir cada joc a games/<id>/js/game.js
// i amb els valors admesos pel CHECK de scores.game_id (supabase/schema.sql).
window.GAMES = [
  {
    id: 'arkanoid',
    label: 'Arkanoid',
    ranking: { gameId: 'arkanoid', extraField: 'level', extraLabel: 'Nivell' }
  },
  {
    id: 'starship',
    label: 'Starship',
    ranking: { gameId: 'starship', extraField: 'level', extraLabel: 'Nivell' }
  },
  {
    id: 'plop',
    label: 'Plop',
    ranking: { gameId: 'plop', extraField: 'level', extraLabel: 'Nivell' }
  }
];
