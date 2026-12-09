import type { HelpTour } from "../../../model/tour-types";

const tour: HelpTour = {
  id: "admin-team",
  audience: "admin",
  route: "/admin/team",
  steps: [
    {
      target: "team-add-form",
      title: "Add to your team",
      description:
        "Enter the email, the name and a temporary password, then pick the branch and the role. Under the role you will see what it can do.",
    },
    {
      target: "team-login-link",
      title: "Sign-in link",
      description:
        "Share this link so your team signs in with their email and password: copy it or send it by WhatsApp.",
    },
    {
      target: "team-list",
      title: "Your team",
      description:
        "Here you see the people with access. With the pencil you change their roles by branch, disable the account or reset their password and PIN.",
    },
  ],
};

export default tour;
