import { Telegraf } from "telegraf";

/**
 * 通知サービス (NotificationService)
 * Telegramへのメッセージ送信を担当するクラスです。
 * 異常検知時のアラートや、Swap実行結果のレポートを行います。
 */
export class NotificationService {
	private bot: Telegraf;
	private chatId: string;

	/**
	 * コンストラクタ
	 * @param token Telegram Bot API Token
	 * @param chatId 通知を送る対象のChat ID
	 */
	constructor(token: string, chatId: string) {
		this.bot = new Telegraf(token);
		this.chatId = chatId;
	}

	/**
	 * 汎用メッセージ送信メソッド
	 * 指定されたChat IDにテキストメッセージを送信します。
	 * @param message 送信するメッセージ本文
	 */
	async send(message: string): Promise<void> {
		try {
			await this.bot.telegram.sendMessage(this.chatId, message);
		} catch (error) {
			console.error("Failed to send telegram message:", error);
		}
	}

	/**
	 * Rug Pull検知時のアラート送信
	 * 異常発生をユーザーに即座に知らせます。
	 * @param pool 対象プール名
	 * @param amount 削除された流動性量
	 * @param txHash 関連するトランザクションハッシュ（あれば）
	 */
	async sendAlert(pool: string, amount: string, txHash: string): Promise<void> {
		const message = `
⚠️ **Rug Pull Detect!** ⚠️
-------------------------
**Pool**: ${pool}
**Amount Removed**: ${amount}
**Tx**: https://etherscan.io/tx/${txHash}

Swapping to USDC immediately...
`;
		await this.send(message);
	}

	/**
	 * Swap実行結果のレポート送信
	 * トランザクションの成功/失敗を通知します。
	 * @param success 成功したかどうか
	 * @param txHash トランザクションハッシュ（成功時）
	 * @param error エラーメッセージ（失敗時）
	 */
	async sendSwapResult(success: boolean, txHash?: string, error?: string): Promise<void> {
		if (success) {
			await this.send(`
✅ **Swap Success!**
Tx: https://etherscan.io/tx/${txHash}
Assets secured in USDC.
`);
		} else {
			await this.send(`
❌ **Swap Failed!**
Error: ${error}
Please check manually immediately!
`);
		}
	}
}
