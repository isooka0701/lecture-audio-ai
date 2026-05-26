# Gemini API 技術ノート (API_NOTES.md)

本アプリケーションで利用する Google Gemini API に関する仕様、制限事項、およびリクエスト/レスポンスの技術情報をまとめます。

---

## 1. 使用モデルとエンドポイント

### 1-1. モデルの選択
- **使用モデル**: `gemini-2.5-flash` (最新安定版)
- **理由**: 音声マルチモーダル入力を公式にサポートしており、`gemini-1.5-flash`（2026年に廃止）に代わる最新の軽量・高速かつ賢いモデルです。おしゃべりの文字起こしと要約という用途に最適です。
- **モデル情報公式URL**: [Gemini Models](https://ai.google.dev/gemini-api/docs/models?hl=ja)

### 1-2. API エンドポイント
フロントエンドからの生の REST 呼び出しを行います。

- **URL**: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`
- **HTTPメソッド**: `POST`
- **HTTPヘッダー**:
  - `Content-Type: application/json`

---

## 2. 音声データの送信方式 (Inline Data)

本アプリはフロントエンドのみ（HTML/CSS/JS）で動作するため、最もシンプルで CORS の問題が起きにくい **Base64エンコードによるインラインデータ送信 (inlineData)** を採用します。

### 2-1. 制限事項 (Limits)
- **最大リクエストサイズ**: **20 MB** (音声の Base64 文字列、テキストプロンプトを含む全体サイズ)
- **推奨音声長さ**: 30秒〜2分程度（検証用）。あまり長い音声はブラウザのメモリ逼迫やAPIのタイムアウトを引き起こす可能性があるため、サイズ超過時はバリデーションで弾きます。
- **公式ドキュメントURL**: [Prompt with Audio Files](https://ai.google.dev/gemini-api/docs/audio)

### 2-2. 対応する音声フォーマット (MIMEタイプ)
Gemini API が対応している主要な音声フォーマットは以下の通りです。
- `audio/mp3` (`audio/mpeg`)
- `audio/wav` (`audio/x-wav` / `audio/wav`)
- `audio/m4a` (`audio/x-m4a` / `audio/m4a` / `audio/aac`)
- `audio/ogg` (`audio/ogg`)
- `audio/webm` (`audio/webm`)

---

## 3. リクエスト / レスポンス JSON フォーマット

### 3-1. リクエスト形式 (同時生成フェーズ)
```json
{
  "contents": [
    {
      "parts": [
        {
          "inlineData": {
            "mimeType": "audio/m4a",
            "data": "BASE64_ENCODED_STRING_WITHOUT_PREFIX"
          }
        },
        {
          "text": "上記の音声を文字起こしし、要約と要点を作成してください。（プロンプト詳細）"
        }
      ]
    }
  ]
}
```

### 3-2. レスポンス形式
```json
{
  "candidates": [
    {
      "content": {
        "parts": [
          {
            "text": "### ■ 3行要約\n...\n### ■ 重要ポイント（要点）\n...\n### ■ 文字起こし全文\n..."
          }
        ],
        "role": "model"
      },
      "finishReason": "STOP",
      "index": 0
    }
  ]
}
```

---

## 4. APIキーの管理 (Security)
- 本アプリはサーバーを経由しないフロントエンドアプリであるため、APIキーをGitHub等のリポジトリにコミットすることは絶対に禁止します。
- 初回起動時にユーザーからキーを入力させ、ブラウザの `localStorage.setItem('gemini_api_key', key)` に保存します。
