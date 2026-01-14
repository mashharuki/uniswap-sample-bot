import { ethers } from "ethers";
import { Hono } from "hono";
import { NotificationService } from "./services/notifier";
import { SwapTrader } from "./services/trader";
import { LiquidityWatcher } from "./services/watcher";
import { config } from "./utils/config";

// Telegram通知サービスのインスタンス化
const notifier = new NotificationService(config.telegramToken, config.telegramChatId);

// Ethereumプロバイダーの初期化
// WebSocketプロバイダーの使用を推奨（イベント監視のため）
// 注: HTTPプロバイダーではイベント監視がポーリングになる場合があります
const provider = new ethers.JsonRpcProvider(config.rpcUrl);

// ウォレット（署名者）の初期化
const wallet = new ethers.Wallet(config.privateKey, provider);

// 監視サービスとSwapサービスのインスタンス化
const watcher = new LiquidityWatcher(config.poolAddress, provider, config.liquidityThreshold);
const trader = new SwapTrader(config.swapRouterAddress, wallet);

/**
 * メインループを開始する関数
 * アプリケーションのコアロジックを実行します。
 */
async function main() {
	try {
		console.log("🤖 Starting Uniswap V3 Watchdog Bot...");
		await notifier.send("🤖 Bot Started! Monitoring liquidity pool...");

		// 監視開始
        // 異常検知時のコールバック関数を登録
		watcher.start(async (amount) => {
			const amountStr = amount.toString();
			console.log(`🚨 Rug Pull Detected! Amount removed: ${amountStr}`);
			
			// 1. まず警告通知を送る
			// txHashはイベントから取得できるのが理想ですが、Watcherの簡易実装では省略しています
			await notifier.sendAlert("Uniswap V3 Pool", amountStr, "N/A");

			// 2. 緊急Swapを実行 (Panic Sell)
			try {
				const txHash = await trader.swap(
					config.tokenIn,
					config.tokenOut,
                    // 本番では全残高を取得するロジックが必要ですが、ここでは固定値またはイベント量に応じた値を想定
                    // 今回は簡易的にイベントで検知された量と同等を売ると仮定、あるいは全保有量
                    // (ここではサンプルとして固定のダミーロジックではなく、実際に保有している全WETHを売るのが一般的)
					BigInt("1000000000000000000") // 仮: 1 WETH
				);
				await notifier.sendSwapResult(true, txHash);
			} catch (error: any) {
				console.error("Swap failed:", error);
				await notifier.sendSwapResult(false, undefined, error.message);
			}
		});

	} catch (e) {
		console.error("Fatal Error:", e);
		process.exit(1);
	}
}

// サーバーアプリケーション (Health Check用)
// Cloud環境(Render, Heroku等)での常時稼働のためにWebサーバーを立てておくことが一般的です
const app = new Hono();

app.get("/", (c) => {
	return c.text("Uniswap Watchdog is running...");
});

app.get("/health", (c) => {
	return c.json({
		status: "healthy",
		timestamp: Date.now(),
		poolAddress: config.poolAddress,
		tokenIn: config.tokenIn,
		tokenOut: config.tokenOut,
	});
});

// ボットのメイン処理を開始
main();

// サーバー起動
// Bun.serveはBunランタイムでHTTPサーバーを起動します
export default {
	port: config.port,
	fetch: app.fetch,
};
