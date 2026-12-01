import type { Request, Response } from 'express';
import { sendResponse } from '../../utils/sendResponse.js';
import type { LoginInput, SignupInput } from './auth.interface.js';
import { authService } from './auth.service.js';

const signup = async (req: Request, res: Response): Promise<void> => {
  const payload = req.body as SignupInput;
  const user = await authService.registerUser(payload);

  sendResponse(res, 201, 'User registered successfully', user);
};

const login = async (req: Request, res: Response): Promise<void> => {
  const payload = req.body as LoginInput;
  const result = await authService.loginUser(payload);

  sendResponse(res, 200, 'Login successful', result);
};

export const authController = {
  signup,
  login,
};
