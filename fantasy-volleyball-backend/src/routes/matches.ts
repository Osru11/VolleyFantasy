// src/routes/matches.ts
import { Router } from 'express';
import * as matchController from '@/controllers/matchController';
import { authenticate } from '@/middleware/auth';

const router = Router();

// Rutas públicas
        //router.get('/', matchController.getMatches);
        //router.get('/matchday/:matchday', matchController.getMatchdayFixtures);
        //router.get('/:matchId', matchController.getMatchDetails);

// Rutas protegidas
        //router.get('/:matchId/live', authenticate, matchController.getLiveMatch);

export default router;

