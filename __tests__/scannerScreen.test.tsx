import { render, screen, userEvent } from '@testing-library/react-native';
import { useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import ScannerScreen from '../src/views/screens/ScannerScreen';

jest.mock('expo-camera', () => require('../test-utils/fakeCamera'));
jest.mock('expo-haptics');
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  router: { back: jest.fn() },
}));

const askForCamera = jest.fn();

function givePermission(permission: { granted: boolean; canAskAgain: boolean }) {
  jest
    .mocked(useCameraPermissions)
    .mockReturnValue([permission as any, askForCamera, jest.fn()]);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Unit Test 3: Boarding Pass QR Scanner Screen (Camera + Haptics)', () => {
  test('asks for camera permission when not yet granted', async () => {
    givePermission({ granted: false, canAskAgain: true });
    await render(<ScannerScreen onBack={jest.fn()} />);

    expect(screen.getByText('Camera permission needed')).toBeOnTheScreen();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Allow camera' }));
    expect(askForCamera).toHaveBeenCalledTimes(1);
  });

  test('verifies a scanned boarding pass and triggers success haptics', async () => {
    givePermission({ granted: true, canAskAgain: true });
    await render(<ScannerScreen onBack={jest.fn()} />);

    const user = userEvent.setup();
    await user.press(screen.getByTestId('fake-scan-boarding-pass'));

    expect(await screen.findByText('Verified Boarding Pass')).toBeOnTheScreen();
    expect(screen.getByText('Booking Ref: SB777101')).toBeOnTheScreen();
    expect(screen.getByText('Flight: MS777')).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  test('shows error message and triggers error haptics on empty QR code', async () => {
    givePermission({ granted: true, canAskAgain: true });
    await render(<ScannerScreen onBack={jest.fn()} />);

    const user = userEvent.setup();
    await user.press(screen.getByTestId('fake-scan-invalid'));

    expect(await screen.findByText('This QR code is empty.')).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Error,
    );
  });
});
