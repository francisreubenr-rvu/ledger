import { getPreferences } from '@/lib/preferences';
import { SettingsForm } from './SettingsForm';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const prefs = await getPreferences();
  return (
    <main className="mx-auto flex w-full max-w-[600px] flex-col gap-6 px-4 py-10 sm:px-8">
      <h1 className="font-display text-[28px] font-medium italic text-ink">Settings</h1>
      <SettingsForm initial={prefs} />
    </main>
  );
}
