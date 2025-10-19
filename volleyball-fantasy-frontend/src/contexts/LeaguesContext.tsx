// src/contexts/LeaguesContext.tsx
import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import { League } from '../types';
import { config } from '../env';
import { 
  LeaguesService, 
  CreateLeagueRequest, 
  JoinLeagueRequest, 
  LeagueStanding,
  LeaguesListResponse,
  LeagueResponse 
} from '../services/leaguesService';

interface LeaguesContextType {
  // Estado
  myLeagues: League[];
  publicLeagues: League[];
  currentLeague: League | null;
  standings: LeagueStanding[];
  leagueStandings: Map<string, LeagueStanding[]>;
  loading: boolean;
  error: string | null;
  
  // Acciones
  createLeague: (leagueData: CreateLeagueRequest) => Promise<League>;
  joinLeague: (joinData: JoinLeagueRequest) => Promise<League>;
  loadMyLeagues: () => Promise<void>;
  selectLeague: (leagueId: string) => void; // ✅ Changed to synchronous
  loadStandings: (leagueId: string) => Promise<void>;
  leaveLeague: (leagueId: string) => Promise<void>;
  refreshLeague: (leagueId: string) => Promise<void>;
  getUserPositionInLeague: (leagueId: string, userId: string) => number | null;
  getUserPointsInLeague: (leagueId: string, userId: string) => number | null;
  clearUserData: () => void;
  reloadAfterLogin: () => Promise<void>;
  clearError: () => void;
}

const LeaguesContext = createContext<LeaguesContextType | undefined>(undefined);

interface LeaguesProviderProps {
  children: ReactNode;
}

export const LeaguesProvider: React.FC<LeaguesProviderProps> = ({ children }) => {
  const [myLeagues, setMyLeagues] = useState<League[]>([]);
  const [publicLeagues, setPublicLeagues] = useState<League[]>([]);
  const [currentLeague, setCurrentLeague] = useState<League | null>(null);
  const [standings, setStandings] = useState<LeagueStanding[]>([]);
  const [leagueStandings, setLeagueStandings] = useState<Map<string, LeagueStanding[]>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const isCurrentlyLoading = useRef(false);

  // ✅ Función simple para verificar autenticación
  const isAuthenticated = (): boolean => {
    const token = localStorage.getItem(config.STORAGE_KEYS.TOKEN);
    const user = localStorage.getItem(config.STORAGE_KEYS.USER);
    return !!(token && user);
  };

  // Cargar ligas al montar el componente si hay token
  useEffect(() => {
    console.log('LeaguesContext mounted, checking auth...');
    if (isAuthenticated()) {
      console.log('User is authenticated, loading leagues immediately...');
      loadMyLeagues();
    } else {
      console.log('User not authenticated on mount');
    }
  }, []);

  // ✅ Escuchar cambios en localStorage
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === config.STORAGE_KEYS.TOKEN || e.key === config.STORAGE_KEYS.USER) {
        console.log('Storage change detected:', e.key, e.newValue ? 'set' : 'removed');
        
        if (isAuthenticated() && !isCurrentlyLoading.current) {
          console.log('Token detected, loading leagues...');
          loadMyLeagues();
        } else if (!isAuthenticated()) {
          console.log('Token removed, clearing leagues...');
          clearUserData();
        }
      }
    };

    // Escuchar eventos de localStorage
    window.addEventListener('storage', handleStorageChange);
    
    // También escuchar eventos custom de auth
    const handleAuthChange = () => {
      console.log('Custom auth change event detected');
      if (isAuthenticated() && !isCurrentlyLoading.current) {
        console.log('Loading leagues after auth change...');
        loadMyLeagues();
      } else if (!isAuthenticated()) {
        console.log('Clearing data after auth change...');
        clearUserData();
      }
    };

    window.addEventListener('authChange', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('authChange', handleAuthChange);
    };
  }, []);

  const handleError = (err: any, defaultMessage: string) => {
    console.error('League context error:', err);
    setError(err.message || defaultMessage);
    setLoading(false);
    isCurrentlyLoading.current = false;
  };

  const clearError = () => {
    setError(null);
  };

  const createLeague = async (leagueData: CreateLeagueRequest): Promise<League> => {
    setLoading(true);
    setError(null);
    
    try {
      const response: LeagueResponse = await LeaguesService.createLeague(leagueData);
      const newLeague = response.league;
      
      console.log('League created:', newLeague);
      setMyLeagues(prev => [newLeague, ...prev]);
      
      return newLeague;
    } catch (err: any) {
      handleError(err, 'Error al crear la liga');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const joinLeague = async (joinData: JoinLeagueRequest): Promise<League> => {
    setLoading(true);
    setError(null);
    
    try {
      const response: LeagueResponse = await LeaguesService.joinLeague(joinData);
      const joinedLeague = response.league;
      
      console.log('Joined league:', joinedLeague);
      
      setMyLeagues(prev => {
        const exists = prev.find(league => league.id === joinedLeague.id);
        if (exists) return prev;
        return [joinedLeague, ...prev];
      });
      
      return joinedLeague;
    } catch (err: any) {
      handleError(err, 'Error al unirse a la liga');
      throw err;
    } finally {
      setLoading(false);
    }
  };
  
  const loadMyLeagues = async (): Promise<void> => {
    if (!isAuthenticated()) {
      console.log('No token found, skipping leagues load');
      setMyLeagues([]);
      return;
    }

    if (isCurrentlyLoading.current) {
      console.log('Already loading leagues, skipping...');
      return;
    }

    console.log('Starting to load user leagues...');
    setLoading(true);
    isCurrentlyLoading.current = true;
    setError(null);
    
    try {
      const response: LeaguesListResponse = await LeaguesService.getMyLeagues();
      console.log('My leagues loaded successfully:', response.leagues.length, 'leagues found');
      console.log("ligas", response.leagues);
      
      // ✅ CORRECCIÓN: Mapear correctamente _id a id
      const transformedLeagues = response.leagues.map(league => ({
        ...league,
        id: league._id || league.id, // Usar _id si existe, sino id
        startDate: new Date(league.startDate),
        endDate: new Date(league.endDate),
        joinCode: league.inviteCode,
        // Asegurar que currentParticipants esté disponible
        currentParticipants: league.participants?.length || 0,
      }));
      
      // ✅ DEBUG: Verificar que todos los IDs son válidos
      console.log('=== LEAGUES MAPPING DEBUG ===');
      transformedLeagues.forEach((league, index) => {
        console.log(`Liga ${index}:`, {
          id: league.id,
          _id: league._id,
          name: league.name,
          idType: typeof league.id,
          idValid: league.id && league.id !== 'undefined' && league.id.length === 24
        });
      });
      
      setMyLeagues(transformedLeagues);
    } catch (err: any) {
      console.error('Error loading leagues:', err);
      if (err.message.includes('Demasiadas peticiones')) {
        setError('Se han realizado demasiadas peticiones. Por favor, espera un momento antes de intentar de nuevo.');
      } else {
        handleError(err, 'Error al cargar las ligas');
      }
    } finally {
      setLoading(false);
      isCurrentlyLoading.current = false;
    }
  };

  // ✅ FIXED: selectLeague now works with local data instead of API call
  const selectLeague = (leagueId: string): void => {
    console.log('Selecting league:', leagueId);
    setError(null);
    
    // Find the league in our local data
    const league = myLeagues.find(l => l.id === leagueId);
    
    if (league) {
      console.log('League found locally:', league);
      setCurrentLeague(league);
    } else {
      console.error('League not found in local data:', leagueId);
      setError('Liga no encontrada');
    }
  };

  const loadStandings = async (leagueId: string): Promise<void> => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('Loading standings for league:', leagueId);
      const response = await LeaguesService.getLeagueStandings(leagueId);
      console.log('Standings loaded:', response.standings);
      setStandings(response.standings);
      
      setLeagueStandings(prev => {
        const newMap = new Map(prev);
        newMap.set(leagueId, response.standings);
        return newMap;
      });
    } catch (err: any) {
      handleError(err, 'Error al cargar la clasificación');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const leaveLeague = async (leagueId: string): Promise<void> => {
    setLoading(true);
    setError(null);
    
    try {
      await LeaguesService.leaveLeague(leagueId);
      
      console.log('Left league:', leagueId);
      
      setMyLeagues(prev => prev.filter(league => league.id !== leagueId));
      
      if (currentLeague?.id === leagueId) {
        setCurrentLeague(null);
        setStandings([]);
      }
      
      setLeagueStandings(prev => {
        const newMap = new Map(prev);
        newMap.delete(leagueId);
        return newMap;
      });
    } catch (err: any) {
      handleError(err, 'Error al salir de la liga');
    } finally {
      setLoading(false);
    }
  };

  // ✅ FIXED: refreshLeague now updates local data instead of making API call
  const refreshLeague = async (leagueId: string): Promise<void> => {
    console.log('Refreshing league data by reloading all leagues...');
    
    // Instead of calling a non-existent API endpoint, reload all leagues
    await loadMyLeagues();
    
    // Update current league if it was selected
    if (currentLeague?.id === leagueId) {
      const updatedLeague = myLeagues.find(league => league.id === leagueId);
      if (updatedLeague) {
        setCurrentLeague(updatedLeague);
      }
    }
  };

  const getUserPositionInLeague = (leagueId: string, userId: string): number | null => {
    const leagueStandingsData = leagueStandings.get(leagueId);
    if (!leagueStandingsData) return null;
    
    const userStanding = leagueStandingsData.find(standing => standing.user._id === userId);
    return userStanding?.position || userStanding?.ranking || null;
  };

  const getUserPointsInLeague = (leagueId: string, userId: string): number | null => {
    const leagueStandingsData = leagueStandings.get(leagueId);
    if (!leagueStandingsData) return null;
    
    const userStanding = leagueStandingsData.find(standing => standing.user._id === userId);
    return userStanding?.totalPoints || null;
  };

  const clearUserData = () => {
    setMyLeagues([]);
    setPublicLeagues([]);
    setCurrentLeague(null);
    setStandings([]);
    setLeagueStandings(new Map());
    setError(null);
    setLoading(false);
    isCurrentlyLoading.current = false;
  };

  const reloadAfterLogin = async () => {
    if (isAuthenticated() && !isCurrentlyLoading.current) {
      console.log('Reloading leagues after login...');
      await loadMyLeagues();
    }
  };

  const value: LeaguesContextType = {
    myLeagues,
    publicLeagues,
    currentLeague,
    standings,
    leagueStandings,
    loading,
    error,
    createLeague,
    joinLeague,
    loadMyLeagues,
    selectLeague,
    loadStandings,
    leaveLeague,
    refreshLeague,
    getUserPositionInLeague,
    getUserPointsInLeague,
    clearUserData,
    reloadAfterLogin,
    clearError
  };

  return (
    <LeaguesContext.Provider value={value}>
      {children}
    </LeaguesContext.Provider>
  );
};

export const useLeagues = () => {
  const context = useContext(LeaguesContext);
  if (context === undefined) {
    throw new Error('useLeagues must be used within a LeaguesProvider');
  }
  return context;
};