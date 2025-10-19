// src/routes/playerPerformances.ts
import { Router } from 'express';
import * as playerPerformanceController from '@/controllers/playerPerformanceController';
import { authenticate } from '@/middleware/auth';

const router = Router();

// ===== RUTAS PÚBLICAS (sin autenticación) =====

/**
 * Buscar performances de jugadores por nombre/apellido
 * GET /api/player-performances/search?name=Juan&matchday=1
 * Query params:
 *   - name: string (requerido) - Nombre o apellido del jugador
 *   - matchday: number (opcional) - Filtrar por jornada específica
 *   - limit: number (opcional, default: 50) - Límite de resultados
 */
router.get('/search', playerPerformanceController.searchPlayerPerformances);

/**
 * Obtener historial de performances de un jugador específico
 * GET /api/player-performances/player/:playerId
 * Query params:
 *   - matchday: number (opcional) - Filtrar por jornada específica
 *   - limit: number (opcional, default: 20) - Límite de resultados
 */
router.get('/player/:playerId', playerPerformanceController.getPlayerPerformanceHistory);


// ===== RUTAS AUTENTICADAS =====

/**
 * Obtener performances del fantasy team del usuario autenticado
 * GET /api/player-performances/my-team/:leagueId
 * Query params:
 *   - matchday: number (opcional) - Filtrar por jornada específica
 */
router.get(
  '/my-team/:leagueId',
  authenticate,
  playerPerformanceController.getMyTeamPerformances
);

export default router;