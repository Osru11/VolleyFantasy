// src/models/Player.ts
import mongoose, { Schema } from 'mongoose';
import { IPlayer } from '@/types';

const playerSchema = new Schema<IPlayer>({
  name: {
    type: String,
    required: true,
    trim: true
  },
  position: {
    type: String,
    required: true,
    enum: ['LIB', 'CEN', 'OPP', 'SET', 'REC']
  },
  team: {
    type: Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  age: {
    type: Number,
    required: true,
    min: 16,
    max: 45
  },
  height: {
    type: Number,
    required: true,
    min: 150,
    max: 220
  },
  nationality: {
    type: String,
    required: true
  },
  marketValue: {
    type: Number,
    required: true,
    min: 0
  },
  basePrice: {
    type: Number,
    required: true,
    min: 0
  },
  clausula: {
    type: Number,
    required: true,
    min: 0
  },
  injured: {
    type: Boolean,
    default: false
  },
  suspended: {
    type: Boolean,
    default: false
  },
  seasonStats: {
    matchesPlayed: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 },
    averagePoints: { type: Number, default: 0 },
    kills: { type: Number, default: 0 },
    blocks: { type: Number, default: 0 },
    aces: { type: Number, default: 0 },
    digs: { type: Number, default: 0 },
    assists: { type: Number, default: 0 },
    errors: { type: Number, default: 0 }
  },
  priceHistory: [{
    price: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    reason: { type: String, required: true }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

// Índices para optimizar consultas
playerSchema.index({ team: 1 });
playerSchema.index({ position: 1 });
playerSchema.index({ marketValue: -1 });
playerSchema.index({ name: 'text' });

// Virtual para availability
playerSchema.virtual('isAvailable').get(function() {
  return !this.injured && !this.suspended;
});

export default mongoose.model<IPlayer>('Player', playerSchema);