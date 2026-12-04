import { useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import { APP_TIME_ZONE } from "@/shared/lib/format";
import { describeWhen } from "@/shared/lib/schedule-when";

export function useScheduleWhenLabel(timeZone: string | undefined) {
  const t = useTranslations("QrPage");
  const locale = useLocale();

  return useCallback(
    (iso: string) => {
      const date = new Date(iso);

      if (Number.isNaN(date.getTime())) {
        return "";
      }

      const when = describeWhen(
        date,
        timeZone ?? APP_TIME_ZONE,
        new Date(),
        locale,
      );

      if (when.kind === "today") {
        return t("when_today", { time: when.time });
      }

      if (when.kind === "tomorrow") {
        return t("when_tomorrow", { time: when.time });
      }

      return t("when_weekday", { weekday: when.weekday, time: when.time });
    },
    [t, locale, timeZone],
  );
}
