# Java 21 on the web

Choose **Main.java** on the home page or open the [Java visualizer](/visualizer/java/). Press **Run**, then use the arrow keys or the timeline to inspect changes. Click a line number to set a playback breakpoint. **Templates** includes 12 examples, from bubble sort to breadth-first search.

## Running your own code

Paste a single source file with a standard main method. The class can have any name. Put helper classes in the same file and import standard JDK packages normally.

```java
import java.util.Scanner;

public class RunningSum {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int sum = 0;
        while (input.hasNextInt()) {
            sum += input.nextInt();
            System.out.println(sum);
        }
    }
}
```

Expand **Standard input**, enter `4 7 2`, and run. Step to the end to see 4, 11 and 13 in the console. Supply all input before running. The console replays output and cannot accept live responses. Snapshots and share links include source and language only.

**Privacy.** Java requires an internet connection. Running sends instrumented source and standard input to [Compiler Explorer (Godbolt)](https://godbolt.org/) for compilation and execution. Keep private code, credentials and personal data out of both fields. Opening a link does not run it.

## How tracing works

The Lezer Java parser finds methods, blocks and statements. AlgoViz adds probes without adding source lines, removes the package declaration and adapts public top-level types for the remote filename. OpenJDK 21 compiles the result. Probes capture source lines, stack frames, initialized locals, parameters and selected fields. The browser separates records from program output and uses the same playback and diagram components as C++ and JavaScript.

Arrays, matrices, common collections, maps and user-defined nodes produce inspectable values. Object snapshots are bounded by depth and size. Repeated references along a cycle show up as `[Circular]`. Some JDK objects appear by type name. The complexity panel uses source patterns and observed steps, so library calls can hide work.

## Limits

- Use small, single-file console programs. External dependencies, separate packages, GUI windows, interactive sessions and project builds are outside this runner. Java is currently web-only.
- Traces are statement snapshots. Lambda internals, switch expressions, concurrent code and some newer syntax may have fewer steps. Uninitialized declarations can be absent. If variable capture prevents compilation, the runner can retry with line and stack tracing only.
- The default limit is 2,000 probes, with a trace size cap and a 30-second request timeout. The remote service also limits execution time and output. Reduce input size if a run exceeds a limit.
