import type { PoolClient } from 'pg';
import { pool } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import type {
  CreateEventInput,
  EventDetailRecord,
  EventRecord,
  UpdateEventInput,
} from './event.interface.js';

const EVENT_COLUMNS = `
  id,
  title,
  description,
  category,
  date,
  location,
  total_seats,
  available_seats,
  price,
  organizer_id,
  created_at,
  updated_at
`;

interface EventWithOrganizerRow extends EventRecord {
  organizer_name: string;
  organizer_email: string;
}

const UPDATABLE_COLUMNS: ReadonlyArray<keyof UpdateEventInput> = [
  'title',
  'description',
  'category',
  'date',
  'location',
  'total_seats',
  'price',
];

const createEvent = async (
  organizerId: number,
  payload: CreateEventInput
): Promise<EventRecord> => {
  const result = await pool.query<EventRecord>(
    `INSERT INTO events (
       title,
       description,
       category,
       date,
       location,
       total_seats,
       available_seats,
       price,
       organizer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${EVENT_COLUMNS}`,
    [
      payload.title,
      payload.description,
      payload.category,
      payload.date,
      payload.location,
      payload.total_seats,
      payload.total_seats,
      payload.price,
      organizerId,
    ]
  );

  return result.rows[0];
};

const getAllEvents = async (search?: string): Promise<EventRecord[]> => {
  const trimmedSearch = search?.trim();
  const params: string[] = [];
  let whereClause = '';

  if (trimmedSearch) {
    params.push(`%${trimmedSearch}%`);
    whereClause = 'WHERE title ILIKE $1 OR description ILIKE $1';
  }

  const result = await pool.query<EventRecord>(
    `SELECT ${EVENT_COLUMNS}
     FROM events
     ${whereClause}
     ORDER BY created_at DESC`,
    params
  );

  return result.rows;
};

const getEventById = async (eventId: number): Promise<EventDetailRecord> => {
  const result = await pool.query<EventWithOrganizerRow>(
    `SELECT
       e.id,
       e.title,
       e.description,
       e.category,
       e.date,
       e.location,
       e.total_seats,
       e.available_seats,
       e.price,
       e.organizer_id,
       e.created_at,
       e.updated_at,
       u.name AS organizer_name,
       u.email AS organizer_email
     FROM events e
     INNER JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [eventId]
  );

  const row = result.rows[0];

  if (!row) {
    throw new AppError('Event not found', 404);
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

const verifyEventOwnershipForUpdate = async (
  client: PoolClient,
  eventId: number,
  organizerId: number
): Promise<void> => {
  const existingResult = await client.query<{
    id: number;
    organizer_id: number;
  }>('SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE', [eventId]);

  const existingEvent = existingResult.rows[0];

  if (!existingEvent) {
    throw new AppError('Event not found', 404);
  }

  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError(
      'Forbidden: you can only modify events that you created',
      403
    );
  }
};

const updateEvent = async (
  eventId: number,
  organizerId: number,
  payload: UpdateEventInput
): Promise<EventRecord> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await verifyEventOwnershipForUpdate(client, eventId, organizerId);

    const setClauses: string[] = [];
    const values: Array<string | number> = [];

    for (const field of UPDATABLE_COLUMNS) {
      const value = payload[field];
      if (value !== undefined) {
        values.push(value);
        setClauses.push(`${field} = $${values.length}`);
      }
    }

    if (payload.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: number }>(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [eventId]
      );

      const sold = soldResult.rows[0].sold;
      const newAvailableSeats = payload.total_seats - sold;

      if (newAvailableSeats < 0) {
        throw new AppError(
          `total_seats cannot be less than confirmed tickets already sold (${sold})`,
          400
        );
      }

      values.push(newAvailableSeats);
      setClauses.push(`available_seats = $${values.length}`);
    }

    setClauses.push('updated_at = NOW()');
    values.push(eventId);

    const updateQuery = `
      UPDATE events
      SET ${setClauses.join(', ')}
      WHERE id = $${values.length}
      RETURNING ${EVENT_COLUMNS}
    `;

    const updatedResult = await client.query<EventRecord>(updateQuery, values);
    await client.query('COMMIT');

    return updatedResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const deleteEvent = async (
  eventId: number,
  organizerId: number
): Promise<void> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await verifyEventOwnershipForUpdate(client, eventId, organizerId);

    const confirmedCheck = await client.query<{ has_confirmed: boolean }>(
      `SELECT EXISTS (
         SELECT 1
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'
       ) AS has_confirmed`,
      [eventId]
    );

    if (confirmedCheck.rows[0].has_confirmed) {
      throw new AppError(
        'Cannot delete an event that has confirmed bookings',
        400
      );
    }

    await client.query('DELETE FROM events WHERE id = $1', [eventId]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
