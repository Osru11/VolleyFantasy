// src/routes/index.ts
import { Router } from 'express';
import authRoutes from './auth';
import leagueRoutes from './leagues';
import playerRoutes from './players';
import fantasyTeamRoutes from './fantasyTeams';
import transferRoutes from './transfers';
import matchRoutes from './matches';
import marketRoutes from './market';
import playerPerformancesRoutes from './playerPerformances';

const router = Router();

// Configurar todas las rutas
router.use('/auth', authRoutes);
router.use('/leagues', leagueRoutes);
router.use('/players', playerRoutes);
router.use('/fantasy-teams', fantasyTeamRoutes);
router.use('/transfers', transferRoutes);
router.use('/matches', matchRoutes);
router.use('/market', marketRoutes);
router.use('/player-performances', playerPerformancesRoutes);

// Ruta de salud del sistema
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Fantasy Volleyball API está funcionando',
    timestamp: new Date(),
    version: '1.0.0'
  });
});

// Ruta para estadísticas del sistema
router.get('/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date()
    }
  });
});

export default router;