// src/controllers/leagueController.ts - FUNCIÓN ACTUALIZADA

import mongoose from 'mongoose'; // ⭐ AÑADIR ESTA IMPORTACIÓN
import { Request, Response } from 'express';
import League from '@/models/League';
import FantasyTeam from '@/models/FantasyTeam';
import Player from '@/models/Player'; // ⭐ AÑADIR ESTA IMPORTACIÓN
import { asyncHandler } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';

// Función auxiliar para asignar jugadores automáticamente
const autoAssignPlayers = async (targetBudget: number, leagueId: string) => {
  // ⭐ OBTENER JUGADORES YA ASIGNADOS EN LA LIGA
  const existingTeams = await FantasyTeam.find({ league: leagueId });
  const alreadyAssignedPlayers: string[] = [];
  
  // Recopilar todos los jugadores ya asignados en la liga
  existingTeams.forEach(team => {
    if (team.squad.liberos) alreadyAssignedPlayers.push(...team.squad.liberos.map(id => String(id)));
    if (team.squad.middles) alreadyAssignedPlayers.push(...team.squad.middles.map(id => String(id)));
    if (team.squad.opposites) alreadyAssignedPlayers.push(...team.squad.opposites.map(id => String(id)));
    if (team.squad.setters) alreadyAssignedPlayers.push(...team.squad.setters.map(id => String(id)));
    if (team.squad.receivers) alreadyAssignedPlayers.push(...team.squad.receivers.map(id => String(id)));
  });
  const positions = [
    { position: 'LIB', count: 1, field: 'liberos' },
    { position: 'CEN', count: 2, field: 'middles' },
    { position: 'OPP', count: 1, field: 'opposites' },
    { position: 'SET', count: 1, field: 'setters' },
    { position: 'REC', count: 2, field: 'receivers' }
  ];

  const selectedPlayers: any = {
    liberos: [],
    middles: [],
    opposites: [],
    setters: [],
    receivers: [],
    coaches: [],
  };

  let totalSpent = 0;
  const allSelectedIds: string[] = [];

  // Para cada posición, buscar jugadores disponibles
  for (const posConfig of positions) {
    // Obtener jugadores disponibles de la posición que no estén lesionados/suspendidos
    const availablePlayers = await Player.find({
      position: posConfig.position,
      injured: false,
      suspended: false,
      _id: { 
        $nin: [
          ...allSelectedIds.map(id => new mongoose.Types.ObjectId(id)), // Jugadores ya seleccionados en este equipo
          ...alreadyAssignedPlayers.map(id => new mongoose.Types.ObjectId(id)) // ⭐ Jugadores ya asignados en otros equipos de la liga
        ] 
      }
    });

    // ⭐ MEZCLAR JUGADORES ALEATORIAMENTE
    const shuffledPlayers = availablePlayers.sort(() => Math.random() - 0.5);

    if (shuffledPlayers.length < posConfig.count) {
      throw new Error(`No hay suficientes jugadores disponibles en posición ${posConfig.position}`);
    }

    // Calcular presupuesto restante por jugador
    const remainingPositions = positions.slice(positions.indexOf(posConfig));
    const remainingSlots = remainingPositions.reduce((sum, pos) => sum + pos.count, 0);
    const avgBudgetPerPlayer = (targetBudget - totalSpent) / remainingSlots;

    // Seleccionar jugadores para esta posición
    const positionPlayers = [];
    
    for (let i = 0; i < posConfig.count; i++) {
      let selectedPlayer = null;
      
      // Buscar el jugador más caro que podamos permitirnos
      for (const player of shuffledPlayers) {
        // Verificar que no esté ya seleccionado y que podamos permitírnoslo
        if (!allSelectedIds.includes(String(player._id)) && 
            player.basePrice <= avgBudgetPerPlayer * 1.5) { // Permitir algo de flexibilidad
          selectedPlayer = player;
          break;
        }
      }
      
      // Si no encontramos uno caro, tomar el más barato disponible
      if (!selectedPlayer) {
        selectedPlayer = shuffledPlayers.find(p => 
          !allSelectedIds.includes(String(p._id))
        );
      }
      
      if (selectedPlayer) {
        positionPlayers.push(selectedPlayer._id);
        allSelectedIds.push(String(selectedPlayer._id));
        totalSpent += selectedPlayer.basePrice;
      }
    }
    
    // Asignar jugadores a la posición correspondiente
    selectedPlayers[posConfig.field] = positionPlayers;
  }

  return {
    squad: selectedPlayers,
    totalSpent,
    remainingBudget: targetBudget *2 - totalSpent
  };
};

// ⭐ FUNCIÓN joinLeague ACTUALIZADA
export const joinLeague = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { inviteCode } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  if (!inviteCode) {
    res.status(400).json({
      success: false,
      message: 'Código de invitación requerido'
    });
    return;
  }

  const userId = req.user.id;

  // Buscar la liga por código de invitación
  const league = await League.findOne({ inviteCode: inviteCode });

  if (!league) {
    res.status(404).json({
      success: false,
      message: 'Código de invitación inválido o liga no encontrada'
    });
    return;
  }

  // Verificar si ya está en la liga
  if (league.participants.includes(userId)) {
    res.status(400).json({
      success: false,
      message: 'Ya eres parte de esta liga'
    });
    return;
  }

  // Verificar límite de participantes
  if (league.participants.length >= league.maxParticipants) {
    res.status(400).json({
      success: false,
      message: 'La liga está llena'
    });
    return;
  }

  try {
    // ⭐ ASIGNACIÓN AUTOMÁTICA DE JUGADORES
    const targetBudget = league.startBudget / 2; 
    const playerAssignment = await autoAssignPlayers(targetBudget, String(league._id));

    // Añadir usuario a la liga
    league.participants.push(userId);
    await league.save();

    // ⭐ CREAR EQUIPO FANTASY CON JUGADORES ASIGNADOS
    const fantasyTeam = new FantasyTeam({
      user: String(req.user.id),
      league: league._id,
      teamName: `Equipo de ${req.user.username}`,
      currentBudget: playerAssignment.remainingBudget, // ⭐ PRESUPUESTO RESTANTE
      totalValue: playerAssignment.totalSpent, // ⭐ VALOR TOTAL DE JUGADORES
      squad: playerAssignment.squad, // ⭐ JUGADORES ASIGNADOS
      formation: {
        lineup: [],
        bench: [],
        captain: null
      },
      totalPoints: 0,
      weeklyPoints: 0,
      ranking: 1
    });

    await fantasyTeam.save();

    // Poblar los datos de los jugadores para la respuesta
    await fantasyTeam.populate([
      { path: 'squad.liberos', select: 'name position basePrice' },
      { path: 'squad.middles', select: 'name position basePrice' },
      { path: 'squad.opposites', select: 'name position basePrice' },
      { path: 'squad.setters', select: 'name position basePrice' },
      { path: 'squad.receivers', select: 'name position basePrice' }
    ]);

    res.json({
      success: true,
      message: 'Te has unido a la liga exitosamente',
      data: { 
        league, 
        fantasyTeam,
        playerAssignment: {
          totalSpent: playerAssignment.totalSpent,
          remainingBudget: playerAssignment.remainingBudget,
          playersAssigned: {
            liberos: 1,
            middles: 2,
            opposites: 1,
            setters: 1,
            receivers: 2
          }
        }
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al asignar jugadores automáticamente',
      error: error instanceof Error ? error.message : 'Error desconocido'
    });
    return;
  }
});

// ⭐ ACTUALIZAR TAMBIÉN createLeague PARA CONSISTENCIA
export const createLeague = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { name, description, isPrivate } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  // ✅ CREAR LIGA - TODOS LOS CAMPOS REQUERIDOS TIENEN DEFAULTS EN EL MODELO
  const league = new League({
    name,
    description,
    adminUser: req.user.id,
    isPrivate: isPrivate ?? false,
    startDate: new Date(),
    endDate: new Date('2027-01-01T00:00:00.000Z'),
    participants: [req.user.id]
    // status, maxParticipants, startBudget, marketSettings, settings vienen por defecto
  });

  await league.save();

  try {
    // ⭐ ASIGNACIÓN AUTOMÁTICA TAMBIÉN PARA EL CREADOR
    const targetBudget = league.startBudget / 2;
    const playerAssignment = await autoAssignPlayers(targetBudget, String(league._id));

    // Crear equipo fantasy automáticamente para el admin
    const fantasyTeam = new FantasyTeam({
      user: req.user.id,
      league: league._id,
      teamName: `Equipo de ${req.user.username}`,
      currentBudget: playerAssignment.remainingBudget,
      totalValue: playerAssignment.totalSpent,
      squad: playerAssignment.squad,
      formation: {
        lineup: [],
        bench: [],
        captain: null
      },
      totalPoints: 0,
      weeklyPoints: 0,
      ranking: 1
    });

    await fantasyTeam.save();

    // Poblar datos para la respuesta
    await fantasyTeam.populate([
      { path: 'squad.liberos', select: 'name position basePrice' },
      { path: 'squad.middles', select: 'name position basePrice' },
      { path: 'squad.opposites', select: 'name position basePrice' },
      { path: 'squad.setters', select: 'name position basePrice' },
      { path: 'squad.receivers', select: 'name position basePrice' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Liga creada exitosamente',
      data: { 
        league, 
        fantasyTeam,
        playerAssignment: {
          totalSpent: playerAssignment.totalSpent,
          remainingBudget: playerAssignment.remainingBudget,
          playersAssigned: {
            liberos: 1,
            middles: 2,
            opposites: 1,
            setters: 1,
            receivers: 2
          }
        }
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al crear la liga y asignar jugadores',
      error: error instanceof Error ? error.message : 'Error desconocido'
    });
    return;
  }
});

// Las demás funciones permanecen igual...
export const getMyLeagues = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  const leagues = await League.find({ 
    participants: req.user.id 
  }).populate('adminUser', 'username');

  res.json({
    success: true,
    data: { leagues }
  });
});

export const getLeagueStandings = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;

  const standings = await FantasyTeam.find({ league: leagueId })
    .populate('user', 'username')
    .sort({ totalPoints: -1 })
    .select('teamName totalPoints weeklyPoints user');

  const standingsWithRank = standings.map((team, index) => ({
    ...team.toObject(),
    ranking: index + 1
  }));

  res.json({
    success: true,
    data: { standings: standingsWithRank }
  });
});