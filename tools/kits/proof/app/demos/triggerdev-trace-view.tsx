// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Trigger.dev trace-view kit, with made-up data.
import { type Span, TraceView } from "@/components/triggerdev-trace-view";

const SPANS: Span[] = [
  { id: "s0", name: "fulfil-order", depth: 0, kind: "task", start: 0, duration: 8420, root: true },
  { id: "s1", name: "Attempt 1", depth: 1, kind: "attempt", start: 40, duration: 8360, cold: true },
  { id: "s2", name: "Fulfilling order ord_7m2kq9", depth: 2, kind: "log", start: 80 },
  {
    id: "s3",
    name: "reserve-stock.triggerAndWait()",
    depth: 2,
    kind: "trigger",
    start: 200,
    duration: 1040,
  },
  { id: "s4", name: "reserve-stock", depth: 3, kind: "task", start: 320, duration: 920 },
  { id: "s5", name: "Attempt 1", depth: 4, kind: "attempt", start: 350, duration: 860 },
  {
    id: "s6",
    name: "charge-payment.triggerAndWait()",
    depth: 2,
    kind: "trigger",
    start: 1500,
    duration: 4060,
  },
  { id: "s7", name: "charge-payment", depth: 3, kind: "task", start: 1660, duration: 3900 },
  { id: "s8", name: "Attempt 1", depth: 4, kind: "attempt", start: 1690, duration: 3840 },
  {
    id: "s9",
    name: "POST payments.example/v1/charges",
    depth: 5,
    kind: "call",
    start: 1740,
    duration: 1400,
    level: "error",
  },
  {
    id: "s10",
    name: "Gateway timed out, retrying in 500ms",
    depth: 5,
    kind: "log",
    start: 3160,
    level: "warn",
  },
  {
    id: "s11",
    name: "POST payments.example/v1/charges",
    depth: 5,
    kind: "call",
    start: 3760,
    duration: 1650,
  },
  { id: "s12", name: "Payment captured", depth: 2, kind: "log", start: 5800 },
  {
    id: "s13",
    name: "send-receipt.triggerAndWait()",
    depth: 2,
    kind: "trigger",
    start: 6200,
    duration: 780,
  },
  { id: "s14", name: "send-receipt", depth: 3, kind: "task", start: 6340, duration: 640 },
  { id: "s15", name: "Attempt 1", depth: 4, kind: "attempt", start: 6370, duration: 580 },
  {
    id: "s16",
    name: "Receipt sent to shopper@tidepool.example",
    depth: 2,
    kind: "log",
    start: 7200,
  },
  { id: "s17", name: "wait.for()", depth: 2, kind: "wait", start: 7300, duration: 1000 },
  { id: "s18", name: "Order fulfilled", depth: 2, kind: "log", start: 8380 },
];

export default function TriggerdevTraceViewDemo() {
  return (
    <div className="fixed inset-0 bg-[#15171a] pt-20 max-md:pt-0 max-md:pl-[224px] in-data-kesai-embed:max-md:pt-0 in-data-kesai-embed:max-md:pl-0">
      <div className="mx-auto md:mx-0 md:ml-[224px] h-[820px] max-md:h-[844px] w-full max-w-[713px]">
        <TraceView spans={SPANS} />
      </div>
    </div>
  );
}
