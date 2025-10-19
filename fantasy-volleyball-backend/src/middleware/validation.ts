// src/middleware/validation.ts
import { body, validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';

export const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: 'Errores de validación',
      errors: errors.array()
    });
    return;
  }
  next();
};

// Validaciones para registro de usuario
export const validateUserRegistration = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage('El nombre de usuario debe tener entre 3 y 20 caracteres')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('El nombre de usuario solo puede contener letras, números y guiones bajos'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Debe proporcionar un email válido'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('La contraseña debe tener al menos 6 caracteres')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('La contraseña debe contener al menos una minúscula, una mayúscula y un número'),
  
  handleValidationErrors
];

// Validaciones para login
export const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Debe proporcionar un email válido'),
  
  body('password')
    .notEmpty()
    .withMessage('La contraseña es requerida'),
  
  handleValidationErrors
];

// Validaciones para crear liga - ACTUALIZADO
export const validateLeagueCreation = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('El nombre de la liga debe tener entre 3 y 30 caracteres'),
  
  body('description')
    .optional()
    .isLength({ max: 200 })
    .withMessage('La descripción no puede superar los 200 caracteres'),
  
  body('isPrivate')
    .optional()
    .isBoolean()
    .withMessage('isPrivate debe ser un valor booleano'),
  
  // Eliminamos maxParticipants y startBudget porque se manejan internamente
  
  handleValidationErrors
];

export const validateObjectId = (paramName: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const id = req.params[paramName];
    
    if (!id || !Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: `ID ${paramName} inválido`
      });
      return;
    }
    
    next();
    return;
  };
};

// Middleware específico para playerId
export const validatePlayerId = validateObjectId('playerId');
// Middleware específico para teamId  
export const validateTeamId = validateObjectId('teamId');