import { AdminForm } from "@/components/admin/AdminForm";
import VideoFields from "@/components/admin/VideoFields";
import { requireAdmin } from "@/lib/auth";
import { createVideo } from "../../actions";

export default async function AddVideoPage() {
  // Layouts are not re-rendered for every request, so each page checks the session.
  await requireAdmin();
  return (
    <AdminForm
      title="Yeni Video Ekle"
      action={createVideo}
      submitLabel="Kaydet"
    >
      <VideoFields />
    </AdminForm>
  );
}
