import { FirebaseError } from "firebase/app";
import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/login-error";

const OFFLINE =
  "Bağlantı hatası. İnternet bağlantınızı kontrol edip tekrar deneyin.";

describe("BH-32: login messages", () => {
  it("does not blame the password when the session request cannot be sent", () => {
    // What fetch throws when the connection drops, in Chrome and in Safari.
    expect(authErrorMessage(new TypeError("Failed to fetch"))).toBe(OFFLINE);
    expect(authErrorMessage(new TypeError("Load failed"))).toBe(OFFLINE);
  });

  it("keeps the messages of Firebase errors", () => {
    expect(
      authErrorMessage(new FirebaseError("auth/network-request-failed", "x")),
    ).toBe(OFFLINE);
    expect(
      authErrorMessage(new FirebaseError("auth/wrong-password", "x")),
    ).toBe("E-posta veya şifre hatalı.");
  });
});
