import type { Transaction, Settings } from './types';
import { loadTransactions, saveTransactions, loadSettings, saveSettings } from './storage';

export let transactions: Transaction[] = loadTransactions();
export let settings: Settings = loadSettings();

export function persistTransactions(): void {
  saveTransactions(transactions);
}

export function persistSettings(): void {
  saveSettings(settings);
}
