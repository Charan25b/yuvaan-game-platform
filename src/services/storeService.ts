import {
  STORE_CATEGORIES,
  STORE_COPY,
  STORE_REWARD_CATALOGUE,
} from "@/mock-data/fixtures/store.fixture";
import type { StoreRewardItem } from "@/types/platform";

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

export function getStoreAvailabilityTone(
  availability: StoreRewardItem["availability"]
): "success" | "warning" | "default" {
  if (availability === "available") return "success";
  if (availability === "low-stock") return "warning";
  return "default";
}
