import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "menu-studio",
  audience: "admin",
  route: "/staff/menu",
  steps: [
    {
      target: "menu-versions",
      title: "Versiones de la carta",
      description:
        "Una carta publicada no se edita: duplícala como borrador, haz los cambios y publícala cuando esté lista.",
    },
    {
      target: "menu-category-form",
      title: "Categorías",
      description:
        "En un borrador, escribe el nombre en «Nueva categoría» y pulsa «Agregar categoría». Después puedes ordenarlas arrastrando su asa.",
    },
    {
      target: "menu-add-item",
      title: "Productos y extras",
      description:
        "Pulsa «Agregar producto» y completa nombre, precio y estación de preparación. Al guardar se abre el producto para sumar foto, alérgenos y «Extensiones y variantes».",
    },
    {
      target: "menu-availability",
      title: "Disponible o agotado",
      description:
        "En la carta publicada, el interruptor «Disponible» marca un producto como «Agotado» al instante, sin publicar de nuevo.",
    },
  ],
};

export default tour;
