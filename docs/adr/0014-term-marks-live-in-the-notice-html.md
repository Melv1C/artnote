---
status: accepted
---

# Term marks live in the notice HTML

A writer links words of a notice to a glossary term with a mark in the notice HTML: `<span data-term-id="…">les glacis</span>`. The notice HTML is the source of truth. The `ArtworkTerm` table, one row per notice and term, is derived from it: every notice create, update and duplicate reads the term ids from the HTML (`termIdsIn`), keeps the ids of terms that exist, and replaces the notice's rows in the same transaction.

## Considered options

- **The join table as the source, with positions in the text**: positions break with every edit of the text, and the editor would have to keep two stores in step.
- **Marks in the HTML only, no table**: counting a term's notices would mean scanning every notice's HTML.

## Consequences

- **Every rich text editor and viewer loads the term mark**, so saving any field keeps the marks it holds.
- **Deleting a term never rewrites a notice.** Its rows cascade, and its marks stay in the HTML with an unknown id, which reads as plain text.
- **If the table and the HTML disagree, the HTML wins.** The table serves the glossary's usage counts and later term pages.
- **Detail marks follow the same rule, without a table**: `<span data-detail-image="…" data-detail-region="x,y,w,h">`. Nothing counts details, and a mark whose image left the notice reads as plain text.
