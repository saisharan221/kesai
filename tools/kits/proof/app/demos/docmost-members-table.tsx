// Demo for the Docmost members table kit: the table alone on the page background.
import { MembersTable } from "@/components/docmost-members-table";

export default function DocmostMembersTableDemo() {
  return (
    <div
      className="fixed inset-0 overflow-auto bg-[#fff] dark:bg-[#242424]"
      style={{ WebkitFontSmoothing: "antialiased" }}
    >
      <div className="py-4 pl-8 md:w-[900px] md:pr-4 md:pl-4">
        <MembersTable />
      </div>
    </div>
  );
}
