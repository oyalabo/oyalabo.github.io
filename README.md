# OYA-LABO（三小オヤジの会「オヤラボ」）サイト

素の HTML / CSS / JavaScript だけで作った1ページのサイトです。ビルドは不要で、GitHub Pages でそのまま公開しています。

- 公開URL：https://oyalabo.github.io/
- 作業フォルダ（この Mac）：`~/Documents/GitHub/oyalabo.github.io`
  ※ 以前の OneDrive の `Documents/oya-labo` は古いコピーです。編集はこのフォルダで行ってください。

## ファイル構成

```
oyalabo.github.io/
├── index.html         … ページ本体（文章はここを直接編集）
├── css/style.css      … デザイン（色は先頭の :root でまとめて変更できます）
├── js/main.js         … スマホメニュー、ページ先頭へ戻るボタン
├── js/news.js         … お知らせの読み込み・表示・全文表示
├── js/reports.js      … 活動レポート（アメブロ記事へのリンク）の表示
├── data/news.json     … お知らせのデータ
├── data/reports.json  … 活動レポートのデータ
└── images/            … 画像を置くフォルダ（images/blog/ は活動レポート用）
```

## ローカルで表示を確認する

お知らせは `data/news.json` から読み込むので、`index.html` をダブルクリックで開くとお知らせだけ表示されません。ターミナルで次を実行し、ブラウザで http://localhost:8000 を開いてください。

```bash
cd ~/Documents/GitHub/oyalabo.github.io
ruby -run -e httpd . -p 8000
```

止めるときは `Ctrl + C`。
（`python3 -m http.server 8000` でも同じですが、この Mac では Xcode のライセンス同意が済むまで python3 が使えません）

スマホ表示の確認：Chrome で `⌥⌘I` → 左上のスマホアイコン → 「iPhone 14 Pro」「iPad Air」などを選ぶ。
同じ Wi-Fi の iPhone で見る場合は、Mac の IP アドレス（システム設定 → Wi-Fi → 詳細）を使って `http://192.168.x.x:8000` を開きます。

## お知らせを追加する

`data/news.json` の `[` のすぐ下に、次のかたまりを1つ足して保存するだけです（順番は日付で自動的に新しい順になります）。

```json
  {
    "id": "2026-10-18-yakiimo",
    "date": "2026-10-18",
    "category": "EVENT",
    "title": "【2026.10.18(土)開催】やきいも大会",
    "body": "1段落目の文章です。\n改行は \\n と書きます。\n\n空行（\\n\\n）で段落が分かれます。URL（https://〜）は自動でリンクになります。",
    "ended": false
  },
```

| 項目 | 書き方 |
|---|---|
| `id` | 記事ごとに違う英数字。日付＋短い英字がおすすめ。記事を直接開くURL（`…/#news=2026-10-18-yakiimo`）になります |
| `date` | `2026-10-18` / `2026.10.18` / `2026/10/18` のどれでも可 |
| `category` | `EVENT` など。空 `""` なら表示しません |
| `title` | タイトル |
| `body` | 本文。カードには冒頭だけ、クリックすると全文が出ます |
| `ended` | 終了したら `true`。「終了」ラベルが付きます |
| `blog` | （任意）アメブロ記事のURL。入れると全文表示の下に「ブログで詳しく見る」ボタンが出ます |

注意：かたまりの間は `,`（カンマ）で区切り、最後のかたまりの後ろにはカンマを付けません。文字の中で `"` を使うときは `\"` と書きます。
保存後に表示が「読み込めませんでした」になったら、たいていカンマか `"` の書き間違いです。

最初に表示する件数は `js/news.js` の `INITIAL_COUNT`（今は 3）で変えられます。

## 活動レポート（アメブロ記事へのリンク）を追加する

アメブロに記事を書いたら、`data/reports.json` に1件足します。日付の新しい順に最大6件（`js/reports.js` の `SHOW_COUNT`）が写真付きカードで並び、押すとアメブロの記事が新しいタブで開きます。

```json
  {
    "date": "2026-11-23",
    "title": "第4回やきいもの会",
    "url": "https://ameblo.jp/oyalabo/entry-XXXXXXXXXXX.html",
    "image": "images/blog/yakiimo2026.jpg"
  },
```

写真は記事の中から1枚選び、横 800px 程度に縮小して `images/blog/` に置きます（写真が無いときは `"image": ""` で仮画像になります）。
「一年の主な活動」（季節ごとの行事）は `index.html` に直接書いてあります。行事が変わったら `class="seasons"` の中を直してください。

## 差し替えが必要な場所の一覧

### 画像（`images/` に同じ名前で置けば自動で表示されます）

| ファイル | 場所 | 目安 |
|---|---|---|
| `images/logo.png` | ヘッダーのロゴ | ✅ 設置済み（白背景の横長ロゴ、1000×214px） |
| `images/favicon.png` / `images/apple-touch-icon.png` | ブラウザのタブ／iPhoneのホーム画面アイコン | ✅ 設置済み（黒背景の正方形エンブレムから作成） |
| `images/hero.jpg` | メインビジュアル | 🔄 仮：アメブロ「三小まつり２０２６」の花火。子どもが笑っている写真が用意できたら差し替え（横 1800px 程度・横長） |
| `images/works-01.jpg` | 活動内容 01 の写真 | ✅ アメブロ「屋上でのスペシャル映画館の一日！」（2023） |
| `images/works-02.jpg` | 活動内容 02 の写真 | ✅ アメブロ「三小まつり２０２５」 |
| `images/blog/*.jpg` | 活動レポートのカード | ✅ 各アメブロ記事の写真（横 800px） |

写真は1枚 500KB 以下を目安に縮小してください（スマホで速く表示するため）。
写真の説明文（`alt="…"`）も、内容に合わせて `index.html` で直しておくと親切です。

### 文言・リンク（`index.html` 内、`差し替え` で検索すると見つかります）

| 場所 | 今の状態 | やること |
|---|---|---|
| 右端の縦書きキャッチコピー | 仮の文言 | 元サイトの文言を確認して `class="vertical-copy"` の中を修正 |
| LINEオープンチャットのボタン | 非表示 | `href=""` に参加URLを入れ、すぐ上の `<p … hidden>` の `hidden` を消す |
| お知らせの全文 | 冒頭のみ | `data/news.json` の `body` に全文を貼る |

## 公開中のサイトを更新する（GitHub Desktop）

GitHub アカウント `oyalabo`（oyalabo@gmail.com）の `oyalabo.github.io` リポジトリから、GitHub Pages で公開しています。

1. このフォルダのファイルを編集して保存する
2. GitHub Desktop を開く（左上の Current Repository が `oyalabo.github.io` になっていること）
3. 左に変更したファイルが並ぶので、左下の Summary に「お知らせ追加」などと書いて **Commit to main**
4. 上の **Push origin** を押す
5. 1〜2分で https://oyalabo.github.io/ に反映されます（反映されないときはブラウザで再読み込み）

公開の状態は GitHub のリポジトリ画面 → Settings → Pages で確認できます。

## 将来の拡張メモ

- **お知らせを Google スプレッドシートから読む**：`js/news.js` の `loadNews()` だけを差し替えれば、表示部分はそのまま使えます。スプレッドシートの列を `id / date / category / title / body / ended` にしておけば同じ形で読めます。
- 活動の詳しい紹介はアメブロに任せ、サイトは1ページのまま運用します（「私たちの活動」ボタン → 活動レポート → アメブロ）。
