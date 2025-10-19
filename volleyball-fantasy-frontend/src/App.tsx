import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

// Componentes principales
import Layout from './components/Layout/Layout';
import Home from './pages/Home/Home';
import TeamSetup from './pages/TeamSetup/TeamSetup';
import Market from './pages/Market/Market';
import MyLeagues from './pages/MyLeagues/MyLeagues';
import Calendar from './pages/Calendar/Calendar';
import Profile from './pages/Profile/Profile';
import Store from './pages/Store/Store';
import Rankings from './pages/Rankings/Rankings';
import News from './pages/News/News';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';

// Context providers
import { AuthProvider } from './contexts/AuthContext';
import { TeamProvider } from './contexts/TeamContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { LeaguesProvider } from './contexts/LeaguesContext';

// Hook para verificar autenticación
import { useAuth } from './hooks/useAuth';

// Componente para rutas protegidas
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-dark-300 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }
  
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

function App() {
  return (
    <AuthProvider>
      <LeaguesProvider>
        <TeamProvider>
          <NotificationProvider>
            <Router>
              <div className="min-h-screen bg-dark-300">
                <Routes>
                  {/* Rutas de autenticación */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  
                  {/* Rutas principales */}
                  <Route path="/" element={
                    <ProtectedRoute>
                      <Layout>
                        <Home />
                      </Layout>
                    </ProtectedRoute>
                  } />
                  
                  {/* ✅ FIXED: Add league ID to rankings route */}
                  <Route path="/league/:leagueId/rankings" element={
                    <ProtectedRoute>
                      <Layout>
                        <Rankings />
                      </Layout>
                    </ProtectedRoute>
                  } />

                  {/* ✅ FIXED: Default rankings route that redirects to first league */}
                  <Route path="/rankings" element={
                    <ProtectedRoute>
                      <Layout>
                        <Rankings />
                      </Layout>
                    </ProtectedRoute>
                  } />
                  
                  {/* Ruta para ver el equipo de un usuario específico */}
                  <Route path="/league/:leagueId/team/:userId" element={
                    <ProtectedRoute>
                      <Layout>
                        <TeamSetup />
                      </Layout>
                    </ProtectedRoute>
                  } />

                  <Route path="/team-setup" element={
                    <ProtectedRoute>
                      <Layout>
                        <TeamSetup />
                      </Layout>
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/market" element={
                    <ProtectedRoute>
                      <Layout>
                        <Market />
                      </Layout>
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/my-leagues" element={
                    <ProtectedRoute>
                      <Layout>
                        <MyLeagues />
                      </Layout>
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/calendar" element={
                    <ProtectedRoute>
                      <Layout>
                        <Calendar />
                      </Layout>
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/profile" element={
                    <ProtectedRoute>
                      <Layout>
                        <Profile />
                      </Layout>
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/store" element={
                    <ProtectedRoute>
                      <Layout>
                        <Store />
                      </Layout>
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/news" element={
                    <ProtectedRoute>
                      <Layout>
                        <News />
                      </Layout>
                    </ProtectedRoute>
                  } />
                </Routes>
              </div>
            </Router>
          </NotificationProvider>
        </TeamProvider>
      </LeaguesProvider>
    </AuthProvider>
  );
}

export default App;