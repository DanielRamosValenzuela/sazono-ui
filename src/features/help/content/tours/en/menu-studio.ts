import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "menu-studio",
  audience: "admin",
  route: "/staff/menu",
  steps: [
    {
      target: "menu-versions",
      title: "Menu versions",
      description:
        "A published menu can't be edited: duplicate it as a draft, make your changes and publish it when it is ready.",
    },
    {
      target: "menu-category-form",
      title: "Categories",
      description:
        "On a draft, type the name under “New category” and click “Add category”. You can then reorder them by dragging their handle.",
    },
    {
      target: "menu-add-item",
      title: "Products and extras",
      description:
        "Click “Add product” and fill in the name, price and preparation station. When you save, the product opens so you can add a photo, allergens and “Extras and variants”.",
    },
    {
      target: "menu-availability",
      title: "Available or sold out",
      description:
        "On the published menu, the “Available” switch marks a product as “Sold out” instantly, with no need to publish again.",
    },
  ],
};

export default tour;
