// src/config/index.ts
export const config = {
  port: process.env.PORT || 5000,
  socketPort: process.env.SOCKET_PORT || 5001,
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/fantasy_volleyball',
  jwtSecret: process.env.JWT_SECRET || 'fallback-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  
  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100')
  },
  
  // Market configuration
  market: {
    updateInterval: parseInt(process.env.MARKET_UPDATE_INTERVAL || '3600000'), // 1 hour
    priceVolatilityFactor: parseFloat(process.env.PRICE_VOLATILITY_FACTOR || '0.1'),
    baseTransferBudget: parseInt(process.env.BASE_TRANSFER_BUDGET || '100000000') // 100M
  },

  // Scoring system
  scoring: {
    kill: 3,
    block: 2,
    ace: 3,
    dig: 1,
    assist: 1,
    error: -1,
    captainMultiplier: 2
  }
};