import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "platform-settings",
  audience: "platform",
  route: "/admin/settings",
  steps: [
    {
      target: "settings-intro",
      title: "Values without a restart",
      description:
        "Here you change values Sazono reads without restarting the server. Keys and passwords are not here: they stay in the server environment.",
    },
    {
      target: "settings-source",
      title: "Where the value comes from",
      description:
        "The label tells you whether the value is \"Set here\", comes \"From environment\" or is the \"Default\". The first one that exists wins, in that order.",
    },
    {
      target: "settings-edit",
      title: "Edit with a reason",
      description:
        "\"Edit\" opens the change. Sensitive settings ask for a reason of 10 to 500 characters, which is kept in the history.",
    },
    {
      target: "settings-history",
      title: "Check the history",
      description:
        "\"History\" shows the latest changes to the setting: the old and the new value, the reason and who made it.",
    },
  ],
};

export default tour;
