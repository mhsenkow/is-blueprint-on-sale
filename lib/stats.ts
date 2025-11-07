type HistPt = { t: number; v: 0 | 1 };

export interface SaleStats {
  currentDuration: number | null; // milliseconds
  longestSale: number; // milliseconds
  saleFrequency: number; // percentage (0-100)
  totalSaleTime: number; // milliseconds
  totalTime: number; // milliseconds
  typicalHours: string | null; // "10am-2pm" or null
  typicalDays: string | null; // "Mon-Wed" or null
}

export function calculateStats(history: HistPt[], currentOnSale: boolean): SaleStats {
  if (history.length === 0) {
    return {
      currentDuration: null,
      longestSale: 0,
      saleFrequency: 0,
      totalSaleTime: 0,
      totalTime: 0,
      typicalHours: null,
      typicalDays: null,
    };
  }

  // Calculate current sale duration
  let currentDuration: number | null = null;
  if (currentOnSale && history.length > 0) {
    const lastPoint = history[history.length - 1];
    if (lastPoint.v === 1) {
      // Find when current sale started
      for (let i = history.length - 2; i >= 0; i--) {
        if (history[i].v === 0) {
          currentDuration = lastPoint.t - history[i + 1].t;
          break;
        }
      }
      if (currentDuration === null) {
        // Sale has been active since first record
        currentDuration = lastPoint.t - history[0].t;
      }
    }
  }

  // Calculate longest sale duration
  let longestSale = 0;
  let currentSaleStart: number | null = null;
  for (let i = 0; i < history.length; i++) {
    if (history[i].v === 1 && currentSaleStart === null) {
      currentSaleStart = history[i].t;
    } else if (history[i].v === 0 && currentSaleStart !== null) {
      const duration = history[i].t - currentSaleStart;
      longestSale = Math.max(longestSale, duration);
      currentSaleStart = null;
    }
  }
  if (currentSaleStart !== null && history.length > 0) {
    const duration = history[history.length - 1].t - currentSaleStart;
    longestSale = Math.max(longestSale, duration);
  }

  // Calculate sale frequency
  let totalSaleTime = 0;
  const totalTime = history.length > 1 
    ? history[history.length - 1].t - history[0].t 
    : 0;

  for (let i = 1; i < history.length; i++) {
    if (history[i].v === 1) {
      totalSaleTime += history[i].t - history[i - 1].t;
    }
  }

  const saleFrequency = totalTime > 0 ? (totalSaleTime / totalTime) * 100 : 0;

  // Calculate typical hours (simplified - find most common hour range for sales)
  const saleHours: number[] = [];
  for (let i = 0; i < history.length; i++) {
    if (history[i].v === 1) {
      const date = new Date(history[i].t);
      saleHours.push(date.getHours());
    }
  }

  let typicalHours: string | null = null;
  if (saleHours.length > 0) {
    const hourCounts = new Map<number, number>();
    saleHours.forEach((h) => hourCounts.set(h, (hourCounts.get(h) || 0) + 1));
    const sortedHours = Array.from(hourCounts.entries()).sort((a, b) => b[1] - a[1]);
    if (sortedHours.length > 0) {
      const mostCommonHour = sortedHours[0][0];
      const formatHour = (h: number) => {
        if (h === 0) return "12am";
        if (h < 12) return `${h}am`;
        if (h === 12) return "12pm";
        return `${h - 12}pm`;
      };
      typicalHours = formatHour(mostCommonHour);
    }
  }

  // Calculate typical days (simplified)
  const saleDays: number[] = [];
  for (let i = 0; i < history.length; i++) {
    if (history[i].v === 1) {
      const date = new Date(history[i].t);
      saleDays.push(date.getDay());
    }
  }

  let typicalDays: string | null = null;
  if (saleDays.length > 0) {
    const dayCounts = new Map<number, number>();
    saleDays.forEach((d) => dayCounts.set(d, (dayCounts.get(d) || 0) + 1));
    const sortedDays = Array.from(dayCounts.entries()).sort((a, b) => b[1] - a[1]);
    if (sortedDays.length > 0) {
      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const mostCommonDay = sortedDays[0][0];
      typicalDays = dayNames[mostCommonDay];
    }
  }

  return {
    currentDuration,
    longestSale,
    saleFrequency,
    totalSaleTime,
    totalTime,
    typicalHours,
    typicalDays,
  };
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

