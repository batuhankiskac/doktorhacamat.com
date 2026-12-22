import { FirebaseError } from "firebase/app";

export function authErrorMessage(error: unknown): string {
  // fetch rejects with a TypeError when the request for the session cookie
  // cannot be sent; the password was already accepted at that point.
  const code =
    error instanceof FirebaseError
      ? error.code
      : error instanceof TypeError
        ? "auth/network-request-failed"
        : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "E-posta veya şifre hatalı.";
    case "auth/too-many-requests":
      return "Çok fazla başarısız deneme yapıldı. Lütfen biraz sonra tekrar deneyin.";
    case "auth/network-request-failed":
      return "Bağlantı hatası. İnternet bağlantınızı kontrol edip tekrar deneyin.";
    default:
      return "Giriş başarısız. Lütfen bilgilerinizi kontrol edin.";
  }
}
