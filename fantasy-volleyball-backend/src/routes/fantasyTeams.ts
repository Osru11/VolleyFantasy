// src/routes/fantasyTeams.ts
import { Router } from 'express';
import * as fantasyTeamController from '@/controllers/fantasyTeamController';
import { authenticate } from '@/middleware/auth';

const router = Router();

// Ruta pública que no requiere autenticación (por userId y leagueId)
router.get('/user/:userId/league/:leagueId', fantasyTeamController.getTeamByUserAndLeague);

// El resto de rutas requieren autenticación
router.use(authenticate);

router.get('/league/:leagueId', fantasyTeamController.getMyTeam);
router.put('/league/:leagueId/formation', fantasyTeamController.updateFormation);
router.get('/league/:leagueId/value', fantasyTeamController.getTeamValue);
//router.put('/league/:leagueId/name', fantasyTeamController.updateTeamName);

export default router;