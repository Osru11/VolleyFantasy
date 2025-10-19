// src/controllers/authController.ts - CORREGIDO
import { Request, Response } from 'express';
import User from '@/models/User';
import { generateToken } from '@/middleware/auth';
import { asyncHandler } from '@/middleware/errorHandler';

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { username, email, password, country, region } = req.body;

  // Verificar si el usuario ya existe
  const existingUser = await User.findOne({
    $or: [{ email }, { username }]
  });

  if (existingUser) {
    res.status(400).json({
      success: false,
      message: 'El usuario o email ya está registrado'
    });
    return;
  }

  // Crear nuevo usuario
  const user = new User({
    username,
    email,
    password,
    country: country || 'España',
    region: region || 'España'
  });

  await user.save();

  const token = generateToken(user.id.toString());

  res.status(201).json({
    success: true,
    message: 'Usuario registrado exitosamente',
    data: {
      user,
      token
    }
  });
});

export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  // Buscar usuario e incluir password para verificación
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    res.status(401).json({
      success: false,
      message: 'Credenciales inválidas'
    });
    return;
  }

  const token = generateToken(user.id.toString());

  // Remover password del objeto user
  const userObject = user.toObject();
  delete (userObject as any).password;

  res.json({
    success: true,
    message: 'Login exitoso',
    data: {
      user: userObject,
      token
    }
  });
});

export const getProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await User.findById((req as any).user?.id);

  res.json({
    success: true,
    data: { user }
  });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { username, country, region } = req.body;
  const userId = (req as any).user?.id;

  const user = await User.findByIdAndUpdate(
    userId,
    { username, country, region },
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: 'Perfil actualizado',
    data: { user }
  });
});
