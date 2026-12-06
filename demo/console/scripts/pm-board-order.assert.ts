import { mergeColumnOrder } from "../src/lib/pmBoardOrder.ts";

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
}

function assertNoDupes(ids: string[], label: string) {
  assert(new Set(ids).size === ids.length, `${label}: duplicate ids in ${JSON.stringify(ids)}`);
}

// simulate ensureBoardColumnOrder appending movedId, then strip before merge (cross-column)
{
  const movedId = "moved";
  const destEnsured = ["t1", "t2", movedId];
  const destFull = destEnsured.filter((id) => id !== movedId);
  const visibleBefore = ["t1", "t2"];
  const visibleAfter = ["t1", movedId, "t2"];
  const merged = mergeColumnOrder(destFull, visibleBefore, visibleAfter);
  assertNoDupes(merged, "cross-column dest");
  assert(merged.indexOf(movedId) === 1, `cross-column: moved at index 1, got ${JSON.stringify(merged)}`);
  assert(
    merged.join(",") === "t1,moved,t2",
    `cross-column: expected t1,moved,t2 got ${merged.join(",")}`,
  );
}

// same-column: hidden ids keep relative order between visible slots
{
  const merged = mergeColumnOrder(
    ["a", "h1", "b", "h2", "c"],
    ["a", "b", "c"],
    ["c", "a", "b"],
  );
  assert(
    merged.join(",") === "c,h1,a,h2,b",
    `same-column hidden order: expected c,h1,a,h2,b got ${merged.join(",")}`,
  );
}

console.log("pm-board-order.assert: ok");
