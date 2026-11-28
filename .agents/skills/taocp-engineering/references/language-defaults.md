# Language defaults: what to use before writing an algorithm yourself

**This whole file is synthesis, not from Knuth.** It maps the book's techniques to the
standard tools of common languages, so the skill works in any project. Library behaviour
changes between versions. Before relying on a detail, check the project's installed
language and library version and read the official documentation for it.

Use these first. Write a book algorithm only when the library does not cover the need, or
when a measured problem shows it falls short (see `SKILL.md`, workflow step 2).

## Sorting: stability differs by language

| Language | Stable sort | Unstable or unspecified | Notes |
| --- | --- | --- | --- |
| Python | `sorted`, `list.sort` | none | Stability is guaranteed. |
| JavaScript / TypeScript | `Array.prototype.sort`, `toSorted` (stable since ES2019) | none | Without a comparator, `sort` compares values as strings: `[10, 9, 1].sort()` gives `[1, 10, 9]`. Always pass a comparator for numbers. |
| Ruby | none built in | `Array#sort`, `sort_by` are not guaranteed stable | Add the index as a tie-breaker for a stable sort (example below the table). |
| Java | `Collections.sort`, `List.sort`, `Arrays.sort` on objects | `Arrays.sort` on primitives (stability does not matter for primitives) | |
| Go | `sort.SliceStable`, `slices.SortStableFunc` | `sort.Slice`, `slices.Sort` | |
| C++ | `std::stable_sort` | `std::sort` | |
| Rust | `slice::sort`, `sort_by_key` | `sort_unstable` | |
| C# | LINQ `OrderBy` | `Array.Sort`, `List<T>.Sort` | |

Stable sort in Ruby:

```ruby
items.each_with_index.sort_by { |item, i| [key(item), i] }.map(&:first)
```

When code relies on equal keys keeping their order (for example, sorting by date after
sorting by name), check this table. An unstable sort there is a bug (`sorting.md`).

## Binary search and ordered containers

| Language | Binary search | Balanced ordered map or set |
| --- | --- | --- |
| Python | `bisect` module | none in the standard library |
| JavaScript / TypeScript | none built in | none built in |
| Ruby | `Array#bsearch` (find-minimum mode needs a monotone true/false block) | none in core |
| Java | `Arrays.binarySearch`, `Collections.binarySearch` | `TreeMap`, `TreeSet` |
| Go | `sort.Search`, `slices.BinarySearch` | none in the standard library |
| C++ | `std::lower_bound`, `std::upper_bound`, `std::binary_search` | `std::map`, `std::set` |
| Rust | `binary_search`, `partition_point` | `BTreeMap`, `BTreeSet` |
| C# | `Array.BinarySearch`, `List<T>.BinarySearch` | `SortedDictionary`, `SortedSet` |

With duplicate keys, most "find" style binary searches return some matching index, not
the first one. Use a lower-bound search when the first match matters (`searching.md`).

## Randomness

| Language | Shuffle | Secure generator (tokens, keys, passwords) |
| --- | --- | --- |
| Python | `random.shuffle` | `secrets`, `random.SystemRandom` |
| JavaScript / TypeScript | none built in; write Algorithm P | `crypto.getRandomValues`; in Node also `crypto.randomInt` |
| Ruby | `Array#shuffle` | `SecureRandom` |
| Java | `Collections.shuffle` | `java.security.SecureRandom` |
| Go | `rand.Shuffle` (`math/rand`, `math/rand/v2`) | `crypto/rand` |
| C++ | `std::shuffle` | not guaranteed by the standard; use the OS or a crypto library |
| Rust | `rand` crate, `SliceRandom::shuffle` | `rand::rngs::OsRng`, `getrandom` |
| C# | `Random.Shuffle` (.NET 8 and later) | `System.Security.Cryptography.RandomNumberGenerator` |

`Math.random` in JavaScript, `rand()` in C, and `java.util.Random` are not secure. The
Java documentation describes `java.util.Random` as a 48-bit linear congruential generator
and cites Knuth Vol 2 §3.2.1, which is the generator family `random-numbers.md` covers.

## Arithmetic

| Language | Big integers | GCD | Modular power | Exact decimal |
| --- | --- | --- | --- | --- |
| Python | built in (`int`) | `math.gcd` | `pow(b, e, m)` | `decimal`, `fractions` |
| JavaScript / TypeScript | `BigInt` | none built in | none built in | none built in |
| Ruby | built in (`Integer`) | `Integer#gcd` | `Integer#pow(e, m)` | `BigDecimal`, `Rational` |
| Java | `BigInteger` | `BigInteger.gcd` | `BigInteger.modPow` | `BigDecimal` |
| Go | `math/big` | `big.Int.GCD` | `big.Int.Exp` | none in the standard library |
| C++ | none in the standard library | `std::gcd` (C++17) | none built in | none built in |
| Rust | none in the standard library | none in the standard library | none built in | none built in |
| C# | `System.Numerics.BigInteger` | `BigInteger.GreatestCommonDivisor` | `BigInteger.ModPow` | `decimal` |

- Python's `math.fsum` gives an exactly rounded sum of floats, which addresses the
  order-dependence in `arithmetic.md`.
- Integer overflow behaviour differs: Rust panics in debug builds and wraps in release
  builds by default; Java, Go, C#, and C++ (unsigned) wrap; signed overflow in C++ is
  undefined behaviour. Check before porting an arithmetic algorithm.

## Hash maps and adversarial keys

Most built-in hash maps defend against deliberately colliding keys, which Knuth's hash
functions do not address (`hashing.md`):

- Python randomises `str` and `bytes` hashes per process.
- Rust's `HashMap` uses a keyed hash with random keys by default.
- Go randomises map hashing per map.
- Ruby uses a keyed hash with a random seed for strings.
- Java's `HashMap` turns long collision chains into balanced trees.

A hand-written hash table, or a custom hash for a key type, loses this protection unless
you add it.

## Queues and lists

| Language | Double-ended queue | Linked list |
| --- | --- | --- |
| Python | `collections.deque` | none (rarely needed) |
| JavaScript / TypeScript | none built in (`Array.shift` is O(n) in general) | none built in |
| Ruby | `Array` (`push`, `shift`) | none built in |
| Java | `ArrayDeque` | `LinkedList` |
| Go | none built in | `container/list` |
| C++ | `std::deque` | `std::list`, `std::forward_list` |
| Rust | `VecDeque` | `LinkedList` |
| C# | none built in (`Queue<T>` is one-ended; `LinkedList<T>` works at both ends) | `LinkedList<T>` |
