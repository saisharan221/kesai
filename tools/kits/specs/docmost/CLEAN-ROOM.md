# Clean-room log: Docmost kits

Docmost is AGPL-3.0, and its `ee` folders are under the Docmost Enterprise licence. The kits are
MIT and must not contain Docmost code, so builder agents that never see Docmost's source write
them, from specs written by the agent that ran and measured the product.

The spec writer saw: Docmost v0.98.1 built and run locally from a checkout outside the repo, its
DOM and computed styles, the captures, and short source lookups to anchor each part (component
definition lines and import paths). No code or class names are in a spec.

| Builder branch     | Kits                                                            | Opened outside its kit folders (as reported)                                                                                                                                                                                                                               |
| ------------------ | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `t3/kit-docmost-a` | slash-menu, search-spotlight, page-actions-menu, space-switcher | its specs, this log, `site.json` (which carries source paths and links it did not follow) and screenshots; the verify tool; kit tooling; Cal.com and Umami kit examples. `original.ts --recorded` printed three lines of the original's screen-reader transcript, not used |
| `t3/kit-docmost-b` | page-tree, formatting-toolbar, members-table, comment-thread    | its specs, `site.json` and screenshots; the verify tool; kit tooling; one Cal.com kit example                                                                                                                                                                              |

Neither builder opened Docmost's source. After the merge the teardown thread re-captured the slash
menu (its boxes were off between shots), placed each demo where the part was captured, formatted
the kit files, added lint-ignore comments to the page actions menu, and re-verified every kit.
