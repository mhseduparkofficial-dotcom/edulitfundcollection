export function formatCurrency(amount: number | null | undefined, symbol = '₹'): string {
  const num = Number(amount || 0);
  return `${symbol}${num.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompactCurrency(amount: number | null | undefined, symbol = '₹'): string {
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}${symbol}${(abs / 1e7).toFixed(abs % 1e7 === 0 ? 0 : 1)}Cr`;
  if (abs >= 1e5) return `${sign}${symbol}${(abs / 1e5).toFixed(abs % 1e5 === 0 ? 0 : 1)}L`;
  if (abs >= 1e3) return `${sign}${symbol}${(abs / 1e3).toFixed(abs % 1e3 === 0 ? 0 : 1)}k`;
  return `${sign}${symbol}${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatPdfCurrency(amount: number | null | undefined): string {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
