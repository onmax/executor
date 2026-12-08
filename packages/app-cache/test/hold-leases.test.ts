import { expect } from "@effect/vitest";
import { makeControlledClock, property, requireSession, tests } from "@executor-js/lab";
import { Clock, Effect, Schema } from "effect";
import { CacheError, cacheLimits, holdLeases, type CacheTransport } from "../src/index.ts";
import declarations from "./hold-leases.verifies.ts";

const key = "a".repeat(64);
const Reply = Schema.Literals(["renewed", "failed", "refused"]);

tests(declarations, {
  "lease-survives-failed-renew": property(
    { replies: Schema.Array(Reply).check(Schema.isBetweenLength(1, 6)) },
    ({ replies }) =>
      Effect.gen(function* () {
        const clock = yield* makeControlledClock(requireSession().t0);
        let renews = 0;
        const transport: CacheTransport = (command) =>
          Effect.suspend(() => {
            if (command.operation === "acquire")
              return Effect.succeed({ entry: null, lease: "lease-1" });
            if (command.operation !== "renew") return Effect.succeed(null);
            const reply = replies[renews++] ?? "renewed";
            if (reply === "failed") return Effect.fail(new CacheError({ reason: "storage" }));
            return Effect.succeed(reply === "renewed");
          });
        const leases = yield* holdLeases(transport).pipe(
          Effect.provideService(Clock.Clock, clock.clock),
        );
        yield* leases.transport({ operation: "acquire", key, refresh: false });
        for (const _ of replies) yield* clock.advance(cacheLimits.renewMs);
        const refused = replies.indexOf("refused");
        expect(renews).toBe(refused === -1 ? replies.length : refused + 1);
        yield* leases.close;
      }),
  ),
});
