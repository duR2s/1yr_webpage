export const GALLERY_PASSCODE_STORAGE_KEY = 'anniversary_gallery_passcode_v1';
export const EXPECTED_LOGIN_DATE = '2025-12-18';

export function getCachedPasscode(): string {
  try {
    return window.localStorage.getItem(GALLERY_PASSCODE_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setCachedPasscode(passcode: string): void {
  try {
    window.localStorage.setItem(GALLERY_PASSCODE_STORAGE_KEY, passcode);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function clearCachedPasscode(): void {
  try {
    window.localStorage.removeItem(GALLERY_PASSCODE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
