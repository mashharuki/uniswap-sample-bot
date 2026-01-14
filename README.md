# Uniswap V3 Watchdog & Auto-Swap Bot

## 概要 (Overview)
本システムは、Ethereum Mainnet上のUniswap V3プール（主にETH/USDC）を24時間監視し、**「大量の流動性除去（Rug Pullの兆候）」**を検知した瞬間に、保有資産を守るために自動的にUSDC（ステーブルコイン）へSwap（売却）を実行するBotです。
また、検知および実行結果はTelegramを通じてユーザーに即時通知されます。

Spec駆動開発およびTDD（テスト駆動開発）のアプローチを採用し、堅牢性と信頼性を重視した設計とします。

## 要求仕様 (Requirements)

1.  **監視対象**: Uniswap V3 ETH/USDC プール (Ethereum Mainnet)
2.  **異常検知 (Anomaly Detection)**:
    *   `Burn` イベント (流動性削除) をリアルタイム監視。
    *   設定した閾値を超える流動性が一度に削除された場合を「異常」とみなす。
3.  **自動アクション (Auto-Action)**:
    *   異常検知時、保有しているETHを即座にUSDCにSwapする。
    *   Uniswap V3 Router (SwapRouter) を直接叩く、もしくはAggregatorを経由して実行。
4.  **通知 (Notification)**:
    *   Telegram Bot APIを使用。
    *   異常検知時、Swap成功/失敗時にメッセージを送信。
5.  **インフラ (Infrastructure)**:
    *   メインのデータ取得にはRPCノード (Alchemy/Infura等) を使用 (リアルタイム性確保のため)。
    *   補助的にUniswap SDK/APIを使用。
    *   Web/JobフレームワークとしてHonoを使用し、将来的な拡張（Health Checkエンドポイント等）に備える。

## 技術スタック (Tech Stack)

| Category | Technology | Reason |
| :--- | :--- | :--- |
| **Language** | TypeScript | 型安全性と保守性の向上。 |
| **Runtime** | **Bun** | 高速な起動と実行、およびパッケージ管理。 |
| **Web Framework** | **Hono** | 軽量かつ高速。Botのプロセス管理やHealth Check用サーバーとして利用。 |
| **Linter/Formatter** | **Biome** | 高速なRust製ツールチェーン。 |
| **Blockchain Lib** | **ethers (v6)** | Ethereumとの通信、スマートコントラクト操作のデファクトスタンダード。 |
| **Notification** | **Telegraf** | Telegram Bot用ライブラリ。 |
| **Test Framework** | **Bun Test** | Bunネイティブのテストランナー (高速)。 |

## システム構成図 (System Architecture)

```mermaid
graph TD
    User((User))
    Tg[Telegram App]
    
    subgraph "Watchdog Bot (Bun Environment)"
        Main[Main Process]
        Watcher[Liquidity Watcher Service]
        Trader[Swap Service]
        Notif[Notification Service]
        Server["Hono Server (Health Check)"]
    end
    
    subgraph "Ethereum Mainnet"
        RPC["RPC Node (Alchemy/Infura)"]
        UniPool["Uniswap V3 Pool (ETH/USDC)"]
        UniRouter[Uniswap Swap Router]
    end

    Main --> Server
    Main --> Watcher
    
    Watcher -- "1. Subscribe to 'Burn' events" --> RPC
    RPC -.->|"2. Event Emit (Liquidity Removed)"| Watcher
    
    Watcher -- "3. Analyze Threshold" --> Watcher
    Watcher -- "4. Trigger Emergency Swap" --> Trader
    
    Trader -- "5. Execute Swap (ETH -> USDC)" --> UniRouter
    UniRouter -- "6. Swap Confirm" --> Trader
    
    Trader -- "7. Report Result" --> Notif
    Notif -- "8. Send Alert" --> Tg
    Tg --> User
```

## 処理シーケンス図 (Sequence Diagram)

### 異常検知と緊急Swapフロー

```mermaid
sequenceDiagram
    participant P as Uniswap V3 Pool
    participant B as Bot (Watcher)
    participant T as Bot (Trader)
    participant R as Swap Router
    participant TG as Telegram

    Note over P, B: リアルタイム監視中 (WebSocket / Polling)
    
    P->>B: Emit 'Burn' Event (Liquidity Removal)
    activate B
    B->>B: Check Liquidity Amount >= THRESHOLD
    
    alt Threshold Exceeded (Anomaly Detected)
        B->>T: Invoke Emergency Swap
        activate T
        
        par Parallel Execution
            T->>TG: Send "⚠️ Rug Pull Detect! Swapping..."
        and
            T->>R: exactInputSingle (ETH -> USDC)
            activate R
            R-->>T: Transaction Hash (Success)
            deactivate R
        end
        
        T->>TG: Send "✅ Swap Success! Tx: 0x..."
        deactivate T
    else Below Threshold
        B->>B: Ignore (Safe)
    end
    deactivate B
```

## 機能一覧 (Feature List)

| 機能ID | 機能名称 | 概要 | 優先度 |
| :--- | :--- | :--- | :--- |
| Core-01 | 流動性監視 (Liquidity Monitor) | Uniswap V3プールのBurnイベントを監視し、流動性削除量を計算する。 | 高 |
| Core-02 | 緊急Swap (Emergency Swap) | 指定されたトークンペアで成行売り(Market Sell相当)を行う。 | 高 |
| Notif-01 | Telegram通知 | 検知時、成功時、失敗時に指定チャットへメッセージを送信する。 | 中 |
| Sys-01 | ヘルスチェックAPI | Honoを使用し、Botが生存しているか確認するHTTPエンドポイントを提供する。 | 低 |

## ファイル構成案 (Directory Structure)

```
.
├── src
│   ├── index.ts          # エントリーポイント (Hono/Main)
│   ├── config.ts         # 環境変数・定数管理
│   ├── services
│   │   ├── watcher.ts    # ブロックチェーン監視ロジック
│   │   ├── trader.ts     # Swap実行ロジック
│   │   └── notifier.ts   # 通知ロジック
│   ├── abi
│   │   └── UniswapV3Pool.json # ABI定義
│   └── utils
│       └── logger.ts
├── tests                 # テストコード (TDD用)
├── .env                  # 機密情報 (PrivateKey, RPC URL, Telegram Token)
├── README.md             # 本仕様書
├── biome.json            # Linker/Formatter設定
├── package.json
└── tsconfig.json
```

## 動かし方

### セットアップ

```bash
cp .env.example .env
```

```bash
bun install
```

### テスト

```bash
bun run test
```

### 起動

```bash
bun run dev
```

以下のコマンドでヘルスチェック可能

```bash
curl -XGET "http://localhost:3000/health"
```

## 注意事項 (Notes)

*   **Uniswap APIについて**:
    *   Uniswap公式の「Data/Subgraph API」はインデックス化に遅延があるため、**数秒〜数分の遅れ**が生じる可能性があります。
    *   Rug Pull対策としては「即時性」が命であるため、本Botでは**RPCノードへの直接接続(WebSocket推奨)**を基本構成とします。APIはあくまで補助情報の取得に留めます。
*   **Gas代**:
    *   緊急時のSwapを確実に通すため、GasPriceを通常より高く設定するロジックの実装を推奨します。
