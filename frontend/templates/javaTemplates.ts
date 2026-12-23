import type { CodeTemplate } from '../codeTemplates';

function example(
  name: string,
  category: string,
  description: string,
  body: string,
  members = '',
): CodeTemplate {
  return {
    name,
    category,
    description,
    language: 'java',
    code: `import java.util.*;

public class Main {
${members}    public static void main(String[] args) {
${body
  .split('\n')
  .map((line) => '        ' + line)
  .join('\n')}
    }
}`,
  };
}

export const JAVA_TEMPLATES = [
  example(
    'Bubble Sort',
    'Sorting',
    'Compare adjacent values and swap them into order.',
    `int[] nums = {5, 3, 8, 1, 2};
for (int i = 0; i < nums.length - 1; i++) {
    for (int j = 0; j < nums.length - 1 - i; j++) {
        if (nums[j] > nums[j + 1]) {
            int temp = nums[j];
            nums[j] = nums[j + 1];
            nums[j + 1] = temp;
        }
    }
}
System.out.println(Arrays.toString(nums));`,
  ),
  example(
    'Binary Search',
    'Searching',
    'Halve the search range until the target is found.',
    `int[] nums = {1, 4, 7, 9, 12, 16};
int left = 0, right = nums.length - 1, target = 12;
while (left <= right) {
    int mid = (left + right) / 2;
    if (nums[mid] == target) {
        System.out.println(mid);
        break;
    }
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
}`,
  ),
  example(
    'Fibonacci',
    'Recursion',
    'Watch recursive calls branch and return.',
    `int result = fib(6);
System.out.println(result);`,
    `    static int fib(int n) {
        if (n < 2) return n;
        return fib(n - 1) + fib(n - 2);
    }

`,
  ),
  example(
    'Word Frequencies',
    'Hash Maps',
    'Count words with a LinkedHashMap.',
    `String[] words = {"red", "blue", "red", "green"};
Map<String, Integer> counts = new LinkedHashMap<>();
for (String word : words) {
    counts.merge(word, 1, Integer::sum);
}
System.out.println(counts);`,
  ),
  example(
    'Matrix Transpose',
    'Matrices',
    'Swap rows and columns in a rectangular grid.',
    `int[][] grid = {{1, 2, 3}, {4, 5, 6}};
int[][] result = new int[3][2];
for (int i = 0; i < grid.length; i++) {
    for (int j = 0; j < grid[i].length; j++) {
        result[j][i] = grid[i][j];
    }
}
System.out.println(Arrays.deepToString(result));`,
  ),
  example(
    'Reverse Linked List',
    'Linked Lists',
    'Reverse the next pointers of three nodes.',
    `Node head = new Node(1);
head.next = new Node(2);
head.next.next = new Node(3);
Node prev = null;
while (head != null) {
    Node next = head.next;
    head.next = prev;
    prev = head;
    head = next;
}
System.out.println(prev.val);`,
    `    static class Node {
        int val;
        Node next;
        Node(int val) { this.val = val; }
    }

`,
  ),
  example(
    'Tree Traversal',
    'Trees',
    'Visit a binary tree in order.',
    `Node root = new Node(2);
root.left = new Node(1);
root.right = new Node(3);
visit(root);`,
    `    static class Node {
        int val;
        Node left, right;
        Node(int val) { this.val = val; }
    }

    static void visit(Node node) {
        if (node == null) return;
        visit(node.left);
        System.out.println(node.val);
        visit(node.right);
    }

`,
  ),
  example(
    'Breadth-First Search',
    'Graphs',
    'Explore neighbors with a queue and visited flags.',
    `int[][] graph = {{1, 2}, {3}, {3}, {}};
boolean[] visited = new boolean[graph.length];
Queue<Integer> queue = new ArrayDeque<>();
queue.add(0);
visited[0] = true;
while (!queue.isEmpty()) {
    int node = queue.remove();
    System.out.println(node);
    for (int next : graph[node]) {
        if (!visited[next]) {
            visited[next] = true;
            queue.add(next);
        }
    }
}`,
  ),
  example(
    'Stack Reversal',
    'Stacks',
    'Use a stack to reverse a string.',
    `Deque<Character> stack = new ArrayDeque<>();
for (char c : "Java".toCharArray()) stack.push(c);
StringBuilder result = new StringBuilder();
while (!stack.isEmpty()) result.append(stack.pop());
System.out.println(result);`,
  ),
  example(
    'Read and Sort',
    'Input',
    'Enter integers in Standard input or run with the sample values.',
    `Scanner input = new Scanner(System.in);
List<Integer> nums = new ArrayList<>();
while (input.hasNextInt()) nums.add(input.nextInt());
if (nums.isEmpty()) nums.addAll(List.of(9, 2, 5));
Collections.sort(nums);
System.out.println(nums);`,
  ),
  example(
    'Filter and Square',
    'Streams',
    'Filter even numbers and collect their squares.',
    `List<Integer> nums = List.of(1, 2, 3, 4, 5);
List<Integer> squares = nums.stream()
    .filter(n -> n % 2 == 0)
    .map(n -> n * n)
    .toList();
System.out.println(squares);`,
  ),
  example(
    'Minimum Heap',
    'Heaps',
    'Extract values from a priority queue in order.',
    `PriorityQueue<Integer> heap = new PriorityQueue<>();
for (int value : new int[]{8, 3, 7, 1}) heap.add(value);
while (!heap.isEmpty()) {
    int smallest = heap.remove();
    System.out.println(smallest);
}`,
  ),
  example(
    'Two Sum',
    'Hash Maps',
    'Save each index and look up the missing partner before inserting.',
    `int[] nums = {4, 3, 3, 8};
int target = 6;
Map<Integer, Integer> seen = new HashMap<>();
for (int i = 0; i < nums.length; i++) {
    int partner = target - nums[i];
    if (seen.containsKey(partner)) {
        System.out.println(List.of(seen.get(partner), i));
        break;
    }
    seen.put(nums[i], i);
}`,
  ),
  example(
    'Insertion Sort',
    'Sorting',
    'Shift larger values right to grow a sorted prefix.',
    `int[] nums = {4, 2, 7, 2, 1};
for (int i = 1; i < nums.length; i++) {
    int key = nums[i];
    int j = i - 1;
    while (j >= 0 && nums[j] > key) {
        nums[j + 1] = nums[j];
        j--;
    }
    nums[j + 1] = key;
}
System.out.println(Arrays.toString(nums));`,
  ),
  example(
    'Balanced Brackets',
    'Stacks',
    'Push expected closing brackets and check them in reverse order.',
    `String text = "{[()]}";
Deque<Character> expected = new ArrayDeque<>();
boolean valid = true;
for (char ch : text.toCharArray()) {
    if (ch == '(') expected.push(')');
    else if (ch == '[') expected.push(']');
    else if (ch == '{') expected.push('}');
    else if (expected.isEmpty() || expected.pop() != ch) {
        valid = false;
        break;
    }
}
System.out.println(valid && expected.isEmpty());`,
  ),
  example(
    'Coin Change',
    'Dynamic Programming',
    'Build minimum coin counts from zero. Try removing the unit coin.',
    `int[] coins = {1, 3, 4};
int amount = 6;
int[] best = new int[amount + 1];
Arrays.fill(best, amount + 1);
best[0] = 0;
for (int total = 1; total <= amount; total++) {
    for (int coin : coins) {
        if (coin <= total) {
            best[total] = Math.min(best[total], 1 + best[total - coin]);
        }
    }
}
System.out.println(best[amount] > amount ? -1 : best[amount]);`,
  ),
  example(
    'Maximum Subarray',
    'Arrays',
    'Use Kadane’s algorithm to choose when to restart a running sum.',
    `int[] nums = {-2, 1, -3, 4, -1, 2, 1, -5};
int ending = nums[0];
int best = ending;
for (int i = 1; i < nums.length; i++) {
    ending = Math.max(nums[i], ending + nums[i]);
    best = Math.max(best, ending);
}
System.out.println(best);`,
  ),
  example(
    'Range Sum Queries',
    'Arrays',
    'Subtract prefix totals to answer inclusive range queries.',
    `int[] nums = {2, 4, 1, 6, 3};
int[] prefix = new int[nums.length + 1];
for (int i = 0; i < nums.length; i++) {
    prefix[i + 1] = prefix[i] + nums[i];
}
int[][] queries = {{1, 3}, {3, 4}};
for (int[] query : queries) {
    int sum = prefix[query[1] + 1] - prefix[query[0]];
    System.out.println(sum);
}`,
  ),
  example(
    'Euclidean GCD',
    'Math',
    'Replace a pair with its divisor and remainder until the remainder is zero.',
    `int a = 252;
int b = 105;
while (b != 0) {
    int remainder = a % b;
    a = b;
    b = remainder;
}
System.out.println(a);`,
  ),
  example(
    'Topological Sort',
    'Graphs',
    'Process prerequisites in queue order. Add a back edge to detect a cycle.',
    `int[][] edges = {{1, 2}, {3}, {3}, {}};
int[] incoming = new int[edges.length];
for (int[] neighbors : edges) {
    for (int v : neighbors) incoming[v]++;
}
Queue<Integer> ready = new ArrayDeque<>();
for (int i = 0; i < edges.length; i++) {
    if (incoming[i] == 0) ready.add(i);
}
List<Integer> order = new ArrayList<>();
while (!ready.isEmpty()) {
    int node = ready.remove();
    order.add(node);
    for (int v : edges[node]) {
        incoming[v]--;
        if (incoming[v] == 0) ready.add(v);
    }
}
System.out.println(order.size() == edges.length ? order : "Cycle");`,
  ),
];
