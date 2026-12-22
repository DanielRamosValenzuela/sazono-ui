import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "admin-operations.menu-change-safely",
    audience: ["admin"],
    category: "menu",
    title: "How to change the menu without affecting your guests",
    summary:
      "A published menu can't be edited: duplicate it as a draft, make your changes and publish it.",
    body: [
      {
        type: "p",
        text: "A published menu can't be edited. Changes happen on a draft version, and your guests see them once you publish it. Only branch administrators can use “Menu”.",
      },
      {
        type: "steps",
        items: [
          "Open “Menu” in the Operations section of the side menu. If you manage several branches, pick the “Active branch”.",
          "Open the published menu (the one marked “Published” and “Active menu”) and click “Duplicate and edit”. The “Duplicate as draft” icon on its row under “Menu versions” also works. Check the name and click “Duplicate”.",
          "Make your changes in the draft: prices, products, categories and order.",
          "Click “Preview” to see how your guests will see it.",
          "Click “Publish menu” and confirm with “Yes, publish”.",
        ],
      },
      {
        type: "warning",
        text: "Publishing can't be undone: the current published menu is archived and your guests see the changes right away. On the QR menu it can take up to 90 seconds.",
      },
      {
        type: "tip",
        text: "If you make a mistake, duplicate the previous archived version (they are at the end of “Menu versions”), adjust it and publish it. A draft you no longer need can be removed with “Delete draft”.",
      },
      {
        type: "p",
        text: "On the published menu, marking a product as sold out and setting a schedule on a category don't need publishing: they apply right away.",
      },
      { type: "link", href: "/staff/menu", label: "Open the menu" },
    ],
    keywords: [
      "change price",
      "raise prices",
      "edit menu",
      "update menu",
      "modify menu",
      "draft",
      "version",
      "duplicate menu",
      "publish menu",
      "published menu can't be edited",
    ],
    related: [
      "admin-operations.menu-publish-blocked",
      "admin-operations.menu-add-category-product",
      "admin-operations.menu-sold-out",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-publish-blocked",
    audience: ["admin"],
    category: "menu",
    title: "What to do if you can't publish the menu",
    summary:
      "The “Publish menu” button is disabled or you see “Can't publish yet”: what to check.",
    body: [
      {
        type: "p",
        text: "When you click “Publish menu”, Sazono checks the draft. If something would stop your guests from ordering, you see “Can't publish yet” with the list of problems. The button stays disabled until there is at least one active category with products.",
      },
      { type: "p", text: "These problems block publishing:" },
      {
        type: "list",
        items: [
          "No product can be ordered: all of them are sold out, on an inactive station or in hidden or archived categories.",
          "A required option group asks for more options than it has.",
          "A product has a negative or fractional price.",
        ],
      },
      {
        type: "p",
        text: "These warnings don't block and appear in the confirmation window, but are worth reviewing:",
      },
      {
        type: "list",
        items: [
          "A product with a price of 0.",
          "A product on an inactive station: it can't be ordered. Reactivate the station with “Reactivate”, under “Kitchen, bar and more”. On small screens open it first with “Show stations”.",
          "An option group with no options.",
          "An option that can't be chosen because its required sub-choice has no available options.",
        ],
      },
      {
        type: "tip",
        text: "Fix the draft and click “Publish menu” again.",
      },
    ],
    keywords: [
      "can't publish",
      "won't let me publish",
      "publish blocked",
      "publish button disabled",
      "can't publish yet",
      "publish error",
      "menu won't publish",
    ],
    related: [
      "admin-operations.menu-change-safely",
      "admin-operations.menu-modifier-groups",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-add-category-product",
    audience: ["admin"],
    category: "menu",
    title: "How to add categories and products to the menu",
    summary:
      "Create categories, add products with their price and set up the photo, allergens and translation.",
    body: [
      {
        type: "steps",
        items: [
          "In “Menu”, open a draft version. If you don't have one, create it under “New draft version” with “Create version”.",
          "Under “New category” type the name and click “Add category”. With “Parent category” you can nest it, up to 3 levels.",
          "In the category click “Add product” and fill in Name, Price, Product type and Preparation station.",
          "Click “Save product”. The product opens so you can add a photo, allergens, translation and extras.",
        ],
      },
      { type: "p", text: "Good to know:" },
      {
        type: "list",
        items: [
          "All of this happens in a draft. The published menu can't be edited.",
          "The price is final, tax included, with no decimals.",
          "You need at least one active preparation station. If there is none, create it first under “Kitchen, bar and more” with “Create station”.",
          "The photo can be JPEG, PNG or WEBP, up to 4MB. It is resized automatically when you upload it.",
          "“Allergens and diet” is shown to your guests on the QR menu.",
          "“Translation” (for example “Translation (es)” if your menu is in English) is optional and is seen by people using the menu in that language.",
          "To reorder, drag the handle of the category or the product. To move a product to another category, open it and use “Move to”.",
        ],
      },
      {
        type: "tip",
        text: "Set allergens carefully: your guests' filters, such as “Gluten-free”, only hide the dishes you declared with that allergen.",
      },
    ],
    keywords: [
      "create category",
      "add product",
      "add dish",
      "new dish",
      "create product",
      "set price",
      "upload photo",
      "translate menu",
      "menu in spanish",
      "allergens",
      "reorder products",
      "move product",
    ],
    related: [
      "admin-operations.menu-modifier-groups",
      "admin-operations.menu-change-safely",
      "admin-operations.menu-category-schedule",
    ],
    routes: ["/staff/menu"],
    tour: "menu-studio",
  },
  {
    id: "admin-operations.menu-modifier-groups",
    audience: ["admin"],
    category: "menu",
    title: "How to create extras and variants for a product",
    summary:
      "Option groups let guests choose doneness, sides or sauces, with an extra cost when needed.",
    body: [
      {
        type: "steps",
        items: [
          "In a draft, click the pencil next to the product to edit it.",
          "Under “Extras and variants” click “Create group”.",
          "Type the name and pick the “Selection type”: “One option” or “Several options”. Turn on “Required” if the guest must choose. With “Several options” you can set “Minimum” and “Maximum”; an empty “Maximum” means no limit.",
          "Click “Create group” again to save it. The group is added to the product.",
          "Expand the group with the arrow on its right and click “Add option”. Type the name and the “Extra cost”; use a negative value for a discount. Click “Add”.",
          "To reuse a group that already exists, tick it in the product's list. It saves instantly.",
        ],
      },
      {
        type: "p",
        text: "A saved option can ask for another choice: click “Sub-choice”. Up to 3 levels are allowed.",
      },
      {
        type: "warning",
        text: "Groups belong to the branch and every one of its menus uses them. If you change a group or an option, the change also reaches the published menu, without publishing again.",
      },
      {
        type: "tip",
        text: "A group can't be deleted while the published menu uses it. Remove it from those products in a draft and publish that first.",
      },
    ],
    keywords: [
      "modifiers",
      "extras",
      "variants",
      "sides",
      "sauces",
      "doneness",
      "required options",
      "extra charge",
      "option group",
    ],
    related: [
      "admin-operations.menu-add-category-product",
      "admin-operations.menu-sold-out",
      "admin-operations.menu-publish-blocked",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-sold-out",
    audience: ["admin"],
    category: "menu",
    title: "How to mark a product or an option as sold out",
    summary:
      "Turn a product or option off on the published menu when it runs out and back on when it returns.",
    body: [
      {
        type: "steps",
        items: [
          "Open “Menu” and then the published menu (the one marked “Active menu”).",
          "On the product, use the switch that says “Available”. Turning it off changes it to “Sold out”.",
          "If only one option ran out, such as a sauce, click “Options” on the product and turn that option off. The button only appears if the product has extras.",
          "To sell it again, turn the switch back on. Right after turning it off, the notice that appears has an “Undo” button.",
        ],
      },
      {
        type: "p",
        text: "The change is immediate and you don't need to publish the menu. A sold-out product can no longer be ordered and staff see it as “Sold out”. Kitchen, bar, cash register and supervisors can also mark it from their own screens; waiters can't.",
      },
      {
        type: "warning",
        text: "Options are shared: marking an option sold out turns it off in every menu that uses it.",
      },
      {
        type: "tip",
        text: "Sold-out products appear among the alerts on the Overview, so you don't forget to turn them back on. Guests on the QR menu can take up to 90 seconds to see the change.",
      },
    ],
    keywords: [
      "sold out",
      "ran out",
      "out of stock",
      "disable product",
      "temporarily remove product",
      "availability",
      "reactivate product",
    ],
    related: [
      "admin-operations.menu-modifier-groups",
      "admin-operations.attention-panel",
      "admin-operations.staff-alerts",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-category-schedule",
    audience: ["admin"],
    category: "menu",
    title: "How to show a category only at certain times",
    summary:
      "Give a category days and hours, for example so the lunch menu can only be ordered at noon.",
    body: [
      {
        type: "p",
        text: "A category with a schedule is only shown and orderable within that schedule. With no schedule, it is always available.",
      },
      {
        type: "steps",
        items: [
          "In “Menu”, open a version (draft or published) and find the category.",
          "Click the clock icon next to the category name.",
          "Select the “Days”. If you select none, it applies every day.",
          "To set hours, untick “All day” and fill in “From” and “Until”.",
          "Click “Save schedule”. You must pick at least one day or a time range.",
        ],
      },
      {
        type: "p",
        text: "To remove it, click the clock again and choose “Remove schedule”. In the notice that appears you can click “Undo”.",
      },
      {
        type: "list",
        items: [
          "On the published menu it applies right away, with no need to publish. Guests on the QR menu can take up to 90 seconds to see it. On a draft it is saved and takes effect when you publish.",
          "The hours follow your restaurant's time zone.",
          "It also applies to staff: outside the schedule nobody can order that category.",
          "It is not the branch's “Opening hours”, which are set under “Branches”.",
        ],
      },
    ],
    keywords: [
      "category schedule",
      "lunch menu",
      "set menu",
      "breakfast",
      "available only at certain hours",
      "time window",
      "outside hours",
    ],
    related: [
      "admin-operations.menu-add-category-product",
      "admin-operations.menu-change-safely",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-import-export",
    audience: ["admin"],
    category: "menu",
    title: "How to export, import and copy the menu",
    summary:
      "Download the menu as JSON or CSV, edit it in a spreadsheet and upload it as a draft, or copy it to another branch.",
    body: [
      {
        type: "p",
        text: "In “Menu” click “Import and export”. Only administrators can do it. Whatever you import or copy becomes a new draft menu: the published menu is never changed.",
      },
      {
        type: "steps",
        items: [
          "“Export”: pick the “Menu to export” and click “Download full JSON” (with categories, products, modifiers and translations) or “Download products CSV” (products only, ideal for editing prices in Excel; save it as CSV UTF-8).",
          "“Import”: click “Choose file” (.json or .csv, up to 1 MB), then “Review file” and fix any errors shown. After that click “Import as draft”.",
          "“Copy”: pick the “Menu to copy” and the “Target branch”, click “Review copy” and then “Copy as draft”.",
        ],
      },
      {
        type: "list",
        items: [
          "To copy you need to be an administrator of another active branch.",
          "If stations are missing in the target, the review lets you create them or pick one for products without a station.",
          "A CSV can only use modifier groups that already exist in the branch.",
          "The Android app can't download files: export from a browser.",
        ],
      },
      {
        type: "tip",
        text: "Importing and copying are recorded in “Activity”. Exporting is not.",
      },
    ],
    keywords: [
      "export menu",
      "import menu",
      "copy menu to another branch",
      "change prices in excel",
      "csv",
      "json",
      "spreadsheet",
      "menu backup",
    ],
    related: [
      "admin-operations.menu-change-safely",
      "admin-operations.activity-log",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-delete-hide",
    audience: ["admin"],
    category: "menu",
    title: "How to hide or delete categories, products and menu versions",
    summary:
      "Deleting is only possible in a draft. To hide a category without deleting it, change its status.",
    body: [
      {
        type: "p",
        text: "The published menu has no delete buttons. Make the changes in a draft and then publish it.",
      },
      {
        type: "steps",
        items: [
          "In “Menu”, open the draft and click the product's pencil.",
          "At the bottom left click “Delete product” and confirm.",
        ],
      },
      {
        type: "list",
        items: [
          "A category is deleted with the trash icon next to its name. If it has products, the confirm button says “Delete with its products”.",
          "A category with subcategories can't be deleted: delete or move them first.",
          "To remove a whole version, click “Delete draft” under “Menu versions”. Published and archived menus can't be deleted.",
          "To hide a category without deleting it, click its pencil, change the “Status” to “Hidden” and click “Save”. A hidden or archived category isn't shown to your guests or to staff.",
        ],
      },
      {
        type: "warning",
        text: "Deleting can't be undone and also removes the photos and translations. Orders that were already placed keep their detail.",
      },
      {
        type: "tip",
        text: "If a product is only gone for today, don't delete it: mark it as sold out.",
      },
    ],
    keywords: [
      "delete product",
      "remove dish",
      "remove dish from menu",
      "delete category",
      "hide category",
      "delete menu",
      "delete draft",
    ],
    related: [
      "admin-operations.menu-sold-out",
      "admin-operations.menu-change-safely",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.reports-read",
    audience: ["admin"],
    category: "reports",
    title: "How to read the sales reports",
    summary:
      "Pick a branch and dates, switch tabs and narrow things down with advanced filters.",
    body: [
      {
        type: "p",
        text: "Open “Reports” in the Operations section. At the top you pick the branch, if you have several, and the range: “Today”, “Yesterday”, “7 days”, “This month”, “Last month” or “Custom” (up to 366 days). Each tab answers a different question:",
      },
      {
        type: "list",
        items: [
          "“Closing by bill”: one row per bill. Click a row to see its detail.",
          "“Payments”: every payment or attempt, with its payment method and status.",
          "“Refunds”: what was returned.",
          "“Breakdowns”: sales by payment method, waiter, cashier, or by hour and day.",
          "“Tips”: tips per waiter and per day, what you owe and the deadline for card tips.",
          "“Discounts” and “Waste”: what was reduced, and prepared products that were refunded and lost.",
          "“Open bills”: open, abandoned or cancelled.",
          "“Hierarchy”: sales by category, product or station.",
          "“Daily Z”: the closing of one day.",
        ],
      },
      {
        type: "tip",
        text: "Use “Advanced filters” and click “Apply”. To save a combination, apply at least one filter and save it under “Saved views” (up to 20).",
      },
      {
        type: "p",
        text: "If your business day starts after midnight, sales from those early hours count toward the previous day. The screen tells you so, and the start time is set under “Branches”.",
      },
      { type: "link", href: "/admin/reports", label: "Open reports" },
    ],
    keywords: [
      "sales report",
      "see sales",
      "how much did I sell",
      "sales this month",
      "sales by waiter",
      "sales by cashier",
      "sales by product",
      "best selling product",
      "tips by waiter",
      "filters",
      "saved views",
      "average ticket",
    ],
    related: [
      "admin-operations.reports-export",
      "admin-operations.consolidated-view",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "admin-operations.reports-export",
    audience: ["admin"],
    category: "reports",
    title: "How to export a report and get the Daily Z",
    summary:
      "“Export CSV” downloads what you see on screen; the Daily Z is printed or exported separately.",
    body: [
      {
        type: "steps",
        items: [
          "In “Reports”, pick the tab, branch, range and filters you want.",
          "Click “Export CSV”. The file has the same range and the same filters.",
        ],
      },
      {
        type: "warning",
        text: "CSV export supports up to 92 days. If the range is longer, the button is disabled: shorten it. “Hierarchy” can't be exported.",
      },
      {
        type: "p",
        text: "For the end-of-day close open “Daily Z”, pick the “Date” and use “Print”, “Send to receipt printer” or “Export CSV”. It includes sales, tips, discounts, refunds, sales by payment method, by category and by product, and the cash closing by cashier.",
      },
      {
        type: "tip",
        text: "A bill paid in parts that crosses the change of day is counted in full on the day of its last payment. The cash closing counts cash on the day it was collected, so the two days may not match on their own.",
      },
    ],
    keywords: [
      "export report",
      "download excel",
      "csv",
      "daily z",
      "end of day close",
      "print z",
      "report for the accountant",
      "92 days",
    ],
    related: [
      "admin-operations.reports-read",
      "admin-operations.consolidated-view",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "admin-operations.consolidated-view",
    audience: ["admin"],
    category: "reports",
    title: "How to compare sales across all your branches",
    summary:
      "“All branches” adds up and compares sales for the branches you manage.",
    body: [
      {
        type: "p",
        text: "“All branches” appears in the Administration section of the side menu only if you manage two or more active branches. It is a read-only view.",
      },
      {
        type: "steps",
        items: [
          "Pick the “Period”: “Today”, “Yesterday”, “Last 7 days”, “Last 30 days”, “This month”, “Last month” or “Custom” (up to 92 days).",
          "Under “Included branches” untick the ones you don't want to add up. At least one must remain.",
          "Tick “Compare with the previous period” to see the change.",
          "Read “Branch comparison”: net sales, % of total, bills, average ticket, tips and refunded.",
          "Click “View reports” on a row to go to that branch's detail with the same dates, or “Download CSV” to take the summary with you.",
        ],
      },
      {
        type: "p",
        text: "“Right now” shows, per branch, the open bills, the occupied tables and the alerts. Further down you see “Payment methods” and “Net sales per day” for the included branches.",
      },
      {
        type: "tip",
        text: "It only adds up the branches where you are an administrator. Each branch uses its own business day, so rows may show different dates.",
      },
    ],
    keywords: [
      "consolidated",
      "consolidated report",
      "multiple branches",
      "compare branches",
      "total sales",
      "sales of all my locations",
      "all branches",
      "best branch",
    ],
    related: [
      "admin-operations.reports-read",
      "admin-operations.reports-export",
    ],
    routes: ["/admin/consolidated"],
  },
  {
    id: "admin-operations.attention-panel",
    audience: ["admin"],
    category: "daily-work",
    title: "What the Overview alerts mean and how to resolve each one",
    summary:
      "The Overview flags problems that need action; each line takes you to the screen where it is resolved.",
    body: [
      {
        type: "p",
        text: "On the “Overview” you see a bar with the total number of alerts for the selected branch, for example “3 alerts need attention”. The same number appears next to “Overview” in the side menu. Click the bar to expand them: each line is a link and the list refreshes every minute.",
      },
      {
        type: "list",
        items: [
          "Tax documents that failed or need review: open “Electronic invoicing”.",
          "Printers offline or with failed jobs: open “Printers”.",
          "Terminal charges with an unknown result: open “Card terminals”.",
          "Payment accounts with problems: open “Payments”.",
          "Tables open for too long: open “Floor & tables”.",
          "Menu items sold out: open “Menu”.",
        ],
      },
      {
        type: "p",
        text: "A table counts as open for too long when more than 30 minutes have passed since it was opened, even if it was already paid and nobody closed it.",
      },
      {
        type: "tip",
        text: "“All clear: no alerts” means nothing is pending. If it says “Could not check alerts”, reload the page.",
      },
    ],
    keywords: [
      "alerts",
      "needs attention",
      "overview warnings",
      "what to check today",
      "supervise the day",
      "table open too long",
      "printer offline",
    ],
    related: [
      "admin-operations.menu-sold-out",
      "admin-operations.activity-log",
    ],
    routes: ["/admin"],
  },
  {
    id: "admin-operations.activity-log",
    audience: ["admin"],
    category: "reports",
    title: "How to read Activity, the log of what happens in your branch",
    summary:
      "Activity shows who did what and when: settings changes, refunds, discounts, cancellations and more.",
    body: [
      {
        type: "p",
        text: "“Activity”, in the Administration section, is for administrators only. The most recent entries come first. Each entry shows the action, the date and time, who did it (name and role, “Sazono team” or “System”), the bill or table when it applies and the “Reason” if there is one. “Show details” shows the “Before” and “After”.",
      },
      {
        type: "steps",
        items: [
          "Pick the branch, if you manage several.",
          "Filter by “Action”, “Source” (“People”, “Sazono team” or “System and guests”), “Actor” or by dates with “From” and “To”.",
          "Click “Load more” to see older entries and “Clear filters” to start over.",
        ],
      },
      {
        type: "tip",
        text: "To find out who marked a product as sold out, filter “Action” by “Item availability changed”.",
      },
      {
        type: "p",
        text: "If you aren't the owner (the person who administers all active branches), you see your branch's activity and what you did yourself; the owner sees the rest of the restaurant. Sensitive data, such as passwords, PINs, or guests' phone numbers or emails, appears as [oculto], which means hidden.",
      },
      { type: "link", href: "/admin/actividad", label: "Open Activity" },
    ],
    keywords: [
      "activity log",
      "audit log",
      "audit trail",
      "history",
      "who did",
      "who changed",
      "who cancelled",
      "who marked sold out",
      "who gave a discount",
      "change history",
    ],
    related: [
      "admin-operations.activity-sazono-team",
      "admin-operations.menu-import-export",
    ],
    routes: ["/admin/actividad"],
  },
  {
    id: "admin-operations.activity-sazono-team",
    audience: ["admin"],
    category: "reports",
    title: "What “Sazono team” means in Activity",
    summary:
      "These are actions taken by Sazono staff, not by your team. Here is how to recognize and filter them.",
    body: [
      {
        type: "p",
        text: "When someone at Sazono changes something in your restaurant or opens a support view, the entry shows up in “Activity” with “Sazono team” instead of a name. For example, “Restaurant details updated by Sazono” or “Statement status changed”.",
      },
      {
        type: "steps",
        items: [
          "Open “Activity”.",
          "Under “Source” pick “Sazono team”.",
          "Click “Show details” to compare the “Before” and “After”.",
        ],
      },
      {
        type: "p",
        text: "These entries don't include internal notes or contact details of the Sazono person. They don't belong to a branch, so the owner sees them: the administrator of all active branches.",
      },
      {
        type: "p",
        text: "If the entry comes from a support view, it shows the “Reason” the person wrote. How these views work is in the related article.",
      },
      {
        type: "tip",
        text: "If you don't recognize a “Sazono team” entry, contact Sazono.",
      },
    ],
    keywords: [
      "sazono team",
      "support",
      "who from sazono logged in",
      "changes made by sazono",
      "support access",
      "support reason",
    ],
    related: [
      "admin-operations.support-view-as",
      "admin-operations.activity-log",
    ],
    routes: ["/admin/actividad"],
  },
  {
    id: "admin-operations.support-view-as",
    audience: ["admin"],
    category: "account",
    title: "When Sazono support looks at your restaurant: the support view",
    summary:
      "It is a read-only view that lasts 30 minutes and records the reason. Support can't change anything or use your password.",
    body: [
      {
        type: "p",
        text: "To help you with a problem, an authorized person at Sazono can open a support view: a view of your restaurant as an administrator sees it. It opens in a separate tab on that person's side, without using your password or your team's. It doesn't need your approval, but it is always recorded.",
      },
      {
        type: "list",
        items: [
          "It is read-only: they can't change anything in your restaurant.",
          "It lasts 30 minutes and closes by itself. It can't be renewed: to continue, they have to open another one.",
          "They must write a reason to open it.",
          "They can't download files, such as CSV reports, the menu export or tax document PDFs.",
          "Some sensitive data is hidden from them, such as the QR codes of your tables and the details of your payment accounts.",
        ],
      },
      {
        type: "p",
        text: "When it opens, an entry appears in “Activity” with “Sazono team” and the “Reason”. Another one appears if it is closed by hand; if it expires on its own, there isn't one. The owner sees these entries.",
      },
      {
        type: "tip",
        text: "If you see a support view in “Activity” that you didn't expect, contact Sazono.",
      },
    ],
    keywords: [
      "view as",
      "support session",
      "support entered my restaurant",
      "support access",
      "read only",
      "who from sazono saw my account",
      "privacy",
      "sazono team access",
    ],
    related: [
      "admin-operations.activity-sazono-team",
      "admin-operations.activity-log",
    ],
    routes: ["/admin/actividad"],
  },
  {
    id: "admin-operations.staff-alerts",
    audience: ["admin"],
    category: "daily-work",
    title: "How to send an alert to your team",
    summary:
      "Send a short message to other roles in the branch from the “Team alerts” bell.",
    body: [
      {
        type: "steps",
        items: [
          "Click the “Team alerts” bell in the header.",
          "Type the message (up to 140 characters) or start from one of the “Quick phrases”, such as “Out of stock:” or “Delayed order:”.",
          "Under “Who should be alerted?” pick the roles. If you are an administrator or supervisor, Waiter, Kitchen and Bar come selected.",
          "Click “Send alert”.",
        ],
      },
      {
        type: "list",
        items: [
          "The alert goes to the branch you have active. People with that role see it on screen and, in the Android app, as a notification.",
          "The list shows the last 24 hours. You see the alerts addressed to your roles and the ones you sent (“Sent by you”). New ones carry the “New” label.",
        ],
      },
      {
        type: "tip",
        text: "An alert only informs: it doesn't mark products as sold out or change orders. To mark a product as sold out use “Menu”.",
      },
    ],
    keywords: [
      "alert the team",
      "message to kitchen",
      "message to waiters",
      "bell",
      "notification",
      "tell the staff",
      "urgent alert",
    ],
    related: [
      "admin-operations.menu-sold-out",
      "admin-operations.attention-panel",
    ],
    routes: ["/admin", "/staff"],
  },
  {
    id: "admin-operations.tips",
    audience: ["admin"],
    category: "team",
    title: "Tips: deliveries and the team agreement",
    summary: "Record what is handed to each person and enter the sharing agreement the team has discussed.",
    body: [
      {
        type: "p",
        text: "Tips belong to the people who serve: they are handed over in full and the business does not decide or impose the split. Without an agreement, everyone keeps their own.",
      },
      {
        type: "p",
        text: "In “Tips”, tab “Pending”, you record each delivery. In “History” you can void it with a reason.",
      },
      {
        type: "steps",
        items: [
          "For a team pool, open “Rules and agreement”.",
          "Choose what goes into the pool, how it is split and who takes part.",
          "Tap “Propose agreement”.",
          "Ask each member to accept it in “My tips”, from their own account.",
        ],
      },
      {
        type: "warning",
        text: "The agreement applies once everyone accepts. If someone rejects it or withdraws, it closes. Anyone who joins later does not take part until they accept a new version. What went into the pool stays with the version that pooled it, even if you end or replace it.",
      },
      {
        type: "p",
        text: "“Attribute by zone” helps when a table has no identified waiter and its zone has a single assigned waiter.",
      },
      { type: "link", href: "/admin/propinas", label: "Go to Tips" },
    ],
    keywords: [
      "tips",
      "tip agreement",
      "team pool",
      "tip sharing",
      "percentages",
      "attribute by zone",
      "hand over tips",
    ],
    routes: ["/admin/propinas"],
  },
];

export default articles;
