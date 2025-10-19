// src/middleware/auth.ts - CORREGIDO (problema con JWT)
//=============================================================================
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '@/config';
import User from '@/models/User';
import { Types } from 'mongoose';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: Types.ObjectId;
    username: string;
    email: string;
  };
}

export const authenticate = async (
  req: AuthenticatedRequest, 
  res: Response, 
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      res.status(401).json({ 
        success: false, 
        message: 'Token de acceso requerido' 
      });
      return;
    }

    const decoded = jwt.verify(token, config.jwtSecret) as { id: string };
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      res.status(401).json({ 
        success: false, 
        message: 'Token inválido' 
      });
      return;
    }

    req.user = {
      id: user.id.toString(),
      username: user.username,
      email: user.email
    };
    
    next();
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: 'Token inválido' 
    });
  }
};

// CORREGIDO: Problema con el tipo de expiresIn
export const generateToken = (userId: string): string => {
  return jwt.sign(
    { id: userId }, 
    config.jwtSecret, 
    { expiresIn: '7d' } // Cambio: usar string en lugar de config.jwtExpiresIn
  );
};