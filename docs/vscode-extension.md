# VS Code Extension

AlgoViz can be used directly inside your Visual Studio Code editor, providing a visualization experience right next to your codebase.

## Installation

1. Open **Visual Studio Code** (or VSCodium).
2. Go to the **Extensions** view (`Cmd+Shift+X` on Mac, `Ctrl+Shift+X` on Windows/Linux).
3. Search for **AlgoViz** (or publisher `somyacodes`).
4. Click **Install**.

*Alternatively, you can install it directly from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=somyacodes.algoviz-vscode) or the [Open VSX Registry](https://open-vsx.org/extension/somyacodes/algoviz-vscode).*

## Run a program

Open a JavaScript or C++ file and press **Cmd+Option+V** on macOS or **Ctrl+Alt+V** on Windows and Linux. The sidebar shows diagrams, variables, call frames and output alongside the active editor. If the program reads input, supply it before running. Use the play button or step with **Cmd+Option+Arrow** or **Ctrl+Alt+Arrow**.

[Java 21](/visualizer/java/) and [Python](/visualizer/python/) are available only on the web.

## Execution

JavaScript uses a local web worker. The extension defaults to local Wasm Clang for C++. Selecting the remote strategy or falling back after a local engine failure sends instrumented C++ to Godbolt.

The extension also routes C files through the C++ engine and TypeScript and JSX files through the JavaScript engine. Language-specific syntax outside those engines may fail.
