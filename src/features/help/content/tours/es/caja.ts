import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "caja",
  audience: "cashier",
  route: "/staff/caja",
  steps: [
    {
      target: "caja-session",
      title: "Tu caja",
      description:
        "Tu caja es tu turno de efectivo. Mientras esté abierta, lo que cobres en efectivo desde Sala y mesas se suma solo al Efectivo esperado.",
    },
    {
      target: "caja-open",
      title: "Abrir caja",
      description:
        "Cuenta el efectivo con el que parte tu turno, escríbelo en Fondo inicial y toca Abrir caja.",
    },
    {
      target: "caja-movement",
      title: "Ingreso / egreso",
      description:
        "Registra el efectivo que entra o sale sin ser una venta, por ejemplo al pagar a un proveedor. El motivo es obligatorio.",
    },
    {
      target: "caja-close",
      title: "Cerrar caja",
      description:
        "Al terminar el turno, cuenta el efectivo y toca Cerrar caja. Se compara con lo esperado y, si hay diferencia, debes dejar una nota.",
    },
  ],
};

export default tour;
