export type BookingStatus = 'confirmed' | 'cancelled';

export interface CreateBookingInput {
  event_id: number;
  tickets_booked: number;
}

export interface BookingRecord {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface UserBookingEventSummary {
  id: number;
  title: string;
  date: Date;
  location: string;
}

export interface UserBookingItem {
  id: number;
  event: UserBookingEventSummary;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}
