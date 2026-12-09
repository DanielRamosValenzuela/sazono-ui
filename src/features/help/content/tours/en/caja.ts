import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "caja",
  audience: "cashier",
  route: "/staff/caja",
  steps: [
    {
      target: "caja-session",
      title: "Your register",
      description:
        "Your register is your cash shift. While it is open, the cash you take from Floor & tables is added to Expected cash on its own.",
    },
    {
      target: "caja-open",
      title: "Open register",
      description:
        "Count the cash your shift starts with, enter it as the Opening float and tap Open register.",
    },
    {
      target: "caja-movement",
      title: "Cash in / out",
      description:
        "Record cash that comes in or goes out without being a sale, for example when paying a supplier. The reason is required.",
    },
    {
      target: "caja-close",
      title: "Close register",
      description:
        "At the end of your shift, count the cash and tap Close register. It is compared with what was expected and, if there is a difference, you must leave a note.",
    },
  ],
};

export default tour;
