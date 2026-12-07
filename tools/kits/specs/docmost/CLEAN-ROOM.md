# Clean-room log: Docmost kits

Docmost is AGPL-3.0, and its `ee` folders are under the Docmost Enterprise licence. The kits are
MIT and must not contain Docmost code, so builder agents that never see Docmost's source write
them, from specs written by the agent that ran and measured the product.

The spec writer saw: Docmost v0.98.1 built and run locally from a checkout outside the repo, its
DOM and computed styles, the captures, and short source lookups to anchor each part (component
definition lines and import paths). No code or class names are in a spec.
