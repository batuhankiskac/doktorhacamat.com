import { defaultUrlTransform } from "react-markdown";

// react-markdown'ın varsayılan temizliği korunur; ek olarak tel: ve whatsapp:
// bağlantılarına izin verilir (varsayılan olarak ayıklanırlar).
const CONTACT_PROTOCOL = /^(tel|whatsapp):/i;
export const urlTransform = (url: string) =>
  CONTACT_PROTOCOL.test(url) ? url : defaultUrlTransform(url);
