// src/routes/transfers.ts - RUTAS COMPLETAS CON VALIDACIONES
import { Router } from 'express';
import * as transferController from '@/controllers/transferController';
import { authenticate } from '@/middleware/auth';
import { transferLimiter } from '@/middleware/rateLimiting';
import {validateBid,validateUserOffer,validateSale,validatePurchase,validateClauseActivation,logMarketOperation} from '@/middleware/marketValidation';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// ==================== MERCADO DE LA BANCA ====================
// Subastas del mercado de la banca
router.get('/bank-market/:leagueId', transferController.getBankMarket);

router.post('/bid', transferLimiter, logMarketOperation('BID_PLACED'),validateBid,transferController.placeBid);

// ==================== COMPRAS ====================
// Compras directas entre usuarios
router.post('/buy-from-user', 
  transferLimiter,
  logMarketOperation('USER_PURCHASE'),
  validatePurchase,
  transferController.buyFromUser
);

// Activación de cláusulas
router.post('/activate-clause', 
  transferLimiter,
  logMarketOperation('CLAUSE_ACTIVATION'),
  validateClauseActivation,
  transferController.activateClause
);

// Ofertas entre usuarios
router.post('/make-offer', 
  transferLimiter,
  logMarketOperation('USER_OFFER'),
  validateUserOffer,
  transferController.makeUserOffer
);

router.post('/respond-offer', 
  transferLimiter,
  logMarketOperation('OFFER_RESPONSE'),
  transferController.respondToOffer
);

// ==================== VENTAS ====================
// Venta instantánea a la banca
router.post('/instant-sell', 
  transferLimiter,
  logMarketOperation('INSTANT_SELL'),
  validateSale,
  transferController.instantSell
);

// Poner jugador en venta
router.post('/put-for-sale', 
  transferLimiter,
  logMarketOperation('PUT_FOR_SALE'),
  validateSale,
  transferController.putPlayerForSale
);

// Cancelar venta
router.delete('/cancel-sale/:transferId', 
  logMarketOperation('CANCEL_SALE'),
  transferController.cancelSale
);

// ==================== CONSULTAS ====================
// Mercado general
router.get('/market/:leagueId', transferController.getTransferMarket);

// Ofertas del usuario
router.get('/my-offers/:leagueId', transferController.getMyOffers);

// Historial de transferencias
router.get('/my-history/:leagueId', transferController.getMyTransferHistory);

// Detalles de transferencia específica
router.get('/details/:transferId', transferController.getTransferDetails);

// Jugadores disponibles para ofertas
router.get('/available-for-offers/:leagueId', transferController.getAvailableForOffers);

export default router;