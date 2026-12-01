import type { Request, Response } from 'express';
import { AppError } from '../../utils/AppError.js';
import { sendResponse } from '../../utils/sendResponse.js';
import type { CreateEventInput, UpdateEventInput } from './event.interface.js';
import { eventService } from './event.service.js';

const createEvent = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Unauthorized: authentication required', 401);
  }

  const payload = req.body as CreateEventInput;
  const event = await eventService.createEvent(req.user.id, payload);

  sendResponse(res, 201, 'Event created successfully', event);
};

const getAllEvents = async (req: Request, res: Response): Promise<void> => {
  const search =
    typeof req.query.search === 'string' ? req.query.search : undefined;
  const events = await eventService.getAllEvents(search);

  sendResponse(res, 200, 'Events retrieved successfully', events);
};

const getEventById = async (req: Request, res: Response): Promise<void> => {
  const eventId = Number(req.params.id);
  const event = await eventService.getEventById(eventId);

  sendResponse(res, 200, 'Event retrieved successfully', event);
};

const updateEvent = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Unauthorized: authentication required', 401);
  }

  const eventId = Number(req.params.id);
  const payload = req.body as UpdateEventInput;
  const updatedEvent = await eventService.updateEvent(
    eventId,
    req.user.id,
    payload
  );

  sendResponse(res, 200, 'Event updated successfully', updatedEvent);
};

const deleteEvent = async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError('Unauthorized: authentication required', 401);
  }

  const eventId = Number(req.params.id);
  await eventService.deleteEvent(eventId, req.user.id);

  sendResponse(res, 200, 'Event deleted successfully', null);
};

export const eventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
