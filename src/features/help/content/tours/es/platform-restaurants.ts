import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "platform-restaurants",
  audience: "platform",
  route: "/admin/restaurants",
  steps: [
    {
      target: "restaurants-filters",
      title: "Busca y filtra",
      description:
        "Busca por nombre, RUT, sucursal o slug, o escribe el correo completo de alguien del equipo. Las pestañas «Todos», «Activo» e «Inactivo» acotan la lista por estado.",
    },
    {
      target: "restaurants-list",
      title: "Abre un restaurante",
      description:
        "Pulsa una tarjeta para ver su detalle. Ahí está «Ver como este restaurante», una vista de solo lectura de 30 minutos que queda registrada con tu motivo.",
    },
    {
      target: "platform-stats",
      title: "Indicadores de la plataforma",
      description:
        "Restaurantes, sucursales, personas registradas y ventas netas procesadas en toda la plataforma.",
    },
    {
      target: "platform-leads",
      title: "Contactos nuevos",
      description:
        "Cuenta los contactos que llegaron desde la landing. «Ver contactos» abre la lista de leads para revisarlos y, si eres propietario, cambiar su estado.",
    },
  ],
};

export default tour;
