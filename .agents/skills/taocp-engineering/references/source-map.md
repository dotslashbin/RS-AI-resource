# Source map, extraction report, and change log

This file records what the guidance is built on, what was lost in extraction, and how to
merge a new book. Read it before updating the skill.

## Sources

| Volume | Edition | EPUB file name | Spine documents extracted |
| --- | --- | --- | --- |
| 1, Fundamental Algorithms | 3rd | `TAoCP_Vol_1_Fundamental Algorithms_3rd_Edition.epub` | 26 |
| 2, Seminumerical Algorithms | 3rd | `TAoCP_Vol_2_Seminumerical_Algorithms_3rd_Edition.epub` | 29 |
| 3, Sorting and Searching | 2nd | `TAoCP_Vol_3_Sorting_and_Searching_2nd_Edition.epub` | 27 |

Format: EPUB with XHTML body text, an OPF package, and a `page-map.xml` of printed page
numbers. All three were readable with the Python standard library. Each table of contents
matches the section numbers used in this skill. The guidance does not depend on the MIX
programs.

The book files are not stored in the skill. Citations point to the printed books. Keep
quotations short (about fifteen words) and paraphrase the rest.

## Chapters and sections used

Pages are where the section begins or where the cited claim sits.

**Vol 1**
- §1.1 Algorithms, pp. 2–6 (definition, Euclid's algorithm, five properties)
- §1.2.10 Analysis of an Algorithm, pp. 96–97 (step counts, Kirchhoff's law of flows)
- §2.2.2 Sequential Allocation, p. 244
- §2.2.3 Linked Allocation, pp. 255–260 (seven-point comparison, two common errors, queues)
- §2.3.1 Traversing Binary Trees, p. 318 (opening definition only)

**Vol 2**
- §3.1 Introduction, pp. 1–2 (applications of random numbers)
- §3.2.1 Linear Congruential Method, pp. 10–24 (choice of constants, potency)
- §3.2.2 Other Methods, pp. 26–27 (why modifying a good generator is risky)
- §3.3.1–3.3.2 Statistical Tests, p. 42, pp. 61–70
- §3.3.4 Spectral Test, p. 93
- §3.4.2 Random Sampling and Shuffling, pp. 142–146 (Algorithms S, R, and P)
- §4.2.1–4.2.2 Floating Point Arithmetic and its accuracy, p. 226, pp. 229–230, p. 236
- §4.3.1 Classical Algorithms, p. 268 (Algorithm M)
- §4.5.2 Greatest Common Divisor, pp. 334–348 (Algorithms A and B, Lehmer's method)
- §4.6.3 Evaluation of Powers, pp. 462–463 (Algorithm A)
- §4.6.4 Evaluation of Polynomials, p. 486 (Horner's rule)

**Vol 3**
- §5.2.1 Sorting by Insertion, pp. 80–84 (Algorithms S and D)
- §5.2.2 Sorting by Exchanging, pp. 106–110 (bubble sort), pp. 115–122 (quicksort)
- §5.2.3 Sorting by Selection, pp. 145–148 (heapsort and its guarantee)
- §5.2.4 Sorting by Merging, pp. 158–164 (list merge sort)
- §5.2.5 Sorting by Distribution, p. 169 (card-deck argument)
- §5.3.1 Minimum-Comparison Sorting, pp. 181–183
- §6.1 Sequential Searching, pp. 396–397
- §6.2.1 Searching an Ordered Table, pp. 409–413, 419–420 (binary and interpolation search)
- §6.2.2–6.2.3 Binary Tree Searching and Balanced Trees, pp. 458–459
- §6.2.4 Multiway Trees, p. 481
- §6.3 Digital Searching, p. 492
- §6.4 Hashing, pp. 513–534 (hash functions, Algorithms C, L, D, R)

**Not extracted:** Vol 1 §1.2.11 (asymptotics), §1.3 (MIX), §1.4 (subroutines and
coroutines), §2.2.1 and §2.2.4–2.2.6, §2.3.2–2.3.5 (tree representations, garbage
collection), §2.4–2.5 (multilinked structures, dynamic storage allocation); Vol 2 §3.3.3,
§3.5, §4.2.3–4.2.4, §4.3.2–4.3.3, §4.4, §4.5.3–4.5.4, §4.6.1–4.6.2, the rest of §4.6.3
(addition chains), §4.7; Vol 3 §5.1, §5.3.2–5.3.4, §5.4 (external sorting), §6.2.4 beyond
the opening, §6.5 (secondary keys). Add these when a task needs them.

## Extraction report

- **Readable:** body text, algorithm steps with their labels (for example "Q3. [Compare
  K_i:K.]"), section headings, the table of contents, exercises, and printed-page anchors.
  The extractor turns each anchor into `[p.N]`, so every citation here comes from the EPUB.
- **Lost:** every figure and flowchart. The extractor writes them as `[fig:Image]`.
  Volume 3 alone has 4,980 placeholders, most of them figures or formula images.
- **Lost:** MIX program listings and most displayed equations. The publisher supplied them
  as images, so their indentation and symbols do not survive. Claims that depend only on
  an equation are not used here, and the reference files say so.
- **Lost:** tables such as the example runs of Table 1 (straight insertion). Their values
  are images.
- **Page anchors out of order:** in the hashing chapter the EPUB places `[p.545]` before
  `[p.534]`. The Algorithm R text sits under the `[p.534]` marker, so that is the page
  cited. Check a citation near a figure against the printed book before quoting it.
- **Page numbers are EPUB anchors.** They are the printed page numbers the publisher put
  in the file. They have not been compared with a physical copy. Confirm a citation
  against the printed book before publishing it elsewhere.

## Known gaps that affect the guidance

- Numeric results that depend on displayed formulas (probe-count averages, the exact
  quicksort recurrences, spectral-test bounds, the exact multiplication count for binary
  powering) are not quoted. The prose statements that go with them are.
- Vol 3 §5.4 (external sorting) assumes tape hardware. Only its principles are used.
- Nothing in these books covers concurrency, I/O systems, networking, databases beyond
  the B-tree and page ideas, user interfaces, or application frameworks.
- Knuth gives no guidance on adversarial inputs to hash tables, or on cryptographic
  randomness. The skill labels advice on these as synthesis.
- `language-defaults.md` is entirely synthesis about current libraries, not from the books.
  It is the file most likely to go out of date.

## Open questions and conflicts

Places where the books, or the books and modern practice, point different ways. The skill
names the condition for each side and does not pick a winner.

1. **Hash table size.** The division method wants a prime M (§6.4, pp. 515–516; Program L,
   p. 527). Power-of-two tables need the multiplicative method instead (pp. 516–518). The
   right choice depends on the table implementation.
2. **Second hash in double hashing.** Independent `h2` avoids secondary clustering; `h2`
   derived from `h1` is cheaper. In the book's own measurement the cheaper version won
   (p. 531). Measure probes and hash cost together.
3. **Quicksort pivot.** Hoare suggests a random pivot (pp. 121–122). Singleton suggests the
   median of three (p. 122). Frazer and McKellar suggest a larger sample for very large N
   (p. 122). The book gives trade-offs but no single rule.
4. **Quicksort small subfiles.** Sedgewick's single insertion pass at the end saves
   overhead, "unless locality of reference is significant" (p. 115). On cached hardware,
   sorting each small subfile at once can win. The book's M = 9 is for MIX (p. 121).
5. **Shellsort gaps.** Knuth says the choice matters (p. 84). The opening of the section
   gives no single best sequence.
6. **Large-number GCD.** Lehmer's method is faster than plain binary GCD for large numbers,
   but an accelerated binary method "continues to win" (p. 348). Implementation-dependent.
7. **Interpolation versus binary search.** Interpolation is asymptotically faster but, in
   the book's simulations, pays off only for large, random-looking tables (p. 420).

## Scripts

- `scripts/epub_extract.py` (Python standard library only). Two modes:
  - `python3 -I scripts/epub_extract.py BOOK.epub OUTDIR` writes one text file per spine
    document, with `[p.N]` markers and `[fig:...]` placeholders.
  - `python3 -I scripts/epub_extract.py BOOK.epub --find "phrase"` prints the file, line,
    and printed page of each match. Use it to check a citation.
  Write output to a temporary directory. Do not commit it, and do not copy long passages
  into the skill. The script handles EPUB only; other formats need another converter.

## Merging a new book

When another book is added:

1. Extract it with `epub_extract.py` (or another converter for non-EPUB files). Record its
   edition, readable status, and losses in this file, in the same format as above.
2. Map its chapters to the decision files. If a technique belongs to a new decision area,
   add a reference file and a row to the reference map in `SKILL.md`.
3. Where the new book agrees with an existing technique, add its citation to that technique
   and keep the existing wording and any hand edits.
4. Where it conflicts, do not overwrite. Add the conflict to "Open questions and conflicts",
   state each source's condition for its advice, and note the change in the log below.
5. Keep each citation tied to its book, volume or chapter, and printed page. Do not merge
   two authors' advice into one unattributed rule.
6. Re-run the checks: citations with `--find`, frontmatter and links, and the code
   examples in the references.

## Change log

- **1.1.0 (2026-11-23).** Review against the source text.
  - Corrected: double hashing (dependent `h2` is a trade-off the book measured, not a
    misuse); IEEE 754 (the book does describe its adoption); interpolation search (the
    book covers it); the linked-versus-sequential comparison (now the book's seven
    points); the second common linked-list error; binary powering (the matrix example and
    the multiplication count are synthesis); the arithmetic source line.
  - Corrected pages: Fibonacci hashing p. 518, chaining p. 521, Algorithm D p. 528,
    merging from p. 158, tries p. 492, multiway trees p. 481, Singleton's equal-key
    exchange p. 115.
  - Added: quicksort smaller-subfile-first rule (step Q7, stack at most lg N), the
    locality caveat for the cutoff, heapsort's guarantee (p. 148), reservoir sampling
    pointer (p. 144), the Lehmer-versus-binary GCD conflict, deletion alternatives for
    open addressing, `language-defaults.md` for language-neutral use.
  - Rewrote the quicksort example to recurse on the smaller part.
  - Removed machine-specific paths and first-person notes.
- **1.0.1 (2026-11-23).** Added the duplicate-keys rule for quicksort partitions after a
  test run showed a Lomuto-style partition failing on repeated keys.
- **1.0.0 (2026-11-23).** Initial version from TAoCP Vols 1–3 (EPUB).
