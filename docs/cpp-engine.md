# The C++ Execution Engine

## Overview

AlgoViz supports two C++ execution strategies: local Wasm Clang and remote Godbolt GCC. The current default is Godbolt. If Wasm is selected but cannot initialize, the executor falls back to Godbolt; compile errors do not trigger a fallback.

## Execution Flow

```
C++ Source Code
  ├─ Local Wasm Clang (selected in Settings)
  │    ├─ Tree-sitter parses C++ into AST
  │    ├─ Source-to-source instrumenter injects __trace() calls
  │    ├─ Local WebAssembly Clang compiles code in-browser
  │    ├─ Binary executes locally, printing __TRACE__ JSON
  │    └─ Timeline + Complexity Analysis returned to UI
  │
  └─ Godbolt API (default; also Wasm initialization fallback)
       ├─ Tree-sitter parses C++ into AST
       ├─ Source-to-source instrumenter injects __trace() calls
       ├─ Instrumented code POSTed to Godbolt (remote GCC)
       ├─ __TRACE__ JSON blocks parsed from stdout
       └─ Timeline + Complexity Analysis returned to UI
```

## Local Engine: Wasm Clang

When selected, the Wasm engine follows this pipeline:

### 1. Source Instrumentation (`cppInstrumenter.ts`)

The instrumenter uses Tree-sitter to parse the C++ code into an AST, then injects `__trace()` calls after every statement inside block scopes. This produces instrumented C++ that is still valid, compilable C++.

**Example input:**
```cpp
int main() {
    vector<int> arr = {5, 3, 8};
    int maxVal = arr[0];
    for (int i = 1; i < arr.size(); i++) {
        if (arr[i] > maxVal) {
            maxVal = arr[i];
        }
    }
    return maxVal;
}
```

**Instrumented output (simplified):**
```cpp
// [Trace helper header with __to_json() and __trace() definitions]

int main() {
    vector<int> arr = {5, 3, 8}; __trace(3, {{"arr", __to_json(arr)}});
    int maxVal = arr[0]; __trace(4, {{"arr", __to_json(arr)}, {"maxVal", __to_json(maxVal)}});
    for (int i = 1; i < arr.size(); i++) {
        if (arr[i] > maxVal) {
            maxVal = arr[i]; __trace(7, {{"arr", ...}, {"maxVal", ...}, {"i", ...}});
        }
    }
    __trace(10, {{"arr", ...}, {"maxVal", ...}}); return maxVal;
}
```

Key design decisions:
- **Scope tracking mirrors C++ rules**: `for(int i=...)` pushes its own scope so `i` doesn't leak into trace calls after the loop
- **Return statements**: Trace injected *before* `return` (not after dead code)
- **Only block-level statements traced**: Prevents injection inside for-loop headers or if-conditions

### 2. Local Browser Compilation (`wasmClangEngine.ts`)

The instrumented code is compiled directly within the browser using WebAssembly Clang. This provides near-native execution speed with zero network latency.

```javascript
const result = await executeWasmClangCpp(userCode, config);
```

### 3. Trace Parsing

The executed program's stdout contains `__TRACE__` blocks interleaved with normal output:

```
__TRACE__{"line": 3, "variables": {"arr": [5, 3, 8]}}__TRACE__
__TRACE__{"line": 4, "variables": {"arr": [5, 3, 8], "maxVal": 5}}__TRACE__
```

These are extracted via regex and parsed into the Timeline format that the React UI consumes.

### 4. Supported C++ Types

The trace header includes `__to_json()` overloads for:

| Type | Serialization |
|---|---|
| `int`, `long long`, `bool`, enums | Numbers and booleans |
| `double`, `float` | Numbers; infinity is emitted as `1e999` (reads as `Infinity`), NaN as `null` |
| `char` | One-character string |
| `std::string`, `const char*`, `char[N]` | Escaped JSON string |
| `std::vector<T>`, `std::array<T, N>`, `T[N]` (also 2D) | JSON array |
| `std::pair<T, U>` | Two-item array `[first, second]`, so a vector of pairs reads as a table |
| `std::map`, `std::unordered_map` | JSON object; every key is quoted, including `int` keys |
| `std::set`, `std::unordered_set`, `std::deque` | JSON array |
| `std::stack<T>` | Array, bottom first |
| `std::queue<T>` | Array, front first |
| `std::priority_queue<T>` | Its real heap array, so a numeric one draws as a heap |
| Pointers to nodes with `next` or `left`/`right` | Nested objects with an `__addr` for pointer matching |
| Your own `struct` / `class` | `{"field": value}` with real field names, from a generated serializer |

Every struct or class declared at file or class scope gets a hidden-friend `__to_json`, so private members are readable and nested structs, tries (`Node* children[26]`) and graphs of pointers serialize too. A depth guard stops pointer cycles. Classes declared inside a function and templated structs are not serialized and show as `"{...}"`.

Function parameters are traced along with local variables. Lambdas only see globals and their own parameters, because they cannot read uncaptured locals.

## Remote Engine: Godbolt API

When Godbolt is selected, the instrumented C++ source is sent to the Godbolt service. When Wasm is selected, the executor also uses Godbolt if the local engine fails to initialize. This sends source code to a remote service and requires network access.

### When Fallback Activates

| Scenario | Engine Used |
|---|---|
| Godbolt selected | Godbolt API (Remote GCC) |
| Wasm selected and initialized | Wasm Clang (Local) |
| Wasm initialization failure | Godbolt API (Remote GCC) |
| Selected compiler returns a compiler error | Error shown to user |

### Godbolt Pipeline

1. **Parse & Instrument**: Tree-sitter WASM parses and injects trace logic into C++.
2. **Execute**: Code is sent to the Godbolt REST API.
3. **Parse Trace**: The resulting stdout is parsed for `__TRACE__` outputs, using the same timeline format as the local path.

## Complexity Analysis for C++

The analyzer looks for nested loops, geometric updates and sorting calls in source text. Runtime stack frames help identify recursion. See the [complexity guide](complexity-analysis.md) for limitations.

## In One Sentence

AlgoViz executes C++ through local WebAssembly Clang compilation directly in your browser, falling back to the remote Godbolt API when necessary, providing full variable tracing, console output, and complexity analysis for both paths.
