import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "supervisor.what-you-can-do",
    audience: ["supervisor"],
    category: "getting-started",
    title: "What you can do as a Supervisor",
    summary:
      "What your role allows on each screen, and what is left to an administrator.",
    body: [
      {
        type: "p",
        text: "Your permissions depend on your role in each branch. As a Supervisor, the menu shows “Overview”, “Floor & tables”, “Kitchen”, “Cash register” and “Reports”. If you have more than one role in the same branch, you get the permissions of all of them.",
      },
      { type: "p", text: "With this role you can:" },
      {
        type: "list",
        items: [
          "See the full reports for the branch, not only today's",
          "Check the “Needs attention” panel in the Overview",
          "Create zones, assign tables to zones and to waiters, and manage tables",
          "Take payments, split bills and apply or void discounts",
          "Cancel orders, even ones already in the kitchen, and cancel kitchen tickets",
          "Open your own register and force close someone else's register",
          "Send team alerts with the bell",
        ],
      },
      { type: "p", text: "With only the Supervisor role you cannot:" },
      {
        type: "list",
        items: [
          "Approve a large discount with a PIN: an administrator does that",
          "Record refunds: cashiers and administrators record them. In “Reports” you can see them, but not make them",
          "Open “Team”, “Branches”, “Payments”, “Electronic invoicing”, “Printers”, “Card terminals”, “Activity” or “Menu”",
        ],
      },
      {
        type: "tip",
        text: "If you see “You don't have access to this section”, your role does not include that screen. Ask the person who manages your restaurant to change it.",
      },
    ],
    keywords: [
      "permissions",
      "supervisor role",
      "what can I do",
      "access",
      "no access",
      "can't open team",
      "menu",
      "limits",
      "can't issue refunds",
      "approve discount",
    ],
    related: [
      "supervisor.discount-approval",
      "supervisor.attention-panel",
      "supervisor.reports-tabs",
    ],
    routes: ["/admin"],
  },
  {
    id: "supervisor.attention-panel",
    audience: ["supervisor"],
    category: "daily-work",
    title: "What to do with the Needs attention alerts",
    summary:
      "How to read the Overview panel and who resolves each type of alert.",
    body: [
      {
        type: "p",
        text: "In “Overview”, below the figures, you will find the “Needs attention” panel. When everything is fine it reads “All clear: no alerts”.",
      },
      {
        type: "p",
        text: "If there are alerts, tap the bar to open the list. Each row shows the type, the count and up to three examples. The panel refreshes on its own about once a minute, and the number of alerts appears next to “Overview” in the menu.",
      },
      { type: "p", text: "What to do with each type:" },
      {
        type: "list",
        items: [
          "Tables open for too long: they have been open for more than 30 minutes (the Virtual table does not count). Check them in “Floor & tables”.",
          "Sold-out menu items: confirm with the kitchen and turn them back on with the “Sold out” button in “Kitchen” when they return.",
          "Terminal charges with unknown result: the bill cannot be charged again until this is resolved. Open the bill in “Floor & tables” and go to charge it: “We do not know if the card was charged” appears there. Check the receipt and confirm the result with an administrator's PIN.",
          "Tax documents that failed, offline printers and payment accounts with problems: tell an administrator.",
        ],
      },
      {
        type: "warning",
        text: "Some rows lead to administration screens. If you see “You don't have access to this section”, pass the alert on to an administrator.",
      },
    ],
    keywords: [
      "alerts",
      "needs attention",
      "alerts panel",
      "table open too long",
      "forgotten table",
      "printer offline",
      "tax document error",
      "sold out item",
      "terminal charge",
      "we do not know if the card was charged",
      "overview",
    ],
    related: [
      "supervisor.kitchen-oversight",
      "supervisor.staff-alerts",
      "supervisor.what-you-can-do",
    ],
    routes: ["/admin"],
  },
  {
    id: "supervisor.zones-and-assignment",
    audience: ["supervisor"],
    category: "orders-and-tables",
    title: "How to create zones and assign tables",
    summary:
      "Group tables into zones, set which waiters cover them and reassign a table during service.",
    body: [
      {
        type: "steps",
        items: [
          "In “Floor & tables”, tap “Manage zones”.",
          "Type the name in “New zone name” and tap “Create zone”.",
          "Open the zone with the arrow. Under “Tables in this zone” tick its tables: each tick is saved right away.",
          "Under “Staff in this zone” tick the people who cover it and tap “Save zone team”.",
        ],
      },
      {
        type: "p",
        text: "Each table belongs to a single zone: if you tick one that is in another zone, it moves. The pencil renames the zone. To see the tables of one zone, use the “All zones” button, the zone name or “No zone”.",
      },
      {
        type: "warning",
        text: "The trash icon deletes a zone, after you confirm: its tables are left without a zone and the assigned waiters are removed.",
      },
      {
        type: "p",
        text: "To assign a table to a waiter, an administrator must turn on “Formal table-to-waiter assignment” in “Branches”. Then open a table in service and pick the person under “Assigned to”. If another waiter has the table, “Take this table” moves it to your name and asks you to confirm.",
      },
      {
        type: "tip",
        text: "With assignment turned on, anyone who opens a table outside their zone sees a warning but can still open it, and the table is assigned to them. A waiter cannot take a table from another waiter: only an administrator or a supervisor can reassign it.",
      },
      { type: "link", href: "/staff", label: "Go to Floor & tables" },
    ],
    keywords: [
      "zones",
      "create zone",
      "assign tables",
      "reassign table",
      "change waiter",
      "assigned waiter",
      "terrace",
      "dining room",
      "another waiter's table",
      "manage zones",
      "delete zone",
    ],
    related: ["supervisor.staff-alerts", "supervisor.what-you-can-do"],
    routes: ["/staff"],
  },
  {
    id: "supervisor.kitchen-oversight",
    audience: ["supervisor"],
    category: "orders-and-tables",
    title: "How to oversee the kitchen and cancel a ticket or an order",
    summary:
      "What you see in Kitchen, how to cancel a ticket and what to do when the order is already paid.",
    body: [
      {
        type: "p",
        text: "In “Kitchen” you see the tickets of every station in three columns: “Pending”, “Being prepared” and “Ready”. The “Station” list shows just one. In “Pending” and “Being prepared”, the time since each ticket arrived changes color at 10 and at 20 minutes.",
      },
      { type: "p", text: "To cancel a ticket that has not started:" },
      {
        type: "steps",
        items: [
          "In the “Pending” column, tap the “Cancel ticket” icon (a crossed-out circle) on the card.",
          "Confirm with “Yes, cancel ticket”.",
        ],
      },
      {
        type: "p",
        text: "If the ticket is already “Being prepared” or “Ready”, cancel the order in “Floor & tables” instead: open the table, tap “Cancel order” on the right order and write the reason.",
      },
      {
        type: "warning",
        text: "If the order is already paid, cancelling a ticket does not return the money, and “Cancel order” will not go through until the payment is refunded. Ask an administrator for the refund, or a cashier if the payment was in cash and from today. Once the payment is refunded, cancel the order and tell the kitchen.",
      },
      {
        type: "p",
        text: "When the kitchen or bar uses “Report to a supervisor”, administrators and supervisors get a notification with the reason in the Android app. You decide whether to cancel the ticket. The “Sold out” button marks products as sold out or turns them back on.",
      },
      { type: "link", href: "/staff/kitchen", label: "Go to Kitchen" },
    ],
    keywords: [
      "kitchen",
      "cancel ticket",
      "cancel order",
      "duplicate order",
      "repeated order",
      "report to a supervisor",
      "sold out",
      "paid order",
      "kitchen board",
      "kitchen slip",
    ],
    related: [
      "supervisor.attention-panel",
      "supervisor.staff-alerts",
      "supervisor.what-you-can-do",
    ],
    routes: ["/staff/kitchen", "/staff"],
  },
  {
    id: "supervisor.discount-approval",
    audience: ["supervisor"],
    category: "payments",
    title: "How to apply a discount and what to do when it asks for a PIN",
    summary:
      "Apply or void discounts on a bill and get an administrator's approval when it is needed.",
    body: [
      {
        type: "steps",
        items: [
          "In “Floor & tables”, open the table and tap “Discount”.",
          "Under “New discount” choose “Apply to” (the whole bill or one line), the “Discount type” (“Percent” or “Amount ($)”), the “Value”, the “Reason” and the “Reason details”.",
          "Check the “New total” in the preview and tap “Apply discount”.",
        ],
      },
      {
        type: "p",
        text: "Each branch has a limit for discounts without a PIN, and a full courtesy always asks for approval. If you go over it, “Approval required” appears: the administrator picks their name under “Administrator” and types their own PIN on your screen. You cannot approve.",
      },
      {
        type: "warning",
        text: "Never ask an administrator for their PIN so you can type it yourself.",
      },
      {
        type: "p",
        text: "To remove a discount, tap “Void” on it, write the “Reason for voiding” and confirm with “Confirm void”. You can also void discounts that someone else applied.",
      },
      {
        type: "p",
        text: "There is only one active discount on the whole bill and one per line: to change it, void the previous one. Discounts cannot be applied or voided if the bill is already paid, has refunds, has a payment in progress or has a split with payments.",
      },
      {
        type: "tip",
        text: "If the bill was split and nobody has paid their share yet, applying or voiding a discount cancels the split. Create it again if needed.",
      },
      {
        type: "p",
        text: "If the PIN is wrong several times, the screen shows how many attempts are left and then a countdown. Wait for it to finish, or ask an administrator to apply the discount directly.",
      },
    ],
    keywords: [
      "discount",
      "approval pin",
      "approval",
      "courtesy",
      "void discount",
      "remove discount",
      "pin locked",
      "approval required",
      "administrator pin",
    ],
    related: [
      "supervisor.what-you-can-do",
      "supervisor.kitchen-oversight",
      "supervisor.reports-tabs",
    ],
    routes: ["/staff"],
  },
  {
    id: "supervisor.force-close-register",
    audience: ["supervisor"],
    category: "cash",
    title: "How to close someone else's register (force close)",
    summary:
      "Close a register that was left open when the person who opened it cannot close it.",
    body: [
      {
        type: "p",
        text: "Use a force close when a register was left open and the person who opened it has already left. Sazono does not close registers on its own.",
      },
      {
        type: "steps",
        items: [
          "Open “Cash register” in the menu.",
          "Under “Register history”, find the register marked “Open” and tap “Force close”.",
          "Count the cash and enter the total in “Counted cash”, or tap “Count by bills and coins”.",
          "Tap “Force close”, write the reason and confirm with “Force close”.",
        ],
      },
      {
        type: "p",
        text: "If the branch has open bills, a notice tells you before you close: they stay open and are collected in the next register. When you finish you see what was expected, what was counted and the difference.",
      },
      {
        type: "warning",
        text: "A force close cannot be undone and the other person loses their register shift. The reason is recorded.",
      },
      {
        type: "tip",
        text: "To close your own register tap “Close register”. There, a note is only asked for when there is a difference.",
      },
      { type: "link", href: "/staff/caja", label: "Go to Cash register" },
    ],
    keywords: [
      "force close",
      "close someone else's register",
      "open register",
      "forgotten register",
      "cash count",
      "balance the register",
      "cashier left",
    ],
    related: ["supervisor.daily-z", "supervisor.what-you-can-do"],
    routes: ["/staff/caja"],
  },
  {
    id: "supervisor.staff-alerts",
    audience: ["supervisor"],
    category: "daily-work",
    title: "How to send and read team alerts",
    summary:
      "Use the bell to alert other roles in your branch, for example when something runs out.",
    body: [
      {
        type: "steps",
        items: [
          "Tap the “Team alerts” bell in the header.",
          "Tap a quick phrase (“Out of stock:”, “Urgent table”, “I need help at” or “Delayed order:”) or write your “Message”, up to 140 characters.",
          "Under “Who should be alerted?” choose the roles. For a supervisor, Waiter, Kitchen and Bar are ticked by default.",
          "Tap “Send alert”.",
        ],
      },
      {
        type: "p",
        text: "The alert reaches the people with those roles in the active branch. They see it on screen and, in the Android app, as a notification.",
      },
      {
        type: "p",
        text: "To read alerts, open the bell. A number on it means alerts you have not seen yet. The “Last 24 hours” list marks recent ones with “New” and your own with “Sent by you”.",
      },
      {
        type: "tip",
        text: "An alert is only a message: telling the team that something ran out does not mark it as sold out. Do that in “Kitchen” with the “Sold out” button.",
      },
    ],
    keywords: [
      "bell",
      "alerts",
      "notifications",
      "message to the team",
      "alert the kitchen",
      "alert waiters",
      "quick phrases",
    ],
    related: ["supervisor.attention-panel", "supervisor.kitchen-oversight"],
    routes: ["/admin", "/staff", "/staff/kitchen"],
  },
  {
    id: "supervisor.reports-tabs",
    audience: ["supervisor"],
    category: "reports",
    title: "What each Reports tab shows",
    summary:
      "What each report is for and how to spot unusual discounts, refunds or open bills.",
    body: [
      {
        type: "p",
        text: "“Reports” has ten tabs. In “Closing by bill”, “Payments”, “Refunds” and “Open bills” you can tap a row to open the bill detail.",
      },
      {
        type: "list",
        items: [
          "“Closing by bill”: one row per closed bill, with tip, refunded, net, receipt and a column per payment method.",
          "“Payments”: every payment or payment attempt, with method, provider and status.",
          "“Refunds”: reason, who recorded it, who approved it and the credit note. You can only see them, not record them.",
          "“Breakdowns”: sales by “Payment method”, “Waiter”, “Cashier” or “Hour and day”.",
          "“Tips”: by waiter and by day, with the payout deadline for card tips.",
          "“Discounts”: by reason, by who applied it and by who approved it. It flags “Many discounts” when one person applied five or more in the range, and “80% or more of the bill” on each discount that covers that much of the bill.",
          "“Waste”: already prepared products that were refunded and flagged as kitchen waste, by station and by product.",
          "“Open bills”: “Open”, “Abandoned” or “Cancelled”. Under “Open”, those open for more than 3 hours are highlighted.",
          "“Hierarchy”: sales by “Category”, “Product” or “Station”.",
          "“Daily Z”: the closing of one day, with sales, VAT, tips, discounts, refunds and expected cash per cashier.",
        ],
      },
      { type: "link", href: "/admin/reports", label: "Go to Reports" },
    ],
    keywords: [
      "reports",
      "sales",
      "daily z",
      "closing by bill",
      "discounts",
      "waste",
      "tips",
      "open bills",
      "hierarchy",
      "breakdowns",
      "how much did we sell",
    ],
    related: [
      "supervisor.daily-z",
      "supervisor.reports-filters",
      "supervisor.saved-views",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "supervisor.daily-z",
    audience: ["supervisor"],
    category: "reports",
    title: "How to review the Daily Z and the expected cash",
    summary:
      "See the closing of one day, compare it with the register and save or print it.",
    body: [
      {
        type: "steps",
        items: [
          "In “Reports”, open the “Daily Z” tab.",
          "Pick the day under “Date”. If you pick nothing, you see today's business day.",
          "Check the summary: “Closed bills”, “Total sales”, “Tips”, “Discounts” and “Refunds”.",
          "Scroll down to “Cash closing by cashier” and compare each register's “Expected cash” with the cash you counted.",
          "To keep it, tap “Export CSV” (a file you open in Excel), “Print” or “Send to receipt printer”.",
        ],
      },
      {
        type: "p",
        text: "Expected cash is: cash sales (including tips paid in cash), plus cash in, minus cash out and cash refunds, plus or minus other movements.",
      },
      {
        type: "tip",
        text: "A bill paid in parts across the change of business day is counted in full on the day of its last payment, but expected cash uses the time of each payment. That is why a cash payment can show up on one day and its bill in the next day's sales.",
      },
      {
        type: "p",
        text: "The differences of each closed register are also in “Register history”, inside “Cash register”.",
      },
      { type: "link", href: "/admin/reports", label: "Go to Reports" },
    ],
    keywords: [
      "daily z",
      "end of day",
      "register closing",
      "expected cash",
      "balance the register",
      "daily sales",
      "print z",
      "daily report",
      "cash reconciliation",
    ],
    related: [
      "supervisor.reports-tabs",
      "supervisor.force-close-register",
      "supervisor.business-day",
    ],
  },
  {
    id: "supervisor.tips-payout",
    audience: ["supervisor"],
    category: "reports",
    title: "How to review tips and their payout deadline",
    summary:
      "See how much tip each waiter has and which card tips are due to be paid.",
    body: [
      {
        type: "steps",
        items: [
          "In “Reports”, open the “Tips” tab and pick the date range.",
          "At the top you see “Tips”, “Tips over sales”, “Tips returned” and “Tips to pay” (the tip minus the returned part).",
          "Under “Card tip payout deadline” look at “Card within deadline” and “Card past deadline”.",
          "Under “Tips by waiter” check the “Payout deadline” column for each person.",
        ],
      },
      {
        type: "p",
        text: "Tips collected by card or other electronic methods must be paid to the waiter within the period the screen shows (today, 7 business days). “Past deadline” means that period has already passed.",
      },
      {
        type: "tip",
        text: "Deliveries are recorded in “Tips”. What you have recorded as handed over no longer counts as pending or past deadline.",
      },
      {
        type: "p",
        text: "“Cash”, “Card” and “Other methods” show how each waiter's tip was paid.",
      },
      { type: "link", href: "/admin/reports", label: "Go to Reports" },
    ],
    keywords: [
      "tips",
      "tips by waiter",
      "payout deadline",
      "card tips",
      "past deadline",
      "pay tips",
      "how much tip",
    ],
    related: ["supervisor.reports-tabs", "supervisor.reports-filters"],
  },
  {
    id: "supervisor.reports-filters",
    audience: ["supervisor"],
    category: "reports",
    title: "How to change the date range and filter a report",
    summary:
      "Pick the period, narrow it down with “Advanced filters” and export the result to CSV.",
    body: [
      {
        type: "steps",
        items: [
          "If you work in more than one branch, choose which one in the first list.",
          "Pick the range: “Today”, “Yesterday”, “7 days”, “This month”, “Last month” or “Custom”. With “Custom”, choose the start and end dates.",
          "Tap “Advanced filters” and choose what you need, for example “Cashier”, “Waiter”, “Zone”, “Table”, “Payment method”, “Source” or “Time of day”. You can also use “Search” to find a bill, table or reference.",
          "Each active filter appears as a tag. Remove one with its X or tap “Clear all”.",
          "Tap “Export CSV” to download what you see. It is a file you open in Excel.",
        ],
      },
      {
        type: "p",
        text: "On a phone the filters open in a sheet: choose and tap “Apply”.",
      },
      {
        type: "p",
        text: "The range can be up to 366 days, but the CSV supports up to 92: with a longer range the “Export CSV” button stays disabled. Not every tab accepts every filter: “Open bills” filters by waiter, table and zone, and “Discounts” by cashier. “Waste” has no filters and “Hierarchy” cannot be exported to CSV. “Daily Z” uses a “Date” instead of a range and has its own export and print buttons.",
      },
    ],
    keywords: [
      "filters",
      "date range",
      "export",
      "csv",
      "excel",
      "search bill",
      "filter by waiter",
      "filter by cashier",
      "clear filters",
      "yesterday's sales",
    ],
    related: [
      "supervisor.reports-tabs",
      "supervisor.saved-views",
      "supervisor.business-day",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "supervisor.saved-views",
    audience: ["supervisor"],
    category: "reports",
    title: "How to save and reuse report views",
    summary: "Save a combination of filters to open it again with one tap.",
    body: [
      {
        type: "steps",
        items: [
          "On the tab you want, apply at least one filter.",
          "Tap “Saved views”.",
          "Under “Save the current filters” write the view name and tap “Save”.",
        ],
      },
      {
        type: "p",
        text: "To use it, open “Saved views” and pick it under “My views”. Applying one loads its filters and sort order, and takes you back to the tab where you saved it. The “Quick views” “With tip” and “Mixed payments” are there too: they apply on the tab you are on and, if that tab does not accept those filters, you move to “Closing by bill”.",
      },
      {
        type: "p",
        text: "You can have up to 20 views per branch, and they are private: only you see them. Saving with a name that already exists replaces that view. To delete one, tap the trash icon; if you made a mistake, you have a few seconds to tap “Undo”.",
      },
      {
        type: "warning",
        text: "A view does not save the date range. Choose it yourself each time you use the view.",
      },
      {
        type: "tip",
        text: "“Daily Z” and “Waste” have no filters, so “Saved views” does not appear there.",
      },
    ],
    keywords: [
      "saved views",
      "save filters",
      "favorite filters",
      "quick view",
      "mixed payments",
      "with tip",
      "delete view",
    ],
    related: ["supervisor.reports-filters", "supervisor.reports-tabs"],
    routes: ["/admin/reports"],
  },
  {
    id: "supervisor.business-day",
    audience: ["supervisor"],
    category: "reports",
    title: "What the business day is",
    summary:
      "Why a late-night sale shows up on the previous day in your reports.",
    body: [
      {
        type: "p",
        text: "The business day is your venue's sales day, and it can start after midnight. Each branch has a start hour. If it starts at 04:00, the day runs from 04:00 to 03:59 the next day.",
      },
      {
        type: "p",
        text: "With that start, a sale at 01:30 on Saturday counts on Friday. “Today's sales” in the “Overview”, and “Today” and “Yesterday” in “Reports” and in the “Daily Z”, follow the business day, not midnight.",
      },
      {
        type: "p",
        text: "When the start hour is not midnight, “Reports” shows a line under the filters like “Business day from 04:00 to 03:59: late-night sales count toward the previous day”.",
      },
      {
        type: "p",
        text: "Only an administrator can change that hour, in “Branches”, under “Hour the business day starts”. A new branch starts at 04:00. If your reports do not match your opening hours, ask them to check it.",
      },
    ],
    keywords: [
      "business day",
      "late night",
      "yesterday's sales",
      "cutoff hour",
      "day change",
      "night sales",
      "daily z",
      "date does not match",
    ],
    related: [
      "supervisor.reports-filters",
      "supervisor.reports-tabs",
      "supervisor.daily-z",
    ],
    routes: ["/admin/reports", "/admin"],
  },
  {
    id: "supervisor.tips-delivery",
    audience: ["supervisor"],
    category: "cash",
    title: "How to record a tip delivery",
    summary: "See what is still owed to each person or to the team pool, record the delivery and void it if you made a mistake.",
    body: [
      {
        type: "p",
        text: "Tips belong to the people who serve and are handed over in full. In “Tips”, tab “Pending”, you see what is owed per person and one team pool for each agreement version with money pending, even if it has ended.",
      },
      {
        type: "steps",
        items: [
          "Tap “Record delivery” on the person, or “Share out the pool”.",
          "For the pool, keep ticked only those who worked the period and check what each one gets. If you leave a member out, you must write the reason.",
          "Choose how it is handed over: cash from your register, cash outside the register or bank transfer.",
          "Confirm with “Confirm delivery of…” and hand over the money.",
        ],
      },
      {
        type: "p",
        text: "“Cash from the register” needs your register open with enough cash. In “History” you can void a delivery with a reason: it is not deleted and the tips are pending again.",
      },
      {
        type: "warning",
        text: "In Chile, tips not paid in cash must be handed over within 7 business days. Sazono shows the deadline and flags it once it has passed.",
      },
      { type: "link", href: "/admin/propinas", label: "Go to Tips" },
    ],
    keywords: [
      "tips",
      "hand over tips",
      "team pool",
      "tip sharing",
      "void delivery",
      "pay tips",
    ],
    related: ["supervisor.tips-payout"],
    routes: ["/admin/propinas"],
  },
];

export default articles;
