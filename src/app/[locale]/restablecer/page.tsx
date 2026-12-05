import { setRequestLocale } from "next-intl/server";
import { AreaIntlProvider } from "@/i18n/area-messages";
import { ResetPasswordForm } from "@/widgets/password-recovery";
import { pageMetadata } from "@/shared/config/page-metadata";

type RestablecerPageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export const generateMetadata = pageMetadata("resetPassword");

export default async function RestablecerPage({
  params,
}: RestablecerPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="public">
      <ResetPasswordForm />
    </AreaIntlProvider>
  );
}
