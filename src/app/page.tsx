import { CalendarWorkspace } from "@/components/calendar-workspace";
import { getDashboardData } from "@/lib/calendar-service";

export const dynamic = "force-dynamic";

export default async function Home() {
  const data = await getDashboardData();

  return <CalendarWorkspace data={data} />;
}
