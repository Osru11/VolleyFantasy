// src/models/Transfer.ts - CORREGIDO Y EXPANDIDO
import mongoose, { Schema } from 'mongoose';
import { ITransfer } from '@/types/market';

const transferSchema = new Schema<ITransfer>({
  fantasyTeam: {
    type: Schema.Types.ObjectId,
    ref: 'FantasyTeam',
    required: true
  },
  player: {
    type: Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  league: {
    type: Schema.Types.ObjectId,
    ref: 'League',
    required: true
  },
  transferType: {
    type: String,
    enum: [
      'user_purchase',      // Compra entre usuarios
      'clause_activation',  // Activación de cláusula
      'instant_sell',       // Venta instantánea a la banca
      'market_sell',        // Puesto en el mercado
      'user_offer',         // Oferta entre usuarios
      'auction_bid',        // Puja en subasta
      'auction_win'         // Ganador de subasta
    ],
    required: true
  },
  fromTeam: {
    type: Schema.Types.ObjectId,
    ref: 'FantasyTeam'
  },
  toTeam: {
    type: Schema.Types.ObjectId,
    ref: 'FantasyTeam'
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'rejected', 'expired', 'cancelled'],
    default: 'pending'
  },
  // Para subastas
  bidAmount: {
    type: Number,
    min: 0
  },
  bidEndTime: {
    type: Date
  },
  highestBidder: {
    type: Schema.Types.ObjectId,
    ref: 'FantasyTeam'
  },
  bidders: [{
    fantasyTeam: {
      type: Schema.Types.ObjectId,
      ref: 'FantasyTeam'
    },
    amount: {
      type: Number,
      min: 0
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  // Para ofertas entre usuarios
  offerExpiresAt: {
    type: Date
  },
  counterOffer: {
    type: Number,
    min: 0
  },
  // Para cláusulas
  clauseActivatedAt: {
    type: Date
  },
  clauseCooldownUntil: {
    type: Date
  },
  // Metadatos
  requestedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  rejectedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  },
  // Para el mercado de la banca
  isBankMarket: {
    type: Boolean,
    default: false
  },
  marketResetId: {
    type: String // ID del reset del mercado para agrupar jugadores
  }
}, {
  timestamps: true
});

// Índices
transferSchema.index({ fantasyTeam: 1 });
transferSchema.index({ player: 1 });
transferSchema.index({ league: 1 });
transferSchema.index({ status: 1 });
transferSchema.index({ transferType: 1 });
transferSchema.index({ bidEndTime: 1 });
transferSchema.index({ offerExpiresAt: 1 });
transferSchema.index({ isBankMarket: 1 });
transferSchema.index({ marketResetId: 1 });

// Middleware para validaciones
transferSchema.pre('save', function(next) {
  // Validar que las subastas tengan tiempo de finalización
  if (this.transferType === 'auction_bid' && !this.bidEndTime) {
    return next(new Error('Las subastas deben tener tiempo de finalización'));
  }
  
  // Validar que las ofertas entre usuarios tengan tiempo de expiración
  if (this.transferType === 'user_offer' && !this.offerExpiresAt) {
    this.offerExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 horas por defecto
  }
  
  next();
});

export default mongoose.model<ITransfer>('Transfer', transferSchema);