const dayMs = 86_400_000;

export function dayKey(now: number) {
  return new Date(now).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / dayMs;
}

// Bornes UTC semi-ouvertes. Un abonnement du 31 passe au dernier jour des mois courts.
export function monthlyCycle(day: string, anchor = 1) {
  const date = new Date(day);
  function boundary(offset: number) {
    const year = date.getUTCFullYear(), month = date.getUTCMonth() + offset;
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return dayKey(Date.UTC(year, month, Math.min(last, anchor)));
  }
  const offset = boundary(0) > day ? -1 : 0;
  return { start: boundary(offset), end: boundary(offset + 1) };
}

export type Cycle = ReturnType<typeof monthlyCycle>;

export function cloudflareCycle(day: string, previous?: Cycle) {
  if (previous && previous.start <= day && day < previous.end) return previous;
  const configured = Number(process.env.FUGACE_CLOUDFLARE_BILLING_DAY);
  const known = previous ? Math.max(Number(previous.start.slice(-2)), Number(previous.end.slice(-2))) : 1;
  return monthlyCycle(day, Number.isInteger(configured) && configured >= 1 && configured <= 31 ? configured : known);
}
