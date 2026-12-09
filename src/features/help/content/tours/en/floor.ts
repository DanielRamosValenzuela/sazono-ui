import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "floor",
  audience: "waiter",
  route: "/staff",
  steps: [
    {
      target: "floor-table",
      title: "Your tables",
      description:
        "Each card is a table. Tap it: if it is free, open it with Open table; if it is occupied, you add orders there, deliver what is ready and see the bill.",
    },
    {
      target: "floor-filters",
      title: "Filters and legend",
      description:
        "Filter the tables by status: Free, Occupied or Open +30 min. The Legend above explains the colors.",
    },
    {
      target: "floor-ready",
      title: "Ready to serve",
      description:
        "When the kitchen leaves an order ready, your table shows up here with the number of ready orders. Tap it and use Mark delivered when you bring it out.",
    },
    {
      target: "floor-service-view",
      title: "Virtual table",
      description:
        "Switch to Virtual table to serve walk-up guests who don't sit at a table. Each one has their own bill.",
    },
  ],
};

export default tour;
