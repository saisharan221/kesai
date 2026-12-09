// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Infisical secrets table kit: the fictional Lantern API project's dev secrets.
import { useEffect, useState } from "react";
import { type Secret, SecretsTable } from "@/components/infisical-secrets-table";

const SECRETS: Secret[] = [
  ["API_BASE_URL", true],
  ["DATABASE_URL", true],
  ["FEATURE_WAITLIST", true],
  ["JWT_SIGNING_KEY", true],
  ["LOG_LEVEL", false],
  ["MAILER_API_KEY", false],
  ["PAYMENTS_WEBHOOK_SECRET", true],
  ["REDIS_URL", true],
  ["UPLOAD_BUCKET", true],
].map(([name, c]) => ({
  name: name as string,
  value: "fake-value-for-the-demo",
  comment: c ? "Made-up value for the demo" : undefined,
}));

export default function InfisicalSecretsTableDemo() {
  const [secrets, setSecrets] = useState(SECRETS);
  // Tells the check where the captured hover put the pointer.
  useEffect(() => {
    document
      .querySelector('button[aria-label="Annotate JWT_SIGNING_KEY"]')
      ?.setAttribute("data-kesai-target", "hover");
  }, []);
  return (
    <div className="infisical-ui fixed inset-0 overflow-auto bg-[#f5f5f5] dark:bg-[#1a1a1d]">
      <div className="mx-[45px] pt-[361px] md:mr-[61px] md:ml-[317px] md:pt-[349px]">
        <SecretsTable
          folders={["billing", "database", "mailer"]}
          className="max-h-[483px] overflow-y-hidden md:max-h-[551px]"
          secrets={secrets}
          onAdd={(name, value) => setSecrets([...secrets, { name, value }])}
        />
      </div>
    </div>
  );
}
