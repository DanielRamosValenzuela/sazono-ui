import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { ForgotPasswordForm } from "@/widgets/password-recovery";
import { pageMetadata } from "@/shared/config/page-metadata";

type RecuperarPageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("recoverPassword");

export default async function RecuperarPage({ params }: RecuperarPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="public">
      <ForgotPasswordForm />
    </AreaIntlProvider>
  );
}
