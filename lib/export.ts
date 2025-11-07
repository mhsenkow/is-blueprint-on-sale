type HistPt = { t: number; v: 0 | 1 };

export function exportToCSV(history: HistPt[]): string {
  const headers = "Timestamp,Date,Time,On Sale\n";
  const rows = history.map((pt) => {
    const date = new Date(pt.t);
    return `${pt.t},${date.toLocaleDateString()},${date.toLocaleTimeString()},${pt.v === 1 ? "Yes" : "No"}`;
  });
  return headers + rows.join("\n");
}

export function exportToJSON(
  history: HistPt[],
  currentData: { onSale: boolean; reasons: string[]; checkedAt: string; source: string } | null
): string {
  return JSON.stringify(
    {
      exportDate: new Date().toISOString(),
      currentStatus: currentData,
      history: history.map((pt) => ({
        timestamp: pt.t,
        date: new Date(pt.t).toISOString(),
        onSale: pt.v === 1,
      })),
    },
    null,
    2
  );
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

export function shareStatus(
  onSale: boolean,
  checkedAt: string,
  reasons: string[]
): void {
  const status = onSale ? "YES — Promo Active" : "NO — No Promo Detected";
  const text = `Is Blueprint On Sale? ${status}\n\nChecked: ${new Date(checkedAt).toLocaleString()}\n${reasons.length > 0 ? `Reasons: ${reasons.join(", ")}` : ""}\n\n${window.location.href}`;

  if (navigator.share) {
    navigator.share({
      title: "Is Blueprint On Sale?",
      text: text,
      url: window.location.href,
    }).catch(() => {
      // Fallback to clipboard if share fails
      copyToClipboard(text);
    });
  } else {
    // Fallback to clipboard
    copyToClipboard(text);
  }
}

