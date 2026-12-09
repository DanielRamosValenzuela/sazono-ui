import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "admin-overview",
  audience: "admin",
  route: "/admin",
  steps: [
    {
      target: "overview-filters",
      title: "Branch and period",
      description:
        "Pick the branch and the period you want to review: the sales-by-day chart and the best sellers use that selection. With several branches, “View all branches” puts them together.",
    },
    {
      target: "overview-attention",
      title: "Needs attention",
      description:
        "The branch alerts show up here, like a printer that is offline or a sold-out product. If there are any, click the bar: each line takes you to the screen where it is fixed.",
    },
    {
      target: "overview-links",
      title: "Quick links",
      description:
        "Jump straight to “Floor & tables”, “Your menu” and “Your team”. The rest of the sections are in the side menu.",
    },
    {
      target: "overview-checklist",
      title: "Get your restaurant ready",
      description:
        "It shows what is left before you take guests. Each row opens the screen where that step is done, and the list disappears by itself once the required steps are finished.",
    },
  ],
};

export default tour;
