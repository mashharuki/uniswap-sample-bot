import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { SwapTrader } from "../src/services/trader";

// テスト用ダミーアドレス
const DUMMY_ROUTER = "0xE592427A0AEce92De3Edee1F18E0157C05861564";
const DUMMY_TOKEN_IN = "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2"; // WETH
const DUMMY_TOKEN_OUT = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"; // USDC

// SwapRouterコントラクトのモック
// exactInputSingleメソッドを呼び出すと、ハッシュ値を含むPromiseを返すように設定
const mockExactInputSingle = jest.fn((...args: any[]) => Promise.resolve({ hash: "0xSuccessHash" }));

const mockContract = {
  exactInputSingle: mockExactInputSingle,
};

// Signer (Wallet) のモック
const mockSigner = {
    getAddress: jest.fn(() => Promise.resolve("0xUserAddress")),
} as any;

describe("SwapTrader", () => {
    beforeEach(() => {
        mockExactInputSingle.mockClear();
    });

    it("should execute swap via exactInputSingle", async () => {
        // テスト: exactInputSingleが適切に呼び出され、正常にSwapが実行されるか
        const trader = new SwapTrader(DUMMY_ROUTER, mockSigner);
        // privateプロパティ 'router' にモックを注入
        (trader as any).router = mockContract; 

        const amountIn = BigInt("1000000000000000000"); // 1 ETH
        const txHash = await trader.swap(DUMMY_TOKEN_IN, DUMMY_TOKEN_OUT, amountIn);

        // 戻り値の確認
        expect(txHash).toBe("0xSuccessHash");
        expect(mockExactInputSingle).toHaveBeenCalled();
        
        // 呼び出し引数の検証
        // exactInputSingle(params, overrides) の第1引数をチェック
        const callArgs = mockExactInputSingle.mock.calls[0][0] as any;
        expect(callArgs).toBeTruthy();
        expect(callArgs.tokenIn).toBe(DUMMY_TOKEN_IN);
        expect(callArgs.tokenOut).toBe(DUMMY_TOKEN_OUT);
        expect(callArgs.amountIn).toBe(amountIn);
    });

    it("should handle swap failure", async () => {
        // テスト: Swap失敗時にエラーがthrowされるか
        // モックの実装を一度だけ変更し、エラーを返すようにする
        mockExactInputSingle.mockImplementationOnce(() => Promise.reject(new Error("Swap Failed")));
        
        const trader = new SwapTrader(DUMMY_ROUTER, mockSigner);
        (trader as any).router = mockContract;

        await expect(trader.swap(DUMMY_TOKEN_IN, DUMMY_TOKEN_OUT, BigInt(1))).rejects.toThrow("Swap Failed");
    });
});
