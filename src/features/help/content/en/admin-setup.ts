import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "admin-setup.setup-checklist",
    audience: ["admin"],
    category: "getting-started",
    title: "How to use the “Get your restaurant ready to operate” checklist",
    summary:
      "Which steps the Overview checklist has, how to tell which ones are missing, and how to hide it.",
    body: [
      {
        type: "p",
        text: "On the Overview, the “Get your restaurant ready to operate” card shows how much is left before you take guests, for example “3 of 7 steps done”. Each row is a link to the screen where that step is solved.",
      },
      {
        type: "steps",
        items: [
          "Preparation stations: create at least one, for example kitchen or bar. They are created in “Menu”, with “Create station”. The row takes you to Printers, where you later set its code and printer.",
          "Published menu: build your menu and publish it with “Publish menu”.",
          "Tables: create at least one table in “Floor & tables”.",
          "Payment account: connect Mercado Pago or Transbank in “Payments”. Only the restaurant owner can do this.",
          "Printer: register at least one in “Printers”.",
          "Team: in “Team”, add at least one more person besides yourself.",
          "First cash session: open a session in “Cash register”.",
          "Electronic invoicing (optional): connect your provider in “Electronic invoicing” when you have one. It does not count toward progress.",
        ],
      },
      {
        type: "p",
        text: "A check mark means the step is done and an empty circle means it is missing. If you see a question mark and the text “We couldn't check this step. Review it by hand.”, the screen could not verify that step: open it and look yourself.",
      },
      {
        type: "tip",
        text: "The checklist only shows for branch admins. To hide it, tap the “X” in the corner (“Hide checklist”): it is hidden in that browser and for that branch. It disappears by itself once the 7 required steps are done.",
      },
    ],
    keywords: [
      "first steps",
      "getting started",
      "setup",
      "checklist",
      "to-do list",
      "configure restaurant",
      "what is missing",
      "initial steps",
      "hide checklist",
      "what do I do first",
      "new restaurant",
    ],
    related: [
      "admin-setup.first-branch",
      "admin-setup.create-tables",
      "admin-setup.add-staff",
    ],
    routes: ["/admin"],
    tour: "admin-overview",
  },
  {
    id: "admin-setup.first-branch",
    audience: ["admin"],
    category: "getting-started",
    title: "How to create your first branch",
    summary:
      "What to do when you sign in for the first time and see the welcome message.",
    body: [
      {
        type: "p",
        text: "If you see “Welcome to Sazono!” when you sign in, your account does not have any branch yet. Creating it is the first step: after that you can add tables, build your menu and invite your team.",
      },
      {
        type: "steps",
        items: [
          "Type the “Branch name”. It is required.",
          "If you want, type the “Address”.",
          "Review the checkboxes “QR ordering enabled”, “Bill splitting enabled”, “Partial delivery enabled” and “Require an open cash session”. They come checked.",
          "Tap “Create first branch”.",
        ],
      },
      {
        type: "list",
        items: [
          "“QR ordering enabled”: your guests order by scanning the QR on their table and pay when they place the order.",
          "“Bill splitting enabled”: lets you split a bill among several people.",
          "“Partial delivery enabled”: lets you deliver what is already ready from one station, for example the bar, while another station is still preparing the rest of the order.",
          "“Require an open cash session”: requires an open cash session to take, move or refund cash. Waiters cannot open the register.",
        ],
      },
      {
        type: "p",
        text: "When you finish, your account becomes Admin of that branch and you can start adding your team.",
      },
      {
        type: "tip",
        text: "Everything you chose can be changed later in “Branches”, with the pencil “Edit branch”.",
      },
      {
        type: "warning",
        text: "If your restaurant already has branches and you still see this screen, you cannot create another one from here. Ask an admin to give you a role in a branch.",
      },
    ],
    keywords: [
      "welcome",
      "first branch",
      "create branch",
      "new venue",
      "register location",
      "I have no branch",
      "start",
      "what is partial delivery",
      "require open cash session",
    ],
    related: [
      "admin-setup.setup-checklist",
      "admin-setup.create-branch",
      "admin-setup.add-staff",
    ],
    routes: ["/admin"],
  },
  {
    id: "admin-setup.create-branch",
    audience: ["admin"],
    category: "getting-started",
    title: "How to create another branch",
    summary:
      "Add a new branch and understand who can do it and what the quota is.",
    body: [
      {
        type: "steps",
        items: [
          "Go to “Branches”.",
          "Scroll to “Add another branch”. Type the “Branch name” and, if you want, the “Address”.",
          "Review the same checkboxes as for the first branch: “QR ordering enabled”, “Bill splitting enabled”, “Partial delivery enabled” and “Require an open cash session”.",
          "Tap “Create branch”.",
        ],
      },
      {
        type: "p",
        text: "You become Admin of the new branch. Then assign people to it in “Team” and build its own menu. You can adjust everything else with the pencil “Edit branch”.",
      },
      {
        type: "warning",
        text: "Only the restaurant owner, meaning the admin of all active branches, sees this form. If you manage only some branches, you will see a notice: you can edit your branches but not create new ones.",
      },
      {
        type: "warning",
        text: "If you see “You reached your plan's branch quota.”, you have used all the branches your plan includes. The quota counts every branch, inactive ones too. Contact Sazono to increase it.",
      },
      {
        type: "link",
        href: "/admin/branches",
        label: "Go to Branches",
      },
    ],
    keywords: [
      "new branch",
      "add location",
      "second venue",
      "branch quota",
      "branch limit",
      "cannot create branch",
      "owner",
    ],
    related: [
      "admin-setup.first-branch",
      "admin-setup.deactivate-branch",
      "admin-setup.add-staff",
      "admin-setup.opening-hours",
    ],
    routes: ["/admin/branches"],
  },
  {
    id: "admin-setup.deactivate-branch",
    audience: ["admin"],
    category: "getting-started",
    title: "How to deactivate or reactivate a branch",
    summary:
      "Close a branch without deleting it and understand what changes while it is inactive.",
    body: [
      {
        type: "steps",
        items: [
          "Go to “Branches” and tap the pencil “Edit branch” of that branch.",
          "In “Branch status”, pick “Inactive”. To open it again, pick “Active”.",
          "Tap “Save changes” and confirm in “Confirm branch changes”.",
        ],
      },
      {
        type: "p",
        text: "While the branch is inactive, its staff cannot work in it and see a deactivated-branch notice. Guests cannot see the menu or order with the QR codes of its tables. Your other branches keep working as usual.",
      },
      {
        type: "p",
        text: "Nothing is deleted: the branch keeps its menu, its tables and its team. You can reactivate it whenever you want from the same place.",
      },
      {
        type: "warning",
        text: "An inactive branch still counts toward your plan's branch quota.",
      },
      {
        type: "tip",
        text: "If you deactivate your only branch, the operation screens stop working for you, but “Branches” stays open so you can reactivate it.",
      },
    ],
    keywords: [
      "deactivate branch",
      "close branch",
      "reactivate branch",
      "inactive branch",
      "deactivated branch",
      "I closed the venue",
      "shut down a location",
    ],
    related: [
      "admin-setup.create-branch",
      "admin-setup.opening-hours",
      "admin-setup.manage-staff-account",
    ],
    routes: ["/admin/branches"],
  },
  {
    id: "admin-setup.create-tables",
    audience: ["admin"],
    category: "orders-and-tables",
    title: "How to create and manage tables",
    summary:
      "Create a table with its QR code, edit it or take it out of service.",
    body: [
      {
        type: "p",
        text: "Tables are created in “Floor & tables”. Each table is born with its own QR code and is ready for guests.",
      },
      {
        type: "steps",
        items: [
          "In the “Create a new table” card, type the “Short code”, for example M01. It is required, allows up to 20 characters and cannot repeat in the branch.",
          "Type the “Visible name”. It is optional: if you leave it empty we use “Table” and the code.",
          "Set the “Capacity”, a number from 1 to 24.",
          "Tap “Create table”.",
        ],
      },
      {
        type: "p",
        text: "To change a table, tap “Manage tables”. “Edit” changes code, name and capacity. “Disable” takes it out of service and it stops receiving QR orders. “Enable” brings it back.",
      },
      {
        type: "warning",
        text: "To disable a table or change its code, first close its open bill. “Delete” only works for tables that never had bills: if it was already used, disable it.",
      },
      {
        type: "tip",
        text: "Admin and Supervisor create, edit and disable tables. “Delete” and “Renew QR” are Admin only.",
      },
    ],
    keywords: [
      "create table",
      "add tables",
      "new table",
      "table capacity",
      "table code",
      "change table code",
      "disable table",
      "delete table",
      "edit table",
      "floor plan",
    ],
    related: ["admin-setup.table-zones", "admin-setup.print-table-qr"],
    routes: ["/staff"],
  },
  {
    id: "admin-setup.table-zones",
    audience: ["admin"],
    category: "orders-and-tables",
    title: "How to group your tables into zones",
    summary:
      "Create zones like Terrace or Main room and assign tables and waiters.",
    body: [
      {
        type: "p",
        text: "A zone is a section of the dining room with any name you like. It filters the table map and, if you turn on table assignment, shows which waiters serve each zone. Admin and Supervisor can manage them.",
      },
      {
        type: "steps",
        items: [
          "In “Floor & tables”, tap “Manage zones”.",
          "Type the “New zone name” and tap “Create zone”. The name cannot repeat.",
          "Open the zone with the arrow “Show tables and staff of…”.",
          "In “Tables in this zone”, check the tables. They save as you check them and each table belongs to one zone only.",
          "In “Staff in this zone”, check the people and tap “Save zone team”.",
        ],
      },
      {
        type: "p",
        text: "When zones exist, the map shows the filters “All zones”, each zone and “No zone”. To rename a zone, use the pencil “Rename zone…”. To delete it, use the trash can “Delete zone…”: its tables are left without a zone and waiter assignments are removed.",
      },
      {
        type: "tip",
        text: "The “Formal table-to-waiter assignment” option is turned on in “Branches”, when you edit the branch. With it on, the table is assigned to whoever opens it. If someone opens a table outside their zone, they see a warning but are not stopped.",
      },
    ],
    keywords: [
      "zones",
      "terrace",
      "dining room sections",
      "assign tables",
      "assign waiters",
      "manage zones",
      "tables per waiter",
      "rename zone",
    ],
    related: ["admin-setup.create-tables"],
    routes: ["/staff"],
  },
  {
    id: "admin-setup.print-table-qr",
    audience: ["admin"],
    category: "orders-and-tables",
    title: "How to print the table QR codes",
    summary:
      "Print the cards for all tables, download one QR, and what happens if you renew it.",
    body: [
      {
        type: "steps",
        items: [
          "Go to “Floor & tables”.",
          "Tap “QR codes”. “QR codes to print” opens, with one card per table.",
          "If the notice “These codes point to…” appears, check that it is your app's public address. If it is not, do not print yet.",
          "Tap “Print” and use your browser's print dialog.",
        ],
      },
      {
        type: "p",
        text: "Each card shows the branch name, the table name and code, the QR and the phrase “Scan to order”. For a single table, tap the table and open “Table QR”: it has “Download PNG”, “Print” and “Copy link”. Admin and Supervisor see these options.",
      },
      {
        type: "warning",
        text: "“Renew QR” (in “Manage tables”, Admin only) stops the printed QR from working immediately. You will need to print the new one and replace it on the table. The same happens if you delete the table.",
      },
      {
        type: "tip",
        text: "The QR link does not depend on language: each guest sees the menu in their phone's language.",
      },
    ],
    keywords: [
      "print qr",
      "table qr code",
      "download qr",
      "qr cards",
      "stick qr on table",
      "renew qr",
      "qr not working",
      "table qr codes",
    ],
    related: ["admin-setup.create-tables", "admin-setup.languages"],
    routes: ["/staff"],
  },
  {
    id: "admin-setup.opening-hours",
    audience: ["admin"],
    category: "orders-and-tables",
    title: "How to set the opening hours for QR orders",
    summary: "Open and close QR ordering automatically by days and hours.",
    body: [
      {
        type: "steps",
        items: [
          "Go to “Branches”, find the branch and tap the pencil “Edit branch”.",
          "In “QR orders”, check “Open and close QR ordering automatically by schedule”. A Monday to Friday schedule, 08:00 to 20:00, appears.",
          "Adjust opening and closing for each day. “Add time range” adds another (up to 4 per day) and “Copy to all days” repeats that day's ranges across the week. A day with no ranges is “Closed”.",
          "Tap “Save changes” and confirm.",
        ],
      },
      {
        type: "p",
        text: "The closing time is the last time QR orders are accepted, including for tables with an open bill. Outside opening hours the guest sees the menu but cannot order. Staff can keep taking orders in the venue.",
      },
      {
        type: "p",
        text: "If closing is earlier than opening, for example 20:00 to 02:00, the range ends the next day. To close at midnight, type 00:00. Ranges on the same day cannot overlap, and opening cannot be the same as closing.",
      },
      {
        type: "warning",
        text: "The “QR ordering enabled” switch wins over the schedule: if it is off, QR ordering is always closed.",
      },
      {
        type: "tip",
        text: "The time zone is read-only. If it is wrong, ask Sazono to change it. Changes can take up to 90 seconds to show on the guest's phone. The server always rejects an order placed outside hours.",
      },
      {
        type: "tip",
        text: "This schedule is only for QR orders. To give a menu category a schedule, search the help for “How to show a category only at certain times”.",
      },
    ],
    keywords: [
      "opening hours",
      "schedule",
      "open and close orders",
      "closing time",
      "time ranges",
      "outside hours",
      "qr ordering closed",
      "ordering hours",
    ],
    related: ["admin-setup.create-branch", "admin-setup.deactivate-branch"],
    routes: ["/admin/branches"],
  },
  {
    id: "admin-setup.add-staff",
    audience: ["admin"],
    category: "team",
    title: "How to add a person to your team",
    summary:
      "Create the account of a waiter, cashier or kitchen cook and share access with them.",
    body: [
      {
        type: "steps",
        items: [
          "Go to “Team”.",
          "In “Add to your team”, type the “Email”, “First name” and “Last name”.",
          "Type a “Temporary password” of at least 8 characters.",
          "Pick the “Branch” and the “Role”. Below it you see what that role does.",
          "Tap “Add to the team”.",
          "In “Your team's sign-in link”, use “Copy link” or “Share via WhatsApp”, and give the person the temporary password.",
        ],
      },
      {
        type: "p",
        text: "The person signs in from the sign-in link with their email and that password. Ask them to change it after signing in. The WhatsApp message carries only the link, not the password: give them the password by another private channel. If the email already has a Sazono account, the password you typed is ignored: they keep their own.",
      },
      {
        type: "tip",
        text: "You can only assign roles in the active branches where you are Admin. If the same person needs more roles, add them later with “Edit”.",
      },
      {
        type: "warning",
        text: "The same email cannot be added twice to the same restaurant. If the person is already in the list, edit them.",
      },
      {
        type: "link",
        href: "/admin/team",
        label: "Go to Team",
      },
    ],
    keywords: [
      "add waiter",
      "add cashier",
      "create user",
      "create account",
      "invite to team",
      "new employee",
      "sign-in link",
      "temporary password",
      "whatsapp",
      "add staff",
    ],
    related: [
      "admin-setup.staff-roles",
      "admin-setup.manage-staff-account",
      "admin-setup.reset-staff-access",
    ],
    routes: ["/admin/team"],
    tour: "admin-team",
  },
  {
    id: "admin-setup.staff-roles",
    audience: ["admin"],
    category: "team",
    title: "What each role can do",
    summary:
      "Admin, Supervisor, Cashier, Waiter, Kitchen and Bar: what each one sees.",
    body: [
      {
        type: "list",
        items: [
          "Admin: manages the restaurant, menu, team and payments. Sees every Administration section and the Menu.",
          "Supervisor: oversees the venue and sees reports. Sees Overview, Floor & tables, Kitchen, Cash register and Reports. Does not see Team, Branches or Payments.",
          "Cashier: takes payments, runs the cash register and issues refunds. Sees Floor & tables, Cash register and My sales.",
          "Waiter: takes orders and serves tables. Sees Floor & tables.",
          "Kitchen: sees and prepares kitchen tickets. Sees Kitchen.",
          "Bar: sees and prepares bar tickets. Sees Kitchen.",
        ],
      },
      {
        type: "p",
        text: "Roles are assigned per branch: the same person can be Waiter in one branch and Admin in another.",
      },
      {
        type: "p",
        text: "The owner is not a separate role: it is whoever is Admin of all active branches. Only the owner creates branches and connects the payment accounts.",
      },
      {
        type: "tip",
        text: "The Supervisor does not issue refunds: Cashier and Admin do. If someone cannot see a screen they need, check their role in “Team”.",
      },
    ],
    keywords: [
      "roles",
      "permissions",
      "what can a waiter do",
      "what does the cashier see",
      "admin",
      "supervisor",
      "kitchen",
      "bar",
      "I cannot see a section",
      "who is the owner",
    ],
    related: ["admin-setup.add-staff", "admin-setup.manage-staff-account"],
    routes: ["/admin/team"],
  },
  {
    id: "admin-setup.manage-staff-account",
    audience: ["admin"],
    category: "team",
    title: "How to change a person's role or deactivate their account",
    summary: "Edit roles by branch, deactivate an account and turn it back on.",
    body: [
      {
        type: "steps",
        items: [
          "In “Team”, find the person under “Your team” and tap the pencil “Edit”.",
          "To change roles, use “Roles by branch”: remove one with “Remove this role”, or pick a branch and role and tap “Add”.",
          "To deactivate the account, in “Account status” pick “Disabled”.",
          "Tap “Save changes”. If you deactivate the account or give the Admin role, you are asked to confirm.",
        ],
      },
      {
        type: "p",
        text: "“Add” and “Remove this role” only prepare the change: nothing is saved until you tap “Save changes”. There you can also fix the “First name” and “Last name”.",
      },
      {
        type: "p",
        text: "A deactivated person cannot sign in. Their account is not deleted: to reactivate it, pick “Active” and save.",
      },
      {
        type: "warning",
        text: "You cannot deactivate your own account or remove your last Admin role. The restaurant must always keep at least one active Admin.",
      },
      {
        type: "tip",
        text: "You only change roles in the branches you manage. To deactivate or reactivate someone, all their roles must be in branches you manage. If they are Admin in another branch, you cannot modify that person.",
      },
    ],
    keywords: [
      "change role",
      "remove role",
      "deactivate user",
      "disable employee",
      "reactivate account",
      "no longer works here",
      "give admin permissions",
    ],
    related: ["admin-setup.staff-roles", "admin-setup.reset-staff-access"],
    routes: ["/admin/team"],
  },
  {
    id: "admin-setup.reset-staff-access",
    audience: ["admin"],
    category: "team",
    title: "What to do if someone forgot their password or PIN",
    summary: "Reset a team member's password or PIN from Team.",
    body: [
      {
        type: "steps",
        items: [
          "Go to “Team” and tap “Edit” on the person.",
          "In “This person's access”, pick “Reset password” or “Reset PIN” and confirm.",
          "If you reset the password, copy the “Temporary password” with “Copy password” and give it to them. You will see it only once.",
          "Ask them to sign in with it and change it in “Change password”.",
        ],
      },
      {
        type: "p",
        text: "Resetting the password stops the old one from working, closes the person's open sessions and clears any lockout from failed attempts. Resetting the PIN also clears its lockouts from failed attempts, and the person creates a new PIN the next time they sign in with their password.",
      },
      {
        type: "p",
        text: "The person can also ask for a link with “Forgot your password?” on the sign-in screen. The link expires in 30 minutes. If it says email recovery is not available, reset it yourself.",
      },
      {
        type: "warning",
        text: "You cannot reset the access of someone who has roles in branches you do not manage, or of someone with no role at all. You also cannot reset the password if their account is also in another restaurant: that person must change it from their own profile. For your own account use “Change password” and “Change PIN”.",
      },
    ],
    keywords: [
      "forgot my password",
      "forgot password",
      "reset password",
      "reset pin",
      "locked pin",
      "cannot sign in",
      "temporary password",
      "recover access",
    ],
    related: [
      "admin-setup.change-own-password-pin",
      "admin-setup.manage-staff-account",
    ],
    routes: ["/admin/team"],
  },
  {
    id: "admin-setup.change-own-password-pin",
    audience: ["admin"],
    category: "account",
    title: "How to change your password or your PIN",
    summary:
      "Change your password and your PIN, and what to do if you lose a device.",
    body: [
      {
        type: "p",
        text: "On large screens, both options are icon buttons next to your name at the bottom of the side menu: the key is “Change password” and the # symbol is “Change PIN”. On small screens, open “Open menu”: there the buttons show their names.",
      },
      {
        type: "list",
        items: [
          "Password: tap “Change password”, type your current password and the new one (at least 8 characters), repeat it and tap “Save password”.",
          "PIN: tap “Change PIN”, type your current password and a new 4-digit PIN, repeat it and tap “Save PIN”.",
        ],
      },
      {
        type: "p",
        text: "The PIN lets you sign in quickly in the Sazono app on a phone or tablet. In the browser you always sign in with email and password. PINs with repeated or sequential digits, like 1111 or 1234, are not accepted.",
      },
      {
        type: "tip",
        text: "If you are Admin, your PIN also approves whatever goes over the branch limits: discounts, a cashier's refunds (all of them if the branch has no daily limit; if it has one, those above it) and doubtful card-terminal charges. Without a PIN you do not appear among the approvers.",
      },
      {
        type: "warning",
        text: "When signing in with the PIN, 5 wrong attempts in a row lock it for 15 minutes. Meanwhile, sign in with your password. If you lost a phone, when you sign out check “Also sign out of my other devices”.",
      },
    ],
    keywords: [
      "change password",
      "change pin",
      "create pin",
      "my password",
      "approval pin",
      "I lost my phone",
      "sign out of other devices",
    ],
    related: ["admin-setup.reset-staff-access"],
  },
  {
    id: "admin-setup.languages",
    audience: ["admin"],
    category: "account",
    title: "How to change the screen language and the menu language",
    summary:
      "Switch Sazono between Spanish and English and add translations to your menu.",
    body: [
      {
        type: "list",
        items: [
          "Screen: use the language buttons in the header, “Spanish” or “English”. On small screens they are inside “Open menu”. It is remembered in that browser.",
          "Menu: when you edit a category or a product, the “Translation (en)” section lets you type the “Translated name” (and the “Translated description”, for products). If your menu is in English, it reads “Translation (es)”. It is optional.",
          "QR codes: the link does not depend on language. Each guest sees the menu in their phone's language.",
        ],
      },
      {
        type: "p",
        text: "If a text has no translation, the guest sees the original. Translations can only be edited on a draft menu, and only by an Admin. Publish the menu so your guests see them.",
      },
      {
        type: "tip",
        text: "Changing the screen language does not change your menu's language or what your guests see.",
      },
    ],
    keywords: [
      "language",
      "english",
      "spanish",
      "translate menu",
      "menu in english",
      "change language",
      "tourists",
      "translation",
    ],
    related: ["admin-setup.print-table-qr"],
  },
];

export default articles;
