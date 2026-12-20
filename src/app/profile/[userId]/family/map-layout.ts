import type { FamilyEdge, WebsiteFamily } from "@/lib/profile";

export type Point = { x: number; y: number };
export type Bounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};
export type Route = {
  type: FamilyEdge["type"];
  points: Point[];
};

export const lineStyles = {
  adoption: {
    label: "Adoption",
    verb: "adopted",
    ink: "#6acafa",
    dash: [6, 6],
  },
  marriage: { label: "Marriage", verb: "married", ink: "#f881ae", dash: [] },
} as const;

const generationStep = 150;
const personStep = 142;

export function layoutFamily({ members, edges }: WebsiteFamily) {
  const byGeneration = new Map<number, string[]>();
  const generations = new Map(
    members.map(({ id, generation }) => [id, generation]),
  );
  const spouses = new Map<string, string>();
  const parents = new Map<string, string>();
  for (const { from, to, type } of edges) {
    if (type === "adoption") parents.set(to, from);
    else if (generations.get(from) === generations.get(to)) {
      spouses.set(from, to);
      spouses.set(to, from);
    }
  }
  for (const { id, generation } of members) {
    const row = byGeneration.get(generation) ?? [];
    row.push(id);
    byGeneration.set(generation, row);
  }

  const stations = new Map<string, Point>();
  const rows = [...byGeneration].sort(([a], [b]) => a - b);
  for (const [generation, ids] of rows) {
    const placed = new Set<string>();
    const households: string[][] = [];
    for (const id of ids) {
      if (placed.has(id)) continue;
      const spouse = spouses.get(id);
      const household = spouse && !placed.has(spouse) ? [id, spouse] : [id];
      households.push(household);
      for (const member of household) placed.add(member);
    }

    function parentPosition(household: string[]) {
      const positions = household.flatMap((id) => {
        const parent = parents.get(id);
        const position = parent ? stations.get(parent) : undefined;
        return position ? [position.x] : [];
      });
      return positions.length
        ? positions.reduce((sum, x) => sum + x, 0) / positions.length
        : 0;
    }

    households.sort((a, b) => parentPosition(a) - parentPosition(b));
    households.flat().forEach((id, index) => {
      stations.set(id, {
        x: (index - (ids.length - 1) / 2) * personStep,
        y: generation * generationStep,
      });
    });
  }

  const outerColumn = Math.max(
    ...Array.from(stations.values(), ({ x }) => Math.abs(x)),
  );
  const bounds: Bounds = {
    left: -outerColumn - 90,
    right: outerColumn + 90,
    top: rows[0]![0] * generationStep - 60,
    bottom: rows[rows.length - 1]![0] * generationStep + 84,
  };
  let outerLane = 0;
  const routes = edges.map(({ type, from: source, to: target }): Route => {
    const from = stations.get(source)!;
    const to = stations.get(target)!;
    if (type === "marriage" && from.y === to.y) {
      return { type, points: [from, to] };
    }

    if (type === "adoption" && to.y - from.y === generationStep) {
      const spread = Math.abs(from.x - to.x);
      const midY = (from.y + to.y) / 2;
      const points =
        spread <= personStep
          ? [from, to]
          : [from, { x: from.x, y: midY }, { x: to.x, y: midY }, to];
      return { type, points };
    }

    // Cycles and cross-generation marriages use an outer lane.
    const lane = outerColumn + 100 + outerLane++ * 24;
    const fromY = from.y + 32;
    const toY = to.y - 32;
    bounds.right = Math.max(bounds.right, lane + 56);
    return {
      type,
      points: [
        from,
        { x: from.x, y: fromY },
        { x: lane, y: fromY },
        { x: lane, y: toY },
        { x: to.x, y: toY },
        to,
      ],
    };
  });

  return { stations, bounds, routes, generationCount: rows.length };
}

export type FamilyLayout = ReturnType<typeof layoutFamily>;
