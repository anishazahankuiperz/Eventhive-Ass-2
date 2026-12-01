import { pool } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import type {
  BookingRecord,
  BookingStatus,
  CreateBookingInput,
  UserBookingItem,
} from './booking.interface.js';

interface EventLockRow {
  id: number;
  organizer_id: number;
  date: Date;
  available_seats: number;
  price: string;
}

interface UserBookingRow {
  id: number;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}

interface BookingCancelLockRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  status: BookingStatus;
  event_date: Date;
}

const BOOKING_COLUMNS = `
  id,
  event_id,
  attendee_id,
  tickets_booked,
  total_price,
  status,
  created_at,
  updated_at
`;

const bookTickets = async (
  userId: number,
  payload: CreateBookingInput
): Promise<BookingRecord> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const eventResult = await client.query<EventLockRow>(
      `SELECT id, organizer_id, date, available_seats, price
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [payload.event_id]
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError('Event not found', 404);
    }

    if (event.organizer_id === userId) {
      throw new AppError(
        'Forbidden: organizers cannot book tickets for their own events',
        403
      );
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError('Cannot book tickets for an event that has already passed', 400);
    }

    if (event.available_seats < payload.tickets_booked) {
      throw new AppError('Insufficient available seats for this event', 400);
    }

    const unitPriceCents = Math.round(Number(event.price) * 100);
    const totalPrice = ((unitPriceCents * payload.tickets_booked) / 100).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [payload.tickets_booked, payload.event_id]
    );

    const bookingResult = await client.query<BookingRecord>(
      `INSERT INTO bookings (
         event_id,
         attendee_id,
         tickets_booked,
         total_price,
         status
       )
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING ${BOOKING_COLUMNS}`,
      [payload.event_id, userId, payload.tickets_booked, totalPrice]
    );

    await client.query('COMMIT');
    return bookingResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookings = async (userId: number): Promise<UserBookingItem[]> => {
  const result = await pool.query<UserBookingRow>(
    `SELECT
       b.id,
       b.event_id,
       e.title AS event_title,
       e.date AS event_date,
       e.location AS event_location,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at
     FROM bookings b
     INNER JOIN events e ON b.event_id = e.id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBooking = async (
  bookingId: number,
  userId: number
): Promise<BookingRecord> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bookingResult = await client.query<BookingCancelLockRow>(
      `SELECT
         b.id,
         b.event_id,
         b.attendee_id,
         b.tickets_booked,
         b.status,
         e.date AS event_date
       FROM bookings b
       INNER JOIN events e ON b.event_id = e.id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId]
    );

    const booking = bookingResult.rows[0];

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(
        'Forbidden: you can only cancel your own bookings',
        403
      );
    }

    if (booking.status === 'cancelled') {
      throw new AppError('Booking is already cancelled', 409);
    }

    if (new Date(booking.event_date).getTime() <= Date.now()) {
      throw new AppError(
        'Cannot cancel a booking after the event has started',
        400
      );
    }

    const updatedBooking = await client.query<BookingRecord>(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [bookingId]
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query('COMMIT');
    return updatedBooking.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  bookTickets,
  getUserBookings,
  cancelBooking,
};
