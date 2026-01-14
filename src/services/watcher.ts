import { ethers } from "ethers";
// BunではJSONの直接インポートが可能です
import UniswapV3PoolABI from "../abi/UniswapV3Pool.json";

/**
 * 流動性監視サービス (LiquidityWatcher)
 * Uniswap V3プールのスマートコントラクトイベントを監視し、
 * 定義された異常（大規模な流動性削除）を検知します。
 */
export class LiquidityWatcher {
	private contract: ethers.Contract;
	private threshold: bigint;

	/**
	 * コンストラクタ
	 * @param poolAddress 監視対象のUniswap V3プールアドレス
	 * @param provider ethersプロバイダー (RPC接続)
	 * @param threshold 異常とみなす流動性削除量の閾値 (Weiなど)
	 */
	constructor(
		poolAddress: string,
		provider: ethers.Provider,
		threshold: bigint = BigInt(100), // デフォルト閾値
	) {
		this.contract = new ethers.Contract(poolAddress, UniswapV3PoolABI, provider);
		this.threshold = threshold;
	}

	/**
	 * 監視を開始するメソッド
	 * 'Burn'イベントを購読し、発生時にコールバックを実行します。
	 * @param onAnomaly 異常検知時に実行されるコールバック関数
	 */
	start(onAnomaly: (amount: bigint) => void) {
		console.log(`Starting watcher for ${this.contract.target}`);
		// Uniswap V3のBurnイベントシグネチャ:
		// Burn(address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)
		this.contract.on(
			"Burn",
			(
				owner: string,
				tickLower: number,
				tickUpper: number,
				amount: bigint,
				amount0: bigint,
				amount1: bigint,
			) => {
				console.log(`Burn detected: ${amount.toString()}`);
				// 流動性削除量が閾値を超えているかチェック
				if (amount >= this.threshold) {
					console.warn(`🔥 ANOMALY DETECTED! Amount: ${amount} >= Threshold: ${this.threshold}`);
					onAnomaly(amount);
				}
			},
		);
	}

	/**
	 * 監視を停止するメソッド
	 */
	stop() {
		this.contract.removeAllListeners("Burn");
	}
}
