// src/models/PlayerPerformance.ts
import mongoose, { Schema } from 'mongoose';
import { IPlayerPerformance } from '@/types';

const playerPerformanceSchema = new Schema<IPlayerPerformance>({
  player: {
    type: Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  match: {
    type: Schema.Types.ObjectId,
    ref: 'Match',
    required: true
  },
  matchday: {
    type: Number,
    required: true
  },
  stats: {
    played: { type: Boolean, default: true },
    minutesPlayed: { type: Number, default: 0 },
    kills: { type: Number, default: 0 },
    blocks: { type: Number, default: 0 },
    aces: { type: Number, default: 0 },
    digs: { type: Number, default: 0 },
    assists: { type: Number, default: 0 },
    errors: { type: Number, default: 0 },
    reception: { type: Number, default: 0 },
    setting: { type: Number, default: 0 }
  },
  fantasyPoints: {
    type: Number,
    required: true,
    default: 0
  },
  breakdown: {
    killPoints: { type: Number, default: 0 },
    blockPoints: { type: Number, default: 0 },
    acePoints: { type: Number, default: 0 },
    digPoints: { type: Number, default: 0 },
    assistPoints: { type: Number, default: 0 },
    errorPenalty: { type: Number, default: 0 },
    bonusPoints: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

playerPerformanceSchema.index({ player: 1, matchday: 1 });
playerPerformanceSchema.index({ match: 1 });

export default mongoose.model<IPlayerPerformance>('PlayerPerformance', playerPerformanceSchema);