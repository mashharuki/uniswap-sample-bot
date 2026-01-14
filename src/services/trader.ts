import { ethers } from "ethers";
import SwapRouterABI from "../abi/ISwapRouter.json";

/**
 * Swap実行サービス (SwapTrader)
 * Uniswap V3のSwapRouterを使用してトークン交換を実行します。
 * 緊急時に保有トークンをUSDCなどの安全資産に退避させるために使用されます。
 */
export class SwapTrader {
	private router: ethers.Contract;
    private signer: ethers.Signer;

	/**
	 * コンストラクタ
	 * @param routerAddress Uniswap V3 SwapRouterアドレス
	 * @param signer トランザクション署名を行うSigner (Wallet)
	 */
	constructor(routerAddress: string, signer: ethers.Signer) {
        this.signer = signer;
		this.router = new ethers.Contract(routerAddress, SwapRouterABI, signer);
	}

	/**
	 * Swapを実行するメソッド
	 * exactInputSingleを使用して、指定した入力トークン全量を売却します。
	 * 
	 * @param tokenIn 売却するトークンのアドレス
	 * @param tokenOut 購入するトークンのアドレス
	 * @param amountIn 売却量
	 * @param fee プールの手数料層 (デフォルトは0.3% = 3000)
	 * @returns 送信されたトランザクションのハッシュ
	 */
	async swap(
		tokenIn: string,
		tokenOut: string,
		amountIn: bigint,
        fee: number = 3000
	): Promise<string> {
        console.log(`Swapping ${amountIn} of ${tokenIn} to ${tokenOut}`);
        
        // exactInputSingle用のパラメータ構造体
        const params = {
            tokenIn,
            tokenOut,
            fee,
            recipient: await this.signer.getAddress(), // 自分自身のアドレスに送金
            deadline: Math.floor(Date.now() / 1000) + 60 * 10, // 処理期限（現在時刻 + 10分）
            amountIn,
            amountOutMinimum: 0, // パニックモード: 最小受取額を0に設定し、どのような価格でも約定させる（スリッページ無視）
            sqrtPriceLimitX96: 0 // 価格制限なし
        };

        const overrides: any = {};
        // 必要に応じてここにGasPriceの上書き設定などを追加します (例: maxFeePerGas)
        
		// トランザクション送信
		const tx = await this.router.exactInputSingle(params, overrides);
        console.log(`Swap Tx Sent: ${tx.hash}`);
        
		return tx.hash;
	}
}
