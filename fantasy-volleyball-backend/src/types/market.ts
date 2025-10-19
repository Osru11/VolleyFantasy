// src/types/market.ts - TIPOS PARA EL SISTEMA DE MERCADO
import mongoose, { Document, ObjectId, Schema } from 'mongoose';
// ==================== INTERFACES PRINCIPALES ====================

export interface IMarketSettings {
  // Configuración de subastas
  auctionDuration: number;        // Duración en horas
  dailyPlayersCount: number;      // Jugadores por reset
  
  // Configuración de cláusulas  
  clauseCooldown: number;         // Horas de cooldown
  clauseMultiplier: number;       // Factor multiplicador
  
  // Configuración de ventas
  instantSellPercentage: number;  // Porcentaje del valor de mercado
  
  // Configuración de ofertas
  leagueOfferVariation: number;   // Variación permitida en %
  offerExpirationHours: number;   // Duración de ofertas
  
  // Otros
  initialBudget: number;
  maxBidIncrease: number;
}

export interface ITransfer extends Document {
  fantasyTeam: Schema.Types.ObjectId;
  player: Schema.Types.ObjectId;
  league: Schema.Types.ObjectId;
  transferType: 'market_purchase' | 'user_purchase' | 'clause_activation' | 'instant_sell' | 'market_sell' | 'user_offer' | 'auction_bid' | 'auction_win';
  fromTeam?: Schema.Types.ObjectId;
  toTeam?: Schema.Types.ObjectId;
  price: number;
  originalPrice?: number;
  status: 'pending' | 'completed' | 'rejected' | 'expired' | 'cancelled';
  
  // Para subastas
  bidAmount?: number;
  bidEndTime?: Date;
  highestBidder?: Schema.Types.ObjectId;
  bidders: Array<{
    fantasyTeam: Schema.Types.ObjectId;
    amount: number;
    timestamp: Date;
  }>;
  
  // Para ofertas entre usuarios
  offerExpiresAt?: Date;
  counterOffer?: number;
  
  // Para cláusulas
  clauseActivatedAt?: Date;
  clauseCooldownUntil?: Date;
  
  // Metadatos
  requestedAt: Date;
  completedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  
  // Para mercado de la banca
  isBankMarket: boolean;
  marketResetId?: string;
}

export interface ILeague extends Document {
  name: string;
  description?: string;
  adminUser: mongoose.Types.ObjectId;
  isPrivate: boolean;
  inviteCode?: string;
  maxParticipants: number;
  startBudget: number;
  marketSettings: {
    dailyPlayersCount: number;
    auctionDuration: number;
    clauseCooldown: number;
    instantSellPercentage: number;
    leagueOfferVariation: number;
    clauseMultiplier: number;
  };
  settings: {
    enableCaptain: boolean;
    enableBench: boolean;
    enableCoach: boolean;
    enableTransfers: boolean;
    clausulaEnabled: boolean;
  };
  startDate: Date;
  endDate: Date;
  lastMarketUpdate: Date; // ✅ RENOMBRADO: era lastMarketReset
  nextMarketUpdate?: Date; // ✅ NUEVO CAMPO
  currentMarketResetId?: string;
  participants: mongoose.Types.ObjectId[];
  status: 'pending' | 'active' | 'finished';
  
  // Métodos
  getNextMarketReset(): Date;
  isMarketResetDue(): boolean;
  addParticipant(userId: string): boolean;
  removeParticipant(userId: string): void;
}

export interface IPlayer extends Document {
  name: string;
  position: 'LIB' | 'CEN' | 'OPP' | 'SET' | 'REC';
  team: ObjectId;
  age: number;
  height: number;
  nationality: string;
  marketValue: number;
  basePrice: number;
  clausula: number;
  injured: boolean;
  suspended: boolean;
  seasonStats: {
    matchesPlayed: number;
    totalPoints: number;
    averagePoints: number;
    kills: number;
    blocks: number;
    aces: number;
    digs: number;
    assists: number;
    errors: number;
  };
  priceHistory: Array<{
    price: number;
    date: Date;
    reason: string;
  }>;
  isAvailable: boolean; // Virtual
}

export interface IFantasyTeam extends Document {
  name: string;
  user: ObjectId;
  league: ObjectId;
  currentBudget: number;
  totalValue: number;
  squad: {
    liberos?: ObjectId;
    middles?: ObjectId[];
    setters?: ObjectId[];
    receivers?: ObjectId[];
    opposites?: ObjectId[];
    coaches?: ObjectId[];
  };
  formation: string;
  isActive: boolean;
}

// ==================== TIPOS DE RESPUESTA ====================

export interface MarketResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface TransferMarketData {
  transfers: ITransfer[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalTransfers: number;
    hasMore: boolean;
  };
}

export interface MarketOverviewData {
  bankAuctions: {
    count: number;
    auctions: ITransfer[];
  };
  userMarket: {
    count: number;
    sales: ITransfer[];
  };
  pendingOffers: number;
  stats: MarketStatsData;
  nextMarketReset: Date;
  marketSettings: IMarketSettings;
}

export interface MarketStatsData {
  totalTransfers: number;
  averagePrice: number;
  mostExpensiveTransfer: ITransfer | null;
  last24hActivity: number;
}

export interface PriceTrendData {
  playerId: string;
  playerName: string;
  position: string;
  currentMarketValue: number;
  avgTransferPrice: number;
  totalTransfers: number;
  lastTransferPrice: number;
  priceChange: number;
}

export interface PlayerRecommendation {
  player: IPlayer;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  affordability: 'budget' | 'stretch' | 'expensive';
}

export interface ClauseInfo {
  playerId: string;
  marketValue: number;
  clausePrice: number;
  clauseMultiplier: number;
  isInCooldown: boolean;
  cooldownUntil?: Date;
  hoursLeft: number;
}

// ==================== TIPOS DE FILTROS ====================

export interface MarketFilters {
  position?: string;
  minPrice?: number;
  maxPrice?: number;
  team?: string;
  available?: boolean;
  marketType?: 'bank' | 'users' | 'all';
  sortBy?: 'price' | 'marketValue' | 'name' | 'bidEndTime';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchFilters extends MarketFilters {
  q?: string; // Query de búsqueda
}

// ==================== TIPOS DE EVENTOS ====================

export interface AuctionEvent {
  type: 'bid_placed' | 'auction_ending' | 'auction_won' | 'auction_expired';
  transferId: string;
  playerId: string;
  playerName: string;
  currentBid?: number;
  bidder?: string;
  timeLeft?: number;
  winner?: string;
}

export interface OfferEvent {
  type: 'offer_made' | 'offer_accepted' | 'offer_rejected' | 'counter_offer';
  transferId: string;
  playerId: string;
  playerName: string;
  fromTeam: string;
  toTeam: string;
  amount: number;
  counterAmount?: number;
}

export interface MarketEvent {
  type: 'market_reset' | 'price_update' | 'new_listing';
  leagueId: string;
  data: any;
  timestamp: Date;
}

// ==================== TIPOS DE VALIDACIÓN ====================

export interface TransferValidation {
  success: boolean;
  message?: string;
  errors?: string[];
}

export interface BudgetCheck {
  hasEnoughBudget: boolean;
  currentBudget: number;
  requiredAmount: number;
  shortfall?: number;
}

export interface PositionCheck {
  canAddPlayer: boolean;
  currentCount: number;
  maxAllowed: number;
  position: string;
}

// ==================== ENUMS ====================

export enum TransferStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled'
}

export enum TransferType {
  MARKET_PURCHASE = 'market_purchase',
  USER_PURCHASE = 'user_purchase',
  CLAUSE_ACTIVATION = 'clause_activation',
  INSTANT_SELL = 'instant_sell',
  MARKET_SELL = 'market_sell',
  USER_OFFER = 'user_offer',
  AUCTION_BID = 'auction_bid',
  AUCTION_WIN = 'auction_win'
}

export enum PlayerPosition {
  LIBERO = 'LIB',
  MIDDLE = 'CEN',
  SETTER = 'SET',
  RECEIVER = 'REC',
  OPPOSITE = 'OPP'
}

export enum NotificationType {
  MARKET_RESET = 'market_reset',
  AUCTION_ENDING = 'auction_ending',
  BID_OUTBID = 'bid_outbid',
  OFFER_RECEIVED = 'offer_received',
  OFFER_ACCEPTED = 'offer_accepted',
  OFFER_REJECTED = 'offer_rejected',
  TRANSFER_COMPLETED = 'transfer_completed',
  PRICE_ALERT = 'price_alert'
}

// ==================== TIPOS DE UTILIDAD ====================

export interface MarketServiceResult<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface PaginationResult {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  hasMore: boolean;
}

export interface SortOptions {
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

// ==================== TIPOS DE CONFIGURACIÓN ====================

export interface MarketConfiguration {
  leagueId: string;
  settings: IMarketSettings;
  lastReset: Date;
  nextReset: Date;
  isActive: boolean;
}

export interface AuctionConfiguration {
  duration: number;
  minBidIncrement: number;
  autoExtendMinutes: number; // Extensión automática si hay puja en últimos minutos
  maxExtensions: number;
}
