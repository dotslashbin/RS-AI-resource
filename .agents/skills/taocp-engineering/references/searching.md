# Searching: sequential, binary, trees, tries

Source: Vol 3 §6.1 (Sequential Searching), §6.2.1 (Searching an Ordered Table), §6.2.2
(Binary Tree Searching), §6.2.3 (Balanced Trees), §6.2.4 (Multiway Trees), §6.3 (Digital
Searching). Hash-table searching is in `hashing.md`. Page numbers are from the EPUB's
printed-page anchors. Code examples are Python; translate them to the project's language,
and check `language-defaults.md` for the built-in binary search and ordered containers.

## Decision table

| Situation | Method | Source |
| --- | --- | --- |
| Unsorted list, one or few lookups | Sequential search (sentinel form if the list is long) | §6.1, p. 396–397 |
| Repeated lookups in a table that changes rarely, exact match only | Sort once, then binary search, or hash | §6.2.1, p. 409; `hashing.md` |
| Sorted array, need the position of a key or the insertion point | Binary search (prefer the library's) | §6.2.1, p. 410–411 |
| Ordered set with inserts and deletes, plus min, max, range, or k-th item | Balanced tree (AVL-style) | §6.2.2–6.2.3, p. 458–459 |
| Data too big for memory, read in pages | Multiway tree (B-tree-style pages) | §6.2.4, p. 481 |
| Keys are strings and you need prefix lookups | Trie | §6.3, p. 492 |

## Techniques

### Sequential search with a sentinel (Vol 3 §6.1, Algorithm Q, p. 397)
- **Situation:** a linear scan over a list that is long enough for the bounds check to
  matter.
- **Action:** put the search key in a dummy slot after the last element, so the loop
  needs no end-of-list test on each step. Check afterwards whether you found the
  sentinel or a real element. The book says this is faster unless the list is quite
  short (p. 397).
- **Check:** test an empty list, a key that is absent, a key at the last position, and
  a key that appears more than once. Confirm the sentinel is not left in the data.
- **Misuse:** do not add a sentinel to a shared list that other code reads, and do not
  use it on a list that is short enough that the simple loop is clearer. For a few
  dozen items the language's built-in membership test or a plain loop is fine
  (synthesis). In most high-level languages the bounds check is not the dominant cost,
  so measure before adding a sentinel (synthesis).

### Binary search (Vol 3 §6.2.1, Algorithm B, pp. 410–411)
- **Situation:** the keys are sorted in increasing order and you can read any element by
  index.
- **Evidence:** the array is sorted (check it, or make sure the caller guarantees it).
- **Action:** keep inclusive bounds `lo` and `hi`. Compare the key with the middle
  element and narrow the range. Stop when `lo > hi` (not found).
- **Pitfall:** the book warns that "many good programmers have done it wrong the first
  few times they tried" (p. 410). The usual failures are an off-by-one in the bounds, an
  infinite loop when bounds do not shrink, and an unchecked empty array.
- **Cost:** about lg N comparisons (p. 410). For a successful search the worst case is
  k comparisons when 2^(k−1) ≤ N < 2^k (Theorem B, pp. 412–413).
- **Check:** the example below agrees with `bisect` on every key from below the minimum
  to above the maximum, including duplicates if they are allowed.

```python
def bsearch(keys, k):
    """Return an index of k in sorted keys, or -1. Inclusive bounds (Algorithm B)."""
    lo, hi = 0, len(keys) - 1
    while lo <= hi:                    # the key can only be in keys[lo..hi]
        mid = (lo + hi) // 2
        if k < keys[mid]:
            hi = mid - 1
        elif k > keys[mid]:
            lo = mid + 1
        else:
            return mid
    return -1
```

Verified by a test that compares it with Python's `bisect.bisect_left` over 0..201 for
keys `range(0, 200, 3)`. Use the library's binary search for ordinary code (synthesis).
Write your own only when the search must return something the library does not give you.
- **Duplicates (synthesis):** this version returns some matching index, not necessarily
  the first. If the code needs the first or last match, or the insertion point, use a
  lower-bound or upper-bound search instead.
- **Exception:** the optimality result (p. 413) covers methods based only on comparing
  keys. The same section describes interpolation search, which uses the numeric key
  values to guess a position, as people do with a dictionary (pp. 419–420). It takes about
  lg lg N steps on random keys, but the book reports that in simulations it does not save
  enough to pay for its extra arithmetic unless the table is rather large (beyond about
  65,536 entries). Real files are often not random enough. It works best in the early
  stages of searching a large external file, with binary search finishing (p. 420).
  Hashing can also beat binary search for exact-match lookups.

### When a sorted table beats a sequential scan (Vol 3 §6.2.1, p. 409)
- **Fact:** one search does not justify a sort, but repeated searches do. Sorting costs
  once, and each later search is logarithmic.
- **Action:** if a function sorts a list only to search it once, the sort is wasted.
  Replace the sort with a scan. If the list is searched many times, keep it sorted or
  index it.

### Binary search trees, and why sorted input breaks them (Vol 3 §6.2.2–6.2.3, pp. 458–459)
- **Fact:** plain tree insertion gives good trees when the input is random, but a
  degenerate tree can occur (p. 458). Sorted input is the usual trigger (synthesis).
- **Evidence:** keys are inserted in order (timestamps, ids assigned in sequence).
- **Action:** use a balanced tree. The book's method (Adelson-Velsky and Landis) keeps two
  extra bits per node and guarantees O(log N) search and insertion (p. 459).
- **Check:** insert 10,000 keys in increasing order and confirm the height is logarithmic.
- **Exception:** most languages provide a balanced ordered container (see
  `language-defaults.md`). Use it instead of writing a tree (synthesis).

### Multiway trees for external data (Vol 3 §6.2.4, p. 481)
- **Situation:** the table is too big for memory and each node visit is a slow read.
- **Action:** store many keys per page, so each page read gives high branching. Keep the
  root page in memory (p. 481). Very large pages are not better, because reading a page
  takes longer as it grows (p. 481). The book's example uses 128-way branching, which finds a
  key in a million entries after three page reads, with the root page in memory so that
  only two are disk reads (p. 481). Its timing figures are for an old disk model, but the
  principle carries over.
- **Check:** count page reads, not comparisons, when you test this.

### Digital searching with tries (Vol 3 §6.3, p. 492)
- **Situation:** keys are strings, and you need prefix queries or lookups by character.
- **Action:** make each node a table indexed by the next character. Search by subscripting
  one character at a time (Algorithm T). The book quotes the name "table look-at" for
  this, as opposed to "table look-up" (p. 492).
- **Check:** test keys that are prefixes of other keys, the empty string, and an absent
  prefix. Confirm that node arrays match the alphabet size you chose.
- **Exception:** a trie over a large alphabet with sparse keys wastes space. Use a
  hash map or a compressed trie in that case (synthesis).

## Caveats

- Binary search needs a sorted table. A quick sortedness check is O(N); do not add it to
  every call inside a loop (synthesis).
- The book's comparison costs are for MIX. On modern hardware a cache miss can dominate
  a comparison, so measure the choice on your data before relying on the ranking (synthesis).
- The text on secondary-key retrieval (§6.5) was not reviewed for this guide.
