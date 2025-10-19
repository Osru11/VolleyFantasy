// Posiciones de voleibol
export type Position = 'C' | 'CO' | 'OP' | 'R' | 'L' | 'ENT';

// Estado del jugador
export type PlayerStatus = 'alineable' | 'lesionado' | 'sancionado';

// Interfaz para jugadores
export interface Player {
  id: string;
  age: number;
  basePrice: number;
  height: number;
  nationality: string;
  number: number;
  photo_url: string;
  name: string;
  position: Position;
  team: string;
  teamLogo: string;
  price: number;
  points: number;
  average: number;
  status: PlayerStatus;
  photo?: string;
  marketValue: number;
  clauseValue?: number;
  isAvailable?: boolean;
  injured?: boolean;
  suspended?: boolean;
}

// Interfaz para el equipo del usuario
export interface UserTeam {
  id: string;
  name: string;
  budget: number;
  players: {
    starters: Player[];
    bench: Player[];
  };
  totalValue: number;
}

// Interfaz para las ligas
export interface League {
  id: string;           // Campo principal que usa el frontend
  _id?: string;         // Campo original de MongoDB (opcional para compatibilidad)
  name: string;
  description?: string;
  adminUser: {
    _id: string;
    username: string;
  };
  participants: string[];
  currentParticipants?: number;  // Número de participantes actuales
  isPrivate: boolean;
  maxParticipants: number;
  startBudget: number;
  status: 'draft' | 'active' | 'finished';
  startDate: Date;
  endDate: Date;
  inviteCode?: string;
  joinCode?: string;    // Alias para inviteCode
  
  // Configuraciones de la liga
  marketSettings?: {
    dailyPlayersCount: number;
    auctionDuration: number;
    clauseCooldown: number;
    clauseMultiplier: number;
    instantSellPercentage: number;
    leagueOfferVariation: number;
  };
  
  settings?: {
    enableCaptain: boolean;
    enableBench: boolean;
    enableCoach: boolean;
    enableTransfers: boolean;
    clausulaEnabled: boolean;
  };
  
  createdAt?: Date;
  updatedAt?: Date;
  lastMarketUpdate?: Date;
}

// Interfaz para los partidos
export interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeTeamLogo: string;
  awayTeamLogo: string;
  date: Date;
  score?: {
    home: number;
    away: number;
  };
  status: 'scheduled' | 'live' | 'finished';
}

// Interfaz para las jornadas
export interface Gameweek {
  id: string;
  number: number;
  matches: Match[];
  deadline: Date;
  isActive: boolean;
}

// Interfaz para el usuario
export interface User {
  id: string;
  _id?: string; 
  username: string;
  email: string;
  avatar?: string;
  favoriteTeam?: string;
  country: string;
  region: string;
}

// Interfaz para las ofertas del mercado
export interface MarketOffer {
  id: string;
  playerId: string;
  sellerId: string;
  price: number;
  expiresAt: Date;
  status: 'active' | 'sold' | 'expired' | 'cancelled';
}

// Tipos para las notificaciones
export type NotificationType = 'transfer' | 'market' | 'league' | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  data?: any;
}

// Posiciones del campo para la alineación
export interface FieldPosition {
  position: Position;
  player?: Player;
  required: boolean;
}

// Configuración de formación
export interface Formation {
  starters: FieldPosition[];
  bench: FieldPosition[];
}