
export function calculateNextRecurrenceDates(baseDateString, frequency, offRule) {
  if (!baseDateString || frequency === 'One Time') {
    return [];
  }

  const baseDate = new Date(baseDateString + 'T00:00:00');
  if (isNaN(baseDate.getTime())) return [];

  const results = [];
  const count = 4;

  for (let i = 1; i <= count; i++) {
    const nextDate = new Date(baseDate);

    switch (frequency) {
      case 'Daily':
        nextDate.setDate(baseDate.getDate() + i);
        break;
      case 'Weekly':
        nextDate.setDate(baseDate.getDate() + i * 7);
        break;
      case 'Monthly':
        nextDate.setMonth(baseDate.getMonth() + i);
        break;
      case 'Quarterly':
        nextDate.setMonth(baseDate.getMonth() + i * 3);
        break;
      case 'Fourth-Quarterly':
        nextDate.setMonth(baseDate.getMonth() + i * 4);
        break;
      case 'Yearly':
        nextDate.setFullYear(baseDate.getFullYear() + i);
        break;
      default:
        nextDate.setDate(baseDate.getDate() + i * 7);
    }

    const formatted = nextDate.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const dayName = nextDate.toLocaleDateString('en-US', { weekday: 'short' });

    results.push({
      dateStr: nextDate.toISOString().slice(0, 10),
      label: `${formatted} (${dayName})`
    });
  }

  return results;
}
