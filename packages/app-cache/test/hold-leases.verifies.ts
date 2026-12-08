import type { TestFile } from "@executor-js/test-policy";

export default {
  id: "app-cache-hold-leases",
  kind: "invariant",
  tests: {
    "lease-survives-failed-renew": {
      title:
        "a failed renew command keeps the lease, so later ticks renew it, and only a refused renewal stops it",
      invariant: "cache-lease-survives-failed-renew",
    },
  },
} as const satisfies TestFile;
