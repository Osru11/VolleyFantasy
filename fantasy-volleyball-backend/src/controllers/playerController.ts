// src/controllers/playerController.ts - FIXED
import { Request, Response } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
// Import both models to ensure they're registered
import Player from '@/models/Player';
import Team from '@/models/Team';

// Ensure Team model is registered (prevents tree-shaking)
Team;

export const getPlayers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const {
    page = 1,
    limit = 20,
    position,
    team,
    search,
    sortBy = 'marketValue',
    sortOrder = 'desc'
  } = req.query;

  const filter: any = {};

  // Filtros
  if (position) filter.position = position;
  if (team) filter.team = team;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { nationality: { $regex: search, $options: 'i' } }
    ];
  }

  const sortOptions: any = {};
  sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

  try {
    const players = await Player.find(filter)
      .populate('team')
      .sort(sortOptions)
      .limit(Number(limit) * 1)
      .skip((Number(page) - 1) * Number(limit));

    const total = await Player.countDocuments(filter);

    res.json({
      success: true,
      data: {
        players,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(total / Number(limit)),
          totalPlayers: total,
          hasMore: Number(page) * Number(limit) < total
        }
      }
    });
  } catch (error) {
    console.error('Error in getPlayers:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching players',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

export const getPlayerDetails = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { playerId } = req.params;

  try {
    const player = await Player.findById(playerId)
      .populate('team');

    if (!player) {
      res.status(404).json({
        success: false,
        message: 'Jugador no encontrado'
      });
      return; 
    }

    res.json({
      success: true,
      data: { player }
    });
  } catch (error) {
    console.error('Error in getPlayerDetails:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching player details',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});

export const getPlayersByTeam = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { teamId } = req.params;

  try {
    const players = await Player.find({ team: teamId })
      .select('name position marketValue seasonStats injured suspended')
      .sort({ position: 1, marketValue: -1 });

    res.json({
      success: true,
      data: { players }
    });
  } catch (error) {
    console.error('Error in getPlayersByTeam:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching team players',
      error: process.env.NODE_ENV === 'development' ? error : {}
    });
  }
});