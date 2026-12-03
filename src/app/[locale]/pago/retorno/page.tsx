import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import PaymentReturnPage from "@/views/payment-return";
import { pageMetadata } from "@/shared/config/page-metadata";

type LocalePageProps = {
  params: Promise<{
    locale: string;
  }>;
  searchParams: Promise<{
    token_ws?: string;
    TBK_TOKEN?: string;
    TBK_ORDEN_COMPRA?: string;
    TBK_ID_SESION?: string;
  }>;
};

export const generateMetadata = pageMetadata("paymentReturn");

export default async function LocalePaymentReturnPage({
  params,
  searchParams,
}: LocalePageProps) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="diner">
      <PaymentReturnPage
        tokenWs={query.token_ws}
        tbkToken={query.TBK_TOKEN}
        tbkOrdenCompra={query.TBK_ORDEN_COMPRA}
        tbkIdSesion={query.TBK_ID_SESION}
      />
    </AreaIntlProvider>
  );
}
