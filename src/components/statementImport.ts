import { parseCSV } from '../utils/csvParser';
import { openReview } from './importReview';
import { toast } from './toast';

let onOpenCallback: (() => void) | null = null;

export function bindImport(onOpen: () => void): void {
  onOpenCallback = onOpen;

  const zone   = document.getElementById('importZone');
  const input  = document.getElementById('fileInput') as HTMLInputElement;
  const miniBtn = document.getElementById('importMiniBtn');

  if (!zone || !input) return;

  // Click to open file picker
  zone.addEventListener('click', () => input.click());
  miniBtn?.addEventListener('click', (e) => { e.stopPropagation(); input.click(); });

  input.addEventListener('change', () => {
    if (input.files?.[0]) handleFile(input.files[0]);
    input.value = '';
  });

  // Drag and drop
  zone.addEventListener('dragover', e => {
    e.preventDefault();
    zone.classList.add('drag-over');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const file = e.dataTransfer?.files[0];
    if (file) handleFile(file);
  });
}

async function handleFile(file: File): Promise<void> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext !== 'csv' && ext !== 'txt') {
    toast('Please upload a CSV file. Most banks export CSV from Net Banking.', '⚠');
    return;
  }

  try {
    const text = await file.text();
    const { rows, bankName, skipped } = parseCSV(text);

    if (rows.length === 0) {
      toast('No valid transactions found. Check the CSV format.', '⚠');
      return;
    }

    toast(`Parsed ${rows.length} rows from ${bankName}${skipped > 0 ? ` (${skipped} skipped)` : ''}.`, '✓');
    openReview(rows, bankName, () => onOpenCallback?.());
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    toast('Parse error: ' + msg, '⚠');
  }
}

export function renderImportSection(hasData: boolean): string {
  if (hasData) {
    return `
      <div class="import-section has-data" id="importSection">
        <div class="import-summary">
          Statement import — <strong>drop a CSV anytime to add more</strong>
        </div>
        <button class="import-zone-mini" id="importMiniBtn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          Import CSV
        </button>
        <input type="file" id="fileInput" accept=".csv,.txt" style="display:none"/>
      </div>
    `;
  }

  return `
    <div class="import-section" id="importSection">
      <div class="import-zone" id="importZone" tabindex="0" role="button" aria-label="Import bank statement CSV">
        <div class="import-zone-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
        </div>
        <div class="import-zone-text">
          <div class="import-zone-title">Import bank statement</div>
          <div class="import-zone-sub">Drop your CSV here or click to browse — HDFC, SBI, ICICI, Kotak, Axis supported. Transactions are auto-categorized.</div>
        </div>
        <button class="btn btn-ghost btn-sm" style="flex-shrink:0">Browse</button>
      </div>
      <input type="file" id="fileInput" accept=".csv,.txt" style="display:none"/>
    </div>
  `;
}
