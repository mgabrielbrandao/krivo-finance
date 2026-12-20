import type { Metadata } from "next";
import { KrivoPlanner } from "@/components/krivo-finance/planner";

export const metadata: Metadata = { title: "Planejamento | Krivo Finance" };

export default function KrivoFinancePage() {
  return <KrivoPlanner />;
}
