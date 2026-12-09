import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "floor",
  audience: "waiter",
  route: "/staff",
  steps: [
    {
      target: "floor-table",
      title: "Tus mesas",
      description:
        "Cada tarjeta es una mesa. Tócala: si está libre, la abres con Abrir mesa; si está ocupada, ahí agregas pedidos, entregas lo que está listo y ves la cuenta.",
    },
    {
      target: "floor-filters",
      title: "Filtros y leyenda",
      description:
        "Filtra las mesas por estado: Libres, Ocupadas o Abiertas +30 min. La Leyenda de arriba explica los colores.",
    },
    {
      target: "floor-ready",
      title: "Pendientes de entregar",
      description:
        "Cuando cocina deja un pedido listo, tu mesa aparece aquí con el número de pedidos listos. Tócala y usa Marcar entregado al llevarlo.",
    },
    {
      target: "floor-service-view",
      title: "Mesa virtual",
      description:
        "Cambia a Mesa virtual para atender a clientes de paso que no se sientan en una mesa. Cada uno tiene su propia cuenta.",
    },
  ],
};

export default tour;
