# Complexity & Telemetry Analysis

AlgoViz provides **heuristic time and auxiliary space estimates** for JavaScript, Java, C++ and Python code. The Complexity view displays estimated Big-O notation, growth curves, hotspot heatmaps, and call stack metrics. These estimates are educational hints and cannot prove an algorithm's asymptotic bound from one execution.

## How It Works

The complexity analyzer uses two complementary strategies depending on the language:

### JavaScript: AST-Based Analysis

For JavaScript code, AlgoViz uses [Acorn](https://github.com/acornjs/acorn) to parse the source into an Abstract Syntax Tree and then walks the tree to detect:

- **Loop nesting depth**: Each `for`, `while`, `do-while` adds a nesting level
- **Logarithmic loop updates**: Detects `i *= 2`, `i /= 2`, `i >>= 1` patterns
- **Recursive functions**: Identifies self-calling functions and branching recursion
- **Sort calls**: Recognizes `.sort()` as an O(n log n) signal
- **Geometric body mutations**: Detects multiplication/division inside loop bodies

### Python estimates

Python’s AST provides loop and comprehension nesting, sorting calls and patterns such as halving a search range. Recorded calls help identify recursion. Library costs and data-dependent bounds may be missed.

### Java and C++ estimates

AlgoViz combines source patterns and recorded calls. Java library operations such as streams may perform work between snapshots.

The analyzer looks for nested loops with braces, geometric updates in loop headers and calls to `sort`. It uses repeated runtime stack frames to identify recursion. Hotspots count recorded steps per line. They do not measure elapsed time. Single-statement loops without braces and work hidden in libraries may be underestimated.

### Auxiliary Space Analysis

In addition to Time Complexity, AlgoViz estimates **Auxiliary Space Complexity**:
- **Stack Memory O(h)**: Evaluates peak call stack frames during recursive execution
- **Dynamic Heap Memory O(n)**: Evaluates vector, array, hash map, and matrix allocations
- **In-Place O(1)**: Confirms when only primitive scalar variables and registers are allocated

## Complexity View

The Complexity view displays these trace metrics:

| Metric | Description |
|---|---|
| **Time Complexity** | Estimated Big-O time growth (e.g., `O(n²)`) with interactive sparkline curve |
| **Auxiliary Space** | Estimated Big-O memory overhead (e.g., `O(1)` or `O(n)`) |
| **Operations Seen** | Total number of traced execution steps |
| **Unique Lines** | Count of distinct source lines that were executed |
| **Peak Stack** | Maximum call stack depth reached during execution |
| **Hot Line** | The most frequently executed source code line number |
| **Hotspot Heatmap** | Color-coded severity bar chart of top executed lines |

## Estimation Benchmarks

| Algorithm | Time Complexity | Auxiliary Space | Status |
|---|---|---|---|
| Array Traversal | O(n) | O(1) | Typical pattern |
| Binary Search | O(log n) | O(1) | Typical pattern |
| Two Sum (Brute Force) | O(n²) | O(1) | Typical pattern |
| Bubble Sort | O(n²) | O(1) | Typical pattern |
| Merge Sort | O(n log n) | O(n) | Typical pattern |
| Fibonacci (Recursive) | O(2^n) | O(n) | Typical pattern |

## Confidence Levels

The analyzer reports a confidence rating for each estimate. It reflects how strongly the input matches its heuristics; it is not a statistical confidence interval or correctness guarantee.

- **High**: Strong structural evidence from nested loops, AST trees, or stack metrics
- **Medium**: Single loop or recursive pattern detected
- **Low**: No clear loop/recursion structure found (defaults to O(1))
