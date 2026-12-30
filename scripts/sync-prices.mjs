/**
 * Khung đồng bộ giá sản phẩm qua API Affiliate chính thức (AccessTrade / Shopee / Lazada).
 * Chạy bởi GitHub Actions (.github/workflows/sync-prices.yml).
 *
 * Chỉ xử lý những sản phẩm có:
 *   product.affiliate.autoUpdate === true
 *
 * Các biến môi trường (cấu hình trong GitHub Repo → Settings → Secrets → Actions):
 *   - ACCESSTRADE_API_KEY
 *   - SHOPEE_AFFILIATE_APP_ID / SHOPEE_AFFILIATE_SECRET
 *   - LAZADA_APP_KEY / LAZADA_APP_SECRET
 */

import fs from "node:fs/promises";
import path from "node:path";

const DATA_FILE = path.resolve(process.cwd(), "data/products.json");

/**
 * Gọi API chính thức của AccessTrade để lấy giá (bổ sung khi đã có API key).
 */
async function fetchPriceFromAccessTrade(product) {
  const apiKey = process.env.ACCESSTRADE_API_KEY;
  if (!apiKey || !product.affiliate?.productId) return null;
  // TODO: Gọi endpoint chính thức của AccessTrade theo tài liệu tài khoản của bạn.
  return null;
}

/**
 * Gọi API chính thức của Shopee Affiliate Open API (bổ sung khi đã có credentials).
 */
async function fetchPriceFromShopee(product) {
  const appId = process.env.SHOPEE_AFFILIATE_APP_ID;
  const secret = process.env.SHOPEE_AFFILIATE_SECRET;
  if (!appId || !secret || !product.affiliate?.productId) return null;
  // TODO: Ký request GraphQL theo tài liệu Shopee Affiliate Open API.
  return null;
}

/**
 * Gọi API chính thức của Lazada Affiliate Open Platform (bổ sung khi đã có credentials).
 */
async function fetchPriceFromLazada(product) {
  const appKey = process.env.LAZADA_APP_KEY;
  const appSecret = process.env.LAZADA_APP_SECRET;
  if (!appKey || !appSecret || !product.affiliate?.productId) return null;
  // TODO: Gọi API chính thức Lazada Open Platform.
  return null;
}

async function fetchLatestPrice(product) {
  switch (product.affiliate?.provider) {
    case "accesstrade":
      return fetchPriceFromAccessTrade(product);
    case "shopee":
      return fetchPriceFromShopee(product);
    case "lazada":
      return fetchPriceFromLazada(product);
    default:
      return null;
  }
}

async function main() {
  const raw = await fs.readFile(DATA_FILE, "utf8");
  const data = JSON.parse(raw);
  const products = Array.isArray(data.products) ? data.products : [];

  let updatedCount = 0;
  const now = new Date().toISOString();

  for (const product of products) {
    if (!product.affiliate?.autoUpdate) continue;
    const latest = await fetchLatestPrice(product);
    if (!latest || typeof latest.price !== "number") continue;

    product.price = Math.round(latest.price);
    if (typeof latest.originalPrice === "number") {
      product.originalPrice = Math.round(latest.originalPrice);
    }
    product.affiliate.lastPriceSyncAt = now;
    product.updatedAt = now;
    updatedCount += 1;
  }

  if (updatedCount > 0) {
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2) + "\n", "utf8");
    console.log(`Updated prices for ${updatedCount} product(s).`);
  } else {
    console.log("No prices updated (no products flagged autoUpdate or API credentials not configured yet).");
  }
}

main().catch((err) => {
  console.error("Price sync failed:", err);
  process.exit(1);
});
