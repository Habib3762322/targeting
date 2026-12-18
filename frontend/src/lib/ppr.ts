import type { KnowledgeGraph } from './kg-engine';

export function runPPR(
  kg: KnowledgeGraph,
  seedIds: string[],
  iterations = 20,
  damping = 0.85
): Map<string, number> {
  // ساخت لیست مجاورت
  const adj = new Map<string, Array<{ id: string; weight: number }>>();
  for (const edge of kg.edges) {
    if (!adj.has(edge.source)) adj.set(edge.source, []);
    if (!adj.has(edge.target)) adj.set(edge.target, []);
    adj.get(edge.source)!.push({ id: edge.target, weight: edge.weight });
    adj.get(edge.target)!.push({ id: edge.source, weight: edge.weight });
  }

  const seedSet = new Set(seedIds);
  const numNodes = Math.max(kg.concepts.length, 1);

  // مقدار اولیه
  const p = new Map<string, number>();
  for (const c of kg.concepts) {
    p.set(c.id, seedSet.has(c.id) ? 1.0 : 0.0);
  }
  const sum = Array.from(p.values()).reduce((a, b) => a + b, 0);
  if (sum > 0) {
    for (const key of Array.from(p.keys())) {
      p.set(key, p.get(key)! / sum);
    }
  }

  // تکرار
  for (let iter = 0; iter < iterations; iter++) {
    const newP = new Map<string, number>();
    for (const c of kg.concepts) {
      const restart = seedSet.has(c.id) ? (1 - damping) / numNodes : 0;
      let contrib = 0;
      const neighbors = adj.get(c.id) || [];
      for (const n of neighbors) {
        const neighborList = adj.get(n.id) || [];
        const total = neighborList.reduce((s, e) => s + e.weight, 0);
        if (total > 0) {
          contrib += (p.get(n.id) || 0) * (n.weight / total);
        }
      }
      newP.set(c.id, restart + damping * contrib);
    }
    for (const key of Array.from(p.keys())) {
      p.set(key, newP.get(key) || 0);
    }
  }

  // امتیاز هر فایل = مجموع امتیاز PPR مفاهیم آن فایل (وزن‌دار با فراوانی)
  const fileScores = new Map<string, number>();
  for (const concept of kg.concepts) {
    const score = p.get(concept.id) || 0;
    if (score <= 0) continue;
    for (const f of concept.files) {
      fileScores.set(
        f.fileNumber,
        (fileScores.get(f.fileNumber) || 0) + score * f.count
      );
    }
  }

  return fileScores;
}