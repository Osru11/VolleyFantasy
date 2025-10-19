// src/types/index.ts - TIPOS CORREGIDOS
import { Document, Types } from 'mongoose';

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  favoriteTeam?: Types.ObjectId;
  country: string;
  region: string;
  totalBudget: number;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface IPlayer extends Document {
  name: string;
  position: 'LIB' | 'CEN' | 'OPP' | 'SET' | 'REC';
  team: Types.ObjectId;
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

// SQUAD CORREGIDO PARA VOLEIBOL
export interface IFantasyTeam extends Document {
  user: Types.ObjectId;
  league: Types.ObjectId;
  teamName: string;
  currentBudget: number;
  totalValue: number;
  squad: {
    liberos: Types.ObjectId[];     // Liberos 
    middles: Types.ObjectId[];     // Centrales 
    opposites: Types.ObjectId[];   // Opuestos 
    setters: Types.ObjectId[];     // Colocadores 
    receivers: Types.ObjectId[];   // Receptores 
    coaches: Types.ObjectId[];     // Entrenadores
  };
  formation: {
    lineup: Types.ObjectId[];      // 7 jugadores titulares
    bench: Types.ObjectId[];       // Suplentes
    captain?: Types.ObjectId;      // Capitán
  };
  totalPoints: number;
  weeklyPoints: number;
  ranking: number;
}

export interface ITransfer extends Document {
  fantasyTeam: Types.ObjectId;
  player: Types.ObjectId;
  league: Types.ObjectId; // AÑADIDO
  transferType: 'buy' | 'sell' | 'clausula';
  fromTeam?: Types.ObjectId;
  toTeam: Types.ObjectId;
  price: number;
  status: 'pending' | 'completed' | 'rejected';
  bidAmount?: number;
  bidEndTime?: Date;
  highestBidder?: Types.ObjectId;
  requestedAt: Date;
  completedAt?: Date;
}

export interface IMatch extends Document {
  homeTeam: Types.ObjectId;
  awayTeam: Types.ObjectId;
  matchday: number;
  date: Date;
  status: 'scheduled' | 'live' | 'finished';
  processed?: boolean; // AÑADIDO
  result?: {
    homeScore: number;
    awayScore: number;
    sets: Array<{
      homePoints: number;
      awayPoints: number;
    }>;
  };
  statistics?: {
    duration: number;
    attendance: number;
  };
}

export interface IPlayerPerformance extends Document {
  player: Types.ObjectId;
  match: Types.ObjectId;
  matchday: number;
  stats: {
    played: boolean;
    minutesPlayed: number;
    kills: number;
    blocks: number;
    aces: number;
    digs: number;
    assists: number;
    errors: number;
    reception?: number;
    setting?: number;
  };
  fantasyPoints: number;
  breakdown: {
    killPoints: number;
    blockPoints: number;
    acePoints: number;
    digPoints: number;
    assistPoints: number;
    errorPenalty: number;
    bonusPoints: number;
  };
}