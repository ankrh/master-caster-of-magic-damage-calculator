<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: the `Select validation from what changed:` list, first bullet
Change: deletion
Text:
- A change touching no `data-scope="page"` source runs `npm test`. Entries 4-11 assert the
  rendered page layer, and a `core` source runs identically headless and in the browser.

Document: TESTS.md
Section: the `Select validation from what changed:` list, replacing the deleted first bullet
Change: addition
Text:
- A change touching no `data-scope="page"` source runs `npm test`, **unless** it changes what a
  `core` source hands the page: the identity and card-state constructors the page calls, the
  shape of a published result a page surface reads back, or a value a saved state carries. A
  `core` source computes identically headless and in the browser, which is why its arithmetic
  needs no page run; page *behaviour* it drives is not covered by that and runs `npm run test:all`.
