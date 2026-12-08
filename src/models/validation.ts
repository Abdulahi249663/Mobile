import { PaymentMethod } from './types';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[0-9\s-]{8,16}$/;
const DOB_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PASSPORT_REGEX = /^[A-Z0-9]{6,12}$/;
const EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/\d{2}$/;

export function validateRegistrationInput(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}): ValidationResult {
  if (!input.fullName.trim() || input.fullName.trim().length < 3) {
    return { valid: false, error: 'Please enter your full name (at least 3 characters).' };
  }
  if (!EMAIL_REGEX.test(input.email.trim())) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (!PHONE_REGEX.test(input.phone.trim())) {
    return { valid: false, error: 'Please enter a valid phone number (8–16 digits).' };
  }
  if (input.password.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long.' };
  }
  if (input.password !== input.confirmPassword) {
    return { valid: false, error: 'Passwords do not match.' };
  }
  return { valid: true };
}

export function validateLoginInput(email: string, password: string): ValidationResult {
  if (!EMAIL_REGEX.test(email.trim())) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (!password.trim()) {
    return { valid: false, error: 'Please enter your password.' };
  }
  return { valid: true };
}

export function validateTwoFactorCode(entered: string, expected: string): ValidationResult {
  const clean = entered.trim();
  if (!/^\d{6}$/.test(clean)) {
    return { valid: false, error: 'Enter the 6-digit verification code.' };
  }
  if (clean !== expected) {
    return { valid: false, error: 'Verification code does not match. Please try again.' };
  }
  return { valid: true };
}

export function validateFlightSearchInput(params: {
  from: string;
  to: string;
  passengers: number;
}): ValidationResult {
  if (
    params.from.trim() &&
    params.to.trim() &&
    params.from.trim().toLowerCase() === params.to.trim().toLowerCase()
  ) {
    return { valid: false, error: 'Departure and destination airports cannot be the same.' };
  }
  if (!Number.isInteger(params.passengers) || params.passengers < 1 || params.passengers > 6) {
    return { valid: false, error: 'Passengers must be between 1 and 6.' };
  }
  return { valid: true };
}

export function validatePassengerInput(input: {
  fullName: string;
  dob: string;
  passportNumber: string;
  selectedSeats: string[];
  requiredSeats: number;
}): ValidationResult {
  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    return { valid: false, error: 'Lead passenger full name is required.' };
  }
  if (!DOB_REGEX.test(input.dob.trim())) {
    return { valid: false, error: 'Date of birth must use YYYY-MM-DD format (e.g. 2001-05-14).' };
  }
  const parsedDate = new Date(input.dob.trim());
  if (Number.isNaN(parsedDate.getTime()) || parsedDate >= new Date()) {
    return { valid: false, error: 'Please enter a valid past date of birth.' };
  }
  if (!PASSPORT_REGEX.test(input.passportNumber.trim().toUpperCase())) {
    return {
      valid: false,
      error: 'Passport number must be 6–12 alphanumeric characters (no spaces).',
    };
  }
  if (input.selectedSeats.length !== input.requiredSeats) {
    return {
      valid: false,
      error: `Please select ${input.requiredSeats} seat${input.requiredSeats > 1 ? 's' : ''} on the cabin map.`,
    };
  }
  return { valid: true };
}

export function validatePaymentInput(input: {
  method: PaymentMethod;
  cardHolder: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
}): ValidationResult {
  if (input.method === 'Mobile Wallet') {
    if (!input.cardHolder.trim()) {
      return { valid: false, error: 'Enter the wallet account name or phone.' };
    }
    return { valid: true };
  }

  if (!input.cardHolder.trim() || input.cardHolder.trim().length < 3) {
    return { valid: false, error: 'Enter the cardholder name.' };
  }
  const digits = input.cardNumber.replace(/\s+/g, '');
  if (!/^\d{16}$/.test(digits)) {
    return { valid: false, error: 'Card number must be 16 digits.' };
  }
  if (!EXPIRY_REGEX.test(input.expiry.trim())) {
    return { valid: false, error: 'Expiry date must use MM/YY format.' };
  }
  if (!/^\d{3,4}$/.test(input.cvv.trim())) {
    return { valid: false, error: 'CVV must be 3 or 4 digits.' };
  }
  return { valid: true };
}
