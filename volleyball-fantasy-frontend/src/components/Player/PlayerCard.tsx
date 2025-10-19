import React, { useState } from 'react';
import { CheckCircle, XCircle, AlertCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Player, Position } from '../../types';

// Datos de equipos simulados basados en tu JSON
type TeamData = {
  name: string;
  logo: string;
};

const TEAMS_DATA_TYPED: Record<string, TeamData> = {
  "68ab4b0afd17d56a8981aa51": { name: "Arona Playa de los Cristianos", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1215.jpg" },
  "68ab4b0afd17d56a8981aa52": { name: "Barça Voleibol", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1171.jpg" },
  "68ab4b0afd17d56a8981aa53": { name: "CD Judesa Vóley", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1233.jpg" },
  "68ab4b0afd17d56a8981aa54": { name: "CID Jovellanos - Gijón Vóley", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1212.jpg" },
  "68ab4b0afd17d56a8981aa55": { name: "Club Vigo Voleibol", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1208.jpg" },
  "68ab4b0afd17d56a8981aa56": { name: "CN Sabadell", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1227.jpg" },
  "68ab4b0afd17d56a8981aa57": { name: "Cratevo Vòlei Arenys", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1249.jpg" },
  "68ab4b0afd17d56a8981aa58": { name: "CV Almendralejo Extremadura", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1210.jpg" },
  "68ab4b0afd17d56a8981aa59": { name: "CV Almoradí", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1193.jpg" },
  "68ab4b0afd17d56a8981aa5a": { name: "CV Collado Villalba", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1217.jpg" },
  "68ab4b0afd17d56a8981aa5b": { name: "CV Mediterráneo Castellón", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1169.jpg" },
  "68ab4b0afd17d56a8981aa5c": { name: "CV Roquetes", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1228.jpg" },
  "68ab4b0afd17d56a8981aa5d": { name: "CV Utrera", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1223.jpg" },
  "68ab4b0afd17d56a8981aa5e": { name: "CVS Tren de Sóller", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1226.jpg" },
  "68ab4b0afd17d56a8981aa5f": { name: "CyL Palencia 2026", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1209.jpg" },
  "68ab4b0afd17d56a8981aa60": { name: "Familycash Xátiva VB", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1191.jpg" },
  "68ab4b0afd17d56a8981aa61": { name: "Galdakao Boleibol Taldea", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1247.jpg" },
  "68ab4b0afd17d56a8981aa62": { name: "Grupo Egido Pinto", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1222.jpg" },
  "68ab4b0afd17d56a8981aa63": { name: "Indescar Zaragoza", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1229.jpg" },
  "68ab4b0afd17d56a8981aa64": { name: "Intasa San Sadurniño", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1213.jpg" },
  "68ab4b0afd17d56a8981aa65": { name: "Marbella Costa del Vóley", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1219.jpg" },
  "68ab4b0afd17d56a8981aa66": { name: "Michelin Mintonette Almería", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1221.jpg" },
  "68ab4b0afd17d56a8981aa67": { name: "Rotogal Boiro Voleibol", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1214.jpg" },
  "68ab4b0afd17d56a8981aa68": { name: "Servigroup Benidorm", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1183.jpg" },
  "68ab4b0afd17d56a8981aa69": { name: "Sporting CV Soria", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1234.jpg" },
  "68ab4b0afd17d56a8981aa6a": { name: "SUAC Canarias", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1235.jpg" },
  "68ab4b0afd17d56a8981aa6b": { name: "UBE L'Illa Grau", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1231.jpg" },
  "68ab4b0afd17d56a8981aa6c": { name: "UC3M Voleibol Leganés", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1220.jpg" },
  "68ab4b0afd17d56a8981aa6d": { name: "UD Ibiza Voley", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1230.jpg" },
  "68ab4b0afd17d56a8981aa6e": { name: "Universidad de Granada", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1248.jpg" },
  "68ab4b0afd17d56a8981aa6f": { name: "UPV Conqueridor", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1246.jpg" },
  "68ab4b0afd17d56a8981aa70": { name: "Vikings Volei Prat", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1250.jpg" },
  "68ab4b0afd17d56a8981aa71": { name: "Volei Villena Petrer", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1181.jpg" },
  "68ab4b0afd17d56a8981aa72": { name: "Voley Dumbria", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1216.jpg" },
  "68ab4b0afd17d56a8981aa73": { name: "CDV Textil Santanderina", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1167.jpg" },
  "68ab4b0afd17d56a8981aa74": { name: "VP Madrid", logo: "https://images.dataproject.com/rfevb/TeamLogo/100/500/TeamLogo_1224.jpg" }
};

interface PlayerCardProps {
  player: Player;
  variant?: 'field' | 'basic' | 'detailed';
  onClick?: (player: Player) => void;
  onAction?: (player: Player, action: 'remove' | 'substitute' | 'stats') => void;
  showStats?: boolean;
  className?: string;
  stats?: {
    acePoints?: number;
    serveErrorPenalty?: number;
    receptionPoints?: number;
    attackPoints?: number;
    attackErrorPenalty?: number;
    blockedAttackPenalty?: number;
    blockPoints?: number;
    bonusPoints?: number;
    fantasyPoints?: number;
  };
  isSelected?: boolean;
  disabled?: boolean;
  isAvailable?: boolean;
  injured?: boolean;
  suspended?: boolean;
}

const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  variant = 'basic',
  onClick,
  onAction,
  showStats = false,
  className = '',
  stats,
  isSelected = false,
  disabled = false
}) => {
  const [imageError, setImageError] = useState(false);
  const [showStatsDetail, setShowStatsDetail] = useState(false);

  const getPositionColor = (position: Position): string => {
    const colors = {
      'C': 'bg-blue-500',
      'CO': 'bg-green-500', 
      'OP': 'bg-red-500',
      'R': 'bg-yellow-500',
      'L': 'bg-purple-500',
      'ENT': 'bg-gray-500'
    };
    return colors[position];
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'alineable':
        return <CheckCircle className="w-3 h-3 text-green-400" />;
      case 'lesionado':
        return <XCircle className="w-3 h-3 text-red-400" />;
      case 'sancionado':
        return <AlertCircle className="w-3 h-3 text-yellow-400" />;
      default:
        return null;
    }
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('es-ES').format(price);
  };

  const getTeamLogo = (team: string | { logo?: string; name?: string }): string => {
    // Si team es un objeto con logo, usarlo directamente
    if (typeof team === 'object' && team?.logo) {
      return team.logo;
    }
    // Si team es un ID, buscar en TEAMS_DATA_TYPED
    if (typeof team === 'string') {
      return TEAMS_DATA_TYPED[team]?.logo || '';
    }
    return '';
  };

  const getTeamName = (team: string | { logo?: string; name?: string }): string => {
    // Si team es un objeto con name, usarlo directamente
    if (typeof team === 'object' && team?.name) {
      return team.name;
    }
    // Si team es un ID, buscar en TEAMS_DATA_TYPED
    if (typeof team === 'string') {
      return TEAMS_DATA_TYPED[team]?.name || team;
    }
    return '';
  };

  const getPlayerInitials = (name: string): string => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2);
  };

  const handleCardClick = () => {
    if (disabled) return;
    
    if (variant === 'basic' && showStats) {
      setShowStatsDetail(!showStatsDetail);
    }
    
    if (onClick) {
      onClick(player);
    }
  };

  const handleActionClick = (action: 'remove' | 'substitute' | 'stats', e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAction) {
      onAction(player, action);
    }
  };

  // Variante para el campo (compacta)
  if (variant === 'field') {
    return (
      <div 
        className={`relative w-16 h-20 ${className} ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
        onClick={handleCardClick}
      >
        <div className="w-full h-full bg-gray-800 rounded-lg border-2 border-gray-600 hover:border-red-500 transition-all duration-200 p-1 relative overflow-hidden">
          {/* Fondo del escudo del equipo */}
          <div className="absolute inset-0 flex items-center justify-center opacity-10">
            <img 
              src={getTeamLogo(player.team)} 
              alt=""
              className="w-8 h-8 object-contain"
              onError={() => {}}
            />
          </div>
          
          {/* Foto del jugador */}
          <div className="relative w-full h-12 bg-gray-600 rounded-md flex items-center justify-center overflow-hidden">
            {player.photo_url && !imageError ? (
              <img 
                src={player.photo_url}
                alt={player.name}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <span className="text-white text-xs font-bold">
                {getPlayerInitials(player.name)}
              </span>
            )}
          </div>
          
          {/* Posición */}
          <div className={`absolute -top-1 -left-1 w-5 h-5 rounded-full ${getPositionColor(player.position)} flex items-center justify-center border border-gray-800`}>
            <span className="text-white text-xs font-bold">{player.position}</span>
          </div>
          
          {/* Estado */}
          <div className="absolute -top-1 -right-1">
            {getStatusIcon(
              player.isAvailable ? "available" : 
              player.injured ? "injured" : 
              player.suspended ? "suspended" : 
              player.status
            )}
          </div>
          
          {/* Puntos */}
          {stats?.fantasyPoints !== undefined && (
            <div className="absolute -bottom-1 -right-1 bg-green-500 text-white text-xs font-bold px-1 rounded">
              {stats.fantasyPoints}
            </div>
          )}
        </div>
        
        {/* Nombre */}
        <div className="mt-1 text-center">
          <span className="text-white text-xs font-medium block truncate">
            {player.name.split(' ')[0]}
          </span>
        </div>
      </div>
    );
  }

  // Variante básica (para plantilla y mercado)
  if (variant === 'basic') {
    return (
      <div className={`bg-gray-800 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-all duration-200 ${isSelected ? 'ring-2 ring-red-500' : ''} ${disabled ? 'opacity-50' : 'cursor-pointer hover:bg-gray-750'} ${className}`}>
        <div className="flex items-center justify-between" onClick={handleCardClick}>
          <div className="flex items-center space-x-3">
            {/* Foto del jugador con escudo de fondo */}
            <div className="relative w-16 h-16">
              <div className="w-full h-full bg-gray-600 rounded-lg overflow-hidden">
                {player.photo_url && !imageError ? (
                  <img 
                    src={player.photo_url}
                    alt={player.name}
                    className="w-full h-full object-cover"
                    style={{ 
                      objectFit: 'cover',
                      objectPosition: 'center -40%',
                      transform: 'scale(1.7)'
                    }}
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {getPlayerInitials(player.name)}
                    </span>
                  </div>
                )}
              </div>
              
              {/* Escudo del equipo */}
              <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-full p-0.5 shadow-lg border-2 border-gray-800">
                <img 
                  src={getTeamLogo(player.team)}
                  alt=""
                  className="w-full h-full object-contain"
                  onError={() => {}}
                />
              </div>
            </div>
            
            {/* Info del jugador */}
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className={`px-2 py-1 text-xs font-bold rounded text-white ${getPositionColor(player.position)}`}>
                  {player.position}
                </span>
                <span className="text-white font-bold">{player.name}</span>
                {getStatusIcon(
                  player.isAvailable ? "available" : 
                  player.injured ? "injured" : 
                  player.suspended ? "suspended" : 
                  player.status
                )}
              </div>
              
              <div className="flex items-center space-x-1 text-sm text-gray-400">
                {getStatusIcon(
                  player.isAvailable ? "available" : 
                  player.injured ? "injured" : 
                  player.suspended ? "suspended" : 
                  player.status
                ) && (
                  <span className="text-green-400">Alineable</span>
                )}
                <span className="text-yellow-400">€{formatPrice(player.marketValue)}</span>
              </div>
              
              {/* Puntos de las últimas jornadas */}
              {showStats && (
                <div className="flex space-x-1 mt-2">
                  {[8, 8, 5, 8].map((points, index) => (
                    <div 
                      key={index}
                      className={`px-2 py-1 text-xs font-bold rounded ${
                        points >= 8 ? 'bg-green-600' : points >= 5 ? 'bg-yellow-600' : 'bg-red-600'
                      } text-white`}
                    >
                      {points}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {/* Puntos y media */}
          <div className="text-right">
            <div className="text-2xl font-bold text-white mb-1">
              {stats?.fantasyPoints}
            </div>
            <div className="text-sm text-gray-400">
              PFSY
            </div>
            <div className="text-sm text-gray-400">
               MEDIA {player?.average?.toFixed(2) ?? ""}
            </div>
          </div>
        </div>
        
        {/* Botón de acción */}
        {onAction && (
          <div className="mt-3 flex justify-end">
            <button 
              onClick={(e) => handleActionClick('remove', e)}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
            >
              Quitar
            </button>
          </div>
        )}
        
        {/* Estadísticas detalladas */}
        {showStatsDetail && stats && (
          <div className="mt-4 pt-4 border-t border-gray-700">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Aces:</span>
                <span className="text-white font-medium">{stats.acePoints || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Errores saque:</span>
                <span className="text-red-400 font-medium">{stats.serveErrorPenalty || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Recepción:</span>
                <span className="text-white font-medium">{stats.receptionPoints || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Ataque:</span>
                <span className="text-white font-medium">{stats.attackPoints || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Bloqueos:</span>
                <span className="text-white font-medium">{stats.blockPoints || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Bonus:</span>
                <span className="text-green-400 font-medium">{stats.bonusPoints || 0}</span>
              </div>
            </div>
            
            <div className="mt-3 pt-3 border-t border-gray-600 bg-red-600 text-white p-2 rounded">
              <div className="flex justify-between font-bold">
                <span>TOTAL JORNADA</span>
                <span>{stats.fantasyPoints || 0}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Variante detallada (para modales y vistas completas)
  if (variant === 'detailed') {
    return (
      <div className={`bg-gray-800 rounded-lg p-6 border border-gray-700 ${className}`}>
        <div className="flex items-start space-x-4">
          {/* Foto grande del jugador */}
          <div className="relative">
            <div className="w-20 h-20 bg-gray-600 rounded-lg overflow-hidden">
              {player.photo_url && !imageError ? (
                <img 
                  src={player.photo_url}
                  alt={player.name}
                  className="w-full h-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-white font-bold text-lg">
                    {getPlayerInitials(player.name)}
                  </span>
                </div>
              )}
            </div>
            
            {/* Escudo del equipo */}
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-white rounded-full p-1">
              <img 
                src={getTeamLogo(player.team)}
                alt=""
                className="w-full h-full object-contain"
                onError={() => {}}
              />
            </div>
          </div>
          
          {/* Info completa */}
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <span className={`px-3 py-1 text-sm font-bold rounded text-white ${getPositionColor(player.position)}`}>
                {player.position}
              </span>
              <h3 className="text-xl font-bold text-white">{player.name}</h3>
              {getStatusIcon(
              player.isAvailable ? "available" : 
              player.injured ? "injured" : 
              player.suspended ? "suspended" : 
              player.status
            )}
            </div>
            
            <div className="text-gray-400 mb-4">{getTeamName(player.team)}</div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Valor mercado:</span>
                <span className="text-white font-bold ml-2">€{formatPrice(player.marketValue)}</span>
              </div>
              <div>
                <span className="text-gray-400">Puntos totales:</span>
                <span className="text-white font-bold ml-2">{player.points}</span>
              </div>
              <div>
                <span className="text-gray-400">Media:</span>
                <span className="text-white font-bold ml-2"> {player?.average?.toFixed(2) ?? ""}</span> 
              </div>
            </div>
          </div>
          
          {/* Puntos grandes */}
          <div className="text-center">
            <div className="text-4xl font-bold text-white mb-1">
              {stats?.fantasyPoints || player.points}
            </div>
            <div className="text-sm text-gray-400">PFSY</div>
          </div>
        </div>
        
        {/* Estadísticas completas */}
        {stats && (
          <div className="mt-6 pt-6 border-t border-gray-700">
            <h4 className="text-lg font-bold text-white mb-4">Estadísticas detalladas</h4>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="bg-gray-700 p-3 rounded">
                <div className="text-2xl font-bold text-white">{stats.acePoints || 0}</div>
                <div className="text-gray-400">Aces</div>
              </div>
              <div className="bg-gray-700 p-3 rounded">
                <div className="text-2xl font-bold text-white">{stats.attackPoints || 0}</div>
                <div className="text-gray-400">Puntos ataque</div>
              </div>
              <div className="bg-gray-700 p-3 rounded">
                <div className="text-2xl font-bold text-white">{stats.blockPoints || 0}</div>
                <div className="text-gray-400">Bloqueos</div>
              </div>
              <div className="bg-gray-700 p-3 rounded">
                <div className="text-2xl font-bold text-red-400">{Math.abs(stats.serveErrorPenalty || 0)}</div>
                <div className="text-gray-400">Errores saque</div>
              </div>
              <div className="bg-gray-700 p-3 rounded">
                <div className="text-2xl font-bold text-red-400">{Math.abs(stats.attackErrorPenalty || 0)}</div>
                <div className="text-gray-400">Errores ataque</div>
              </div>
              <div className="bg-gray-700 p-3 rounded">
                <div className="text-2xl font-bold text-green-400">{stats.bonusPoints || 0}</div>
                <div className="text-gray-400">Puntos bonus</div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};

export default PlayerCard;