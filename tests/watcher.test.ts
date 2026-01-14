import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { LiquidityWatcher } from "../src/services/watcher";

// 有効なチェックサム付きアドレス（テスト用ダミー）
const DUMMY_ADDRESS = "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984";

// ContractのMock作成
// 'on' メソッドと 'removeAllListeners' メソッドをモック化します。
// (...args: any[]) => {} により、任意の引数を受け付けられるようにしています。
const mockOn = jest.fn((...args: any[]) => {});
const mockContract = {
  on: mockOn,
  removeAllListeners: jest.fn(),
};

describe("LiquidityWatcher", () => {
    // 各テスト実行前にモックの状態をクリアします
    beforeEach(() => {
        mockOn.mockClear();
    });

    it("should subscribe to Burn event on start", () => {
        // テスト: start()呼び出し時に正しくイベント購読が行われるか
        const watcher = new LiquidityWatcher(DUMMY_ADDRESS, null as any);
        // privateプロパティ 'contract' にモックを注入（型キャストを使用）
        (watcher as any).contract = mockContract; 

        watcher.start(() => {});
        
        expect(mockOn).toHaveBeenCalled();
        // 第1引数が "Burn" イベントであり、第2引数が関数であることを確認
        expect(mockOn).toHaveBeenCalledWith("Burn", expect.any(Function));
    });

    it("should trigger callback when Burn event exceeds threshold", () => {
        // テスト: 閾値を超えるBurnイベントが発生した場合にコールバックが呼ばれるか
        const watcher = new LiquidityWatcher(DUMMY_ADDRESS, null as any);
        (watcher as any).contract = mockContract;
        const callback = jest.fn(); // コールバック関数のスパイ

        watcher.start(callback);
        
        // contract.on('Burn', handler) に渡されたハンドラ関数を取得
        // mockOn.mock.calls は [[eventName, handler], ...] という構造
        const eventHandler = mockOn.mock.calls[0][1] as Function;
        
        // Burnイベントをシミュレート
        // 引数: owner, tickLower, tickUpper, amount, amount0, amount1
        // 閾値はデフォルトで100と仮定し、2000の削除を発生させる
        const hugeAmount = BigInt(2000); 
        eventHandler("0xSender", -100, 100, hugeAmount, 0, 0);

        // コールバックが呼ばれ、正しい引数が渡されたか確認
        expect(callback).toHaveBeenCalled();
        expect(callback).toHaveBeenCalledWith(hugeAmount);
    });

    it("should NOT trigger callback when Burn event is below threshold", () => {
        // テスト: 閾値未満のBurnイベントではコールバックが呼ばれないこと
        const watcher = new LiquidityWatcher(DUMMY_ADDRESS, null as any);
        (watcher as any).contract = mockContract;
        const callback = jest.fn();
        
        watcher.start(callback);
        const eventHandler = mockOn.mock.calls[0][1] as Function;

        // 閾値未満の少量 (10)
        const smallAmount = BigInt(10);
        eventHandler("0xSender", -100, 100, smallAmount, 0, 0);

        expect(callback).not.toHaveBeenCalled();
    });
});
