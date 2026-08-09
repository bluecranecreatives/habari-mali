import assert from "node:assert/strict";
import { StubProvider } from "../lib/ai/stub";

async function main() {
  const ai = new StubProvider();
  const classified = await ai.classifyArticle({
    title: "New dosage guidelines for prescription drug X",
    description: "Patients should take this pill twice daily",
  });
  assert.equal(classified.requiresHumanApproval, true);
  assert.ok(
    classified.claimRisk === "CRITICAL" || classified.claimRisk === "HIGH" || classified.claimRisk === "MEDIUM",
  );
  assert.ok(classified.highRiskClaimTypes.length > 0);

  const safe = await ai.classifyArticle({
    title: "Hospital financing report released",
    description: "Systems review capital plans",
  });
  assert.equal(safe.claimRisk, "NONE");

  const dup = await ai.detectDuplicate({
    title: "WHO pandemic treaty talks accelerate",
    candidates: [
      { id: "1", title: "WHO pandemic treaty talks accelerate in Geneva" },
      { id: "2", title: "Unrelated sports story" },
    ],
  });
  assert.ok(dup.score > 0.5);

  console.log("editorial gate tests passed");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
