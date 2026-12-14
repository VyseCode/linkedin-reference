export function computeJobMatch(userSkills: string[], jobSkills: string[]): number {
  if (jobSkills.length === 0) return 50;
  const norm = (s: string) => s.trim().toLowerCase();
  const mine = new Set(userSkills.map(norm));
  const hits = jobSkills.filter((s) => mine.has(norm(s))).length;
  const ratio = hits / jobSkills.length;
  // Base 20 for applying at all, up to 100 for a perfect skill overlap.
  return Math.round(20 + ratio * 80);
}

export function matchLabel(score: number): string {
  if (score >= 85) return "Excellent match";
  if (score >= 65) return "Strong match";
  if (score >= 45) return "Good match";
  return "Worth a look";
}
