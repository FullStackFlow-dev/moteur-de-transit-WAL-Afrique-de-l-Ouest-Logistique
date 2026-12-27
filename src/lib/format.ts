export function formatNumber(value: number, maxFractionDigits = 0): string {
  return new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatXof(value: number): string {
  if (value >= 1_000_000_000) {
    return `${formatNumber(value / 1_000_000_000, 2)} Md XOF`;
  }
  if (value >= 1_000_000) {
    return `${formatNumber(value / 1_000_000, 1)} M XOF`;
  }
  return `${formatNumber(value)} XOF`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
