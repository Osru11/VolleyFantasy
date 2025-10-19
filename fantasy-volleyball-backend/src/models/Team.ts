// src/models/Team.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface ITeam extends Document {
  name: string;
  shortName: string;
  logo: string;
  city: string;
  founded: number;
  league: mongoose.Types.ObjectId;
  createdAt: Date;
}

const teamSchema = new Schema<ITeam>({
  name: {
    type: String,
    required: true,
    trim: true
  },
  shortName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 3
  },
  logo: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  founded: {
    type: Number,
    required: true
  },
  league: {
    type: Schema.Types.ObjectId,
    ref: 'League',
    required: true
  }
}, {
  timestamps: true
});

export default mongoose.model<ITeam>('Team', teamSchema);
