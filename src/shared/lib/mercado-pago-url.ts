const MERCADO_PAGO_DOMAINS = [
  "mercadopago.com",
  "mercadopago.cl",
  "mercadolibre.com",
  "mercadolibre.cl",
];

export function safeMercadoPagoUrl(value: string | null | undefined) {
  let url: URL;

  try {
    url = new URL(value ?? "");
  } catch {
    return null;
  }

  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    return null;
  }

  const host = url.hostname.toLowerCase();
  const allowed = MERCADO_PAGO_DOMAINS.some(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  );

  return allowed ? url.href : null;
}
