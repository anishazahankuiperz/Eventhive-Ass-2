import express from 'express';
import type { Request, Response } from 'express';
import cors from 'cors';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { authRoutes } from './modules/auth/auth.route.js';
import { bookingRoutes } from './modules/booking/booking.route.js';
import { eventRoutes } from './modules/event/event.route.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'EventHive API is running',
    data: null,
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/bookings', bookingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
