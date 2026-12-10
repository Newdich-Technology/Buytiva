import { THEME_PREFERENCE_STORAGE_KEY } from '../constants/cookieConsent.js';

export type ThemeMode = 'light' | 'dark' | 'system';
type ThemeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function readThemePreference(storage: ThemeStorage): ThemeMode | null {
	const value = storage.getItem(THEME_PREFERENCE_STORAGE_KEY);
	return value === 'light' || value === 'dark' || value === 'system' ? value : null;
}

export function saveThemePreference(storage: ThemeStorage, mode: ThemeMode): void {
	storage.setItem(THEME_PREFERENCE_STORAGE_KEY, mode);
}

export function resolveThemePreference(mode: ThemeMode, systemPrefersDark: boolean): 'light' | 'dark' {
	if (mode !== 'system') return mode;
	return systemPrefersDark ? 'dark' : 'light';
}
