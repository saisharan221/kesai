// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Trigger.dev env-vars-table kit, with made-up data.
import { EnvVarsTable } from "@/components/triggerdev-env-vars-table";

const VARIABLES = [
  "DATABASE_URL",
  "FEATURE_BULK_EXPORT",
  "LOG_LEVEL",
  "MAILER_FROM",
  "PAYMENTS_API_KEY",
  "WAREHOUSE_BUCKET",
].map((key) => ({
  key,
  environment: "Production",
  updated: "7 Dec 2026, 5:15 pm",
  updatedBy: "Rowan Vale",
}));

export default function TriggerdevEnvVarsTableDemo() {
  return (
    <div className="fixed inset-0 bg-[#15171a] pt-20 max-md:pl-[199px] in-data-kesai-embed:max-md:pt-0 in-data-kesai-embed:max-md:pl-0">
      <div className="mx-auto md:mx-0 md:ml-[224px] w-full max-w-[1213px]">
        <EnvVarsTable variables={VARIABLES} />
      </div>
    </div>
  );
}
