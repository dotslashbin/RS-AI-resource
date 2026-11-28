# Random numbers: generators, shuffles, sampling, tests

Source: Vol 2 §3.1 (applications, pp. 1–2), §3.2.1 (linear congruential method, pp. 10–24),
§3.2.2 (other methods, pp. 26–27), §3.3 (statistical tests, pp. 42–70), §3.3.4 (spectral
test, p. 93), §3.4.2 (sampling and shuffling, pp. 142–146). Page numbers are from the
EPUB's printed-page anchors. Code examples are Python; translate them to the project's
language.

Scope: these chapters are about **simulation, sampling, and randomized algorithms**. The
book lists cryptography among the uses of randomness (p. 2) and discusses public-key
methods in Vol 2 Chapter 4, but it does not give a generator for secrets. The rule
below for security use is **(synthesis)**.

## Do not write your own generator

- The linear congruential method was by far the most popular kind of generator when the
  book was written (p. 10). Its quality depends entirely on the constants. Bad constants
  give short periods or visible patterns.
- Altering a good generator "a little" in the hope of more randomness usually makes it
  much worse (p. 26). Do not create a new generator by tweaking constants or combining
  steps.
- Multipliers of the simple form "1 plus a power of the radix", such as B²+1 for MIX's
  byte size B, are cheap to compute but discouraged. Early experiments showed that the
  numbers "just aren't random enough" (p. 24).
- The spectral test is the strongest test the book gives for these generators. All good
  generators pass it, and all generators then known to be bad fail it (p. 93).

**Action:** use the language's standard generator for simulation, sampling, and test
data, seeded from a source appropriate to the task. A fixed seed makes test runs
reproducible. Write or change a generator only if the task is about generators
(synthesis). See `language-defaults.md` for each language's generator.

## Security use

**(synthesis)** Tokens, passwords, keys, nonces, and session identifiers need a
cryptographically secure source. Use the language's secure generator (see
`language-defaults.md`) or the operating system's. Knuth's generators and the default
non-secure generator of most languages are predictable and must not be used for this.
Do not cite Knuth as support for a security decision.

## Shuffling: Algorithm P (Vol 2 §3.4.2, p. 145)

- **Situation:** you need a uniform random permutation of a sequence, in place.
- **Action:** for j from the last index down to the second, pick `k` uniformly in
  `0..j` and swap positions `k` and `j`. Knuth's form is `k = ⌊jU⌋ + 1` in 1-based
  terms, where U is uniform in [0, 1). He says `k` should not be computed by taking a
  remainder modulo `j` (p. 145). The algorithm is due to Fisher and Yates, and to
  Durstenfeld for computers.
- **Common bugs (synthesis):** picking `k` from the whole range on every step instead of
  `0..j`, which is biased; and reducing a random integer modulo `j`, which the book warns
  against.
- **Known limit (pp. 145–146):** if the generator has only `m` possible states, the shuffle
  can produce at most `m` distinct permutations, because the first number drawn decides
  the whole result. With `m = 2^32`, some orders of only 13 items can never occur. The book
  notes most applications do not need every permutation, but that getting them all
  uniformly needs at least lg t! random bits of seed. When every permutation must be
  reachable (for example, card games with money at stake), use a generator with enough
  state and a secure seed (synthesis).

Checked when this skill was written: over 60,000 shuffles of three items, all six orders
appeared about 10,000 times each.

```python
import random

def shuffle_p(xs, rng=random):
    """Uniform in-place shuffle (Vol 2 Algorithm P, Fisher-Yates)."""
    j = len(xs)                           # 1-based j runs from len down to 2
    while j > 1:
        k = int(rng.random() * j)         # 0-based k in [0, j-1]; no modulo
        j -= 1
        xs[j], xs[k] = xs[k], xs[j]
    return xs
```

Use the library shuffle when there is one, unless you need a specific generator. The
check is the same either way: a histogram over all permutations of a small list.

## Sampling a fixed number of records in one pass: Algorithm S (Vol 2 §3.4.2, pp. 142–143)

- **Situation:** choose exactly `n` of `N` records, uniformly, reading the data once,
  when the data may not fit in memory and `N` is known.
- **Action:** when `t` records have been read and `m` selected, select the next record
  with probability `(n − m) / (N − t)`. The book proves that each record is chosen with
  probability `n/N` and that the sample always has exactly `n` items (pp. 142–143).
- **Pitfall:** selecting each record with probability `n/N` gives only an average of `n`
  (p. 142). It is the wrong method when the exact size matters.
- **Seeds:** use a different generator state each run, so samples from different runs are
  not related (p. 143).
- **If `N` is unknown in advance:** use reservoir sampling, Algorithm R in the same section
  (p. 144). This guide has not extracted its steps; read them before implementing it.

```python
import random

def select_sample(records, n, rng=random):
    """Choose exactly n records uniformly in one pass (Vol 2 Algorithm S)."""
    N = len(records)
    assert 0 < n <= N
    out, m = [], 0
    for t, rec in enumerate(records):     # t records seen so far
        if (N - t) * rng.random() < n - m:
            out.append(rec)
            m += 1
            if m == n:
                break
    return out
```

Check it with many runs: every record should be chosen with a frequency close to `n/N`.

## Statistical tests (Vol 2 §3.3)

- The chi-square test is the basic test for comparing observed counts with expected
  counts (§3.3.1, p. 42).
- Empirical tests include the frequency test, serial test, gap test, poker test,
  coupon-collector test, permutation test, run test, maximum-of-t test, collision test,
  birthday spacings test, and serial correlation test (§3.3.2, pp. 61–70).
- **Use:** when you change a generator, or when a simulation result looks wrong, run the
  frequency and serial tests as a first check (synthesis).
- **Interpretation (synthesis):** a statistical test can fail by chance, so repeat a
  failing test with fresh data before concluding the generator is bad. Passing tests
  never prove that a generator is good.

## Where the advice runs out

- The book's tests check a sequence of numbers. They do not tell you whether an
  application uses randomness correctly, for example whether a sample is biased by how
  the records are ordered. Check that separately.
- §3.5 ("What is a random sequence?") was not extracted for this guide.
