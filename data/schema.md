# Biology Practice Lab — Data Schema (v6 / v2.0.0)

Validated by `node validate_data.js` at repo root.

## 1. `data/manifest.json`
- `version`: `"2.0.0"`
- `totalChapters`: `78` (`Physics: 28`, `Chemistry: 18`, `Biology: 32`)
- `chapters[]`: each entry has `id`, `num`, `subject`, `name`, `count`, `ids`, `file` (`null` if empty).

## 2. `data/chapters/<chapter_id>.json`
Each object in `questions[]` satisfies:
- `id` (`number | string`): globally unique question ID.
- `chapter_id` (`string`): must exist in `data/manifest.json`.
- `source_test` (`string`): e.g., `"1878708"`.
- `type` (`string`): `"mcq" | "assertion_reason" | "match_table" | "statement"`.
- `stem` (`string`): text or HTML (supports `.stmt-box`, `.stmt-list`, `.match-table`, `.example-strip`, `.lbl`, `.sym-lg`).
- `options` (`string[4]`): ordered options A, B, C, D.
- `answer` (`0 | 1 | 2 | 3`): 0-based correct option index.
- `explanation` (`string`): HTML/text rationale.
- `diagram` (`string | null`): relative path like `"./assets/img/q1.png"`, or `null`.
- Optional metadata: `section`, `topic`, `afterImg`.
