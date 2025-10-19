//=============================================================================
// src/models/User.ts - CORREGIDO (problema con delete password)
//=============================================================================
import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  username: string;
  email: string;
  password: string; // ✅ CORREGIDO: Hacer opcional para el tipo
  favoriteTeam?: mongoose.Types.ObjectId;
  country: string;
  region: string;
  totalBudget: number;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
    select: false
  },
  country: {
    type: String,
    default: 'España'
  },
  region: {
    type: String,
    default: 'España'
  }
}, {
  timestamps: true,
  toJSON: {
  transform: (doc, ret) => {
    const { password, ...userWithoutPassword } = ret;
    return userWithoutPassword;
    }
  }
});

// Middleware para hashear password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Método para comparar passwords
userSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model<IUser>('User', userSchema);