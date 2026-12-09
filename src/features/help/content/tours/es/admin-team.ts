import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "admin-team",
  audience: "admin",
  route: "/admin/team",
  steps: [
    {
      target: "team-add-form",
      title: "Agregar a tu equipo",
      description:
        "Escribe el correo, el nombre y una contraseña temporal, y elige la sucursal y el rol. Debajo del rol verás qué puede hacer.",
    },
    {
      target: "team-login-link",
      title: "Enlace de acceso",
      description:
        "Comparte este enlace para que tu equipo entre con su correo y contraseña: cópialo o envíalo por WhatsApp.",
    },
    {
      target: "team-list",
      title: "Tu equipo",
      description:
        "Aquí ves a las personas con acceso. Con el lápiz cambias sus roles por sucursal, desactivas la cuenta o restableces su contraseña y su PIN.",
    },
  ],
};

export default tour;
