import type { Deadline, RouteResult } from "@/shared/types/eob";

const INTERNAL_APPEAL_DAYS = 180;
const NSA_DISPUTE_DAYS = 120;

function addDays(isoDate: string, days: number): string {
  const date = new Date(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysUntil(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(isoDate);
  due.setHours(0, 0, 0, 0);
  return Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeDeadlines(
  route: RouteResult,
  serviceDateStart?: string,
  denialDate?: string,
): Deadline[] {
  const anchor = denialDate ?? serviceDateStart;
  if (!anchor) return [];

  const deadlines: Deadline[] = [];

  if (route.fixType === "appeal") {
    const dueDate = addDays(anchor, INTERNAL_APPEAL_DAYS);
    deadlines.push({
      type: "internal_appeal",
      label: "Typical internal appeal window",
      dueDate,
      daysRemaining: daysUntil(dueDate),
    });
  }

  if (route.fixType === "nsa_dispute") {
    const dueDate = addDays(anchor, NSA_DISPUTE_DAYS);
    deadlines.push({
      type: "nsa_dispute",
      label: "No Surprises Act dispute window (approx.)",
      dueDate,
      daysRemaining: daysUntil(dueDate),
    });
  }

  return deadlines;
}
