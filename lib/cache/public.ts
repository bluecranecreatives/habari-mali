import { revalidatePath } from "next/cache";

export function revalidatePublicSite() {
  revalidatePath("/");
  revalidatePath("/news");
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
}
