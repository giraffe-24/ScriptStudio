# ScriptStudio

YouTube トーク台本の企画・執筆を一画面で行うローカル Studio（Next.js）。

## 起動

```bash
cp .env.example .env   # API キーを設定
npm install
npm run studio         # http://localhost:3300
```

## 関連ドキュメント

- エージェント・CLI ワークフロー: [CLAUDE.md](CLAUDE.md)、[docs/orchestration.md](docs/orchestration.md)
- 手順書: [MANUAL.md](MANUAL.md)
- タイトル案 UI: `npm run title-studio`（[tools/title-studio/README.md](tools/title-studio/README.md)）

## 置き場

CLAUDE.md の「ディレクトリ構成」に無い物だけを書く。

| 場所 | 中身 |
|---|---|
| `MANUAL.md` | 台本づくりの手順書（`manual/index.html` はその HTML 版） |
| `manual/` | 手順書の HTML 版 |
| `Image/` | 画面が `@image` で直接読むロゴ画像（`ScriptStudioIcon.svg`）。ホーム画面アイコンの元絵は `src/app/icon.svg` |
| `public/` | ホーム画面のアイコン（`app-icons.json` から作る） |
| `app-icons.json` / `app-icons.lock` | ホーム画面のアイコンを作る設定と、作った結果の控え（lock は手で直さない） |
| `deploy/` | NAS の実行時データの毎日のバックアップ（`backup.sh` と systemd の timer） |
| `docs/prototype/` | 構想時の画面のモック（`docs/SPEC.md` から指す）。案件の成果物の `outputs/`、静的アセットの `output/` とは別 |
| `講義/` | 講義の文字起こし（`第5回 講義 文字起こし.md`。Docker には入れない） |
| `next-env.d.ts` | Next.js の型の宣言（tsconfig.json が読む） |

