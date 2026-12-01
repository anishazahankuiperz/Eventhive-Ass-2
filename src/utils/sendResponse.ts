import type { Response } from 'express';

interface SuccessResponsePayload<T> {
  success: true;
  message: string;
  data: T;
}

export const sendResponse = <T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T
): void => {
  const body: SuccessResponsePayload<T> = {
    success: true,
    message,
    data,
  };

  res.status(statusCode).json(body);
};
