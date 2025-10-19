// src/utils/validation.ts

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  
  if (password.length < 6) {
    errors.push('La contraseña debe tener al menos 6 caracteres');
  }
  
  if (password.length > 100) {
    errors.push('La contraseña no puede tener más de 100 caracteres');
  }
  
  if (!/[A-Za-z]/.test(password)) {
    errors.push('La contraseña debe contener al menos una letra');
  }
  
  if (!/[0-9]/.test(password)) {
    errors.push('La contraseña debe contener al menos un número');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateUsername = (username: string): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  
  if (username.length < 3) {
    errors.push('El nombre de usuario debe tener al menos 3 caracteres');
  }
  
  if (username.length > 20) {
    errors.push('El nombre de usuario no puede tener más de 20 caracteres');
  }
  
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    errors.push('El nombre de usuario solo puede contener letras, números, guiones y guiones bajos');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateLeagueName = (name: string): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  
  if (name.length < 3) {
    errors.push('El nombre de la liga debe tener al menos 3 caracteres');
  }
  
  if (name.length > 30) {
    errors.push('El nombre de la liga no puede tener más de 30 caracteres');
  }
  
  if (name.trim() !== name) {
    errors.push('El nombre no puede empezar o terminar con espacios');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateInviteCode = (code: string): boolean => {
  // Los códigos de invitación tienen 6 caracteres alfanuméricos
  return /^[A-Z0-9]{6}$/.test(code.toUpperCase());
};