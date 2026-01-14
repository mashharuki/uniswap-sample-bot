import "dotenv/config";

/**
 * アプリケーション設定
 * .envファイルから環境変数を読み込み、型付きのオブジェクトとしてエクスポートします。
 * デフォルト値もここで管理されています。
 */
export const config = {
	/** Ethereum RPCノードのURL (Alchemy, Infuraなど) */
	rpcUrl: process.env.RPC_URL || "https://eth-mainnet.g.alchemy.com/v2/YOUR-KEY",
	
	/** トランザクション署名用の秘密鍵（取り扱い注意） */
	privateKey: process.env.PRIVATE_KEY || "", // WARNING: 本番環境では適切に管理してください
	
	/** Telegram Bot Token */
	telegramToken: process.env.TELEGRAM_TOKEN || "",
	
	/** 通知先のTelegram Chat ID */
	telegramChatId: process.env.TELEGRAM_CHAT_ID || "",
	
	/** 監視対象のUniswap V3プールアドレス */
	poolAddress: process.env.POOL_ADDRESS || "0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640", // ETH/USDC V3 0.05%
	
	/** Uniswap V3 SwapRouterのアドレス */
	swapRouterAddress: process.env.SWAP_ROUTER_ADDRESS || "0xE592427A0AEce92De3Edee1F18E0157C05861564", // Mainnet Router
	
	/** 売却対象のトークンアドレス (例: WETH) */
	tokenIn: process.env.TOKEN_IN || "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", // WETH
	
	/** 購入対象（避難先）のトークンアドレス (例: USDC) */
	tokenOut: process.env.TOKEN_OUT || "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", // USDC
	
	/** 
	 * 異常とみなす流動性削除量の閾値 
	 * この値以上のBurnイベントが発生した場合、緊急Swapを実行します。
	 */
	liquidityThreshold: BigInt(process.env.LIQUIDITY_THRESHOLD || "100000000000000000000"), 
	
	/** サーバーポート番号 */
    port: parseInt(process.env.PORT || "3000"),
};
