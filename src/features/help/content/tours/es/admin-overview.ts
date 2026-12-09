import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "admin-overview",
  audience: "admin",
  route: "/admin",
  steps: [
    {
      target: "overview-filters",
      title: "Sucursal y período",
      description:
        "Elige la sucursal y el período que quieres revisar: el gráfico de ventas por día y lo más vendido usan esa selección. Con varias sucursales, «Ver todas las sucursales» las junta.",
    },
    {
      target: "overview-attention",
      title: "Requiere atención",
      description:
        "Aquí aparecen las alertas de la sucursal, como una impresora sin conexión o un producto agotado. Si hay alguna, pulsa la barra: cada línea te lleva a la pantalla donde se resuelve.",
    },
    {
      target: "overview-links",
      title: "Accesos rápidos",
      description:
        "Salta directo a «Sala y mesas», «Tu carta» y «Tu equipo». El resto de las secciones están en el menú lateral.",
    },
    {
      target: "overview-checklist",
      title: "Deja tu restaurante listo",
      description:
        "Te muestra qué falta antes de recibir clientes. Cada fila abre la pantalla donde se completa el paso, y la lista desaparece sola al terminar los obligatorios.",
    },
  ],
};

export default tour;
