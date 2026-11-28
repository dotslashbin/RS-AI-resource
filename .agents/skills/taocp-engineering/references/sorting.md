# Sorting: which method, and how to check it

Source: Vol 3 §5.2 (Internal Sorting), §5.3.1 (Minimum-Comparison Sorting). Page numbers
are from the EPUB's printed-page anchors. Vol 1 §1.1 defines "algorithm" if you need the
contract a sort must meet. Code examples are Python; translate them to the project's
language.

## First question: do you need a sort at all?

Use the language's standard sort unless one of the conditions below applies. Check
`language-defaults.md` for whether that sort is stable in the project's language, because
this varies (synthesis). Look for these conditions in the code before choosing a method:

- **The data is in a linked list.** Copying it into an array and back costs time and
  memory. Use a list merge sort instead (Vol 3 §5.2.4, Algorithm L, p. 164).
- **The keys are small integers, or fixed-width digit strings.** A distribution (radix)
  sort avoids comparisons entirely (Vol 3 §5.3.1, p. 181; §5.2.5, p. 169).
- **Comparisons are expensive and moves are cheap** (for example, a remote comparison).
  Use a method that minimises comparisons: binary insertion, two-way merging, or tree
  selection (p. 183). See the lower-bound note below.
- **Stability matters** (equal keys must keep their input order). Quicksort and heapsort
  are not stable. Quicksort as written exchanges equal keys (Vol 3 p. 115). Use a merge or
  insertion method, or the language's stable sort (synthesis from the algorithms as
  written).
- **A worst-case time guarantee matters** (for example, input chosen by an attacker).
  Use heapsort or merge sort, or quicksort with the depth limit below (p. 122, p. 148).

## Techniques

### Straight insertion (Vol 3 §5.2.1, Algorithm S, pp. 80–81)
- **Situation:** the input is small, or almost sorted, and simplicity matters.
- **Evidence:** the array is short (measure the crossover on your data), or each new
  item usually belongs near the end.
- **Action:** insert each item by shifting larger items one place right until the
  insertion point is found. Stop shifting when the item is not less than its left
  neighbour. In that form equal keys are not moved past each other, so the method is
  stable (synthesis from Knuth's step S3).
- **Check:** the output is sorted, the input list is a permutation of the output, and the
  equal-key order is unchanged in a test with duplicate keys.
- **Exception / misuse:** on random input it makes roughly N²/4 comparisons (Vol 3
  p. 82). Do not use it on large, unsorted, or adversarial input.
- **Note:** binary insertion reduces the comparisons but not the moves (Vol 3 pp. 82–83).

### Shellsort (Vol 3 §5.2.1, Algorithm D, p. 84)
- **Situation:** you want a simple in-place sort that is much faster than insertion on
  medium-sized arrays, and you can afford tuning.
- **Action:** sort elements that are h apart for a decreasing sequence of gaps, the last
  of which is 1. The choice of gaps matters. Knuth notes that some sequences are much
  better than others (p. 84).
- **Check:** benchmark the gap sequence you pick on your data.
- **Exception:** the opening of the section gives no single best sequence. Pick a published
  one and measure it (synthesis).

### Bubble sort (Vol 3 §5.2.2, pp. 107–110)
- **Situation:** do not use it. Knuth analyses it and concludes that it has nothing to
  recommend it except a catchy name and some theoretical interest (p. 110). It takes more
  than twice as long as straight insertion.
- **Review action:** if you see a bubble sort, replace it with insertion for small input
  or with the library sort.

### Quicksort, Algorithm Q (Vol 3 §5.2.2, pp. 115–122)
- **Situation:** general in-memory sorting when average speed matters and stability does
  not.
- **Evidence the code needs safeguards:** the pivot is always the first (or last) key,
  and the input can be sorted or reverse-sorted. The book says that on sorted input,
  each partition removes only one element, so the time becomes proportional to N²
  rather than N log N (p. 121).
- **Action, in order:**
  1. **Pivot choice.** Use a random pivot (Hoare's suggestion, pp. 121–122), or the
     median of three sampled keys (Singleton, p. 122). The random pivot gives good
     protection against the worst case. The median of three cuts the number of
     comparisons by a constant factor, and its worst case is still of order N², but the
     book says that case will hardly ever occur (p. 122).
  2. **Duplicate keys.** The partition must stop on keys equal to the pivot and exchange
     them. Algorithm Q does this on purpose. Singleton's idea of exchanging equal keys
     keeps the inner loops fast and splits subfiles nearly in half when equal keys are
     present (p. 115). A Lomuto-style partition (one pass, `<` against the pivot) does
     the opposite: it sends every copy of a repeated key to one side, so N equal keys
     recurse N deep and run in O(N²) time or overflow the stack (synthesis; this
     failure was observed in testing). Use a Hoare-style partition as in the example
     below, or a three-way (Dutch national flag) partition.
  3. **Stack depth.** After partitioning, sort the smaller part next and defer the larger
     one. Algorithm Q's step Q7 does this, so its stack never holds more than about lg N
     entries (pp. 115–116). In recursive code, recurse on the smaller part and loop on
     the larger. This bounds memory. It does not bound time; step 5 does.
  4. **Small-subfile cutoff.** Leave subfiles of M or fewer items unsorted, then finish
     with one pass of straight insertion (step Q9, pp. 116–117, an idea due to Sedgewick).
     The book adds that this saves overhead "unless locality of reference is significant"
     (p. 115). On cached hardware, sorting each small subfile as soon as it appears can be
     better (synthesis). The book's analysis picks M = 9 for MIX (p. 121). That value is
     **(MIX units)**. Measure M on your target.
  5. **Depth limit.** Count how many times a subfile has been partitioned. If it exceeds
     about 2 lg N, switch to heapsort (Musser, p. 122). This gives an O(N log N) worst-case
     guarantee with almost no cost to the average.
  6. **Very large inputs.** Frazer and McKellar's samplesort (p. 122) is an option when N
     is very large. The book describes it. It is not usually needed.
- **Check:** test sorted, reverse-sorted, all-equal, few-distinct-keys, and random inputs,
  at sizes around M and large enough to expose depth problems. All-equal input is
  mandatory whenever keys can repeat. Use at least 5,000 items so that a recursion-depth
  failure shows up. Time the sorted-input case so a regression shows up.
- **Pitfall the book names (p. 117):** the final insertion pass can hide bugs in the
  partitioning steps, because the output is correct even if partitioning is wrong. Test
  the partition routine on its own, or disable the cleanup pass in a test.
- **Analysis caveat (p. 119):** the average-case analysis assumes distinct keys. Knuth
  reports that equal keys do not hurt Algorithm Q much and seem to help, because of
  point 2.

Minimal example (synthesis, not from the book): median-of-three pivot, Hoare-style
partition, smaller part first, cutoff to insertion. It was tested against `sorted` on
sorted, reverse-sorted, all-equal (50,000 items), and random inputs with many duplicates.

```python
def quicksort(a, lo=0, hi=None, cutoff=9):
    """Sort a[lo:hi] in place. Recurses on the smaller part and loops on the larger."""
    if hi is None:
        hi = len(a)
    while hi - lo > cutoff:
        mid = (lo + hi - 1) // 2
        pivot = sorted((a[lo], a[mid], a[hi - 1]))[1]   # median of three (Singleton)
        i, j = lo, hi - 1
        while i <= j:                  # Hoare-style: stops on keys equal to the pivot
            while a[i] < pivot:
                i += 1
            while a[j] > pivot:
                j -= 1
            if i <= j:
                a[i], a[j] = a[j], a[i]
                i += 1
                j -= 1
        # Now a[lo:j+1] <= pivot <= a[i:hi]. Sort the smaller part first (step Q7),
        # so the recursion depth stays at most about lg N.
        if j + 1 - lo < hi - i:
            quicksort(a, lo, j + 1, cutoff)
            lo = i
        else:
            quicksort(a, i, hi, cutoff)
            hi = j + 1
    # Straight insertion (Algorithm S) finishes the small range.
    for k in range(lo + 1, hi):
        x, m = a[k], k - 1
        while m >= lo and x < a[m]:
            a[m + 1] = a[m]
            m -= 1
        a[m + 1] = x
```

This sketch bounds memory but not time. For a time guarantee, add the heapsort fallback
from step 5.

### Heapsort (Vol 3 §5.2.3, Algorithm H, pp. 145–148)
- **Situation:** in-place sorting with a worst-case O(N log N) guarantee, when stability
  is not needed.
- **Fact:** the book calls heapsort the first method it presents that is guaranteed to be
  of order N log N, whatever the input. On average it is slower than quicksort (p. 148).
- **Action:** build a heap, then repeatedly move the top to the end. It is also the
  fallback for quicksort's depth limit (p. 122).
- **Check:** same tests as quicksort. Heapsort is not stable (synthesis).

### Merge sort (Vol 3 §5.2.4, pp. 158–164)
- **Situation:** stability matters, the data is in a linked list, or you need external
  or streamed merging.
- **Fact:** merge sorting is also guaranteed O(N log N), but it needs more memory than
  heapsort (p. 148). Algorithm L sorts a linked list by merging, using link fields
  instead of a second array (p. 164).
- **Action:** merge two sorted runs by repeatedly taking the smaller front item. For a
  stable merge, take from the left run on ties (synthesis).
- **Check:** verify the merge on duplicate keys and when one run is empty.

### Distribution (radix) sort (Vol 3 §5.2.5, p. 169)
- **Situation:** keys are integers of bounded size, or strings of bounded length.
- **Evidence to look for:** a key that is a fixed number of digits or characters.
- **Action:** sort by the least significant digit first, using a stable pass for each
  digit. Knuth's card-deck argument shows why this works: items in different piles for
  the final digit are already ordered by that digit, and items in the same pile keep
  their earlier order (p. 169).
- **Check:** compare with the library sort on random keys that include leading zeros and
  equal keys.
- **Exception:** keys are not bounded, or are not digit-like. Use a comparison sort.

### Lower bound on comparisons (Vol 3 §5.3.1, pp. 181–183)
- **Fact:** any comparison sort needs about n lg n comparisons in the worst case
  (pp. 182–183). Radix methods make no comparisons at all (p. 181).
- **Use:** only when comparisons dominate cost. For ordinary in-memory sorting, the lower
  bound does not decide the method.

## Where the books and modern practice diverge

- Knuth's analyses are in MIX units, a 1960s machine model. Constants, cache effects,
  and branch costs on modern hardware differ. Measure before trusting a threshold
  (synthesis; this is why the cutoff is a parameter).
- External and tape sorting (Vol 3 §5.4) assumes tapes. Its principles (merge runs,
  minimise passes) can apply to disks, but the details do not (synthesis).
