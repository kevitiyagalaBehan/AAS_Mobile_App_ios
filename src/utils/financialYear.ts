import { AdviserFinancialYear } from "../navigation/types";

// Australian financial years run 1 July to 30 June and are named by the year they end:
// FY27 is 1 Jul 2026 to 30 Jun 2027.
export const currentFyEndYear = (date = new Date()) =>
  date.getMonth() < 6 ? date.getFullYear() : date.getFullYear() + 1;

// End year from a label: "FY27", "FY2027", "2026/27", "2026-2027"
const endYearFromLabel = (label: string): number | null => {
  const fy = label.trim().match(/^FY\s*(\d{4}|\d{2})$/i);
  if (fy) return fy[1].length === 2 ? 2000 + Number(fy[1]) : Number(fy[1]);

  const range = label.match(/(\d{4})\s*[/-]\s*(\d{4}|\d{2})/);
  if (!range) return null;

  const start = Number(range[1]);
  if (range[2].length === 4) return Number(range[2]);
  const end = Math.floor(start / 100) * 100 + Number(range[2]);
  return end > start ? end : end + 100;
};

// From the id when it looks like a year, otherwise from the label
export const fyEndYear = (fy: AdviserFinancialYear): number | null => {
  if (fy.id >= 2000 && fy.id <= 2100) return fy.id;
  return endYearFromLabel(fy.label);
};

// The previous and current year, oldest first. Every year the server sent when
// none of them can be read.
export const getToggleYears = (
  available: AdviserFinancialYear[],
  today = new Date()
): AdviserFinancialYear[] => {
  const current = currentFyEndYear(today);
  const shown = available
    .filter((fy) => {
      const end = fyEndYear(fy);
      return end === current || end === current - 1;
    })
    .sort((a, b) => (fyEndYear(a) ?? 0) - (fyEndYear(b) ?? 0));

  return shown.length > 0 ? shown : available;
};

export const findCurrentYear = (
  available: AdviserFinancialYear[],
  today = new Date()
) => available.find((fy) => fyEndYear(fy) === currentFyEndYear(today)) ?? null;
