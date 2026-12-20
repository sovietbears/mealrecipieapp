import { Injectable } from '@angular/core';
import { ShoppingListItem } from '../models/shopping-list.model';

/** Quote a CSV cell and neutralise spreadsheet formula injection. */
function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

@Injectable({ providedIn: 'root' })
export class ExportService {
  downloadCSV(items: ShoppingListItem[], checked: ReadonlySet<string>): void {
    const header = ['Aisle', 'Item', 'Quantity', 'Ticked', 'Recipes'].map(csvCell).join(',');
    const rows = items.map((i) =>
      [i.aisle, i.name, i.quantity, checked.has(i.key) ? 'yes' : 'no', i.recipes.join('; ')].map(csvCell).join(',')
    );
    // BOM so Excel opens UTF-8 (½, é) correctly.
    this.downloadBlob('\ufeff' + [header, ...rows].join('\r\n'), 'shopping-list.csv', 'text/csv;charset=utf-8');
  }

  /** Native share sheet on iPhone/iPad; returns false if unavailable or cancelled. */
  async share(data: { title: string; text?: string; url?: string }): Promise<'shared' | 'cancelled' | 'unsupported'> {
    if (typeof navigator === 'undefined' || !navigator.share) return 'unsupported';
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      return (e as DOMException)?.name === 'AbortError' ? 'cancelled' : 'unsupported';
    }
  }

  get canShare(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  }

  async copy(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  private downloadBlob(content: string, filename: string, type: string): void {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
