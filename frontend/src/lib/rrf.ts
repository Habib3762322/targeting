// Reciprocal Rank Fusion
export type RankedItem = {
  id: string;
  data: any;
};

export type RRFResult = {
  id: string;
  rrfScore: number;
  data: any;
  contributions: number[];
};

export function reciprocalRankFusion(
  rankedLists: RankedItem[][],
  weights: number[] = [],
  k: number = 60
): RRFResult[] {
  const scoreMap = new Map<
    string,
    { score: number; data: any; contributions: number[] }
  >();

  rankedLists.forEach((list, listIdx) => {
    const w = weights[listIdx] ?? 1;
    list.forEach((item, rank) => {
      const contribution = w / (k + rank + 1);
      const existing = scoreMap.get(item.id);
      if (existing) {
        existing.score += contribution;
        existing.contributions[listIdx] = contribution;
      } else {
        const contributions = new Array(rankedLists.length).fill(0);
        contributions[listIdx] = contribution;
        scoreMap.set(item.id, {
          score: contribution,
          data: item.data,
          contributions,
        });
      }
    });
  });

  return Array.from(scoreMap.entries())
    .map(([id, v]) => ({
      id,
      rrfScore: v.score,
      data: v.data,
      contributions: v.contributions,
    }))
    .sort((a, b) => b.rrfScore - a.rrfScore);
}