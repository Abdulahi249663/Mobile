import {
  Booking,
  BookingDetails,
  BookingPassenger,
  Flight,
  FlightSearchParams,
  FlightStatus,
  NotificationItem,
  Passenger,
  Payment,
  PaymentMethod,
  SeatClass,
  User,
} from './types';

export function hashPassword(password: string): string {
  let hash = 5381;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash * 33) ^ password.charCodeAt(i);
  }
  return `sb_${(hash >>> 0).toString(16)}`;
}

interface WebDbState {
  users: User[];
  flights: Flight[];
  passengers: Passenger[];
  bookings: Booking[];
  bookingPassengers: BookingPassenger[];
  payments: Payment[];
  notifications: NotificationItem[];
  counters: {
    user: number;
    flight: number;
    passenger: number;
    booking: number;
    bp: number;
    payment: number;
    notification: number;
  };
}

const STORAGE_KEY = 'skybook.web.db.v1';

const SEED_FLIGHTS: Omit<Flight, 'flight_id'>[] = [
  {
    flight_number: 'MS777',
    airline: 'EgyptAir',
    airport_name: 'Cairo International Airport',
    departure_airport: 'Cairo',
    departure_code: 'CAI',
    destination_airport: 'London Heathrow',
    destination_code: 'LHR',
    departure_date: '2026-12-15',
    departure_time: '09:30',
    arrival_date: '2026-12-15',
    arrival_time: '13:45',
    duration: '5h 15m',
    seat_class: 'Economy',
    ticket_price: 420,
    available_seats: 24,
    status: 'On Time',
    dep_lat: 30.1219,
    dep_lng: 31.4056,
    dest_lat: 51.47,
    dest_lng: -0.4543,
  },
  {
    flight_number: 'EK924',
    airline: 'Emirates',
    airport_name: 'Cairo International Airport',
    departure_airport: 'Cairo',
    departure_code: 'CAI',
    destination_airport: 'Dubai International',
    destination_code: 'DXB',
    departure_date: '2026-12-15',
    departure_time: '14:15',
    arrival_date: '2026-12-15',
    arrival_time: '19:45',
    duration: '3h 30m',
    seat_class: 'Economy',
    ticket_price: 360,
    available_seats: 18,
    status: 'On Time',
    dep_lat: 30.1219,
    dep_lng: 31.4056,
    dest_lat: 25.2532,
    dest_lng: 55.3657,
  },
  {
    flight_number: 'TK693',
    airline: 'Turkish Airlines',
    airport_name: 'Cairo International Airport',
    departure_airport: 'Cairo',
    departure_code: 'CAI',
    destination_airport: 'Istanbul Airport',
    destination_code: 'IST',
    departure_date: '2026-12-16',
    departure_time: '04:00',
    arrival_date: '2026-12-16',
    arrival_time: '07:20',
    duration: '2h 20m',
    seat_class: 'Economy',
    ticket_price: 250,
    available_seats: 30,
    status: 'Boarding',
    dep_lat: 30.1219,
    dep_lng: 31.4056,
    dest_lat: 41.2753,
    dest_lng: 28.7519,
  },
  {
    flight_number: 'BA154',
    airline: 'British Airways',
    airport_name: 'Cairo International Airport',
    departure_airport: 'Cairo',
    departure_code: 'CAI',
    destination_airport: 'London Heathrow',
    destination_code: 'LHR',
    departure_date: '2026-12-16',
    departure_time: '16:50',
    arrival_date: '2026-12-16',
    arrival_time: '20:55',
    duration: '5h 05m',
    seat_class: 'Business',
    ticket_price: 510,
    available_seats: 12,
    status: 'On Time',
    dep_lat: 30.1219,
    dep_lng: 31.4056,
    dest_lat: 51.47,
    dest_lng: -0.4543,
  },
  {
    flight_number: 'AF503',
    airline: 'Air France',
    airport_name: 'Cairo International Airport',
    departure_airport: 'Cairo',
    departure_code: 'CAI',
    destination_airport: 'Paris Charles de Gaulle',
    destination_code: 'CDG',
    departure_date: '2026-12-17',
    departure_time: '08:10',
    arrival_date: '2026-12-17',
    arrival_time: '12:05',
    duration: '4h 55m',
    seat_class: 'Economy',
    ticket_price: 395,
    available_seats: 20,
    status: 'Delayed',
    dep_lat: 30.1219,
    dep_lng: 31.4056,
    dest_lat: 49.0097,
    dest_lng: 2.5479,
  },
  {
    flight_number: 'SV306',
    airline: 'Saudia',
    airport_name: 'Cairo International Airport',
    departure_airport: 'Cairo',
    departure_code: 'CAI',
    destination_airport: 'Riyadh King Khalid',
    destination_code: 'RUH',
    departure_date: '2026-12-18',
    departure_time: '11:45',
    arrival_date: '2026-12-18',
    arrival_time: '15:10',
    duration: '2h 25m',
    seat_class: 'Economy',
    ticket_price: 230,
    available_seats: 28,
    status: 'On Time',
    dep_lat: 30.1219,
    dep_lng: 31.4056,
    dest_lat: 24.9576,
    dest_lng: 46.6988,
  },
  {
    flight_number: 'LH581',
    airline: 'Lufthansa',
    airport_name: 'London Heathrow Airport',
    departure_airport: 'London Heathrow',
    departure_code: 'LHR',
    destination_airport: 'New York JFK',
    destination_code: 'JFK',
    departure_date: '2026-12-19',
    departure_time: '10:00',
    arrival_date: '2026-12-19',
    arrival_time: '13:15',
    duration: '8h 15m',
    seat_class: 'First',
    ticket_price: 690,
    available_seats: 14,
    status: 'On Time',
    dep_lat: 51.47,
    dep_lng: -0.4543,
    dest_lat: 40.6413,
    dest_lng: -73.7781,
  },
];

let memoryState: WebDbState | null = null;

function createSeedState(): WebDbState {
  const now = new Date().toISOString();
  return {
    users: [
      {
        user_id: 1,
        full_name: 'Abdulahi Jama',
        email: 'abdulahi@bue.edu.eg',
        phone_number: '+201001234567',
        password_hash: hashPassword('Demo1234'),
        is_verified: 1,
        created_at: now,
      },
    ],
    flights: SEED_FLIGHTS.map((f, idx) => ({ ...f, flight_id: idx + 1 })),
    passengers: [],
    bookings: [],
    bookingPassengers: [],
    payments: [],
    notifications: [
      {
        notification_id: 1,
        user_id: 1,
        title: 'Welcome to SkyBook',
        message: 'Your account is verified. Search Cairo, London, Dubai or Istanbul flights anytime.',
        is_read: 0,
        created_at: now,
      },
    ],
    counters: {
      user: 1,
      flight: SEED_FLIGHTS.length,
      passenger: 0,
      booking: 0,
      bp: 0,
      payment: 0,
      notification: 1,
    },
  };
}

function getState(): WebDbState {
  if (memoryState) return memoryState;
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        memoryState = JSON.parse(saved) as WebDbState;
        return memoryState;
      }
    }
  } catch {
    // Ignore storage read errors in SSR/private mode
  }
  memoryState = createSeedState();
  saveState(memoryState);
  return memoryState;
}

function saveState(state: WebDbState): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage write errors
  }
}

export async function initializeDatabase(): Promise<void> {
  getState();
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const s = getState();
  const clean = email.trim().toLowerCase();
  return s.users.find((u) => u.email.toLowerCase() === clean) ?? null;
}

export async function findUserById(userId: number): Promise<User | null> {
  const s = getState();
  return s.users.find((u) => u.user_id === userId) ?? null;
}

export async function insertUser(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<User> {
  const s = getState();
  s.counters.user += 1;
  const user: User = {
    user_id: s.counters.user,
    full_name: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone_number: input.phone.trim(),
    password_hash: hashPassword(input.password),
    is_verified: 0,
    created_at: new Date().toISOString(),
  };
  s.users.push(user);
  saveState(s);
  return user;
}

export async function markUserVerified(userId: number): Promise<void> {
  const s = getState();
  const user = s.users.find((u) => u.user_id === userId);
  if (user) user.is_verified = 1;
  saveState(s);
  await insertNotification({
    userId,
    title: '2FA Verification Complete',
    message: 'Two-factor authentication succeeded. Welcome aboard SkyBook!',
  });
}

export async function queryFlights(params: Partial<FlightSearchParams>): Promise<Flight[]> {
  const s = getState();
  return s.flights.filter((f) => {
    const fromQ = (params.from ?? '').trim().toLowerCase();
    const toQ = (params.to ?? '').trim().toLowerCase();
    const dateQ = (params.date ?? '').trim();
    const pax = params.passengers ?? 1;

    const matchFrom =
      !fromQ ||
      f.departure_airport.toLowerCase().includes(fromQ) ||
      f.departure_code.toLowerCase().includes(fromQ);
    const matchTo =
      !toQ ||
      f.destination_airport.toLowerCase().includes(toQ) ||
      f.destination_code.toLowerCase().includes(toQ);
    const matchDate = !dateQ || f.departure_date.includes(dateQ);
    const matchSeats = f.available_seats >= pax;
    const matchClass = !params.seatClass || params.seatClass === 'All' || f.seat_class === params.seatClass;

    return matchFrom && matchTo && matchDate && matchSeats && matchClass;
  });
}

export async function getFlightById(flightId: number): Promise<Flight | null> {
  const s = getState();
  return s.flights.find((f) => f.flight_id === flightId) ?? null;
}

export async function updateFlightCapacity(flightId: number, seats: number): Promise<void> {
  const s = getState();
  const f = s.flights.find((item) => item.flight_id === flightId);
  if (f) f.available_seats = seats;
  saveState(s);
}

export async function updateFlightStatus(flightId: number, status: FlightStatus): Promise<void> {
  const s = getState();
  const f = s.flights.find((item) => item.flight_id === flightId);
  if (f) f.status = status;
  saveState(s);
}

export async function getOccupiedSeatsForFlight(flightId: number): Promise<string[]> {
  const s = getState();
  const activeBookingIds = new Set(
    s.bookings
      .filter((b) => b.flight_id === flightId && b.status !== 'CANCELLED')
      .map((b) => b.booking_id),
  );
  return s.bookingPassengers
    .filter((bp) => activeBookingIds.has(bp.booking_id))
    .map((bp) => bp.seat_number);
}

export async function createBookingTransaction(input: {
  userId: number;
  flightId: number;
  passengerName: string;
  dob: string;
  passportNumber: string;
  seats: string[];
  seatClass: SeatClass;
  baggageKg: number;
  totalPrice: number;
  paymentMethod: PaymentMethod;
}): Promise<Booking> {
  const s = getState();
  const flight = s.flights.find((f) => f.flight_id === input.flightId);
  if (!flight) throw new Error('Selected flight no longer exists.');
  if (flight.status === 'Cancelled') throw new Error('This flight has been cancelled by the airline.');
  if (flight.available_seats < input.seats.length) {
    throw new Error(`Only ${flight.available_seats} seat(s) left on ${flight.flight_number}.`);
  }

  const now = new Date().toISOString();
  s.counters.passenger += 1;
  const pax: Passenger = {
    passenger_id: s.counters.passenger,
    full_name: input.passengerName.trim(),
    dob: input.dob.trim(),
    passport_number: input.passportNumber.trim().toUpperCase(),
  };
  s.passengers.push(pax);

  s.counters.booking += 1;
  const booking: Booking = {
    booking_id: s.counters.booking,
    booking_ref: `SB${Math.floor(100000 + Math.random() * 900000)}`,
    user_id: input.userId,
    flight_id: input.flightId,
    booking_date: now,
    status: 'CONFIRMED',
    total_price: input.totalPrice,
    cancellation_fee: 0,
    baggage_kg: input.baggageKg,
    seat_class: input.seatClass,
  };
  s.bookings.push(booking);

  for (const seat of input.seats) {
    s.counters.bp += 1;
    s.bookingPassengers.push({
      id: s.counters.bp,
      booking_id: booking.booking_id,
      passenger_id: pax.passenger_id,
      seat_number: seat,
      seat_class: input.seatClass,
    });
  }

  s.counters.payment += 1;
  s.payments.push({
    payment_id: s.counters.payment,
    booking_id: booking.booking_id,
    payment_method: input.paymentMethod,
    amount: input.totalPrice,
    status: 'PAID',
    payment_date: now,
    transaction_ref: `TXN-${Date.now().toString().slice(-6)}`,
  });

  flight.available_seats -= input.seats.length;
  s.counters.notification += 1;
  s.notifications.unshift({
    notification_id: s.counters.notification,
    user_id: input.userId,
    title: `Booking Confirmed (${booking.booking_ref})`,
    message: `${flight.flight_number} ${flight.departure_code} → ${flight.destination_code} • Seats: ${input.seats.join(', ')} • Paid $${input.totalPrice.toFixed(2)}`,
    is_read: 0,
    created_at: now,
  });

  saveState(s);
  return booking;
}

export async function getUserBookingsWithDetails(userId: number): Promise<BookingDetails[]> {
  const s = getState();
  const userBookings = s.bookings
    .filter((b) => b.user_id === userId)
    .sort((a, b) => b.booking_id - a.booking_id);

  const results: BookingDetails[] = [];
  for (const booking of userBookings) {
    const flight = s.flights.find((f) => f.flight_id === booking.flight_id);
    if (!flight) continue;

    const passengers = s.bookingPassengers
      .filter((bp) => bp.booking_id === booking.booking_id)
      .map((bp) => {
        const p = s.passengers.find((item) => item.passenger_id === bp.passenger_id);
        return {
          passenger_id: bp.passenger_id,
          full_name: p?.full_name ?? 'Passenger',
          dob: p?.dob ?? '',
          passport_number: p?.passport_number ?? '',
          seat_number: bp.seat_number,
          seat_class: bp.seat_class,
        };
      });

    const payment =
      s.payments.find((p) => p.booking_id === booking.booking_id) ?? null;

    results.push({ booking, flight, passengers, payment });
  }
  return results;
}

export async function cancelBookingTransaction(
  bookingId: number,
  cancellationFee: number,
): Promise<void> {
  const s = getState();
  const booking = s.bookings.find((b) => b.booking_id === bookingId);
  if (!booking) throw new Error('Booking not found.');
  if (booking.status === 'CANCELLED') throw new Error('Booking is already cancelled.');

  const seatCount = Math.max(
    1,
    s.bookingPassengers.filter((bp) => bp.booking_id === bookingId).length,
  );
  booking.status = 'CANCELLED';
  booking.cancellation_fee = cancellationFee;

  const flight = s.flights.find((f) => f.flight_id === booking.flight_id);
  if (flight) flight.available_seats += seatCount;

  const payment = s.payments.find((p) => p.booking_id === bookingId);
  if (payment) payment.status = 'REFUNDED';

  const refund = Math.max(0, booking.total_price - cancellationFee);
  s.counters.notification += 1;
  s.notifications.unshift({
    notification_id: s.counters.notification,
    user_id: booking.user_id,
    title: `Booking Cancelled (${booking.booking_ref})`,
    message: `Cancellation fee: $${cancellationFee.toFixed(2)}. Net refund: $${refund.toFixed(2)}.`,
    is_read: 0,
    created_at: new Date().toISOString(),
  });

  saveState(s);
}

export async function changeBookingClassTransaction(
  bookingId: number,
  newSeatClass: SeatClass,
  newTotalPrice: number,
): Promise<void> {
  const s = getState();
  const booking = s.bookings.find((b) => b.booking_id === bookingId);
  if (!booking) throw new Error('Booking not found.');
  if (booking.status === 'CANCELLED') throw new Error('Cancelled bookings cannot be modified.');

  booking.status = 'CHANGED';
  booking.seat_class = newSeatClass;
  booking.total_price = newTotalPrice;

  for (const bp of s.bookingPassengers) {
    if (bp.booking_id === bookingId) bp.seat_class = newSeatClass;
  }

  s.counters.notification += 1;
  s.notifications.unshift({
    notification_id: s.counters.notification,
    user_id: booking.user_id,
    title: `Booking Updated (${booking.booking_ref})`,
    message: `Cabin class updated to ${newSeatClass}. Updated total: $${newTotalPrice.toFixed(2)}.`,
    is_read: 0,
    created_at: new Date().toISOString(),
  });

  saveState(s);
}

export async function insertNotification(input: {
  userId: number;
  title: string;
  message: string;
}): Promise<void> {
  const s = getState();
  s.counters.notification += 1;
  s.notifications.unshift({
    notification_id: s.counters.notification,
    user_id: input.userId,
    title: input.title,
    message: input.message,
    is_read: 0,
    created_at: new Date().toISOString(),
  });
  saveState(s);
}

export async function getNotifications(userId: number): Promise<NotificationItem[]> {
  const s = getState();
  return s.notifications
    .filter((n) => n.user_id === userId)
    .sort((a, b) => b.notification_id - a.notification_id);
}

export async function markNotificationRead(notificationId: number): Promise<void> {
  const s = getState();
  const n = s.notifications.find((item) => item.notification_id === notificationId);
  if (n) n.is_read = 1;
  saveState(s);
}

export async function markAllNotificationsRead(userId: number): Promise<void> {
  const s = getState();
  for (const n of s.notifications) {
    if (n.user_id === userId) n.is_read = 1;
  }
  saveState(s);
}
