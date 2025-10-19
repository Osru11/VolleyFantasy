// src/models/FantasyTeam.ts - CORREGIDO
import mongoose, { Schema } from 'mongoose';
import { IFantasyTeam } from '@/types';

const fantasyTeamSchema = new Schema<IFantasyTeam>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  league: {
    type: Schema.Types.ObjectId,
    ref: 'League',
    required: true
  },
  teamName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30
  },
  currentBudget: {
    type: Number,
    required: true,
    min: 0
  },
  totalValue: {
    type: Number,
    default: 0
  },
  // SQUAD CORREGIDO PARA VOLEIBOL
  squad: {
    liberos: [{
      type: Schema.Types.ObjectId,
      ref: 'Player'
    }],
    middles: [{
      type: Schema.Types.ObjectId,
      ref: 'Player'
    }],
    opposites: [{
      type: Schema.Types.ObjectId,
      ref: 'Player'
    }],
    setters: [{
      type: Schema.Types.ObjectId,
      ref: 'Player'
    }],
    receivers: [{
      type: Schema.Types.ObjectId,
      ref: 'Player'
    }],
    coaches: [{
      type: Schema.Types.ObjectId,
      ref: 'Player',
    }],
  },
  formation: {
    lineup: [{
      type: Schema.Types.ObjectId,
      ref: 'Player'
    }],
    bench: [{
      type: Schema.Types.ObjectId,
      ref: 'Player',
      default: null
    }],
    captain: {
      type: Schema.Types.ObjectId,
      ref: 'Player',
      default: null
    }
  },
  totalPoints: {
    type: Number,
    default: 0
  },
  weeklyPoints: {
    type: Number,
    default: 0
  },
  ranking: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Validaciones personalizadas
fantasyTeamSchema.pre('save', function(next) {
  // Validar formación de 7 jugadores
  if (this.formation.lineup.length > 7) {
    return next(new Error('La formación no puede tener más de 7 jugadores'));
  }
  
  // Validar que el capitán esté en la alineación
  if (this.formation.captain && !this.formation.lineup.some(id => id.equals(this.formation.captain!))) {
    return next(new Error('El capitán debe estar en la alineación titular'));
  }
  
  next();
});

// Índices
fantasyTeamSchema.index({ user: 1, league: 1 }, { unique: true });
fantasyTeamSchema.index({ league: 1 });
fantasyTeamSchema.index({ totalPoints: -1 });

export default mongoose.model<IFantasyTeam>('FantasyTeam', fantasyTeamSchema);