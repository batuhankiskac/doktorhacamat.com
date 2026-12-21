"use server";

import { updateTag } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import {
  approveArticle,
  rejectArticle,
  unscheduleArticle,
} from "@/lib/article-approval";
import { formatDateTime } from "@/lib/format";
import { assertDocumentId, FormError } from "@/lib/validation";
import {
  deleteContent,
  saveContent,
  type FormState,
} from "@/lib/content-admin";
import {
  articleCollection,
  videoCollection,
} from "@/lib/content-collections";

export type { FormState };

// Every action checks the session itself. A missing or expired session returns
// a form error instead of redirecting: a redirect would discard the text typed
// into the form.
const SESSION_EXPIRED: FormState = {
  error:
    "Oturumunuz sona ermiş olabilir. Bu sayfayı kapatmadan yeni bir sekmede giriş yapın, sonra buradan tekrar deneyin.",
};

export async function createArticle(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await getAdminSession())) return SESSION_EXPIRED;
  return saveContent(articleCollection, null, formData);
}

export async function updateArticle(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await getAdminSession())) return SESSION_EXPIRED;
  return saveContent(articleCollection, id, formData);
}

export async function deleteArticle(id: string): Promise<FormState> {
  if (!(await getAdminSession())) return SESSION_EXPIRED;
  return deleteContent(articleCollection, id);
}

export async function createVideo(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await getAdminSession())) return SESSION_EXPIRED;
  return saveContent(videoCollection, null, formData);
}

export async function deleteVideo(id: string): Promise<FormState> {
  if (!(await getAdminSession())) return SESSION_EXPIRED;
  return deleteContent(videoCollection, id);
}

export type ApprovalState = FormState & { success?: string };

function approvalError(error: unknown): ApprovalState {
  if (error instanceof FormError) return { error: error.message };
  console.error("Admin işlemi başarısız:", error);
  return { error: "İşlem tamamlanamadı. Lütfen tekrar deneyin." };
}

function formId(formData: FormData): string {
  return assertDocumentId(formData.get("id"));
}

export async function approveArticleAction(
  _state: ApprovalState,
  formData: FormData,
): Promise<ApprovalState> {
  if (!(await getAdminSession())) return SESSION_EXPIRED;
  try {
    const { publishAt } = await approveArticle(formId(formData));
    updateTag("articles");
    return {
      success: `Makale onaylandı, yayın tarihi: ${formatDateTime(publishAt)}`,
    };
  } catch (error) {
    return approvalError(error);
  }
}

export async function rejectArticleAction(
  _state: ApprovalState,
  formData: FormData,
): Promise<ApprovalState> {
  if (!(await getAdminSession())) return SESSION_EXPIRED;
  try {
    const note = formData.get("note");
    await rejectArticle(formId(formData), typeof note === "string" ? note : "");
    updateTag("articles");
    return { success: "Makale reddedildi." };
  } catch (error) {
    return approvalError(error);
  }
}

export async function unscheduleArticleAction(
  _state: ApprovalState,
  formData: FormData,
): Promise<ApprovalState> {
  if (!(await getAdminSession())) return SESSION_EXPIRED;
  try {
    await unscheduleArticle(formId(formData));
    updateTag("articles");
    return { success: "Makale onay bekleyenlere geri alındı." };
  } catch (error) {
    return approvalError(error);
  }
}
