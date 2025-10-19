// src/routes/leagues.ts
import { Router } from 'express';
import * as leagueController from '@/controllers/leagueController';
import { authenticate } from '@/middleware/auth';
import { validateLeagueCreation } from '@/middleware/validation';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

router.post('/', validateLeagueCreation, leagueController.createLeague);
router.post('/join', leagueController.joinLeague);
router.get('/my-leagues', leagueController.getMyLeagues);
router.get('/:leagueId/standings', leagueController.getLeagueStandings);
        //router.put('/:leagueId/settings', leagueController.updateLeagueSettings);
        //router.delete('/:leagueId/leave', leagueController.leaveLeague);

export default router;