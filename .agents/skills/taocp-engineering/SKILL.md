---
name: taocp-engineering
description: Algorithm and data-structure guidance drawn from Knuth's The Art of Computer Programming, Volumes 1-3 (sorting, searching, hashing, trees, linked lists, random numbers, floating-point and integer arithmetic, GCD, exponentiation, and algorithm analysis). Use when implementing, debugging, refactoring, or reviewing code that chooses or changes a sort, search, hash table, tree, linked structure, shuffle or sampling routine, random generator, numeric routine, or when estimating an algorithm's cost. Not for web, UI, database, networking, concurrency, or framework work, which these books do not cover.
---

# TAOCP Engineering Guide

Use Knuth's *The Art of Computer Programming* as a source of **situation-to-technique**
guidance: which method fits, what evidence in the code points to it, what to change,
and how to check the result. Each technique is cited to volume, section, and printed
page. Your own advice is labelled **(synthesis)**.

The books are **not** an engineering process guide. Most of their material concerns
algorithms in isolation. Apply it to real code only after you have looked at that code.

## Workflow for every task

1. **Locate the code.** Find the function, its callers, its tests, and the types and
   sizes it handles. Grep for existing helpers. Check the project language, lint, and
   test commands. Do not apply a technique to code you have not read.
2. **Check whether the standard library already solves it.** The language's sort,
   binary search, hash map, ordered container, shuffle, and GCD cover most ordinary
   needs; `references/language-defaults.md` lists them per language, with the traps
   (unstable sorts, string-comparing default sorts, insecure generators). Prefer them
   unless the situation needs something specific: in-place sorting with no extra memory,
   a linked structure, a custom order, a guarantee the library does not give, or a
   measured bottleneck. Say which you chose and why.
3. **Name the decision.** Use the map below to find the reference for the situation.
   Read only that reference.
4. **Collect the evidence the reference asks for.** Input size, key type, whether input
   is already sorted or adversarial, whether keys repeat, whether data is in memory, and
   what dominates cost. If the evidence is missing, state the assumption and keep the
   change reversible.
5. **Apply the smallest change that matches the situation.** Preserve the existing
   interface and behaviour. Keep the book's invariant or step order where the code
   depends on it, and write it as a short comment only where it is not obvious.
6. **Verify the behaviour that matters.** Run the existing tests. Add tests for the
   distinction the technique is meant to fix: the bad input, the boundary sizes
   (empty, one element, the cutoff), duplicates, and sorted or reverse-sorted input.
   Measure before claiming a speed-up.

## Effort matches the task

- **Small fix:** one function, one guarantee, one test. Do not switch algorithms for
  a list of ten items, and do not add a hash table or a tree to a loop that runs
  once. Even Knuth's faster sequential search pays off only when the list is not short
  (see `references/searching.md`).
- **Feature or refactor:** change only the code the feature needs. Extract a helper
  only when two real callers need the same logic.
- **Review:** work from the diff and the surrounding code. Report only findings you
  can tie to a location, a consequence, and an action.

## Task-specific guidance

### Implementing or changing an algorithm
- Pick the technique with the reference, then write the code to the stated steps. Keep
  the loop bounds and termination condition exactly as the method defines them.
- Name the invariant the code must keep, and check it at the edges (see
  `references/analysis-and-verification.md`).

### Debugging
- Reproduce with the smallest input that fails. Check the book's known pitfalls for
  the method before reading the whole algorithm: binary search bounds; the empty linked
  list and links not updated on a change; deletion in open addressing; quicksort pivot
  choice, duplicate keys, and recursion depth; and an unstable sort where order of equal
  keys matters.
- A correct final output does not prove each stage is correct. Test the stage alone
  when a cleanup pass could hide a bug (`references/analysis-and-verification.md`).

### Refactoring
- Keep behaviour identical and show it with tests that pass before and after.
- Do not replace a standard library call with a hand-written algorithm during a
  refactor unless the reference names a concrete reason.

### Review
- For each finding give: the **location** (`file:line`), the **consequence** (a concrete
  input and what goes wrong, or the cost that grows), and the **suggested action**.
- Cite the book only where it backs the claim: `[Vol 3 §5.2.2, p. 121]`.
- Do not report style preferences as findings. Do not report a missing technique
  unless the code's situation calls for it.

## Citation and labelling rules

- Cite as `[Vol N §section, p. page]`. Page numbers come from the printed-page anchors
  in the EPUB and are listed per reference. The EPUB's own figures and most displayed
  formulas are missing, so a claim that depends on one is marked as unverified there.
- Label your own examples and synthesis as **(synthesis)**. Mark any MIX-specific cost
  as **(MIX units)**, because those costs do not carry over to modern machines.
- Quote at most about fifteen words of the book. Paraphrase the rest.
- When two sources recommend different things, name the condition that favours each
  one. If the books leave the question open, say so and do not pick a winner.

## Version-sensitive API details

Before relying on a library function's behaviour, check the project's installed language
and library versions (for example `pyproject.toml`, `requirements*.txt`, `package.json`,
`Gemfile.lock`, `go.mod`, `Cargo.toml`, `pom.xml`, or `.csproj`) and read the official
documentation for that version. The books do not cover library APIs, and their examples
use MIX assembly. The code examples in the references are Python; translate them to the
project's language and conventions.

## Reference map

| If you are deciding... | Read |
| --- | --- |
| Which sort to use, or whether a sort is correct and fast enough | `references/sorting.md` |
| How to search a sorted list, a tree, or a table of keys | `references/searching.md` |
| Whether and how to use a hash table, and how to handle collisions or deletion | `references/hashing.md` |
| How to generate, shuffle, or sample random values, or test a generator | `references/random-numbers.md` |
| Whether floating-point, integer, GCD, or powering code is accurate and efficient | `references/arithmetic.md` |
| Whether to use a list, stack, queue, or tree, and how to handle empty and deleted cases | `references/data-structures.md` |
| How to estimate cost, choose a threshold, or verify a method and its invariants | `references/analysis-and-verification.md` |
| What the project's language already provides (stable sort, binary search, secure random, big integers) | `references/language-defaults.md` |
| Which chapter or page a claim comes from, what the EPUB lost, and the change log | `references/source-map.md` |

Read `references/source-map.md` before updating this skill from another book. The
supporting scripts are described there. `scripts/epub_extract.py` turns an EPUB into
page-marked text for re-checking a citation or adding a new source.
