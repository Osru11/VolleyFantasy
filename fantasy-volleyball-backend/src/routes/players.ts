// src/routes/players.ts
import { Router } from 'express';
import * as playerController from '@/controllers/playerController';
import { validatePlayerId, validateTeamId } from '@/middleware/validation';

const router = Router();

// Rutas públicas (para información básica)
router.get('/', playerController.getPlayers);
router.get('/:playerId', validatePlayerId, playerController.getPlayerDetails);
router.get('/team/:teamId', validateTeamId, playerController.getPlayersByTeam);

// Rutas protegidas
        //router.get('/:playerId/price-history', authenticate, playerController.getPlayerPriceHistory);
        //router.get('/:playerId/performance', authenticate, playerController.getPlayerPerformance);

export default router;