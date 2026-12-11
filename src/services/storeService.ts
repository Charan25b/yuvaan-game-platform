import {
  STORE_CATEGORIES,
  STORE_COPY,
  STORE_REWARD_CATALOGUE,
} from "@/mock-data/fixtures/store.fixture";
import type { OwnerInventoryItem, StoreRewardItem } from "@/types/platform";

/**
 * Game Store Service Boundary.
 * Replace static fixture catalog reads with server-backed inventory & pricing queries.
 */
export function getStoreCatalogData() {
  return {
    copy: STORE_COPY,
    categories: STORE_CATEGORIES,
    rewards: STORE_REWARD_CATALOGUE,
  };
}

export function getStoreCopy() {
  return STORE_COPY;
}

/**
 * Read-only catalogue lookup for an inventory reward entry.
 * Returns null gracefully when metadata is missing or unmatched; never mutates the inventory item.
 */
export function getInventoryRewardMeta(
  rewardId?: string | null
): StoreRewardItem | null {
  if (!rewardId) {
    return null;
  }
  return STORE_REWARD_CATALOGUE.find((item) => item.id === rewardId) ?? null;
}

export function formatInventoryAcquisitionLabel(
  method: OwnerInventoryItem["acquisitionMethod"]
): string {
  if (method === "redeemable-points") {
    return "Redeemable Game Points";
  }
  if (method === "real-money-placeholder") {
    return "Real-Money Placeholder";
  }
  return "Preset Seed (Mock)";
}

export function getStoreAvailabilityTone(
  availability: StoreRewardItem["availability"]
): "success" | "warning" | "default" {
  if (availability === "available") return "success";
  if (availability === "low-stock") return "warning";
  return "default";
}
