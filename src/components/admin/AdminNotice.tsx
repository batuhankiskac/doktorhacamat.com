"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import styles from "./ApprovalActions.module.css";

const NoticeContext = createContext<(message: string) => void>(() => undefined);

// Success text of an approval action. The article leaves the list as soon as
// the action succeeds and its card unmounts, so the message lives above the list
// and is scrolled into view: a card is several screens long.
export function AdminNotice({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState("");
  const messageRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (message) messageRef.current?.scrollIntoView({ block: "center" });
  }, [message]);
  return (
    <NoticeContext.Provider value={setMessage}>
      <p ref={messageRef} className={message ? styles.success : undefined} role="status">
        {message}
      </p>
      {children}
    </NoticeContext.Provider>
  );
}

type NoticeState = { error?: string; success?: string };

export function useNotifiedAction(
  action: (state: NoticeState, formData: FormData) => Promise<NoticeState>,
) {
  const notify = useContext(NoticeContext);
  return async (state: NoticeState, formData: FormData) => {
    // A failed request never gets past the call below; do not leave the message
    // of the previous article standing next to its error.
    notify("");
    const result = await action(state, formData);
    notify(result.success ?? "");
    return result;
  };
}
