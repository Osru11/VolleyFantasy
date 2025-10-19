import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { 
  Trophy, 
  BarChart3, 
  Users, 
  Calendar,
  ShoppingCart,
  User,
  Bell,
  Menu,
  X,
  Home,
  Newspaper,
  Crown
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { FantasyTeam } from '../../pages/TeamSetup/TeamSetup';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const [fantasyTeam] = useState<FantasyTeam | null>(null);

  const navigation = [
    { name: 'Mis ligas', path: '/', icon: Trophy },
    { name: 'Clasificación', path: '/rankings', icon: BarChart3 },
    { name: 'Equipo', path: '/team-setup', icon: Users },
    { name: 'Mercado', path: '/market', icon: ShoppingCart },
    { name: 'Actividad', path: '/news', icon: Newspaper },
  ];

  const secondaryNavigation = [
    { name: 'Tienda', path: '/store', icon: Crown },
    { name: 'Calendario', path: '/calendar', icon: Calendar },
    { name: 'Perfil', path: '/profile', icon: User },
  ];

  const isActive = (path: string) => {
    return location.pathname === path;
  };
  return (
    <div className="min-h-screen bg-dark-300">
      {/* Header móvil */}
      <div className="lg:hidden">
        <div className="flex items-center justify-between h-16 px-4 bg-dark-200 border-b border-gray-700">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="text-gray-300 hover:text-white"
          >
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-bold text-white">
              VOLLEY<span className="text-primary-500">BALL</span>
            </h1>
          </div>

          <div className="flex items-center space-x-2">
            <button className="relative text-gray-300 hover:text-white">
              <Bell className="h-6 w-6" />
              {unreadCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-primary-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Overlay móvil */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        >
          <div className="fixed inset-0 bg-black bg-opacity-50" />
        </div>
      )}

      {/* Layout principal para desktop */}
      <div className="lg:flex lg:h-screen">
        {/* Sidebar para desktop */}
        <div className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-dark-200 transform transition-transform duration-300 ease-in-out 
          lg:relative lg:translate-x-0 lg:flex lg:flex-col
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <div className="flex items-center justify-between h-16 px-6 border-b border-gray-700 lg:justify-center">
            <h1 className="text-xl font-bold text-white">
              VOLLEY<span className="text-primary-500">BALL</span>
            </h1>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="text-gray-400 hover:text-white lg:hidden"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="flex-1 flex flex-col overflow-y-auto">
            <nav className="flex-1 px-2 py-4 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`
                      group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors
                      ${isActive(item.path)
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      }
                    `}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            {/* Navegación secundaria */}
            <div className="border-t border-gray-700 pt-4">
              <nav className="px-2 space-y-1">
                {secondaryNavigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={() => setIsSidebarOpen(false)}
                      className={`
                        group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors
                        ${isActive(item.path)
                          ? 'bg-primary-600 text-white'
                          : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        }
                      `}
                    >
                      <Icon className="mr-3 h-5 w-5" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Usuario */}
            <div className="border-t border-gray-700 p-4">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-gray-300" />
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-white">
                    {user?.username || 'Usuario'}
                  </p>
                  <p className="text-xs text-gray-400">
                    {fantasyTeam?.currentBudget} €
                  </p>
                </div>
              </div>
              <button
                onClick={logout}
                className="mt-3 w-full text-left px-2 py-1 text-sm text-gray-400 hover:text-white transition-colors"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>

        {/* Contenido principal */}
        <div className="lg:flex-1 lg:flex lg:flex-col lg:overflow-hidden">
          {/* Header desktop */}
          <div className="hidden lg:flex items-center justify-between h-16 px-6 bg-dark-200 border-b border-gray-700 flex-shrink-0">
            <div className="flex items-center space-x-4">
              <h2 className="text-lg font-semibold text-white">
                {navigation.find(item => isActive(item.path))?.name || 
                 secondaryNavigation.find(item => isActive(item.path))?.name || 
                 'Dashboard'}
              </h2>
            </div>

            <div className="flex items-center space-x-4">
              <button className="relative text-gray-300 hover:text-white transition-colors">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-primary-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              
              <div className="text-sm text-gray-300">
                <span className="text-green-400 font-semibold">{fantasyTeam?.currentBudget} €</span>
              </div>
            </div>
          </div>

          {/* Contenido - ahora ocupa todo el espacio disponible */}
          <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-6 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>

      {/* Navegación inferior móvil */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-dark-200 border-t border-gray-700 z-30">
        <div className="grid grid-cols-5 py-2">
          {navigation.slice(0, 5).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`
                  flex flex-col items-center py-2 px-1 text-xs
                  ${isActive(item.path)
                    ? 'text-primary-500'
                    : 'text-gray-400'
                  }
                `}
              >
                <Icon className="h-5 w-5 mb-1" />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Layout;