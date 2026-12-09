import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "kitchen",
  audience: "kitchen",
  route: "/staff/kitchen",
  steps: [
    {
      target: "kitchen-board",
      title: "Las columnas",
      description:
        "Cada ticket avanza por Pendiente, En preparación y Listo. Toca Empezar cuando lo tomes y Marcar listo cuando salga. El tablero se actualiza solo.",
    },
    {
      target: "kitchen-hints",
      title: "Colores y etiquetas",
      description:
        "Toca la «i» para ver qué significan los colores del tiempo (ámbar desde 10 min, rojo desde 20), las etiquetas QR y Mesero y el ícono de impresora.",
    },
    {
      target: "kitchen-station",
      title: "Tu estación",
      description:
        "Elige tu estación para ver solo sus tickets. Con Todas las estaciones vuelves a verlo todo.",
    },
    {
      target: "kitchen-sold-out",
      title: "Agotados",
      description:
        "Cuando se acaba un producto, márcalo aquí para que no se pueda pedir. Para reactivarlo, búscalo en la misma lista.",
    },
  ],
};

export default tour;
