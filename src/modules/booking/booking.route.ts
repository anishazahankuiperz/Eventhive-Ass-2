import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { bookingController } from './booking.controller.js';
import {
  cancelBookingSchema,
  createBookingSchema,
} from './booking.validation.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('attendee', 'organizer'),
  validate(createBookingSchema),
  bookingController.createBooking
);

router.get('/', authenticate, bookingController.getUserBookings);

router.patch(
  '/:id/cancel',
  authenticate,
  validate(cancelBookingSchema),
  bookingController.cancelBooking
);

export const bookingRoutes = router;
