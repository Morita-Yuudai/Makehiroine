# Makehiroine

このゲームは、負けヒロインが多すぎ

## これは何

「負けヒロインが多すぎる！」風の会話劇・選択肢ゲームのプロトタイプです。
このリポジトリの現時点のスコープは **キャラクター生成とステージ生成のインターフェース** です
（会話・3択選択肢・「発現モード」・バトルは後続フェーズで、このUI/データ基盤の上に載せます）。

- キャラクター生成: 性別（男子高校生 / 女子高校生）・髪色・アクセントカラーを選んで、
  制服姿のオリジナル3Dキャラクターを生成し、DBに保存
- ステージ生成/切替: 画面右上のボタンでステージを切り替え。現状は「放課後・校舎」
  「体育館裏」の2つ。ステージは行(row)ベースでデータ生成でき、新規ステージ追加に
  コードのデプロイは不要（対応する3D環境レンダラーがあれば自動で使われ、無ければ
  汎用の校庭にフォールバック）

3Dモデル・環境はすべてプリミティブから組んだオリジナルの低ポリ表現で、
原作キャラクターの絵や意匠を再現したものではありません。

## アーキテクチャ (MVC)

要件定義・仕様・実装の継ぎ目をなくすため、Model / View / Controller を
薄く・素直に分離しています。

```
prisma/schema.prisma        Model: 永続化スキーマ（Character, Stage）
prisma/migrations/          Model: マイグレーション履歴（サーバレスDBにもそのまま適用可）
prisma/seed.ts              Model: 初期ステージのシード

src/models/character.ts     Model: バリデーション(zod) + リポジトリ関数
src/models/stage.ts         Model: バリデーション(zod) + リポジトリ関数

src/app/api/**/route.ts     Controller: サーバレス関数として動く Route Handler
                             (Model を呼ぶだけの薄い層)

src/app/page.tsx            View: キャラクター選択/生成画面 (Server Component)
src/app/game/page.tsx       View: ステージ画面 (Server Component)
src/components/*.tsx        View: クライアント側インタラクション
src/components/three/*.tsx  View: 3Dレンダリング (react-three-fiber)
```

新しい要件が来たときも「Model にフィールド追加 → migrate → Controller に
公開 → View で使う」という同じ流れで一直線に対応でき、要件⇔実装の間で
別々のドキュメントを作り直す必要がないことを狙っています。

## サーバレス / マイグレーション方針

- ローカル開発: SQLite ファイル (`prisma migrate dev`)
- 本番/サーバレス: `DATABASE_URL` を Turso (libSQL) など HTTP 経由で叩ける
  SQLite 互換ストアに向けるだけで、生成された `prisma/migrations/*.sql` は
  そのまま `prisma migrate deploy` で適用可能（プロバイダ非依存のSQL）
- API はすべて Next.js の Route Handler = 個別の serverless / edge 関数として
  デプロイ可能（Vercel 等)。長時間稼働プロセスを前提にしていません

## セットアップ

```bash
npm install
cp .env.example .env
npx prisma migrate dev   # スキーマ適用 + シード投入
npm run dev              # http://localhost:3000
```

- `/` : キャラクター生成・選択画面
- `/game?character=<id>` : ステージ画面（右上のボタンでステージ切替）

## 今後のフェーズ（未実装・スコープ外）

- 会話劇: 3択の選択肢UI、シナリオデータのモデル化
- 「発現モード」: 「体重について触れる」「彼氏彼女の話」「使い込みの話」等の
  地雷選択肢をトリガーに状態遷移し、コマンドアクション（バトル）へ移行する
  ゲームロジック
- 上記に伴う `Dialogue` / `Choice` / `BattleState` 等のModel追加とマイグレーション
