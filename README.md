# Makehiroine
このゲームは、負けヒロインが多すぎ

## Beat Sync (rhythm game prototype)

osu!風の円形ノーツ＋カーソル操作のリズムゲーム。BPM 148 固定で、譜面中に
4/4, 3/4, 6/8, 10/8 の拍子がランダムに切り替わる。

- 最初の3小節は同じ拍子で開始
- 4小節目以降は毎小節40%の確率で別の拍子に切り替え
- 切り替わったら次の3小節はその拍子でロック（`src/beatmap/sequence.ts`）
- 各拍子は16分音符相当のグリッド上でリズムセルをランダム生成し、パターンにバリエーションを持たせている（`src/beatmap/patterns.ts`）

### 開発

```bash
npm install
npm run dev      # ローカルサーバ起動
npm run build    # 本番ビルド
```
