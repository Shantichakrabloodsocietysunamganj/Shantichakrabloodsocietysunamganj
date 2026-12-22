# Phase 2 local build asset baseline

Latest verified production build. Uncompressed referenced JS bytes only, not transfer size, execution time or device Web Vitals. Shared files included per route. No optimization percentage or visual-regression budget claimed.

| Build entry | Referenced JS files | Uncompressed JS bytes |
|---|---:|---:|
| /page | 11 | 1142553 |
| /services/page | 9 | 806424 |
| /donors/page | 10 | 1062094 |
| /campaigns/page | 7 | 778925 |
| /dashboard/page | 11 | 1088618 |

Dedicated AI async chunk: 31523 uncompressed bytes, shared dependencies excluded. Final Chromium run verified this dedicated chunk was not requested until explicit launcher activation, then loaded and displayed the chat input. This is a loading-policy measurement, not a measured Web Vitals improvement. Background alerts remain idle-loaded.
