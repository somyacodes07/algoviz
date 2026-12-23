import type { CodeTemplate } from '../codeTemplates';

function example(name: string, category: string, description: string, code: string): CodeTemplate {
  return { name, category, description, code, language: 'python' };
}

export const PYTHON_TEMPLATES = [
  example('Bubble Sort', 'Sorting', 'Compare neighbors and exchange unsorted pairs.', `nums = [5, 3, 8, 1, 2]

for end in range(len(nums) - 1, 0, -1):
    for j in range(end):
        if nums[j] > nums[j + 1]:
            nums[j], nums[j + 1] = nums[j + 1], nums[j]

print(nums)`),
  example('Read and Sort', 'Input', 'Enter numbers on one line, separated by spaces.', `numbers = list(map(int, input().split()))
numbers.sort()
print(numbers)`),
  example('Fibonacci', 'Recursion', 'Follow both branches of each recursive call.', `def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

result = fib(6)
print(result)`),
  example('Binary Search', 'Searching', 'Narrow the search interval around the target.', `nums = [2, 5, 7, 9, 11, 13]
target = 11
left, right = 0, len(nums) - 1
while left <= right:
    mid = (left + right) // 2
    if nums[mid] == target:
        print(mid)
        break
    if nums[mid] < target:
        left = mid + 1
    else:
        right = mid - 1`),
  example('Word Frequencies', 'Hash Maps', 'Count repeated words in a dictionary.', `counts = {}
for word in "red blue red green".split():
    counts[word] = counts.get(word, 0) + 1
print(counts)`),
  example('Grid Paths', 'Dynamic Programming', 'Build a table of path counts from the top left.', `dp = [[1] * 4 for _ in range(3)]
for i in range(1, 3):
    for j in range(1, 4):
        dp[i][j] = dp[i - 1][j] + dp[i][j - 1]
print(dp[-1][-1])`),
  example('Breadth-First Search', 'Graphs', 'Visit a graph using a queue.', `from collections import deque

graph = [[1, 2], [3], [3], []]
queue = deque([0])
visited = [True, False, False, False]
while queue:
    node = queue.popleft()
    print(node)
    for neighbor in graph[node]:
        if not visited[neighbor]:
            visited[neighbor] = True
            queue.append(neighbor)`),
  example('Reverse Linked List', 'Linked Lists', 'Reverse a chain of Python objects.', `class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = Node(1, Node(2, Node(3)))
prev = None
while head:
    following = head.next
    head.next = prev
    prev = head
    head = following
print(prev.val)`),
  example('Tree Traversal', 'Trees', 'Read a binary tree in order.', `class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def visit(node):
    if node:
        visit(node.left)
        print(node.val)
        visit(node.right)

root = Node(2, Node(1), Node(3))
visit(root)`),
  example('Stack Reversal', 'Stacks', 'Reverse a word using a stack.', `stack = list("Python")
result = ""
while stack:
    result += stack.pop()
print(result)`),
  example('Minimum Heap', 'Heaps', 'Extract values in ascending order.', `import heapq
heap = [5, 1, 8, 3]
heapq.heapify(heap)
while heap:
    smallest = heapq.heappop(heap)
    print(smallest)`),
  example('Sliding Window', 'Arrays', 'Track the largest sum of three adjacent values.', `nums = [3, 1, 5, 2, 8, 4]
left = 0
total = best = 0
for right in range(len(nums)):
    total += nums[right]
    if right - left + 1 == 3:
        best = max(total, best)
        total -= nums[left]
        left += 1
print(best)`),
  example('Two Sum', 'Hash Maps', 'Find a pair of indices, including a pair of equal values.', `nums = [4, 3, 3, 8]
target = 6
seen = {}
for i, value in enumerate(nums):
    partner = target - value
    if partner in seen:
        print([seen[partner], i])
        break
    seen[value] = i`),
  example('Insertion Sort', 'Sorting', 'Shift larger values right to make room for the next key.', `nums = [4, 2, 7, 2, 1]
for i in range(1, len(nums)):
    key = nums[i]
    j = i - 1
    while j >= 0 and nums[j] > key:
        nums[j + 1] = nums[j]
        j -= 1
    nums[j + 1] = key
print(nums)`),
  example('Merge Sort', 'Sorting', 'Split a list recursively and merge two sorted halves with pointers.', `def sort(values):
    if len(values) < 2:
        return values
    mid = len(values) // 2
    left = sort(values[:mid])
    right = sort(values[mid:])
    merged = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    return merged + left[i:] + right[j:]

print(sort([7, 2, 5, 1, 2]))`),
  example('Balanced Brackets', 'Stacks', 'Push closing brackets and reject the first mismatch.', `def balanced(text):
    pairs = {"(": ")", "[": "]", "{": "}"}
    expected = []
    for ch in text:
        if ch in pairs:
            expected.append(pairs[ch])
        elif not expected or expected.pop() != ch:
            return False
    return not expected

print(balanced("{[()]}"))
print(balanced("([)]"))`),
  example('Longest Unique Substring', 'Sliding Window', 'Move the left edge past a repeated character without moving it backward.', `text = "abbaec"
last = {}
left = 0
best = ""
for right, ch in enumerate(text):
    if ch in last:
        left = max(left, last[ch] + 1)
    last[ch] = right
    if right - left + 1 > len(best):
        best = text[left:right + 1]
print(best)`),
  example('Maximum Subarray', 'Arrays', 'Decide whether to extend a sum or start over with Kadane’s algorithm.', `nums = [-2, 1, -3, 4, -1, 2, 1, -5]
ending = best = nums[0]
for value in nums[1:]:
    ending = max(value, ending + value)
    best = max(best, ending)
print(best)`),
  example('Coin Change', 'Dynamic Programming', 'Find the fewest coins for a total where choosing the largest coin first fails.', `coins = [1, 3, 4]
amount = 6
best = [0] + [amount + 1] * amount
for total in range(1, amount + 1):
    for coin in coins:
        if coin <= total:
            best[total] = min(best[total], 1 + best[total - coin])
print(best[amount] if best[amount] <= amount else -1)`),
  example('Longest Common Subsequence', 'Dynamic Programming', 'Fill a grid from matching letters and the best neighboring lengths.', `a, b = "ABCD", "ACD"
dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
for i, x in enumerate(a, 1):
    for j, y in enumerate(b, 1):
        if x == y:
            dp[i][j] = 1 + dp[i - 1][j - 1]
        else:
            dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
print(dp[-1][-1])`),
  example('Dijkstra Shortest Paths', 'Graphs', 'Use a minimum heap to improve distances along nonnegative edges.', `import heapq

graph = [[(1, 5), (2, 1)], [(3, 2)], [(1, 1), (3, 6)], []]
distance = [0, float("inf"), float("inf"), float("inf")]
queue = [(0, 0)]
while queue:
    cost, node = heapq.heappop(queue)
    if cost != distance[node]:
        continue  # A shorter route was already processed.
    for neighbor, weight in graph[node]:
        candidate = cost + weight
        if candidate < distance[neighbor]:
            distance[neighbor] = candidate
            heapq.heappush(queue, (candidate, neighbor))
print(distance)`),
  example('Topological Sort', 'Graphs', 'Queue tasks when their last prerequisite is removed. Try adding a cycle.', `from collections import deque

graph = [[1, 2], [3], [3], []]
incoming = [0] * len(graph)
for neighbors in graph:
    for node in neighbors:
        incoming[node] += 1
ready = deque(i for i, count in enumerate(incoming) if count == 0)
order = []
while ready:
    node = ready.popleft()
    order.append(node)
    for neighbor in graph[node]:
        incoming[neighbor] -= 1
        if incoming[neighbor] == 0:
            ready.append(neighbor)
print(order if len(order) == len(graph) else "Cycle")`),
  example('Flood Fill', 'Matrices', 'Use a stack to recolor only the connected region at the top left.', `grid = [[1, 1, 0], [1, 0, 0], [0, 0, 1]]
stack = [(0, 0)]
while stack:
    row, col = stack.pop()
    if grid[row][col] != 1:
        continue
    grid[row][col] = 2
    for dr, dc in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
        r, c = row + dr, col + dc
        if 0 <= r < len(grid) and 0 <= c < len(grid[0]):
            if grid[r][c] == 1:
                stack.append((r, c))
print(grid)`),
  example('Subsets', 'Backtracking', 'Choose a value, explore deeper, then undo the choice with pop().', `def explore(nums, start, path, result):
    result.append(path.copy())
    for i in range(start, len(nums)):
        path.append(nums[i])
        explore(nums, i + 1, path, result)
        path.pop()

subsets = []
explore([1, 2, 3], 0, [], subsets)
print(subsets)`),
  example('Sieve of Eratosthenes', 'Math', 'Mark composite numbers starting at the square of each prime.', `limit = 20
prime = [False, False] + [True] * (limit - 1)
p = 2
while p * p <= limit:
    if prime[p]:
        for multiple in range(p * p, limit + 1, p):
            prime[multiple] = False
    p += 1
print([i for i in range(limit + 1) if prime[i]])`),
  example('Euclidean GCD', 'Math', 'Watch two values shrink through repeated division with remainder.', `a, b = 252, 105
while b:
    remainder = a % b
    a, b = b, remainder
print(a)`),
  example('Palindrome Check', 'Two Pointers', 'Compare letters from both ends of a phrase, ignoring spaces and case.', `text = "Never odd or even"
letters = [ch.lower() for ch in text if ch.isalnum()]
left, right = 0, len(letters) - 1
while left < right and letters[left] == letters[right]:
    left += 1
    right -= 1
print(left >= right)`),
  example('Range Sum Queries', 'Arrays', 'Answer inclusive queries by subtracting two prefix totals.', `nums = [2, 4, 1, 6, 3]
prefix = [0]
for value in nums:
    prefix.append(prefix[-1] + value)
for left, right in [(1, 3), (3, 4)]:
    total = prefix[right + 1] - prefix[left]
    print(total)`),
];
