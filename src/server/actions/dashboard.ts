"use server";

import type { ExecutiveMetrics } from "@/lib/dashboard-metrics";

/** Live database metrics are not available in JSON-only mode. */
export async function getExecutiveMetrics(): Promise<ExecutiveMetrics | null> {
  return null;
}