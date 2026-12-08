import * as SQLite from 'expo-sqlite';
import {
  Booking,
  BookingDetails,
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

/**
 * Local SQLite database layer (adapted directly from Lab 06 expo-sqlite pattern).
 * Implements the 7 tables defined in the Phase 1 Data Storage Plan:
 * Users, Flights, Passengers, Bookings, Booking_Passengers, Payments, Notifications.
 */
export const dbPromise = SQLite.openDatabaseAsync('skybook.db');

export function hashPassword(password: string): string {
  // Lightweight deterministic hash for local offline verification
  let hash = 5381;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash * 33) ^ password.charCodeAt(i);
  }
  return `sb_${(hash >>> 0).toString(16)}`;
}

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

let initialized = false;

export async function initializeDatabase(): Promise<void> {
  if (initialized) return;
  const db = await dbPromise;

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS Users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone_number TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      is_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Flights (
      flight_id INTEGER PRIMARY KEY AUTOINCREMENT,
      flight_number TEXT NOT NULL UNIQUE,
      airline TEXT NOT NULL,
      airport_name TEXT NOT NULL,
      departure_airport TEXT NOT NULL,
      departure_code TEXT NOT NULL,
      destination_airport TEXT NOT NULL,
      destination_code TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      departure_time TEXT NOT NULL,
      arrival_date TEXT NOT NULL,
      arrival_time TEXT NOT NULL,
      duration TEXT NOT NULL,
      seat_class TEXT NOT NULL,
      ticket_price REAL NOT NULL,
      available_seats INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'On Time',
      dep_lat REAL NOT NULL,
      dep_lng REAL NOT NULL,
      dest_lat REAL NOT NULL,
      dest_lng REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Passengers (
      passenger_id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      dob TEXT NOT NULL,
      passport_number TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Bookings (
      booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_ref TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      flight_id INTEGER NOT NULL,
      booking_date TEXT NOT NULL,
      status TEXT NOT NULL,
      total_price REAL NOT NULL,
      cancellation_fee REAL NOT NULL DEFAULT 0,
      baggage_kg INTEGER NOT NULL DEFAULT 20,
      seat_class TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES Users(user_id),
      FOREIGN KEY (flight_id) REFERENCES Flights(flight_id)
    );

    CREATE TABLE IF NOT EXISTS Booking_Passengers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      passenger_id INTEGER NOT NULL,
      seat_number TEXT NOT NULL,
      seat_class TEXT NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES Bookings(booking_id),
      FOREIGN KEY (passenger_id) REFERENCES Passengers(passenger_id)
    );

    CREATE TABLE IF NOT EXISTS Payments (
      payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      transaction_ref TEXT NOT NULL,
      FOREIGN KEY (booking_id) REFERENCES Bookings(booking_id)
    );

    CREATE TABLE IF NOT EXISTS Notifications (
      notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES Users(user_id)
    );
  `);

  const countRow = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM Flights');
  if (!countRow || countRow.count === 0) {
    await db.withTransactionAsync(async () => {
      for (const f of SEED_FLIGHTS) {
        await db.runAsync(
          `INSERT INTO Flights (
            flight_number, airline, airport_name, departure_airport, departure_code,
            destination_airport, destination_code, departure_date, departure_time,
            arrival_date, arrival_time, duration, seat_class, ticket_price,
            available_seats, status, dep_lat, dep_lng, dest_lat, dest_lng
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          f.flight_number,
          f.airline,
          f.airport_name,
          f.departure_airport,
          f.departure_code,
          f.destination_airport,
          f.destination_code,
          f.departure_date,
          f.departure_time,
          f.arrival_date,
          f.arrival_time,
          f.duration,
          f.seat_class,
          f.ticket_price,
          f.available_seats,
          f.status,
          f.dep_lat,
          f.dep_lng,
          f.dest_lat,
          f.dest_lng,
        );
      }
    });
  }

  // Ensure demo user exists so grading / quick demo works right away
  const demoEmail = 'abdulahi@bue.edu.eg';
  const existingDemo = await db.getFirstAsync<User>(
    'SELECT * FROM Users WHERE email = ?',
    demoEmail,
  );
  if (!existingDemo) {
    const now = new Date().toISOString();
    const res = await db.runAsync(
      'INSERT INTO Users (full_name, email, phone_number, password_hash, is_verified, created_at) VALUES (?, ?, ?, ?, 1, ?)',
      'Abdulahi Jama',
      demoEmail,
      '+201001234567',
      hashPassword('Demo1234'),
      now,
    );
    await db.runAsync(
      'INSERT INTO Notifications (user_id, title, message, is_read, created_at) VALUES (?, ?, ?, 0, ?)',
      res.lastInsertRowId,
      'Welcome to SkyBook',
      'Your account is verified. Search Cairo, London, Dubai or Istanbul flights anytime.',
      now,
    );
  }

  initialized = true;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const db = await dbPromise;
  return db.getFirstAsync<User>('SELECT * FROM Users WHERE LOWER(email) = LOWER(?)', email.trim());
}

export async function findUserById(userId: number): Promise<User | null> {
  const db = await dbPromise;
  return db.getFirstAsync<User>('SELECT * FROM Users WHERE user_id = ?', userId);
}

export async function insertUser(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<User> {
  const db = await dbPromise;
  const now = new Date().toISOString();
  const result = await db.runAsync(
    'INSERT INTO Users (full_name, email, phone_number, password_hash, is_verified, created_at) VALUES (?, ?, ?, ?, 0, ?)',
    input.fullName.trim(),
    input.email.trim().toLowerCase(),
    input.phone.trim(),
    hashPassword(input.password),
    now,
  );
  const created = await findUserById(result.lastInsertRowId);
  if (!created) throw new Error('Failed to create user record.');
  return created;
}

export async function markUserVerified(userId: number): Promise<void> {
  const db = await dbPromise;
  await db.runAsync('UPDATE Users SET is_verified = 1 WHERE user_id = ?', userId);
  await insertNotification({
    userId,
    title: '2FA Verification Complete',
    message: 'Two-factor authentication succeeded. Welcome aboard SkyBook!',
  });
}

export async function queryFlights(params: Partial<FlightSearchParams>): Promise<Flight[]> {
  const db = await dbPromise;
  const all = await db.getAllAsync<Flight>('SELECT * FROM Flights ORDER BY departure_date ASC, departure_time ASC');
  return all.filter((f) => {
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
  const db = await dbPromise;
  return db.getFirstAsync<Flight>('SELECT * FROM Flights WHERE flight_id = ?', flightId);
}

export async function updateFlightCapacity(flightId: number, seats: number): Promise<void> {
  const db = await dbPromise;
  await db.runAsync('UPDATE Flights SET available_seats = ? WHERE flight_id = ?', seats, flightId);
}

export async function updateFlightStatus(flightId: number, status: FlightStatus): Promise<void> {
  const db = await dbPromise;
  await db.runAsync('UPDATE Flights SET status = ? WHERE flight_id = ?', status, flightId);
}

export async function getOccupiedSeatsForFlight(flightId: number): Promise<string[]> {
  const db = await dbPromise;
  const rows = await db.getAllAsync<{ seat_number: string }>(
    `SELECT bp.seat_number
     FROM Booking_Passengers bp
     INNER JOIN Bookings b ON b.booking_id = bp.booking_id
     WHERE b.flight_id = ? AND b.status != 'CANCELLED'`,
    flightId,
  );
  return rows.map((r) => r.seat_number);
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
  const db = await dbPromise;
  const now = new Date().toISOString();
  const bookingRef = `SB${Math.floor(100000 + Math.random() * 900000)}`;
  const txRef = `TXN-${Date.now().toString().slice(-6)}`;

  let createdBookingId = 0;

  await db.withTransactionAsync(async () => {
    const flight = await db.getFirstAsync<Flight>(
      'SELECT * FROM Flights WHERE flight_id = ?',
      input.flightId,
    );
    if (!flight) throw new Error('Selected flight no longer exists.');
    if (flight.status === 'Cancelled') throw new Error('This flight has been cancelled by the airline.');
    if (flight.available_seats < input.seats.length) {
      throw new Error(`Only ${flight.available_seats} seat(s) left on ${flight.flight_number}.`);
    }

    const paxRes = await db.runAsync(
      'INSERT INTO Passengers (full_name, dob, passport_number) VALUES (?, ?, ?)',
      input.passengerName.trim(),
      input.dob.trim(),
      input.passportNumber.trim().toUpperCase(),
    );
    const passengerId = paxRes.lastInsertRowId;

    const bookingRes = await db.runAsync(
      `INSERT INTO Bookings (booking_ref, user_id, flight_id, booking_date, status, total_price, cancellation_fee, baggage_kg, seat_class)
       VALUES (?, ?, ?, ?, 'CONFIRMED', ?, 0, ?, ?)`,
      bookingRef,
      input.userId,
      input.flightId,
      now,
      input.totalPrice,
      input.baggageKg,
      input.seatClass,
    );
    createdBookingId = bookingRes.lastInsertRowId;

    for (const seat of input.seats) {
      await db.runAsync(
        'INSERT INTO Booking_Passengers (booking_id, passenger_id, seat_number, seat_class) VALUES (?, ?, ?, ?)',
        createdBookingId,
        passengerId,
        seat,
        input.seatClass,
      );
    }

    await db.runAsync(
      `INSERT INTO Payments (booking_id, payment_method, amount, status, payment_date, transaction_ref)
       VALUES (?, ?, ?, 'PAID', ?, ?)`,
      createdBookingId,
      input.paymentMethod,
      input.totalPrice,
      now,
      txRef,
    );

    await db.runAsync(
      'UPDATE Flights SET available_seats = available_seats - ? WHERE flight_id = ?',
      input.seats.length,
      input.flightId,
    );

    await db.runAsync(
      'INSERT INTO Notifications (user_id, title, message, is_read, created_at) VALUES (?, ?, ?, 0, ?)',
      input.userId,
      `Booking Confirmed (${bookingRef})`,
      `${flight.flight_number} ${flight.departure_code} → ${flight.destination_code} • Seats: ${input.seats.join(', ')} • Paid $${input.totalPrice.toFixed(2)}`,
      now,
    );
  });

  const booking = await db.getFirstAsync<Booking>(
    'SELECT * FROM Bookings WHERE booking_id = ?',
    createdBookingId,
  );
  if (!booking) throw new Error('Booking could not be loaded after confirmation.');
  return booking;
}

export async function getUserBookingsWithDetails(userId: number): Promise<BookingDetails[]> {
  const db = await dbPromise;
  const bookings = await db.getAllAsync<Booking>(
    'SELECT * FROM Bookings WHERE user_id = ? ORDER BY booking_id DESC',
    userId,
  );

  const results: BookingDetails[] = [];
  for (const booking of bookings) {
    const flight = await db.getFirstAsync<Flight>(
      'SELECT * FROM Flights WHERE flight_id = ?',
      booking.flight_id,
    );
    if (!flight) continue;

    const passengers = await db.getAllAsync<
      Passenger & { seat_number: string; seat_class: SeatClass }
    >(
      `SELECT p.*, bp.seat_number, bp.seat_class
       FROM Booking_Passengers bp
       INNER JOIN Passengers p ON p.passenger_id = bp.passenger_id
       WHERE bp.booking_id = ?`,
      booking.booking_id,
    );

    const payment = await db.getFirstAsync<Payment>(
      'SELECT * FROM Payments WHERE booking_id = ? ORDER BY payment_id DESC LIMIT 1',
      booking.booking_id,
    );

    results.push({ booking, flight, passengers, payment: payment ?? null });
  }
  return results;
}

export async function cancelBookingTransaction(
  bookingId: number,
  cancellationFee: number,
): Promise<void> {
  const db = await dbPromise;
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    const booking = await db.getFirstAsync<Booking>(
      'SELECT * FROM Bookings WHERE booking_id = ?',
      bookingId,
    );
    if (!booking) throw new Error('Booking not found.');
    if (booking.status === 'CANCELLED') throw new Error('Booking is already cancelled.');

    const seatRows = await db.getAllAsync<{ id: number }>(
      'SELECT id FROM Booking_Passengers WHERE booking_id = ?',
      bookingId,
    );
    const seatCount = Math.max(1, seatRows.length);

    await db.runAsync(
      "UPDATE Bookings SET status = 'CANCELLED', cancellation_fee = ? WHERE booking_id = ?",
      cancellationFee,
      bookingId,
    );
    await db.runAsync(
      'UPDATE Flights SET available_seats = available_seats + ? WHERE flight_id = ?',
      seatCount,
      booking.flight_id,
    );
    await db.runAsync(
      "UPDATE Payments SET status = 'REFUNDED' WHERE booking_id = ?",
      bookingId,
    );

    const refund = Math.max(0, booking.total_price - cancellationFee);
    await db.runAsync(
      'INSERT INTO Notifications (user_id, title, message, is_read, created_at) VALUES (?, ?, ?, 0, ?)',
      booking.user_id,
      `Booking Cancelled (${booking.booking_ref})`,
      `Cancellation fee: $${cancellationFee.toFixed(2)}. Net refund: $${refund.toFixed(2)}.`,
      now,
    );
  });
}

export async function changeBookingClassTransaction(
  bookingId: number,
  newSeatClass: SeatClass,
  newTotalPrice: number,
): Promise<void> {
  const db = await dbPromise;
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    const booking = await db.getFirstAsync<Booking>(
      'SELECT * FROM Bookings WHERE booking_id = ?',
      bookingId,
    );
    if (!booking) throw new Error('Booking not found.');
    if (booking.status === 'CANCELLED') throw new Error('Cancelled bookings cannot be modified.');

    await db.runAsync(
      "UPDATE Bookings SET status = 'CHANGED', seat_class = ?, total_price = ? WHERE booking_id = ?",
      newSeatClass,
      newTotalPrice,
      bookingId,
    );
    await db.runAsync(
      'UPDATE Booking_Passengers SET seat_class = ? WHERE booking_id = ?',
      newSeatClass,
      bookingId,
    );
    await db.runAsync(
      'INSERT INTO Notifications (user_id, title, message, is_read, created_at) VALUES (?, ?, ?, 0, ?)',
      booking.user_id,
      `Booking Updated (${booking.booking_ref})`,
      `Cabin class updated to ${newSeatClass}. Updated total: $${newTotalPrice.toFixed(2)}.`,
      now,
    );
  });
}

export async function insertNotification(input: {
  userId: number;
  title: string;
  message: string;
}): Promise<void> {
  const db = await dbPromise;
  await db.runAsync(
    'INSERT INTO Notifications (user_id, title, message, is_read, created_at) VALUES (?, ?, ?, 0, ?)',
    input.userId,
    input.title,
    input.message,
    new Date().toISOString(),
  );
}

export async function getNotifications(userId: number): Promise<NotificationItem[]> {
  const db = await dbPromise;
  return db.getAllAsync<NotificationItem>(
    'SELECT * FROM Notifications WHERE user_id = ? ORDER BY notification_id DESC',
    userId,
  );
}

export async function markNotificationRead(notificationId: number): Promise<void> {
  const db = await dbPromise;
  await db.runAsync('UPDATE Notifications SET is_read = 1 WHERE notification_id = ?', notificationId);
}

export async function markAllNotificationsRead(userId: number): Promise<void> {
  const db = await dbPromise;
  await db.runAsync('UPDATE Notifications SET is_read = 1 WHERE user_id = ?', userId);
}
