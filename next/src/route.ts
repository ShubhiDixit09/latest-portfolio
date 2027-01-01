// CHIRAAG's routing rule: cost = length + lambda * dark_fraction * length.
// Unsurveyed segments (dark = -1) follow the app's "assume_typical" policy: scored as dark
// as the average surveyed street, so that missing evidence never counts as good lighting.
const TYPICAL_DARK = 0.25;
const darkness = (d: number) => (d < 0 ? TYPICAL_DARK : d);
export type Edge = [number, number, number, number, number[]];
export type Graph = { nodes: [number, number][]; edges: Edge[] };
export type Route = { edges: number[]; nodes: number[]; length: number; unlit: number; unknown: number };
type Adj = [number, number][][];

export function adjacency(g: Graph): Adj {
  const adj: Adj = g.nodes.map(() => []);
  g.edges.forEach(([a, b], i) => { adj[a].push([b, i]); adj[b].push([a, i]); });
  return adj;
}

export function dijkstra(g: Graph, adj: Adj, from: number, to: number, lambda: number): Route | null {
  const dist = new Float64Array(g.nodes.length).fill(Infinity);
  const prev: ([number, number] | null)[] = new Array(g.nodes.length).fill(null);
  const heap: [number, number][] = [[0, from]];
  dist[from] = 0;
  const pop = () => {
    const top = heap[0], last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
        if (heap[c][0] >= last[0]) break;
        heap[i] = heap[c]; i = c;
      }
      heap[i] = last;
    }
    return top;
  };
  while (heap.length) {
    const [d, u] = pop();
    if (u === to) break;
    if (d > dist[u]) continue;
    for (const [v, e] of adj[u]) {
      const [, , len, dark] = g.edges[e];
      const nd = d + len * (1 + lambda * darkness(dark));
      if (nd < dist[v]) {
        dist[v] = nd; prev[v] = [u, e];
        let i = heap.push([nd, v]) - 1;
        while (i && heap[(i - 1) >> 1][0] > nd) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; }
        heap[i] = [nd, v];
      }
    }
  }
  if (from !== to && !prev[to]) return null;
  const r: Route = { edges: [], nodes: [to], length: 0, unlit: 0, unknown: 0 };
  for (let n = to; n !== from;) {
    const [u, e] = prev[n]!;
    const [, , len, dark] = g.edges[e];
    r.edges.push(e); r.nodes.push(u);
    r.length += len;
    if (dark < 0) r.unknown += len;
    r.unlit += len * darkness(dark);
    n = u;
  }
  r.edges.reverse(); r.nodes.reverse();
  return r;
}

// The app uses lambda 0.65 at night. The demo also tries stronger weights so the slider has steps.
const LAMBDAS = [0.65, 1.5, 3, 6, 12, 30];

export function candidates(g: Graph, adj: Adj, from: number, to: number): Route[] {
  const shortest = dijkstra(g, adj, from, to, 0);
  if (!shortest) return [];
  return [shortest, ...LAMBDAS.map(l => dijkstra(g, adj, from, to, l)!)];
}

export function within(routes: Route[], detour: number): Route {
  const cap = routes[0].length * (1 + detour);
  return routes.filter(r => r.length <= cap + 1e-6).reduce((a, b) => (b.unlit < a.unlit ? b : a), routes[0]);
}
