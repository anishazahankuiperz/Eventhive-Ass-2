import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendResponse } from '../../utils/sendResponse.js';
import type { CreateBookingInput } from './booking.interface.js';
import { bookingService } from './booking.service.js';

const createBooking = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Unauthorized: authentication required', 401);
  }

  const payload = req.body as CreateBookingInput;
  const booking = await bookingService.bookTickets(req.user.id, payload);

  sendResponse(res, 201, 'Tickets booked successfully', booking);
};

const getUserBookings = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Unauthorized: authentication required', 401);
  }

  const bookings = await bookingService.getUserBookings(req.user.id);

  sendResponse(res, 200, 'Bookings retrieved successfully', bookings);
};

const cancelBooking = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Unauthorized: authentication required', 401);
  }

  const bookingId = Number(req.params.id);
  const cancelledBooking = await bookingService.cancelBooking(
    bookingId,
    req.user.id
  );

  sendResponse(res, 200, 'Booking cancelled successfully', cancelledBooking);
};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
