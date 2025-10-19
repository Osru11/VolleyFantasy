// src/utils/authEvents.ts

/**
 * Eventos de autenticación para comunicar cambios de estado entre contextos
 */
export const AUTH_EVENTS = {
  LOGIN_SUCCESS: 'authLoginSuccess',
  LOGOUT: 'authLogout',
  TOKEN_UPDATED: 'authTokenUpdated',
} as const;

/**
 * Dispara un evento personalizado cuando el usuario se loguea exitosamente
 */
export const triggerLoginSuccess = (user: any) => {
  console.log('Triggering login success event for user:', user.username || user.email);
  
  // Disparar evento personalizado
  const loginEvent = new CustomEvent(AUTH_EVENTS.LOGIN_SUCCESS, {
    detail: { user, timestamp: Date.now() }
  });
  
  window.dispatchEvent(loginEvent);
  
  // También disparar el evento genérico de cambio de auth para compatibilidad
  const authChangeEvent = new CustomEvent('authChange');
  window.dispatchEvent(authChangeEvent);
};

/**
 * Dispara un evento cuando el usuario cierra sesión
 */
export const triggerLogout = () => {
  console.log('Triggering logout event');
  
  const logoutEvent = new CustomEvent(AUTH_EVENTS.LOGOUT, {
    detail: { timestamp: Date.now() }
  });
  
  window.dispatchEvent(logoutEvent);
  
  // También disparar el evento genérico
  const authChangeEvent = new CustomEvent('authChange');
  window.dispatchEvent(authChangeEvent);
};

/**
 * Escuchar eventos de autenticación
 */
export const addAuthEventListener = (
  eventType: keyof typeof AUTH_EVENTS,
  callback: (event: CustomEvent) => void
) => {
  const eventName = AUTH_EVENTS[eventType];
  window.addEventListener(eventName, callback as EventListener);
  
  return () => {
    window.removeEventListener(eventName, callback as EventListener);
  };
};

/**
 * Verificar si el usuario está autenticado
 */
export const isUserAuthenticated = (): boolean => {
  const token = localStorage.getItem('token') || localStorage.getItem('authToken');
  const user = localStorage.getItem('user');
  return !!(token && user);
};

/**
 * Obtener información básica del usuario actual
 */
export const getCurrentUserInfo = () => {
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return {
        id: user._id || user.id,
        username: user.username,
        email: user.email
      };
    }
  } catch (error) {
    console.error('Error parsing user from localStorage:', error);
  }
  return null;
};