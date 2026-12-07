# Clean-room log: Formbricks kits

Formbricks 6.2.4 is AGPL-3.0, its `apps/web/modules/ee` folder is under a commercial licence, and some
packages are MIT. The six kits are MIT and contain no Formbricks code: each was written by a builder
agent told never to read Formbricks source or open the running app, from a spec and screenshots.

| Who                      | Saw                                                              | Wrote                                                            |
| ------------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------- |
| Capture agent            | Formbricks source (for source links) and the running app         | the specs in this folder, the captures, small demo-framing edits |
| Builder: question-card   | its spec, README.md, screenshots, site.json                      | `items/formbricks/question-card`                                 |
| Builder: add-question    | its spec, README.md, screenshots, site.json                      | `items/formbricks/add-question`                                  |
| Builder: share-modal     | its spec, README.md, screenshots                                 | `items/formbricks/share-modal`                                   |
| Builder: response-filter | its spec, README.md, screenshots                                 | `items/formbricks/response-filter`                               |
| Builder: survey          | two specs, README.md, screenshots, measured values from evidence | `items/formbricks/survey-actions`, `survey-list`                 |
