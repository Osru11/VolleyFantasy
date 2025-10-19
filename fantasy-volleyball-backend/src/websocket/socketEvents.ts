// src/websocket/socketEvents.ts
export const SOCKET_EVENTS = {
  // Conexión
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  
  // Autenticación
  AUTHENTICATE: 'authenticate',
  AUTHENTICATED: 'authenticated',
  
  // Ligas
  JOIN_LEAGUE: 'join_league',
  LEAVE_LEAGUE: 'leave_league',
  LEAGUE_UPDATE: 'league_update',
  
  // Jugadores
  PLAYER_PRICE_UPDATE: 'player_price_update',
  PLAYER_STATUS_UPDATE: 'player_status_update',
  PLAYER_PERFORMANCE_UPDATE: 'player_performance_update',
  
  // Transferencias
  TRANSFER_CREATED: 'transfer_created',
  TRANSFER_COMPLETED: 'transfer_completed',
  TRANSFER_CANCELLED: 'transfer_cancelled',
  NEW_BID: 'new_bid',
  BID_OUTBID: 'bid_outbid',
  
  // Mercado
  MARKET_UPDATE: 'market_update',
  PRICE_ALERT: 'price_alert',
  
  // Partidos
  MATCH_STARTED: 'match_started',
  MATCH_ENDED: 'match_ended',
  LIVE_SCORE_UPDATE: 'live_score_update',
  
  // Puntuación
  MATCHDAY_POINTS_CALCULATED: 'matchday_points_calculated',
  RANKING_UPDATE: 'ranking_update',
  
  // Notificaciones
  NOTIFICATION: 'notification',
  SYSTEM_MESSAGE: 'system_message',
  
  // Keepalive
  PING: 'ping',
  PONG: 'pong'
} as const;