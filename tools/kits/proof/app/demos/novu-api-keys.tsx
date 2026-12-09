// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Novu API keys kit, on made-up data.
import { ApiKeys } from "@/components/novu-api-keys";

export default function Demo() {
  return (
    <div className="novu-ui fixed inset-0 overflow-auto bg-white">
      <div className="pt-14 max-md:px-2 md:pl-[457px]">
        <div className="md:w-[800px]">
          <ApiKeys
            applicationIdentifier="xqUnTJCa58Yu"
            secretKey="nv_demo_fake_secret_0000d77c"
            apiHostname="http://localhost:13170"
            websocketHostname="http://localhost:13172"
          />
        </div>
      </div>
    </div>
  );
}
