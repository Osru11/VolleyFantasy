// src/routes/market.ts - RUTAS COMPLETAS DEL MERCADO
import { Router } from 'express';
import * as marketController from '@/controllers/marketController';
import * as transferController from '@/controllers/transferController';
import { authenticate } from '@/middleware/auth';
import { transferLimiter } from '@/middleware/rateLimiting';

const router = Router();

// ==================== RUTAS PÚBLICAS ====================
// Información general del mercado
router.get('/overview/:leagueId', marketController.getMarketOverview);
router.get('/trends/:leagueId', marketController.getPriceTrends);
router.get('/hot-players/:leagueId', marketController.getHotPlayers);
router.get('/most-valuable/:leagueId', marketController.getMostValuablePlayers);
router.get('/stats/:leagueId', transferController.getMarketStats);

// Búsqueda y filtrado
router.get('/search/:leagueId', marketController.searchPlayers);
router.get('/price-range/:leagueId', marketController.getPlayersByPriceRange);
router.get('/player-analysis/:leagueId/:playerId', marketController.getPlayerValueAnalysis);
router.post('/compare-players', marketController.comparePlayers);

// Información de cláusulas y cooldowns
router.get('/clause-price/:leagueId/:playerId', transferController.getClausePrice);
router.get('/clause-cooldown/:leagueId/:playerId', transferController.checkClauseCooldown);

// ==================== RUTAS PROTEGIDAS ====================
router.use(authenticate); // Todas las rutas siguientes requieren autenticación

// Recomendaciones personalizadas
router.get('/recommendations/:leagueId', marketController.getRecommendations);

// Alertas de precios
router.post('/alerts', transferLimiter, marketController.createPriceAlert);
router.get('/alerts/:leagueId', marketController.getMyAlerts);
router.delete('/alerts/:alertId', marketController.deletePriceAlert);

// ==================== RUTAS ADMINISTRATIVAS ====================
// Estas rutas deberían tener middleware de admin en un sistema real
router.post('/admin/reset/:leagueId', marketController.resetBankMarket);
router.post('/admin/finalize-auctions/:leagueId', marketController.finalizeBankAuctions);
router.post('/admin/clean-offers/:leagueId', marketController.cleanExpiredOffers);

export default router;