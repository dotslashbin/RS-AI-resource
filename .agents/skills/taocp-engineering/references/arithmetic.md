# Arithmetic: floating point, integers, GCD, powers, polynomials

Source: Vol 2 Chapter 4. §4.2.1–4.2.2 (floating-point arithmetic and its accuracy,
pp. 226–236), §4.3.1 (classical multiple-precision algorithms, p. 268), §4.5.2 (GCD,
pp. 334–348), §4.6.3 (powers, pp. 462–463), §4.6.4 (Horner's rule, p. 486). Page numbers
are from the EPUB's printed-page anchors. Many displayed formulas in this chapter did not
survive extraction, so the claims below rely on the prose. Code examples are Python;
translate them to the project's language.

## Floating point

### Subtraction of nearly equal values loses accuracy (Vol 2 §4.2.2, p. 229)
- **Fact:** floating-point multiplication and division do not magnify relative error
  much. Subtraction of nearly equal numbers, and addition of a number to one nearly equal
  to its negative, can increase relative error greatly. The book gives this as a general
  rule of thumb (p. 229).
- **Evidence in code:** a difference of two computed quantities that are close together,
  such as `(a + b) - a` for large `a`, or the numerical derivative `(f(x+h) - f(x)) / h`
  for tiny `h`.
- **Action:** rearrange the formula so the cancellation does not happen, work in a wider
  type, or use exact arithmetic for the sensitive part (synthesis).
- **Check:** compare the result with an exact or higher-precision computation on inputs
  that are close together.

### Associativity fails, commutativity holds (Vol 2 §4.2.2, pp. 229–230)
- **Fact:** `(u ⊕ v) ⊕ w` need not equal `u ⊕ (v ⊕ w)`. The commutative law does hold.
  Knuth warns that notations such as a sum of many terms assume associativity, so a
  programmer must be careful not to assume it implicitly (p. 230).

```python
a, b, c = 0.1, 0.2, 0.3
print((a + b) + c)   # 0.6000000000000001
print(a + (b + c))   # 0.6
```

- **Action:** a sum over a list depends on the order of additions. Do not compare totals
  computed in different orders with `==`, and do not reorder a sum during a refactor
  without checking that the change is acceptable (synthesis).
- **Check:** sum a list in two orders and compare with a tolerance. For long sums,
  compensated or exactly rounded summation is the usual remedy. It is not in these
  sections, so cite an external source if you rely on it. Some languages provide one
  (see `language-defaults.md`) (synthesis).

### Rounding is a per-application choice (Vol 2 §4.2.2, p. 236)
- **Fact:** Knuth says no rounding rule can be best for every application, and gives
  income tax as a case that needs its own rule (p. 236).
- **Action:** for money and tax, use exact decimal or integer arithmetic (for example,
  integer cents) and state the rounding rule in the code (synthesis from the book's point).

### Hardware floating point (Vol 2 §4.2.1, p. 226)
- **Fact:** the book's floating-point algorithms use its own model format. It notes that
  most manufacturers adopted the IEEE 754 standard in the late 1980s (p. 226).
- **Action:** for exact behaviour of today's hardware (rounding modes, infinities, NaN,
  subnormal numbers), read the IEEE 754 standard and the language documentation for the
  version in use. The general rules above still apply (synthesis).

## Integer arithmetic and multiplication

- **Schoolbook multiplication** (Vol 2 Algorithm M, §4.3.1, p. 268) takes O(mn) digit
  operations. It is simple, and faster methods appear in §4.3.3 (not extracted here).
- **Use:** many languages provide arbitrary-precision integers (see
  `language-defaults.md`). Write these algorithms yourself only when building a
  big-number library or working where none exists (synthesis).
- **Overflow (synthesis):** in languages with fixed-width integers, check every
  multiplication and addition of large values for overflow. The book's algorithms assume
  each digit operation fits in a machine word.

## GCD

### Euclid's algorithm (Vol 1 §1.1, Algorithm E, p. 2; Vol 2 §4.5.2, Algorithm A, p. 337)
- **Fact:** replace the pair by the smaller number and the remainder, until the remainder
  is zero. The termination argument is Knuth's example of the finiteness property: the
  remainder decreases each time, and a decreasing sequence of positive integers must
  end (Vol 1 p. 4).
- **Use:** reducing fractions to lowest terms, and anywhere a GCD is needed. Prefer the
  library GCD where one exists (synthesis).

### Binary GCD (Vol 2 §4.5.2, Algorithm B, pp. 338–340)
- **Fact:** uses subtraction, parity tests, and halving instead of division. The book
  reports that it is about 20 percent faster than Euclid's algorithm on MIX, and says the
  situation may differ on other computers (p. 340). **(MIX units)**
- **Action:** use it only when the language has no GCD, division is slow on the target,
  and measurement shows a gain (synthesis).
- **Check:** compare with a known-good GCD on random inputs, including zero and equal
  inputs.

### Large numbers: Lehmer's method versus accelerated binary GCD (Vol 2 §4.5.2, pp. 345–348)
- **Fact:** Lehmer's method works with the leading digits of large numbers, so most steps
  use single-precision arithmetic (p. 345). It is faster than Algorithm B for large numbers
  on many computers. But the book adds that the binary method can be sped up the same way,
  "to the point where it continues to win" (p. 348).
- **Conflict (unresolved here):** which one is faster depends on the implementation and
  the machine. Use the big-number library's GCD, and measure if it matters (synthesis).

## Powers

### Right-to-left binary exponentiation (Vol 2 §4.6.3, Algorithm A, pp. 462–463)
- **Fact:** computes `x^n` for a positive integer n by repeated squaring. It works for x
  in any algebraic system with an associative multiplication and an identity element
  (p. 462). It needs about lg n squarings plus one multiplication per 1-bit of n. The
  book's exact count (p. 463) is an image in the EPUB, so this count is synthesis.
- **Action:** use it for modular powers, or for matrices, polynomials, or other objects
  with an associative product, when the language does not already provide it (synthesis
  applying p. 462). §4.6.3 also covers addition chains, which can use fewer
  multiplications; they were not extracted here.
- **Check:** compare with repeated multiplication for n from 1 to 50.

## Polynomials

### Horner's rule (Vol 2 §4.6.4, p. 486)
- **Fact:** evaluate `u(x)` by starting with the leading coefficient, then repeatedly
  multiplying by `x` and adding the next coefficient. It needs n multiplications and n
  additions and stores no partial results (p. 486).
- **Action:** use it for polynomial evaluation instead of computing each power of `x`
  separately.

```python
def horner(coeffs, x):
    """Evaluate coeffs[0] + coeffs[1]*x + ... (lowest degree first) with Horner's rule."""
    result = 0
    for c in reversed(coeffs):
        result = result * x + c
    return result
```

Check: compare with `sum(c * x**i for i, c in enumerate(coeffs))` on small integer inputs.

## Caveats

- Knuth's cost figures in MIX units do not carry over to your hardware. Measure.
