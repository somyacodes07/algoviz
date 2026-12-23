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
];
