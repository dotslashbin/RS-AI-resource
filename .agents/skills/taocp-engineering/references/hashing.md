# Hashing: hash functions, collisions, deletion

Source: Vol 3 §6.4 (Hashing), which begins on p. 513. Page numbers are from the EPUB's
printed-page anchors. Use this file when a method looks up keys by exact match and order
does not matter. For ordered queries, see `searching.md`. Most projects should use the
language's built-in hash map. This file matters when you write or tune a table, choose a
hash for custom keys, or review one (synthesis).

Programmers make two almost independent decisions: the **hash function** (how a key
becomes an address) and the **collision method** (what to do when two keys share an
address) (p. 514). Collisions are expected even in a fairly large table. With 23 keys in
365 slots, a collision is more likely than not (the birthday paradox, p. 513).

## Hash functions

### Division method (Vol 3 §6.4, pp. 515–516)
- **Action:** `h(K) = K mod M`.
- **Choose M carefully:**
  - Avoid M even. Then the parity of the key is carried into the address, which biases
    many real key sets (pp. 515–516).
  - Avoid a power of the machine's radix. Then `K mod M` keeps only the low digits of
    the key and ignores the rest (p. 516).
  - Avoid a multiple of 3 for alphabetic keys. Then keys that differ only by a
    permutation of letters tend to collide (p. 516).
  - Knuth's collision programs assume M is prime (Program L, p. 527).
- **Check:** feed the real keys through and look at the histogram of addresses, not
  just the average probe count.

### Multiplicative method (Vol 3 §6.4, pp. 516–518)
- **Action:** multiply the key by a constant `A` that is relatively prime to the word
  size `w`. When M = 2^m, use the leading m bits of the low-order word of `A·K` as the
  address (p. 516). Choosing A near `w/φ` (φ the golden ratio) is "Fibonacci hashing"
  (p. 518).
- **Why:** the book says multiplication by a suitable constant has demonstrably good
  properties (p. 516). Multiplication is also often faster than division (p. 516).
- **Check:** same histogram check as above.

Minimal example (synthesis, checked when this skill was written): 1000 keys that are all
multiples of 1024, into a table of 1024 slots.

```python
M_BITS = 10
M = 1 << M_BITS
w = 32
keys = [i * 1024 for i in range(1000)]          # low 10 bits are all zero

low_bits = {k % M for k in keys}                 # power-of-two modulus: keeps low bits
A = 2654435769                                   # about 2^32 / golden ratio, odd
fib = {((A * k) % (1 << w)) >> (w - M_BITS) for k in keys}
print(len(low_bits), len(fib))                   # prints: 1 765
```

The power-of-two modulus puts every key in slot 0. The multiplicative form spreads them
over 765 distinct slots. Knuth's point is that real keys have structure, and the hash
function must break up clusters of similar keys (p. 514). Run the same comparison on a
sample of the real keys.

- **Conflict (unresolved by the book):** Knuth gives both the prime-M division method and
  the multiplicative method. Many modern tables use power-of-two sizes, which need the
  multiplicative or mixing style. Choose by the table implementation and test it
  (synthesis).
- **Not covered:** keys chosen by an attacker. Knuth's functions are not designed to
  resist someone who knows them. For untrusted input, use the language's built-in map
  if it randomises or keys its hash (see `language-defaults.md`), or a vetted keyed hash
  (synthesis).
- **Middle-square method** (p. 515): Knuth says experiments show it is not bad when keys
  lack many leading or trailing zeros, but that there are "safer and saner ways". Do not
  use it for new code.

## Collision methods

### Chaining (Vol 3 §6.4, Algorithm C, p. 521)
- **Situation:** the number of keys varies, or deletion must be simple.
- **Action:** each address holds a linked list. Keeping each list sorted by key makes
  unsuccessful searches faster, and those searches precede every insertion (p. 521).
- **Check:** delete from the middle, the head, and the tail of a chain. Confirm that
  search still finds the others.
- **Deletion:** straightforward, because it is just deletion from a linked list (p. 534).

### Linear probing (Vol 3 §6.4, Algorithm L, pp. 526–527)
- **Situation:** the table fits in memory, it is not nearly full, and speed matters more
  than simplicity.
- **Action:** on a collision, step to the next slot (wrapping around) until you find the
  key or an empty slot. The book treats the table as full when N = M − 1, not M, and
  explains why in its exercise 15 (p. 526).
- **Hazard:** keys whose hash codes are consecutive form long runs. Knuth suggests stepping
  by a constant c relatively prime to M instead of by 1 (p. 528).
- **Deletion:** do not just mark the slot empty, because that breaks later searches. Use
  Algorithm R (p. 534), which moves later entries back into the gap. This works only with
  linear probing.

### Double hashing (Vol 3 §6.4, Algorithm D, pp. 528–531)
- **Situation:** the table gets nearly full. The book says double hashing is
  advantageous only then, because each probe of linear probing is slightly cheaper
  (p. 530).
- **Action:** use a second hash `h2(K)` for the step size. It must be relatively prime
  to M, so every slot is probed (p. 529). If M is prime, any value from 1 to M − 1 works;
  if M is a power of two, any odd step works.
- **Trade-off:** computing `h2` from `h1` is cheaper but causes secondary clustering, so
  searches need slightly more probes (p. 529). In the book's own measurement the cheaper
  version won: "secondary clustering is preferable to independent double hashing" in that
  case (p. 531). Measure probe counts and hash cost together.
- **Check:** verify that the probe sequence visits every slot before reporting full.
- **Deletion:** the book says no deletion method like Algorithm R is possible for
  double hashing (p. 534). See the next section.

## Deletion, summarised

| Method | Deletion | Source |
| --- | --- | --- |
| Chaining | Remove from the list | p. 534 |
| Linear probing | Algorithm R (moves later entries back) | p. 534 |
| Double hashing | No analogue of Algorithm R. Mark cells deleted, and rebuild when too many accumulate | p. 534 |

Algorithm R moves entries, which is a problem if other code holds pointers into the
table. The book's alternatives are a reference count per key, or a periodic sweep that
clears cells marked deleted and reinserts the rest (p. 534).

## Analysis and when hashing is the wrong tool

- Knuth's average-case results depend on the probability model. Using a hash means
  trusting the laws of probability, and the worst case is "almost unthinkably bad"
  (p. 534). Confirm the average holds for your keys by measuring probe counts.
- Hashing does not support ordered queries (min, max, range, prefix). Use a tree or a
  trie for those (`searching.md`).
- The formulas for average probes are displayed equations in the EPUB and did not
  survive extraction. This guide does not quote them. Check the printed book before
  citing a number.
