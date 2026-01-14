import { describe, expect, it, jest } from "@jest/globals";
import { NotificationService } from "../src/services/notifier";

// Telegrafのモック定義
// sendMessageメソッドを持つオブジェクトをモック化します
const mockTelegram = {
  sendMessage: jest.fn<any>(),
};

// 'telegraf' モジュール全体をモック化し、コンストラクタ内で mockTelegram を使用するようにします
jest.mock("telegraf", () => {
    return {
        Telegraf: class {
            telegram = mockTelegram;
            constructor(token: string) {}
        }
    }
});

describe("NotificationService", () => {
  it("should send a message via Telegram", async () => {
    // テスト: メッセージが正しく送信されるか検証
    const service = new NotificationService("fake-token", "12345");
    await service.send("Hello World");

    // sendMessageが呼び出されたことを確認
    expect(mockTelegram.sendMessage).toHaveBeenCalled();
    // 引数が正しいことを確認
    expect(mockTelegram.sendMessage).toHaveBeenCalledWith("12345", "Hello World");
  });

  it("should format alert message correctly", async () => {
      // テスト: アラートメッセージのフォーマット検証
      const service = new NotificationService("fake-token", "12345");
      await service.sendAlert("ETH/USDC", "1000", "0x123");
      
      expect(mockTelegram.sendMessage).toHaveBeenCalled();
      // メッセージ内にキーワード("Rug Pull Detect")が含まれているか確認
      expect(mockTelegram.sendMessage).toHaveBeenCalledWith("12345", expect.stringContaining("Rug Pull Detect"));
  });
});
