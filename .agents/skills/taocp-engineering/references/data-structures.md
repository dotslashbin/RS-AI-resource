# Data structures: sequential vs linked storage, stacks, queues, trees

Source: Vol 1 §2.2.2 (Sequential Allocation, p. 244), §2.2.3 (Linked Allocation,
pp. 255–260), §2.3.1 (Traversing Binary Trees, p. 318, opening only). The volume's §2.2.1
(stacks, queues, deques), §2.2.4 (circular lists), §2.2.5 (doubly linked lists), §2.2.6
(arrays), and §2.3.2–2.3.5 were not extracted. Page numbers are from the EPUB's
printed-page anchors. Code examples are Python; translate them to the project's language.

## Sequential or linked storage? (Vol 1 §2.2.2–2.2.3, pp. 244, 255–256)

Sequential allocation stores the items in consecutive locations, so the location of an
item follows from its index. The book calls it so obvious that there is no need to dwell
on it, and uses it as the baseline for the other representations in the chapter (p. 244).
Dynamic arrays and vectors are this kind of storage (synthesis).

The book compares the two forms point by point (pp. 255–256):

| # | Point | Favours |
| --- | --- | --- |
| 1 | Links take extra memory, which can dominate in some cases | Sequential |
| 2 | Deleting from the middle changes one link; sequentially, it moves much of the list | Linked |
| 3 | Inserting in the middle changes two links; sequentially, it is very slow on long tables | Linked |
| 4 | Reaching the kth item takes fixed time sequentially, k steps when linked | Sequential |
| 5 | Joining two lists, or splitting one into two, is easier | Linked |
| 6 | More intricate structures (shared tails, several orders at once) are possible | Linked |
| 7 | Walking through a list in order is slightly faster | Sequential |

The book adds that linked storage is worth it because most programs walk through lists
in order rather than jumping to random positions (p. 256).

- **Use sequential storage** when you read by index, or mostly append and iterate.
  On modern hardware point 7 is much stronger than on MIX, because consecutive memory
  is cache-friendly. Default to a dynamic array (synthesis).
- **Use linked storage** when the program repeatedly inserts or removes in the middle at
  positions it already holds a reference to, or splices lists together (points 2, 3, 5).

## The two common linked-list errors (Vol 1 §2.2.3, p. 260)

The book names the two most common errors with linked allocation:

1. **Not handling the empty list.** Examine the boundary conditions carefully: empty,
   one element, first, and last.
2. **Forgetting to change some of the links** when the structure is changed. The book's
   remedy is to draw "before and after" diagrams and compare them to see which links
   must change.

Every linked-structure change should be reviewed against both.

## Queues in linked form (Vol 1 §2.2.3, p. 259)
- **Fact:** for a queue, link the nodes from front to rear, so that removing the front
  node directly gives the new front (p. 259).
- **Use:** a stack inserts and removes at one end. A queue inserts at one end and removes
  at the other. Use the language's double-ended queue or list type before writing one
  (synthesis; see `language-defaults.md`).

## Worked example: a linked list with a dummy head (synthesis, tested)

A permanent node in front of the real data removes the special case for the first
element. This answers the first error above in code form.

```python
class Node:
    __slots__ = ("value", "next")
    def __init__(self, value, nxt=None):
        self.value, self.next = value, nxt

class LinkedList:
    def __init__(self):
        self._head = Node(None)           # dummy: always present, value unused

    def push_back(self, value):
        p = self._head
        while p.next is not None:
            p = p.next
        p.next = Node(value)

    def delete_first(self, value):
        p = self._head
        while p.next is not None:
            if p.next.value == value:
                p.next = p.next.next      # unlink; the same code handles the first node
                return True
            p = p.next
        return False                      # empty list falls through to here

    def to_list(self):
        out, p = [], self._head.next
        while p is not None:
            out.append(p.value)
            p = p.next
        return out
```

The check this example passes: deleting from an empty list returns `False` without error,
and deleting the first, middle, and last element each leave the other elements in order.

## Trees (Vol 1 §2.3.1, p. 318)

- **Representation:** a binary tree is either empty or a root with two binary subtrees.
  In memory, each node has a left link and a right link, and a pointer variable holds
  the root. An empty tree is a null pointer (p. 318).
- **Traversal:** the traversal orders are defined in §2.3.1. Read that section for the
  exact definitions before writing a traversal. This guide does not restate them.
- **Choosing a tree for searching** (balanced, multiway, trie) is in `searching.md`.

## Review checklist for linked and tree code

- Every operation handles the empty structure: insert, delete, search, traverse (p. 260).
- Every operation handles a single element, and removing the only element (p. 260).
- Each change updates every link that should change, including the head pointer and any
  tail pointer. Draw the before and after states (p. 260).
- Traversal does not assume the structure is non-empty or acyclic unless the code ensures
  it (synthesis).
