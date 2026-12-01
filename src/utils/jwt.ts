import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { JwtUserPayload } from '../types/express.js';

export const signToken = (payload: JwtUserPayload): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };

  return jwt.sign({ id: payload.id, role: payload.role }, env.JWT_SECRET, options);
};

export const verifyToken = (token: string): JwtUserPayload => {
  const decoded = jwt.verify(token, env.JWT_SECRET);

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.id !== 'number' ||
    (decoded.role !== 'attendee' && decoded.role !== 'organizer')
  ) {
    throw new Error('Invalid token payload');
  }

  return {
    id: decoded.id,
    role: decoded.role,
  };
};
