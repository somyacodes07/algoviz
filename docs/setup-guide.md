# Setup & Installation Guide

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- A modern browser (Chrome, Firefox, Edge, Safari)
- Internet access is required for Java and remote C++ execution; local Wasm C++ execution can work offline after its compiler bundle is available.

## Quick Start

```bash
# Clone the repository
git clone https://github.com/somyacodes07/algoviz.git
cd algoviz

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app runs at `http://localhost:3000`.

## Production Build

```bash
# Build static site
npm run build

# Preview production build locally
npm run preview
```

## Environment

No environment variables or API keys are required. C++ defaults to the Godbolt API. Choose **Local Wasm Clang** in Settings to compile and run in the browser; if Wasm cannot initialize, the app falls back to Godbolt.

## WASM Files

AlgoViz ships two WASM files in the `public/` directory for Tree-sitter C++ parsing:

- `tree-sitter.wasm` — Tree-sitter runtime
- `tree-sitter-cpp.wasm` — C++ grammar

These are loaded automatically on first use. No setup needed.

## Offline Mode

If you're working without internet access:

- **Python** runs locally with Pyodide from npm. Deploy the generated `python-runtime/` directory alongside the site. Run `npx tsx scripts/check-python-tracer.mts` to test the examples.
- **Java**: Open `/visualizer/java/` with network access to Godbolt. No browser-side JDK or API key is needed. To run the local regression checks, install JDK 21 or newer and run `npx tsx scripts/check-java-tracer.mts`.
- **JavaScript**: Works fully offline (all execution happens in-browser).
- **C++**: Select Local Wasm Clang in Settings and make sure the compiler bundle is available. If initialization fails, the app attempts Godbolt, which requires internet access.

## Type Checking

```bash
npx tsc --noEmit
```

This validates all TypeScript without emitting files.

## Project Structure

See [Architecture Reference](architecture.md) for the full project tree and module breakdown.
