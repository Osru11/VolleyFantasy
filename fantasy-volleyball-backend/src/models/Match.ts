// src/models/Match.ts
import mongoose, { Schema } from 'mongoose';
import { IMatch } from '@/types';

const matchSchema = new Schema<IMatch>({
  homeTeam: {
    type: Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  awayTeam: {
    type: Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  matchday: {
    type: Number,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['scheduled', 'live', 'finished'],
    default: 'scheduled'
  },
  processed: {
    type: Boolean,
    default: false
  },
  result: {
    homeScore: { type: Number, default: 0 },
    awayScore: { type: Number, default: 0 },
    sets: [{
      homePoints: { type: Number, required: true },
      awayPoints: { type: Number, required: true }
    }]
  },
  statistics: {
    duration: { type: Number },
    attendance: { type: Number }
  }
}, {
  timestamps: true
});

matchSchema.index({ matchday: 1 });
matchSchema.index({ date: 1 });
matchSchema.index({ status: 1 });

export default mongoose.model<IMatch>('Match', matchSchema);