import { notFound } from "next/navigation";

import { SharedCalendarView } from "@/components/shared-calendar-view";
import { getSharedCalendarData } from "@/lib/calendar-service";

type SharedPageProps = {
  params: Promise<{
    token: string;
  }>;
};

export default async function SharedPage({ params }: SharedPageProps) {
  const { token } = await params;
  const data = await getSharedCalendarData(token);

  if (!data) {
    notFound();
  }

  return <SharedCalendarView data={data} />;
}
