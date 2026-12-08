export type SeatClass = 'Economy' | 'Business' | 'First';
export type BookingStatus = 'CONFIRMED' | 'CHANGED' | 'CANCELLED';
export type PaymentMethod = 'Credit Card' | 'Debit Card' | 'Mobile Wallet';
export type FlightStatus = 'On Time' | 'Delayed' | 'Boarding' | 'Cancelled';

export interface User {
  user_id: number;
  full_name: string;
  email: string;
  phone_number: string;
  password_hash: string;
  is_verified: number; // 0 or 1 in SQLite
  created_at: string;
}

export interface Flight {
  flight_id: number;
  flight_number: string;
  airline: string;
  airport_name: string;
  departure_airport: string;
  departure_code: string;
  destination_airport: string;
  destination_code: string;
  departure_date: string; // YYYY-MM-DD
  departure_time: string; // HH:mm
  arrival_date: string;   // YYYY-MM-DD
  arrival_time: string;   // HH:mm
  duration: string;
  seat_class: SeatClass;
  ticket_price: number;
  available_seats: number;
  status: FlightStatus;
  dep_lat: number;
  dep_lng: number;
  dest_lat: number;
  dest_lng: number;
}

export interface Passenger {
  passenger_id: number;
  full_name: string;
  dob: string;
  passport_number: string;
}

export interface Booking {
  booking_id: number;
  booking_ref: string;
  user_id: number;
  flight_id: number;
  booking_date: string;
  status: BookingStatus;
  total_price: number;
  cancellation_fee: number;
  baggage_kg: number;
  seat_class: SeatClass;
}

export interface BookingPassenger {
  id: number;
  booking_id: number;
  passenger_id: number;
  seat_number: string;
  seat_class: SeatClass;
}

export interface Payment {
  payment_id: number;
  booking_id: number;
  payment_method: PaymentMethod;
  amount: number;
  status: 'PAID' | 'REFUNDED' | 'FAILED';
  payment_date: string;
  transaction_ref: string;
}

export interface NotificationItem {
  notification_id: number;
  user_id: number;
  title: string;
  message: string;
  is_read: number; // 0 or 1
  created_at: string;
}

export interface BookingDetails {
  booking: Booking;
  flight: Flight;
  passengers: (Passenger & { seat_number: string; seat_class: SeatClass })[];
  payment: Payment | null;
}

export interface FlightSearchParams {
  from: string;
  to: string;
  date: string;
  passengers: number;
  seatClass?: SeatClass | 'All';
}
