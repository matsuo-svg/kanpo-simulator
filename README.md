# 漢方 商材シミュレーター

13商品(潤勝散、威徳など)のコホート分析・LTV計算・通期サマリーを行うWebアプリ。

## デプロイ手順 (GitHub Pages)

### 1. GitHubアカウントを作成 (持っていない場合)
https://github.com/signup

### 2. 新しいリポジトリを作る
1. https://github.com/new にアクセス
2. **Repository name**: `kanpo-simulator` (必ずこの名前にしてください。違う名前にする場合は `vite.config.js` の `base` を変更が必要)
3. **Public** を選択 (Privateの場合GitHub Pagesは有料プラン必要)
4. 「Create repository」をクリック

### 3. このフォルダの中身を全部GitHubにアップロード

**方法A: Web画面でドラッグ&ドロップ (簡単)**
1. 作ったリポジトリのページで「uploading an existing file」リンクをクリック
2. このフォルダ内のファイル全部(`.github`フォルダも含む、`node_modules`は除く)をドラッグ&ドロップ
3. 下の「Commit changes」をクリック

**方法B: コマンドライン (Git使える人向け)**
```bash
cd kanpo-sim
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOURNAME/kanpo-simulator.git
git push -u origin main
```

### 4. GitHub Pages を有効化
1. リポジトリの **Settings** タブをクリック
2. 左メニューの **Pages** をクリック
3. **Source** で **GitHub Actions** を選択
4. 保存

### 5. 自動デプロイを待つ
1. **Actions** タブを見ると、デプロイが自動で走っているはず
2. 完了まで2~3分
3. 完了したら URL: `https://YOURNAME.github.io/kanpo-simulator/` でアクセス可能

## ローカルで動かす場合

```bash
npm install
npm run dev
```
ブラウザで http://localhost:5173 にアクセス

## ファイル構成

- `src/App.jsx` — メインのシミュレーターコード
- `src/main.jsx` — エントリポイント
- `index.html` — HTMLテンプレート
- `vite.config.js` — ビルド設定 (GitHub Pagesの`base`はここ)
- `.github/workflows/deploy.yml` — 自動デプロイ設定
- `package.json` — 依存関係

## 注意

- 入力データはブラウザのメモリ上にのみ保持され、リロードすると消えます
- データを永続化したい場合は別途localStorage対応の実装が必要です
- 完全に静的なサイトなので、サーバー側のデータ保存はありません
