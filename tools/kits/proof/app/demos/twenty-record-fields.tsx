// Demo for the Twenty record-fields kit, written by the clean-room builder (no Twenty code): a
// plain company page around the list, so it lands where the capture measured it (347×408 at
// x 221, y 88 on 1440×900; full width from y 95 on a phone). A 48px top bar reads "Lumen Harbor
// Bank"; the left panel at x 221 has the panel background and a right border. Commits stay in
// local state. ?bare renders <RecordFields /> with no props; ?host uses theme="host".
import { IconBuildingSkyscraper } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { RecordFields } from "@/components/twenty-record-fields";

function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia("(max-width: 767.98px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767.98px)");
    const update = () => setPhone(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return phone;
}

export default function TwentyRecordFieldsDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "twenty";
  const phone = usePhone();
  const [last, setLast] = useState<string | null>(null);
  const fields = params.has("bare") ? (
    <RecordFields theme={theme} />
  ) : (
    <RecordFields
      theme={theme}
      label="Lumen Harbor Bank fields"
      onChange={(field, value) =>
        setLast(`${field.label}: ${typeof value === "string" ? value : JSON.stringify(value)}`)
      }
    />
  );
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#f1f1f1] text-[13px] text-[#333] dark:bg-[#1d1d1d] dark:text-[#ebebeb]">
      {phone ? (
        <div className="absolute inset-0 bg-white dark:bg-[#171717]">
          <header className="flex h-12 items-center gap-2 px-4 font-medium">
            <IconBuildingSkyscraper
              size={16}
              stroke={1.6}
              className="text-[#3358d4]"
              aria-hidden="true"
            />
            Lumen Harbor Bank
          </header>
          <div className="relative mt-[46px] h-px bg-[#ebebeb] dark:bg-[#222]">
            <span className="absolute -top-px left-[9px] h-0.5 w-[78px] bg-[#333] dark:bg-[#ebebeb]" />
          </div>
          <div className="absolute top-[95px] left-0 w-full border-b border-[#ebebeb] dark:border-[#222]">
            {fields}
          </div>
        </div>
      ) : (
        <>
          <header className="absolute top-0 right-0 left-[220px] flex h-12 items-center gap-2 px-4 font-medium">
            <IconBuildingSkyscraper
              size={16}
              stroke={1.6}
              className="text-[#3358d4]"
              aria-hidden="true"
            />
            Lumen Harbor Bank
            {last && (
              <span className="in-data-kesai-embed:hidden ml-4 font-normal text-[#6e6e6e] dark:text-[#8f8f8f]">
                Saved: {last}
              </span>
            )}
          </header>
          <div className="absolute top-12 bottom-0 left-[220px] w-[349px] border-x border-[#f0f0f0] bg-[#fcfcfc] dark:border-transparent dark:border-r-[#1d1d1d] dark:bg-[#1b1b1b]">
            <div className="mt-[39px] h-px bg-[#f3f3f3] dark:bg-transparent" />
            <div className="w-[347px] border-b border-[#f1f1f1] dark:border-transparent">
              {fields}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
