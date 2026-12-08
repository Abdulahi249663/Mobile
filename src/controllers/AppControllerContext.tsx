import React, { createContext, PropsWithChildren, useCallback, useContext, useEffect, useState } from 'react';
import {
  cancelBookingTransaction,
  changeBookingClassTransaction,
  createBookingTransaction,
  findUserByEmail,
  findUserById,
  getFlightById,
  getNotifications,
  getOccupiedSeatsForFlight,
  getUserBookingsWithDetails,
  hashPassword,
  initializeDatabase,
  insertNotification,
  insertUser,
  markAllNotificationsRead,
  markNotificationRead,
  markUserVerified,
  queryFlights,
  updateFlightCapacity,
  updateFlightStatus,
} from '@/models/database';
import { calculateBookingTotal, calculateCancellationFee } from '@/models/pricing';
import {
  Booking,
  BookingDetails,
  Flight,
  FlightSearchParams,
  FlightStatus,
  NotificationItem,
  PaymentMethod,
  SeatClass,
  User,
} from '@/models/types';
import {
  validateFlightSearchInput,
  validateLoginInput,
  validatePassengerInput,
  validatePaymentInput,
  validateRegistrationInput,
  validateTwoFactorCode,
} from '@/models/validation';
import {
  errorFeedback,
  findNearestDepartureAirport,
  NearestAirportResult,
  successFeedback,
  tapFeedback,
} from '@/services/deviceService';
import {
  clearAuthSession,
  getAuthSession,
  loadSearchPrefs,
  saveAuthSession,
  saveSearchPrefs,
} from '@/services/secureStorage';

export interface PendingBookingDraft {
  flight: Flight;
  passengers: number;
  passengerName: string;
  dob: string;
  passportNumber: string;
  selectedSeats: string[];
  seatClass: SeatClass;
  baggageKg: number;
  totalPrice: number;
}

interface PendingTwoFactor {
  user: User;
  expectedCode: string;
}

interface AppControllerValue {
  ready: boolean;
  loading: boolean;
  error: string | null;
  clearError: () => void;

  // Auth state
  currentUser: User | null;
  pendingTwoFactor: PendingTwoFactor | null;
  register: (input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
  }) => Promise<boolean>;
  verifyTwoFactor: (code: string) => Promise<boolean>;
  cancelTwoFactor: () => void;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;

  // Flight search & selection state
  flights: Flight[];
  searchParams: FlightSearchParams;
  nearestAirport: NearestAirportResult | null;
  searchFlights: (params: FlightSearchParams) => Promise<boolean>;
  detectNearestAirport: () => Promise<NearestAirportResult | null>;
  getFlightDetails: (flightId: number) => Promise<Flight | null>;
  getOccupiedSeats: (flightId: number) => Promise<string[]>;

  // Booking & payment draft
  bookingDraft: PendingBookingDraft | null;
  prepareBookingDraft: (input: {
    flight: Flight;
    passengers: number;
    passengerName: string;
    dob: string;
    passportNumber: string;
    selectedSeats: string[];
    seatClass: SeatClass;
    baggageKg: number;
  }) => boolean;
  completePaymentAndBook: (payment: {
    method: PaymentMethod;
    cardHolder: string;
    cardNumber: string;
    expiry: string;
    cvv: string;
  }) => Promise<Booking | null>;

  // Bookings management
  bookings: BookingDetails[];
  refreshBookings: () => Promise<void>;
  changeBookingClass: (bookingId: number, newClass: SeatClass) => Promise<boolean>;
  cancelBooking: (bookingId: number) => Promise<boolean>;

  // Notifications
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (notificationId: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;

  // Admin operations (Use Cases 1 & 4)
  adminUpdateFlight: (
    flightId: number,
    availableSeats: number,
    status: FlightStatus,
  ) => Promise<boolean>;
  adminSendAlert: (title: string, message: string) => Promise<boolean>;
}

const AppControllerContext = createContext<AppControllerValue | null>(null);

export function AppControllerProvider({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [pendingTwoFactor, setPendingTwoFactor] = useState<PendingTwoFactor | null>(null);

  const [flights, setFlights] = useState<Flight[]>([]);
  const [searchParams, setSearchParams] = useState<FlightSearchParams>({
    from: '',
    to: '',
    date: '',
    passengers: 1,
    seatClass: 'All',
  });
  const [nearestAirport, setNearestAirport] = useState<NearestAirportResult | null>(null);

  const [bookingDraft, setBookingDraft] = useState<PendingBookingDraft | null>(null);
  const [bookings, setBookings] = useState<BookingDetails[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const clearError = useCallback(() => setError(null), []);

  const loadUserData = useCallback(async (userId: number) => {
    const [userBookings, userNotifs] = await Promise.all([
      getUserBookingsWithDetails(userId),
      getNotifications(userId),
    ]);
    setBookings(userBookings);
    setNotifications(userNotifs);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await initializeDatabase();
        const [initialFlights, prefs, savedUserId] = await Promise.all([
          queryFlights({}),
          loadSearchPrefs(),
          getAuthSession(),
        ]);

        if (!active) return;
        setFlights(initialFlights);
        if (prefs) {
          setSearchParams((prev) => ({
            ...prev,
            from: prefs.lastFrom,
            to: prefs.lastTo,
          }));
        }

        if (savedUserId) {
          const user = await findUserById(savedUserId);
          if (user && user.is_verified === 1 && active) {
            setCurrentUser(user);
            await loadUserData(user.user_id);
          }
        }
      } catch (e) {
        if (active) {
          setError(e instanceof Error ? e.message : 'Failed to initialize local database.');
        }
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadUserData]);

  const register = useCallback(
    async (input: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      confirmPassword: string;
    }): Promise<boolean> => {
      setError(null);
      const check = validateRegistrationInput(input);
      if (!check.valid) {
        setError(check.error ?? 'Invalid registration details.');
        await errorFeedback();
        return false;
      }

      setLoading(true);
      try {
        const existing = await findUserByEmail(input.email);
        if (existing) {
          setError('An account with this email already exists. Please sign in.');
          await errorFeedback();
          return false;
        }
        const user = await insertUser(input);
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        setPendingTwoFactor({ user, expectedCode: otp });
        await tapFeedback();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Registration failed. Please try again.');
        await errorFeedback();
        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const verifyTwoFactor = useCallback(
    async (code: string): Promise<boolean> => {
      setError(null);
      if (!pendingTwoFactor) {
        setError('No pending verification found.');
        return false;
      }
      const check = validateTwoFactorCode(code, pendingTwoFactor.expectedCode);
      if (!check.valid) {
        setError(check.error ?? 'Invalid verification code.');
        await errorFeedback();
        return false;
      }

      setLoading(true);
      try {
        await markUserVerified(pendingTwoFactor.user.user_id);
        const verifiedUser = await findUserById(pendingTwoFactor.user.user_id);
        if (!verifiedUser) throw new Error('Account lookup failed after verification.');
        await saveAuthSession(verifiedUser.user_id);
        setCurrentUser(verifiedUser);
        setPendingTwoFactor(null);
        await loadUserData(verifiedUser.user_id);
        await successFeedback();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not complete 2FA verification.');
        await errorFeedback();
        return false;
      } finally {
        setLoading(false);
      }
    },
    [pendingTwoFactor, loadUserData],
  );

  const cancelTwoFactor = useCallback(() => {
    setPendingTwoFactor(null);
    setError(null);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setError(null);
      const check = validateLoginInput(email, password);
      if (!check.valid) {
        setError(check.error ?? 'Invalid credentials.');
        await errorFeedback();
        return false;
      }

      setLoading(true);
      try {
        const user = await findUserByEmail(email);
        if (!user || user.password_hash !== hashPassword(password)) {
          setError('Incorrect email or password.');
          await errorFeedback();
          return false;
        }
        if (user.is_verified === 0) {
          const otp = String(Math.floor(100000 + Math.random() * 900000));
          setPendingTwoFactor({ user, expectedCode: otp });
          setError('Account pending 2FA verification. Enter the verification code below.');
          return false;
        }

        await saveAuthSession(user.user_id);
        setCurrentUser(user);
        await loadUserData(user.user_id);
        await successFeedback();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unable to sign in right now.');
        await errorFeedback();
        return false;
      } finally {
        setLoading(false);
      }
    },
    [loadUserData],
  );

  const logout = useCallback(async () => {
    await clearAuthSession();
    setCurrentUser(null);
    setBookings([]);
    setNotifications([]);
    setBookingDraft(null);
    setError(null);
    await tapFeedback();
  }, []);

  const searchFlights = useCallback(async (params: FlightSearchParams): Promise<boolean> => {
    setError(null);
    const check = validateFlightSearchInput(params);
    if (!check.valid) {
      setError(check.error ?? 'Invalid search filters.');
      await errorFeedback();
      return false;
    }

    setLoading(true);
    try {
      setSearchParams(params);
      const results = await queryFlights(params);
      setFlights(results);
      await saveSearchPrefs({ lastFrom: params.from, lastTo: params.to });
      await tapFeedback();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Flight search failed.');
      await errorFeedback();
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const detectNearestAirport = useCallback(async (): Promise<NearestAirportResult | null> => {
    setError(null);
    setLoading(true);
    try {
      const all = flights.length > 0 ? flights : await queryFlights({});
      const result = await findNearestDepartureAirport(all);
      setNearestAirport(result);
      await successFeedback();
      return result;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not access device location.');
      await errorFeedback();
      return null;
    } finally {
      setLoading(false);
    }
  }, [flights]);

  const getFlightDetails = useCallback(async (flightId: number): Promise<Flight | null> => {
    try {
      return await getFlightById(flightId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load flight details.');
      return null;
    }
  }, []);

  const getOccupiedSeats = useCallback(async (flightId: number): Promise<string[]> => {
    try {
      return await getOccupiedSeatsForFlight(flightId);
    } catch {
      return [];
    }
  }, []);

  const prepareBookingDraft = useCallback(
    (input: {
      flight: Flight;
      passengers: number;
      passengerName: string;
      dob: string;
      passportNumber: string;
      selectedSeats: string[];
      seatClass: SeatClass;
      baggageKg: number;
    }): boolean => {
      setError(null);
      const check = validatePassengerInput({
        fullName: input.passengerName,
        dob: input.dob,
        passportNumber: input.passportNumber,
        selectedSeats: input.selectedSeats,
        requiredSeats: input.passengers,
      });
      if (!check.valid) {
        setError(check.error ?? 'Please check passenger details.');
        errorFeedback();
        return false;
      }

      const totals = calculateBookingTotal({
        baseTicketPrice: input.flight.ticket_price,
        seatClass: input.seatClass,
        passengers: input.passengers,
        baggageKg: input.baggageKg,
      });

      setBookingDraft({
        ...input,
        totalPrice: totals.total,
      });
      tapFeedback();
      return true;
    },
    [],
  );

  const refreshBookings = useCallback(async () => {
    if (!currentUser) return;
    await loadUserData(currentUser.user_id);
  }, [currentUser, loadUserData]);

  const completePaymentAndBook = useCallback(
    async (payment: {
      method: PaymentMethod;
      cardHolder: string;
      cardNumber: string;
      expiry: string;
      cvv: string;
    }): Promise<Booking | null> => {
      setError(null);
      if (!currentUser) {
        setError('Please sign in to complete your booking.');
        return null;
      }
      if (!bookingDraft) {
        setError('No active booking draft found. Please select a flight again.');
        return null;
      }

      const check = validatePaymentInput(payment);
      if (!check.valid) {
        setError(check.error ?? 'Payment validation failed.');
        await errorFeedback();
        return null;
      }

      setLoading(true);
      try {
        const booking = await createBookingTransaction({
          userId: currentUser.user_id,
          flightId: bookingDraft.flight.flight_id,
          passengerName: bookingDraft.passengerName,
          dob: bookingDraft.dob,
          passportNumber: bookingDraft.passportNumber,
          seats: bookingDraft.selectedSeats,
          seatClass: bookingDraft.seatClass,
          baggageKg: bookingDraft.baggageKg,
          totalPrice: bookingDraft.totalPrice,
          paymentMethod: payment.method,
        });
        setBookingDraft(null);
        const [updatedFlights] = await Promise.all([
          queryFlights(searchParams),
          loadUserData(currentUser.user_id),
        ]);
        setFlights(updatedFlights);
        await successFeedback();
        return booking;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Payment failed while saving booking.');
        await errorFeedback();
        return null;
      } finally {
        setLoading(false);
      }
    },
    [currentUser, bookingDraft, searchParams, loadUserData],
  );

  const changeBookingClass = useCallback(
    async (bookingId: number, newClass: SeatClass): Promise<boolean> => {
      if (!currentUser) return false;
      setError(null);
      setLoading(true);
      try {
        const target = bookings.find((b) => b.booking.booking_id === bookingId);
        if (!target) throw new Error('Booking not found.');
        const paxCount = Math.max(1, target.passengers.length);
        const recalculated = calculateBookingTotal({
          baseTicketPrice: target.flight.ticket_price,
          seatClass: newClass,
          passengers: paxCount,
          baggageKg: target.booking.baggage_kg,
        });
        await changeBookingClassTransaction(bookingId, newClass, recalculated.total);
        await loadUserData(currentUser.user_id);
        await successFeedback();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unable to update booking.');
        await errorFeedback();
        return false;
      } finally {
        setLoading(false);
      }
    },
    [currentUser, bookings, loadUserData],
  );

  const cancelBooking = useCallback(
    async (bookingId: number): Promise<boolean> => {
      if (!currentUser) return false;
      setError(null);
      setLoading(true);
      try {
        const target = bookings.find((b) => b.booking.booking_id === bookingId);
        if (!target) throw new Error('Booking not found.');
        const { fee } = calculateCancellationFee(target.booking.total_price);
        await cancelBookingTransaction(bookingId, fee);
        const [updatedFlights] = await Promise.all([
          queryFlights(searchParams),
          loadUserData(currentUser.user_id),
        ]);
        setFlights(updatedFlights);
        await successFeedback();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Cancellation failed.');
        await errorFeedback();
        return false;
      } finally {
        setLoading(false);
      }
    },
    [currentUser, bookings, searchParams, loadUserData],
  );

  const markAsRead = useCallback(
    async (notificationId: number) => {
      if (!currentUser) return;
      await markNotificationRead(notificationId);
      setNotifications(await getNotifications(currentUser.user_id));
      await tapFeedback();
    },
    [currentUser],
  );

  const markAllAsRead = useCallback(async () => {
    if (!currentUser) return;
    await markAllNotificationsRead(currentUser.user_id);
    setNotifications(await getNotifications(currentUser.user_id));
    await tapFeedback();
  }, [currentUser]);

  const adminUpdateFlight = useCallback(
    async (flightId: number, availableSeats: number, status: FlightStatus): Promise<boolean> => {
      setError(null);
      if (!Number.isInteger(availableSeats) || availableSeats < 0 || availableSeats > 300) {
        setError('Seat capacity must be an integer between 0 and 300.');
        await errorFeedback();
        return false;
      }
      setLoading(true);
      try {
        await updateFlightCapacity(flightId, availableSeats);
        await updateFlightStatus(flightId, status);
        const refreshed = await queryFlights(searchParams);
        setFlights(refreshed);
        if (currentUser) {
          const flight = refreshed.find((f) => f.flight_id === flightId);
          await insertNotification({
            userId: currentUser.user_id,
            title: `Flight Update: ${flight?.flight_number ?? ''}`,
            message: `Status changed to ${status} • Available seats updated to ${availableSeats}.`,
          });
          setNotifications(await getNotifications(currentUser.user_id));
        }
        await successFeedback();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Admin update failed.');
        await errorFeedback();
        return false;
      } finally {
        setLoading(false);
      }
    },
    [currentUser, searchParams],
  );

  const adminSendAlert = useCallback(
    async (title: string, message: string): Promise<boolean> => {
      setError(null);
      if (!currentUser) return false;
      if (!title.trim() || !message.trim()) {
        setError('Notification title and message cannot be empty.');
        await errorFeedback();
        return false;
      }
      await insertNotification({
        userId: currentUser.user_id,
        title: title.trim(),
        message: message.trim(),
      });
      setNotifications(await getNotifications(currentUser.user_id));
      await successFeedback();
      return true;
    },
    [currentUser],
  );

  const unreadCount = notifications.filter((n) => n.is_read === 0).length;

  return (
    <AppControllerContext.Provider
      value={{
        ready,
        loading,
        error,
        clearError,
        currentUser,
        pendingTwoFactor,
        register,
        verifyTwoFactor,
        cancelTwoFactor,
        login,
        logout,
        flights,
        searchParams,
        nearestAirport,
        searchFlights,
        detectNearestAirport,
        getFlightDetails,
        getOccupiedSeats,
        bookingDraft,
        prepareBookingDraft,
        completePaymentAndBook,
        bookings,
        refreshBookings,
        changeBookingClass,
        cancelBooking,
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        adminUpdateFlight,
        adminSendAlert,
      }}
    >
      {children}
    </AppControllerContext.Provider>
  );
}

export function useAppController(): AppControllerValue {
  const ctx = useContext(AppControllerContext);
  if (!ctx) throw new Error('useAppController must be used inside AppControllerProvider');
  return ctx;
}
