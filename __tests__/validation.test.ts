import {
  validateFlightSearchInput,
  validateLoginInput,
  validatePassengerInput,
  validatePaymentInput,
  validateRegistrationInput,
  validateTwoFactorCode,
} from '../src/models/validation';

describe('Unit Test 1: Form Validation Model', () => {
  test('validates registration fields and password matching', () => {
    expect(
      validateRegistrationInput({
        fullName: 'Abdulahi Jama',
        email: 'abdulahi@bue.edu.eg',
        phone: '+201001234567',
        password: 'Password1',
        confirmPassword: 'Password1',
      }),
    ).toEqual({ valid: true });

    const mismatch = validateRegistrationInput({
      fullName: 'Abdulahi Jama',
      email: 'abdulahi@bue.edu.eg',
      phone: '+201001234567',
      password: 'Password1',
      confirmPassword: 'Password2',
    });
    expect(mismatch.valid).toBe(false);
    expect(mismatch.error).toMatch(/match/i);
  });

  test('validates login credentials and 2FA code', () => {
    expect(validateLoginInput('bad-email', 'secret').valid).toBe(false);
    expect(validateLoginInput('abdulahi@bue.edu.eg', 'Demo1234').valid).toBe(true);
    expect(validateTwoFactorCode('123456', '123456')).toEqual({ valid: true });
    expect(validateTwoFactorCode('000000', '123456').valid).toBe(false);
  });

  test('rejects identical departure/destination airports and invalid passenger/payment forms', () => {
    expect(validateFlightSearchInput({ from: 'CAI', to: 'cai', passengers: 1 }).valid).toBe(false);
    expect(
      validatePassengerInput({
        fullName: 'Abdulahi Jama',
        dob: '2002-05-14',
        passportNumber: 'A1234567',
        selectedSeats: ['2A'],
        requiredSeats: 1,
      }),
    ).toEqual({ valid: true });

    expect(
      validatePaymentInput({
        method: 'Credit Card',
        cardHolder: 'Abdulahi Jama',
        cardNumber: '4111222233334444',
        expiry: '12/28',
        cvv: '123',
      }),
    ).toEqual({ valid: true });

    expect(
      validatePaymentInput({
        method: 'Credit Card',
        cardHolder: 'Abdulahi Jama',
        cardNumber: '1234',
        expiry: '12/28',
        cvv: '123',
      }).valid,
    ).toBe(false);
  });
});
