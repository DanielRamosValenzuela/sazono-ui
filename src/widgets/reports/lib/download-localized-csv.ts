import { ApiError } from "@/shared/api/http-client";

type CsvExtra = Record<string, string | undefined>;

function isLocaleRejection(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 400 &&
    `${error.message} ${JSON.stringify(error.details ?? "")}`.includes("locale")
  );
}

export async function downloadLocalizedCsv(
  download: (extra: CsvExtra) => Promise<Blob>,
  locale: string,
  extra: CsvExtra = {}
): Promise<Blob> {
  try {
    return await download({ ...extra, locale });
  } catch (error) {
    if (!isLocaleRejection(error)) {
      throw error;
    }

    return download(extra);
  }
}
