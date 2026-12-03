import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { QrReceiptView } from "@/widgets/qr-receipt";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
  searchParams: Promise<{
    table?: string;
    bill?: string;
  }>;
};

export default async function LocaleQrReceiptPage({
  params,
  searchParams,
}: LocalePageProps) {
  const { locale } = await params;
  const { table, bill } = await searchParams;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="diner">
      <QrReceiptView qrToken={table} billId={bill} />
    </AreaIntlProvider>
  );
}
