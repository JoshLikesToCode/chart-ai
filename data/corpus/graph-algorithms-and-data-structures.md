# Graph Algorithms and Data Structures: BFS, DFS, Union-Find and Friends

A quick guide to choosing between the common graph algorithms and data structures, and to drawing them correctly. Throughout, V is the number of vertices (nodes) and E is the number of edges.

## Representing a graph

- **Adjacency list** — each node maps to a list of its neighbors. Memory is O(V + E). Iterating a node's neighbors is cheap. This is the default choice for sparse graphs, which is most real graphs.
- **Adjacency matrix** — a V x V grid where cell [i][j] says whether an edge exists. Memory is O(V²). Checking "is there an edge from i to j" is O(1). Use it for dense graphs or when edge lookups dominate.
- **Edge list** — a flat list of (u, v, weight) tuples. Memory is O(E). Not good for neighbor lookups, but it is exactly what Kruskal's algorithm and Bellman-Ford want.

Directed graphs have one-way edges (draw arrows). Undirected graphs have two-way edges (draw lines with no arrowheads). Weighted graphs attach a number to each edge.

## BFS (breadth-first search)

Explores the graph in layers: every node 1 hop away, then every node 2 hops away, and so on.

- **Data structure:** a queue (first in, first out).
- **Time:** O(V + E). **Space:** O(V) for the queue and the visited set.
- **Finds the shortest path in an unweighted graph**, measured in number of edges. This is its main selling point.
- **Use for:** shortest path with equal-cost edges, level-order traversal, "minimum number of steps" puzzles, finding all nodes within k hops, bipartite checks.

How it works: mark the start visited and enqueue it. Repeatedly dequeue a node, and for each unvisited neighbor, mark it visited and enqueue it. Mark nodes visited when you enqueue them, not when you dequeue them, or the same node can be queued many times.

## DFS (depth-first search)

Goes as deep as possible down one path before backtracking.

- **Data structure:** a stack. Usually this is the call stack via recursion, or an explicit stack.
- **Time:** O(V + E). **Space:** O(V) for the visited set, plus recursion depth (up to O(V) on a long chain).
- **Does not find shortest paths.** The first path it finds to a node is arbitrary.
- **Use for:** cycle detection, topological sorting, finding connected components, finding strongly connected components, solving mazes and backtracking problems, checking whether a path exists at all.

How it works: visit a node, mark it visited, and recurse into each unvisited neighbor. When a node has no unvisited neighbors left, return to the caller (backtrack).

## BFS vs DFS

| Question | Pick |
|---|---|
| Shortest path, unweighted | BFS |
| Does any path exist? | Either, DFS is simpler |
| Detect a cycle | DFS |
| Topological order | DFS (or Kahn's algorithm) |
| Level-by-level processing | BFS |
| Very deep or very wide graph | DFS uses less memory on wide graphs, BFS on deep ones |
| Explore every possibility (backtracking) | DFS |

Both are O(V + E). The difference is the visit order, which comes entirely from queue versus stack.

## Union-Find (disjoint set union, DSU)

A data structure, not a traversal. It tracks which nodes belong to the same group and supports two operations:

- **find(x)** — returns the representative (root) of x's group.
- **union(x, y)** — merges the groups containing x and y.

Two optimizations make it nearly constant time:

- **Path compression** — during find, point every node on the path directly at the root.
- **Union by rank (or size)** — attach the smaller tree under the larger one.

With both, each operation takes O(α(n)) amortized, where α is the inverse Ackermann function. It is below 5 for any realistic input, so treat it as O(1).

**Use for:** connected components when edges arrive one at a time, detecting a cycle in an undirected graph (if union finds both ends already in the same group, the new edge closes a cycle), and Kruskal's minimum spanning tree.

**Limits:** it only merges, it cannot split a group. It tells you whether two nodes are connected, but not the path between them. For paths, use BFS or DFS.

### Union-Find vs BFS/DFS for connected components

- Graph is fixed and you only need components once: BFS or DFS. Simple and O(V + E).
- Edges are added over time and you keep asking "are these connected?": Union-Find. Each new edge costs about O(1), while rerunning BFS or DFS each time costs O(V + E).

## Shortest-path algorithms

- **BFS** — unweighted edges. O(V + E).
- **Dijkstra** — non-negative weights. Uses a priority queue (min-heap). O((V + E) log V). Greedy: always expands the closest unfinished node. Gives wrong answers with negative edges.
- **Bellman-Ford** — handles negative weights and detects negative cycles. O(V · E). Slower, but more general.
- **A\*** — Dijkstra plus a heuristic estimate of the distance to the goal. Fast for single-target searches such as maps and games, if the heuristic never overestimates.
- **Floyd-Warshall** — all pairs shortest paths. O(V³). Fine for small graphs (a few hundred nodes).

## Minimum spanning tree (MST)

The cheapest set of edges that connects every node with no cycles. It applies to undirected, weighted graphs.

- **Kruskal** — sort edges by weight, then add each edge unless it creates a cycle (checked with Union-Find). O(E log E). Good for sparse graphs.
- **Prim** — grow one tree outward from a start node, always adding the cheapest edge leaving the tree (priority queue). O(E log V). Good for dense graphs.

## Topological sort

A linear ordering of a directed acyclic graph (DAG) in which every edge points forward. Use it for task scheduling, build systems and course prerequisites.

- **DFS-based** — run DFS and output nodes in reverse finish order.
- **Kahn's algorithm** — repeatedly remove nodes with in-degree 0 (a queue). If nodes remain when you run out of zero in-degree nodes, the graph has a cycle.

A graph with a cycle has no topological order.

## Cycle detection

- **Undirected graph:** DFS where you reach an already visited node that is not your parent, or Union-Find (an edge joins two nodes already in the same group).
- **Directed graph:** DFS tracking nodes currently on the recursion stack. Reaching one of those means a cycle. Kahn's algorithm also detects cycles. Seeing a visited node is not enough on its own in a directed graph, because it may have finished in an earlier branch.

## Quick chooser

| You need | Use |
|---|---|
| Fewest hops between two nodes | BFS |
| Cheapest path, positive weights | Dijkstra |
| Cheapest path, negative weights | Bellman-Ford |
| Are A and B connected as edges stream in? | Union-Find |
| All connected components, static graph | BFS, DFS or Union-Find |
| Order tasks by dependencies | Topological sort |
| Cheapest way to connect everything | Kruskal or Prim |
| Detect a cycle | DFS (or Union-Find if undirected) |

## Common mistakes when drawing these

- **Mixing up queue and stack.** BFS draws a queue (add at the back, remove from the front). DFS draws a stack (add and remove at the top). Label which end each operation touches.
- **Drawing BFS as a path instead of layers.** Show BFS as concentric levels: level 0 is the start, level 1 is its neighbors, and so on. Group nodes by distance from the start.
- **Showing DFS visiting everything in one straight line.** DFS goes deep and then backtracks. Number the visit order and draw a backtrack arrow when a branch is exhausted.
- **Drawing Union-Find as a graph of the original edges.** Union-Find is a forest of trees, where each tree is one group and each node points to its parent. The root points to itself. Draw parent pointers, not the original graph edges.
- **Forgetting arrowheads.** A directed graph needs arrowheads. An undirected graph must not have them. Mixing the two changes the meaning.
- **Leaving out edge weights** on a weighted graph, or drawing weights on edges for an algorithm that ignores them (plain BFS).
- **Using the wrong shape for the role.** Use ellipses (circles) for graph nodes. Reserve rectangles for data structures such as the queue, the stack or the visited set, so the reader can tell structure from data at a glance.
