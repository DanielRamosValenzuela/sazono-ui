import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "platform-restaurants",
  audience: "platform",
  route: "/admin/restaurants",
  steps: [
    {
      target: "restaurants-filters",
      title: "Search and filter",
      description:
        "Search by name, tax ID, branch or slug, or type the full email of someone on the team. The \"All\", \"Active\" and \"Inactive\" tabs narrow the list by status.",
    },
    {
      target: "restaurants-list",
      title: "Open a restaurant",
      description:
        "Click a card to see its detail. That is where \"View as this restaurant\" is: a read-only view that lasts 30 minutes and is recorded with your reason.",
    },
    {
      target: "platform-stats",
      title: "Platform indicators",
      description:
        "Restaurants, branches, registered people and net sales processed across the whole platform.",
    },
    {
      target: "platform-leads",
      title: "New leads",
      description:
        "Counts the leads that came in from the landing page. \"View leads\" opens the leads list so you can review them and, if you are an owner, change their status.",
    },
  ],
};

export default tour;
