// src/models/League.ts - MODELO CORREGIDO SIN ÍNDICES DUPLICADOS
import mongoose, { Schema } from 'mongoose';
import { ILeague } from '@/types/market';

const leagueSchema = new Schema<ILeague>({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500
  },
  adminUser: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  participants: [{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // ✅ CAMPOS REQUERIDOS
  isPrivate: {
    type: Boolean,
    required: true,
    default: false
  },
  inviteCode: {
    type: String,
    unique: true,
    sparse: true // Solo único si existe - ESTO YA CREA EL ÍNDICE
  },
  maxParticipants: {
    type: Number,
    required: true,
    default: 12,
    enum: [12]
  },
  startBudget: {
    type: Number,
    required: true,
    default: 200000000,
    enum: [200000000]
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'active', 'finished'],
    default: 'active'
  },
  
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  
  // ✅ CONFIGURACIÓN DEL MERCADO
  marketSettings: {
    dailyPlayersCount: {
      type: Number,
      default: 13,
      enum: [13]
    },
    auctionDuration: {
      type: Number,
      default: 24,
      enum: [24]
    },
    clauseCooldown: {
      type: Number,
      default: 72,
      enum: [72]
    },
    clauseMultiplier: {
      type: Number,
      default: 2,
      enum: [2]
    },
    instantSellPercentage: {
      type: Number,
      default: 50,
      enum: [50]
    },
    leagueOfferVariation: {
      type: Number,
      default: 10,
      enum: [10]
    }
  },
  
  // ✅ SETTINGS OBJECT
  settings: {
    enableCaptain: {
      type: Boolean,
      default: true
    },
    enableBench: {
      type: Boolean,
      default: true
    },
    enableCoach: {
      type: Boolean,
      default: false
    },
    enableTransfers: {
      type: Boolean,
      default: true
    },
    clausulaEnabled: {
      type: Boolean,
      default: true
    }
  },
  
  lastMarketUpdate: {
    type: Date,
    default: Date.now
  },
  nextMarketUpdate: {
    type: Date
  },
  currentMarketResetId: {
    type: String
  }
  
}, {timestamps: true});

// ✅ ÍNDICES CORREGIDOS - SIN DUPLICADOS
leagueSchema.index({ adminUser: 1 });
leagueSchema.index({ participants: 1 });
leagueSchema.index({ status: 1 });
// ❌ REMOVER ESTA LÍNEA - YA SE CREA AUTOMÁTICAMENTE CON unique: true
// leagueSchema.index({ inviteCode: 1 }); 
leagueSchema.index({ startDate: 1, endDate: 1 });
leagueSchema.index({ lastMarketUpdate: 1 });

// ✅ MIDDLEWARE ACTUALIZADO
leagueSchema.pre('save', function(next) {
  // Generar código de invitación si es liga privada y no tiene uno
  if (this.isPrivate && !this.inviteCode) {
    this.inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  
  // Validar fechas
  if (this.startDate && this.endDate && this.startDate >= this.endDate) {
    return next(new Error('La fecha de inicio debe ser anterior a la fecha de fin'));
  }
  
  next();
});

// ✅ MÉTODOS
leagueSchema.methods.getNextMarketReset = function() {
  const lastReset = this.lastMarketUpdate || new Date(0);
  const auctionDuration = this.marketSettings.auctionDuration || 24;
  return new Date(lastReset.getTime() + auctionDuration * 60 * 60 * 1000);
};

leagueSchema.methods.isMarketResetDue = function() {
  return new Date() >= this.getNextMarketReset();
};

leagueSchema.methods.addParticipant = function(userId: string) {
  if (!this.participants.includes(userId) && this.participants.length < this.maxParticipants) {
    this.participants.push(userId);
    return true;
  }
  return false;
};

leagueSchema.methods.removeParticipant = function(userId: string) {
  this.participants = this.participants.filter(
    (id: mongoose.Types.ObjectId) => !id.equals(userId)
  );
};

export default mongoose.model<ILeague>('League', leagueSchema);