import { cookies } from "next/headers";
import { parseTimeZone, TIME_ZONE_COOKIE } from "@/lib/periods";

/** The visitor's time zone, as reported by TimeZoneSync. UTC until the first report. */
export async function getTimeZone(): Promise<string> {
  return parseTimeZone((await cookies()).get(TIME_ZONE_COOKIE)?.value);
}
