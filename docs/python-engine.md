# Python on the web

Open [main.py](/visualizer/python/) and select **Templates**. Start with **Read and Sort**. Press **Run**, enter `11 4 2` on one line, then run the example. Step to the print statement to see `[2, 4, 11]` in Console. **Edit input** lets you try another list. Changing templates or languages clears the input.

## What the visualizer records

The first run downloads Pyodide and its standard library from the site. A Web Worker runs a single Python script and records source lines, function calls, local variables and output. Step through **Merge Sort** to compare the two halves or use **Subsets** to see a recursive call undo its last choice.

Lists, tuples, sets and deques appear as sequences. Dictionaries and ordinary object fields appear as named values. Large collections, deeply nested values and long strings may be shortened. Library internals run between snapshots.

## Limits

- Supply all input before execution. The console replays output.
- Use short scripts and the bundled standard library. Package installation, desktop windows and multi-file projects are outside this workflow.
- The default trace limit is 2,000 steps. Large traces, excessive output and long runs can stop earlier.
- Execution happens locally. Workers can still access browser APIs through Python’s JavaScript bridge. Review unfamiliar scripts before running them.
