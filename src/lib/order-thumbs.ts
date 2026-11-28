import { getDb } from "./db";
import { thumbUrl } from "./images/store";

// The product photo for each item, by SKU. A photo is decoration here, so a failed lookup just means no photo.
export async function orderThumbnails(skus: string[]): Promise<Map<string, string>> {
  try {
    const rows = await getDb().product.findMany({ where: { sku: { in: [...new Set(skus)] } }, select: { sku: true, image: true } });
    return new Map(rows.filter((r) => r.image).map((r) => [r.sku, thumbUrl(r.image!)] as const));
  } catch {
    return new Map();
  }
}
