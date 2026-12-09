import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "kitchen",
  audience: "kitchen",
  route: "/staff/kitchen",
  steps: [
    {
      target: "kitchen-board",
      title: "The columns",
      description:
        "Each ticket moves through Pending, Being prepared and Ready. Tap Start when you take it and Mark ready when it goes out. The board refreshes on its own.",
    },
    {
      target: "kitchen-hints",
      title: "Colors and labels",
      description:
        "Tap the “i” to see what the time colors mean (amber from 10 min, red from 20), the QR and Waiter labels and the printer icon.",
    },
    {
      target: "kitchen-station",
      title: "Your station",
      description:
        "Pick your station to see only its tickets. With All stations you see everything again.",
    },
    {
      target: "kitchen-sold-out",
      title: "Sold out",
      description:
        "When a product runs out, mark it here so it can't be ordered. To bring it back, find it in the same list.",
    },
  ],
};

export default tour;
