'use server';

import { revalidatePath } from 'next/cache';
import { savePreferences as savePrefs } from '@/lib/preferences';
import type { UserPreferences } from '@/types';

export async function saveUserPreferences(prefs: Partial<UserPreferences>) {
  await savePrefs(prefs);
  revalidatePath('/settings');
  revalidatePath('/ledger');
}
