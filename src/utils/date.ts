import {
  format,
  isToday,
  isYesterday,
  parseISO,
  startOfDay,
  startOfMonth,
  endOfMonth,
} from 'date-fns';

export function getLocalDateString(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function getLocalMonthPrefix(date: Date = new Date()): string {
  return format(date, 'yyyy-MM');
}

export function getCurrentMonthBounds(date: Date = new Date()): {
  startDate: string;
  endDate: string;
} {
  return {
    startDate: format(startOfMonth(date), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(date), 'yyyy-MM-dd'),
  };
}

export function parseLocalDate(dateString: string): Date {
  // Parse YYYY-MM-DD safely in local timezone without UTC shift
  return startOfDay(parseISO(dateString));
}

export function formatExpenseDateHeader(dateString: string): string {
  const parsed = parseLocalDate(dateString);
  if (isToday(parsed)) {
    return 'Today';
  }
  if (isYesterday(parsed)) {
    return 'Yesterday';
  }
  return format(parsed, 'EEE, dd MMM yyyy');
}

export function formatShortDate(dateString: string): string {
  const parsed = parseLocalDate(dateString);
  if (isToday(parsed)) {
    return 'Today';
  }
  if (isYesterday(parsed)) {
    return 'Yesterday';
  }
  return format(parsed, 'dd MMM');
}

export function formatFullDisplayDate(date: Date = new Date()): string {
  return format(date, 'EEEE, dd MMMM');
}

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}
