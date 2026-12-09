import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "platform-settings",
  audience: "platform",
  route: "/admin/settings",
  steps: [
    {
      target: "settings-intro",
      title: "Valores sin reiniciar",
      description:
        "Aquí cambias valores que Sazono lee sin reiniciar el servidor. Las claves y contraseñas no están aquí: siguen en el entorno del servidor.",
    },
    {
      target: "settings-source",
      title: "De dónde sale el valor",
      description:
        "La etiqueta dice si el valor está «Configurado aquí», viene «Desde el entorno» o es el «Valor por defecto». Manda el primero que exista, en ese orden.",
    },
    {
      target: "settings-edit",
      title: "Edita con un motivo",
      description:
        "«Editar» abre el cambio. Los ajustes sensibles piden un motivo de 10 a 500 caracteres, que queda en el historial.",
    },
    {
      target: "settings-history",
      title: "Revisa el historial",
      description:
        "«Historial» muestra los últimos cambios del ajuste: el valor anterior y el nuevo, el motivo y quién lo hizo.",
    },
  ],
};

export default tour;
