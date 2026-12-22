import { unstable_rethrow } from "next/navigation";

export const ACTION_FAILED_MESSAGE =
  "Sunucudan yanıt alınamadı. Bu sayfayı kapatmadan bağlantınızı ve işlemin tamamlanıp tamamlanmadığını yeni bir sekmede kontrol edin, sonra tekrar deneyin.";

// A server action call rejects when the request itself fails (offline, timeout,
// new deployment). useActionState would then throw into the error boundary and
// unmount the form together with the typed text; return a form error instead.
export function keepFormOnFailure<State extends { error?: string }>(
  action: (state: State, formData: FormData) => Promise<State>,
) {
  return async (
    state: State,
    formData: FormData,
  ): Promise<State | { error: string }> => {
    try {
      return await action(state, formData);
    } catch (error) {
      // redirect() after a successful save also arrives as a rejection.
      unstable_rethrow(error);
      console.error("Admin isteği başarısız:", error);
      return { error: ACTION_FAILED_MESSAGE };
    }
  };
}
