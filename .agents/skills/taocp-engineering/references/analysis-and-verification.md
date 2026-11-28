# Analysis and verification: cost, thresholds, invariants, tests

Source: Vol 1 §1.1 (what an algorithm is, p. 2–6), §1.2.10 (analysis of an algorithm,
p. 96–97), Vol 3 §5.2.1–5.2.2 (cost analysis of insertion, bubble, and quicksort,
pp. 82, 108–110, 119–122), §5.2.2 (the quicksort "final insertion" caution, p. 117).
Page numbers are from the EPUB's printed-page anchors.

## Stating what the algorithm promises (Vol 1 §1.1, pp. 4–6)

Knuth lists five properties an algorithm should have: finiteness, definiteness, input,
output, and effectiveness (p. 4–6). Use them as a review checklist for any function that
claims to be an algorithm.

- **Finiteness:** show the loop or recursion makes progress. Euclid's algorithm works
  because the remainder shrinks each time (p. 4).
- **Definiteness:** each step is precisely specified, including the empty and boundary
  cases (p. 5). Knuth notes that "divide m by n" is not defined for every input unless
  you say what it means (p. 5).
- **Effectiveness:** the steps are basic enough to carry out (p. 6).

## Counting steps (Vol 1 §1.2.10, pp. 96–97)

- **Method:** label each step, count how many times each step runs, and sum the costs.
  Knuth's example (find the maximum, p. 96–97) uses flow counts on the flowchart, with
  the rule that flow into a node equals flow out. The book calls this Kirchhoff's law of
  flows (p. 97).
- **Use:** when a claim about cost matters, derive the step counts for the actual code,
  not just the asymptotic class. For a review, a sentence such as "this loop runs once per
  element of `xs`, and the inner search runs up to `len(ys)` times, so cost is about
  `len(xs) × len(ys)`" is enough (synthesis).

## Average, worst case, and input assumptions

- **Average and worst case differ.** Bubble sort's best case is linear and its average
  is quadratic. The book's analysis finds that it takes more than twice as long as
  straight insertion (Vol 3 §5.2.2, p. 110). Insertion is about N²/4 comparisons on random
  input (§5.2.1, p. 82).
- **Average-case analysis assumes an input distribution.** Quicksort's average analysis
  assumes random order and distinct keys (p. 119). The book says that on sorted input,
  quicksort as written takes quadratic time, and that "Algorithm Q likes a disordered
  file" (p. 121).
- **Review action:** for every cost claim, state the assumption. If the input can be
  sorted, reversed, or adversarial, the average-case number does not apply.

## Choosing a threshold by analysis, then by measurement

- The book chooses the quicksort cutoff M = 9 by analysing exact counts for MIX (Vol 3
  §5.2.2, p. 121). **(MIX units)**. The method is the lesson: express the cost as a
  function of the threshold, then pick the value that minimises it.
- **Action (synthesis):** on your machine, time the method across sizes around the
  threshold, and choose the value from that data. The book's number is a starting point.

## Invariants and boundary cases (verification)

- The book writes the state at each step inline, in parentheses, for the reader to check.
  Quicksort's step Q2, for example, states what holds for `Kl−1 ≤ Ki ≤ Kr+1` (p. 116).
  Do the same in code where a loop relies on a relation between variables.
- Binary search's bounds are the common failure point. The book says many good
  programmers got it wrong at first (Vol 3 §6.2.1, p. 410). Check that the loop shrinks
  the range on every iteration.
- A correct final output does not prove each stage works. In quicksort, the final
  insertion pass can make wrong partitions look right (Vol 3 p. 117). Test the stage
  alone, or disable the cleanup in a test build.

Knuth's warning, from quicksort (p. 117): do not trust an implementation just because it
gives the correct answers. This applies to any cleanup pass or fallback that can hide a
bug in the main path.

## A test pattern that matches the book's advice (synthesis)

```python
import random

def check_against_reference(fn, reference, trials=2000, seed=12345):
    """Compare fn with a trusted reference on random and structured inputs."""
    rng = random.Random(seed)            # fixed seed: a failure can be reproduced
    cases = [[], [1], [1, 1], [2, 1], list(range(50)), list(range(50, 0, -1)), [7] * 40]
    for _ in range(trials):
        n = rng.randint(0, 80)
        cases.append([rng.randint(0, 20) for _ in range(n)])   # many duplicates
    for xs in cases:
        assert fn(list(xs)) == reference(list(xs)), xs
```

Use it with `sorted` as the reference for a sort, `bisect` for a search, or a naive
computation for arithmetic. Include the boundary sizes the method is sensitive to (the
cutoff, the table size, the depth limit).

## Performance claims

- Measure before you claim a speed-up, and report the input sizes and the machine.
- A cost argument from the book is evidence about the method, not about your code. Cite
  it for the shape of the curve, and measure the constants (synthesis).
- If a change is meant to fix a worst case, test the worst case directly.
