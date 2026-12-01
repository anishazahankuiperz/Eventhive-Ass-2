import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { eventController } from './event.controller.js';
import {
  createEventSchema,
  eventIdParamSchema,
  getEventsQuerySchema,
  updateEventSchema,
} from './event.validation.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('organizer'),
  validate(createEventSchema),
  eventController.createEvent
);

router.get('/', validate(getEventsQuerySchema), eventController.getAllEvents);

router.get(
  '/:id',
  validate(eventIdParamSchema),
  eventController.getEventById
);

router.patch(
  '/:id',
  authenticate,
  authorize('organizer'),
  validate(updateEventSchema),
  eventController.updateEvent
);

router.delete(
  '/:id',
  authenticate,
  authorize('organizer'),
  validate(eventIdParamSchema),
  eventController.deleteEvent
);

export const eventRoutes = router;
