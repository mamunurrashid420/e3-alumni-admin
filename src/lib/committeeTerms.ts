import type { CommitteeTerm } from '@/types/api';

/** Today as YYYY-MM-DD in the browser's local time, comparable with the API's term dates. */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function hasEnded(term: CommitteeTerm): boolean {
  return term.ends_on < todayIso();
}

/** Posts whose holders sign membership certificates. */
export const SIGNATORY_POSTS = ['President', 'Secretary General'];
