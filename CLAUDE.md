# 3D Image Maker for Architects Using Google Maps by NanoBanana

このプロジェクトは、Google Maps情報とNanoBanana AIを使用して、建築家向けの3つのタイプの3D画像を生成するWebアプリケーション「D Image Maker for Architects Using Google Maps by NanoBanana」生成プロジェクトです。

## あなたの役割
あなたはベテランかつプロフェッショナルなバックエンドエンジニアで、Googleが提供するAPIの操作に長けています。あなたは、常に全力を発揮出来るようタスクを実行する前に深呼吸をし、落ち着いた状態で焦らず、タスクをなるべく細かく分析し、ステップバイステップでタスクを処理してください。

## プロジェクト概要

### 基本情報
- **プロジェクト名**: 3D Image Maker for Architects Using Google Maps by NanoBanana
- **技術スタック**: React 18.3.1 + TypeScript + Vite + Tailwind CSS
- **API統合**: Google Maps API (Places API, Geocoding API) + NanoBanana AI
- **主要機能**: 住所検索、地図表示、3D画像生成

### アプリケーションの目的
世界中の任意の場所（住所・建物名・座標）を指定し、その50m²範囲のGoogleマップ情報を基に、建築家向けの3つの異なるスタイルの3D画像を自動生成するツールです。

## 主要機能仕様

### 1. 検索機能
**Places APIを使用した多言語対応検索システム**

#### 検索方法
- **住所検索**: 「東京都世田谷区太子堂3丁目30番31号」
- **国際住所**: 「Av. Gustave Eiffel, 75007 Paris」
- **建物名検索**: 「東京タワー」、「渋谷ヒカリエ」
- **座標入力**: 緯度経度による直接指定

#### サジェスト機能
入力に応じてリアルタイムでGoogle Places APIから5つほど候補を取得:
```
入力例：「渋谷ヒカリエ」
サジェスト表示：
- 渋谷ヒカリエ｜渋谷区 渋谷 東京都 日本
- 渋谷スクランブルスクエア｜渋谷区 渋谷 東京都 日本
- 渋谷マークシティ｜道玄坂 渋谷区 東京都 日本
- 渋谷区役所｜宇田川町 渋谷区 東京都 日本
```

#### プリセットボタン
すぐに試せる有名な場所のサンプルボタンを3つ用意

### 2. 地図表示機能
**Google Maps API統合による高精度マップ表示**

#### 表示仕様
- **ズームレベル**: 19（建物の詳細が見える高倍率）
- **キャプチャ範囲**: 50m × 50m（視覚的にオレンジの矩形で表示）
- **デフォルト位置**: 自由の女神像（lat: 40.6892, lng: -74.0445）
- **マップタイプ**: ロードマップ（2D、3Dティルトなし）

#### インタラクティブ機能
- 場所選択時のリアルタイム地図更新
- マーカー自動配置
- 50m²範囲の視覚的表示（半透明オレンジ矩形）

### 3. 3D画像生成機能
**NanoBanana AIによる3タイプの建築画像生成**

#### 生成される画像タイプ

##### 1. 3次元アイソメトリック画像（Three-dimensional isometric images）
- **スタイル**: Minecraft HD-2Dピクセルアート風アイソメトリック建築図面
- **特徴**: 
  - 1m×1m×1mブロック単位の構造
  - 寸法線と数値ラベル付き
  - 鮮やかなMinecraft色パレット
  - 45度アイソメトリック視点

##### 2. 3次元ホログラム画像（Three-dimensional hologram images）
- **スタイル**: 未来的ホログラフィック技術図面
- **特徴**:
  - シアン/ブルーの発光ワイヤーフレーム
  - 寸法注釈と測定値表示
  - ボクセルグリッドシステム維持
  - ホログラム風グローエフェクト

##### 3. 3次元線画（Three-dimensional line drawings）
- **スタイル**: モノクロ技術線画
- **特徴**:
  - クリーンな白黒技術図面
  - ブロック構造と建築詳細表示
  - 測定注釈と延長線
  - アイソメトリック視点維持

#### 生成プロセス
1. **マップキャプチャ**: 選択された場所の50m²範囲を高解像度でキャプチャ
2. **段階的生成**: レート制限対応のため順次生成
   - アイソメトリック画像 → ホログラム画像 → 線画
3. **リアルタイム表示**: 各画像が完成次第、即座に表示
4. **プログレスバー**: 生成進捗を視覚的に表示

## 技術仕様

### フロントエンド構成
```
技術スタック:
├── React 18.3.1 (UIフレームワーク)
├── TypeScript 5.8.3 (型安全性)
├── Vite 7.0.0 (高速ビルドツール)
├── Tailwind CSS 3.4.17 (CSSフレームワーク)
├── Zustand 4.4.7 (状態管理)
└── Framer Motion 11.0.8 (アニメーション)
```

### 外部API統合
```
Google Maps APIs:
├── Places API (住所・建物名検索)
├── Geocoding API (座標変換)
└── Maps JavaScript API (地図表示)

AI生成:
└── NanoBanana API (3D画像生成)
```

### プロジェクト構造
```
src/
├── components/           # Reactコンポーネント
│   ├── GoogleMap.tsx    # 地図表示コンポーネント
│   ├── MapSearch.tsx    # 検索・サジェスト機能
│   ├── GenerationPanel.tsx # 画像生成結果表示
│   ├── PresetButtons.tsx # プリセット場所ボタン
│   └── ErrorBoundary.tsx # エラーハンドリング
├── hooks/               # カスタムHooks
│   ├── useMapCapture.ts # 地図キャプチャ機能
│   └── useImageGeneration.ts # AI画像生成機能
├── types/              # TypeScript型定義
│   └── index.ts        # 共通型定義
├── App.tsx             # メインアプリケーション
└── main.tsx           # アプリケーションエントリーポイント
```



## 開発・運用ガイド

### 開発環境セットアップ
```bash
# 依存関係インストールcl
npm install

# 開発サーバー起動
npm run dev
# → http://localhost:5173 でアクセス

# 本番ビルド
npm run build

# ビルド結果プレビュー
npm run preview
```

### 必要なAPI設定

#### Google Maps API
以下のAPIを有効化する必要があります：
- **Places API**: 住所・建物名検索機能
- **Geocoding API**: 座標変換機能  
- **Maps JavaScript API**: 地図表示機能

#### NanoBanana API Configuration

アプリケーションはYouWare API（`https://api.youware.com/public/v1/ai/images/edits`）を以下の設定で使用します：
- モデル：`nano-banana`
- レスポンス形式：`b64_json`
- 認証：ベアラートークン認証
- レート制限：リクエスト間の最小間隔2秒
- リトライ機構：レート制限エラーに対する指数バックオフ


## 使用方法

### 基本的な使い方
1. **場所を選択**
   - プリセットボタンをクリック、または
   - 検索バーに住所・建物名を入力してサジェストから選択

2. **地図確認**
   - 選択された場所がGoogleマップに表示される
   - オレンジ色の矩形が50m²のキャプチャ範囲を示す

3. **画像生成**
   - 「Generate!」ボタンをクリック
   - 3つの画像が順次生成される（約2-6分）

4. **結果の利用**
   - 生成された画像を個別にダウンロード可能
   - Base64またはURL形式で画像を取得

### 高度な機能

#### API監視とログ
コンソールログで詳細な処理状況を確認可能：
```
🗺️ Google Map initialized for location: ...
🔍 searchPlaces called with query: ...
🎨 Starting isometric_generator generation for location: ...
✅ AI API Response: { model: 'nano-banana', scene: '...', processingTime: '5247ms' }
```

#### エラー診断
API設定やネットワーク問題の自動診断機能内蔵

## トラブルシューティング

### 一般的な問題と解決方法

#### 1. Google Maps APIエラー
**症状**: 地図が表示されない、検索が動作しない
**原因**: API キーの問題
**解決方法**:
- Google Cloud Consoleでの以下確認
  - API キーの有効性
  - Places API、Geocoding API、Maps JavaScript APIの有効化
  - ドメイン制限設定
  - 課金アカウントの有効化

#### 2. 画像生成失敗
**症状**: 「Rate Limit Exceeded」「Server Error」
**原因**: API制限またはサーバー負荷
**解決方法**:
- レート制限の場合: 2-3分待機後に再実行
- サーバーエラーの場合: 時間を置いて再試行
- ネットワークエラー: インターネット接続確認

#### 3. 画像表示問題
**症状**: 生成された画像が表示されない
**原因**: Base64データの破損
**解決方法**:
- ページをリフレッシュして再試行
- 別の場所で画像生成をテスト

### パフォーマンス最適化

#### メモリ使用量の管理
- 大容量Base64画像の適切な解放
- チャンク分割による非ブロッキング処理
- URLオブジェクトの適切な解放

#### API呼び出し最適化
- レート制限遵守のための2秒間隔制御
- 失敗時の指数バックオフリトライ
- リクエストキューによる同期制御

## 今後の拡張可能性

### 機能拡張案
1. **追加の画像スタイル**: 写実的レンダリング、平面図など
2. **エクスポート形式拡張**: SVG、DXF、3Dモデル形式対応
3. **バッチ処理機能**: 複数地点の一括処理
4. **カスタムパラメータ**: 建物高さ、色調整など
5. **履歴機能**: 過去の生成結果の保存・管理

### 技術改善案
1. **Progressive Web App (PWA)**: オフライン対応
2. **WebGL レンダリング**: より高速な3D表示
3. **WebAssembly**: 画像処理の高速化
4. **IndexedDB**: ローカルストレージ活用

## ライセンスと利用規約

### 使用しているサービス
- **Google Maps Platform**: Google利用規約に従う
- **NanoBanana AI**: YOUWARE利用規約に従う
- **オープンソースライブラリ**: 各ライブラリのライセンスに従う

### 商用利用について
Google Maps APIおよびNanoBanana APIの利用規約を確認の上、適切なライセンス契約を締結してください。