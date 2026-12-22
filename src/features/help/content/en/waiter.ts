import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "waiter.floor-map",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "How to read the table map",
    summary:
      "What the colors, icons, zones and filters on the tables screen mean.",
    body: [
      {
        type: "p",
        text: "In “Branch tables”, each card is a table. It shows its code and, if it is occupied, how long it has been open. Tap a table to see its details. If you work at more than one branch, pick the “Active branch” at the top.",
      },
      {
        type: "p",
        text: "The “Legend” explains the colors:",
      },
      {
        type: "list",
        items: [
          "“Available”: the table is free.",
          "“Occupied”: it has an open bill.",
          "“Paid, ready to close”: the bill is paid and the table still needs to be closed.",
          "“Pending balance”: the bill has money owed. It is only marked for cashiers, supervisors and admins. You see the balance when you open the table.",
          "“Disabled”: the table is out of service.",
        ],
      },
      {
        type: "p",
        text: "You can also see marks on a table. A clock means it has been open for 30 minutes or more. A number is how many orders are ready to deliver. A bell means the guest asked for help.",
      },
      {
        type: "p",
        text: "At the top you can filter by “All”, “Free”, “Occupied” or “Open +30 min”. You can also search by name or code. If your branch has zones, pick “All zones”, a zone or “No zone”. Only an admin or a supervisor creates and changes zones.",
      },
    ],
    keywords: [
      "tables",
      "map",
      "floor",
      "colors",
      "table status",
      "legend",
      "zones",
      "filters",
      "find table",
      "free table",
      "occupied table",
      "clock",
      "switch branch",
    ],
    related: ["waiter.open-table", "waiter.ready-and-deliver"],
    routes: ["/staff"],
    tour: "floor",
  },
  {
    id: "waiter.open-table",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "How to open a table",
    summary: "Open the table with the number of guests to start taking orders.",
    body: [
      {
        type: "steps",
        items: [
          "On the map, tap an “Available” table.",
          "Tap “Open table”.",
          "Under “People at the table”, choose how many people sat down (from 1 to 30).",
          "Tap “Open table” to confirm.",
        ],
      },
      {
        type: "p",
        text: "The app suggests the table's capacity. Change it to the real number of people.",
      },
      {
        type: "p",
        text: "If your branch assigns tables, the table is assigned to you. If it is outside your usual zone, the app warns you and opens it anyway.",
      },
      {
        type: "tip",
        text: "If the table is already “Occupied”, tap it to pick up its bill. A “Disabled” table can't be opened.",
      },
    ],
    keywords: [
      "open table",
      "seat guests",
      "how many people",
      "people at the table",
      "guest count",
      "new table",
      "assign table",
      "assigned table",
      "zone",
    ],
    related: ["waiter.add-order", "waiter.floor-map"],
    routes: ["/staff"],
  },
  {
    id: "waiter.add-order",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "How to add an order and send it to the kitchen",
    summary:
      "Build the order at the table and send it. It is charged to the bill and goes to the kitchen or the bar.",
    body: [
      {
        type: "steps",
        items: [
          "Tap the table, then “Add order”.",
          "Find the product with the search box or browse the list by category.",
          "Tap + next to the product. If it is already in the order, change the quantity with − and +.",
          "Check “Order to send” and the “Order total”, then tap “Send order”. To remove a line, tap the X.",
        ],
      },
      {
        type: "p",
        text: "The order is charged to the table's bill and goes to the kitchen or the bar, depending on the product. The cashier takes the payment later. If you don't see “Add order”, the table isn't open or its bill is already paid.",
      },
      {
        type: "p",
        text: "If you close the window with items that weren't sent, the app asks whether you want to “Discard order”.",
      },
      {
        type: "warning",
        text: "If you see “We could not confirm whether the order was sent”, first check “What's been ordered” on the table. If the order is there, don't send it again.",
      },
      {
        type: "tip",
        text: "Each order takes up to 50 lines. If you reach the limit, send this order and create another.",
      },
    ],
    keywords: [
      "take order",
      "add order",
      "send to kitchen",
      "kitchen ticket",
      "new order",
      "round",
      "add products",
      "menu",
      "add order missing",
    ],
    related: [
      "waiter.modifiers-notes",
      "waiter.ready-and-deliver",
      "waiter.sold-out",
    ],
    routes: ["/staff"],
  },
  {
    id: "waiter.ready-and-deliver",
    audience: ["waiter"],
    category: "daily-work",
    title: "How to see ready orders and mark them as delivered",
    summary:
      "Ready orders show up in “Ready to serve”. Mark them as delivered once they reach the table.",
    body: [
      {
        type: "p",
        text: "When the kitchen or the bar finishes an order, the “Ready to serve” strip appears above the tables. It has one button per table with the number of ready orders. You also see an alert with the “Open table” button and a number on the table. In the Android app you can also get a notification.",
      },
      {
        type: "steps",
        items: [
          "Tap the table, in the strip or on the map.",
          "Under “What's been ordered”, find the order whose items say “Ready”.",
          "Take the order to the table and tap “Mark delivered”.",
        ],
      },
      {
        type: "p",
        text: "“Only my tables” starts checked: the strip and the numbers on the tables count only your tables. Those are the ones you opened or, if your branch assigns tables, the ones assigned to you. To see everyone's, uncheck it in the strip.",
      },
      {
        type: "p",
        text: "If your branch turned on partial delivery, when one station finishes early you see a “Deliver” button followed by that station's name.",
      },
      {
        type: "tip",
        text: "If your branch turned on auto-delivery, ready table orders are marked as delivered on their own after a while. If not, do it yourself. On the virtual table they are always marked by hand.",
      },
    ],
    keywords: [
      "order ready",
      "deliver",
      "mark delivered",
      "ready to serve",
      "kitchen called",
      "notification",
      "partial delivery",
      "only my tables",
      "auto-delivery",
    ],
    related: ["waiter.add-order", "waiter.close-table"],
    routes: ["/staff"],
  },
  {
    id: "waiter.modifiers-notes",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "How to choose options and write notes",
    summary:
      "Complete each dish's required options and leave notes for the kitchen, per dish or for the whole order.",
    body: [
      {
        type: "p",
        text: "Some products have options, like sides or extras. When you tap +, the list of that product's options opens.",
      },
      {
        type: "list",
        items: [
          "A red asterisk next to the name marks a required group. While a choice is missing, you see “Choice needed” in red and the button says “Choose:” followed by the group name.",
          "Some groups limit how many options you can pick. A counter, for example 1/2, shows it.",
          "Options with an extra cost show their price with +.",
          "A sold-out option looks dimmed and can't be chosen.",
          "When everything is complete, the button says “Add” and the price.",
        ],
      },
      {
        type: "p",
        text: "For notes, type in “Note for this dish (optional)”, under the product in “Order to send” (up to 200 characters). For the whole order use “Order notes (optional)” (up to 500 characters). On small screens tap “Add a note” to show that field.",
      },
      {
        type: "tip",
        text: "The kitchen sees each dish's notes and the order notes. Write allergies clearly.",
      },
    ],
    keywords: [
      "modifiers",
      "options",
      "extras",
      "notes",
      "no onion",
      "allergy",
      "choice needed",
      "required",
      "side",
      "note for the kitchen",
    ],
    related: ["waiter.add-order", "waiter.sold-out"],
    routes: ["/staff"],
  },
  {
    id: "waiter.guest-requests",
    audience: ["waiter"],
    category: "daily-work",
    title: "How to answer guest requests",
    summary:
      "When a guest calls the waiter or asks for the bill from their QR, it shows up in “Guest requests”.",
    body: [
      {
        type: "p",
        text: "Guests can send a request from their table's QR. It appears above the map, in “Guest requests”, as “Calls the waiter” or “Asks for the bill”, with how long they have been waiting. The table also shows a bell. In the Android app you also get a notification.",
      },
      {
        type: "steps",
        items: [
          "Tap the request to open the table.",
          "Attend to the guest.",
          "Go back to the request and tap “Done”.",
        ],
      },
      {
        type: "p",
        text: "If they asked for the bill, you can print it inside the table. The cashier, a supervisor or an administrator takes the payment.",
      },
      {
        type: "tip",
        text: "If nobody marks the request as “Done”, it goes away on its own after 20 minutes.",
      },
    ],
    keywords: [
      "call the waiter",
      "ask for the bill",
      "guest request",
      "guest calls",
      "done",
      "bell",
      "guest wants the check",
    ],
    related: ["waiter.print-bill", "waiter.team-alerts", "waiter.not-allowed"],
    routes: ["/staff"],
  },
  {
    id: "waiter.print-bill",
    audience: ["waiter"],
    category: "daily-work",
    title: "How to print the bill for the guest",
    summary:
      "Print the bill from the table so the guest can check what they had.",
    body: [
      {
        type: "steps",
        items: [
          "Tap the table to open its details.",
          "Under “Current bill”, tap “Print bill”. If there are several printers, pick one from the list first.",
          "Wait for the “Sent to” alert with the printer's name.",
        ],
      },
      {
        type: "p",
        text: "“Print bill” shows while the bill is open or partially paid. Once there are payments, “Print receipt” shows up.",
      },
      {
        type: "p",
        text: "If the printer is offline, the app says it will print when it reconnects, within 15 minutes. If you tap the button twice, the app says it was already sent a moment ago and doesn't print another copy.",
      },
      {
        type: "warning",
        text: "If you see “There is no receipt printer”, ask an administrator to mark one in “Printing”.",
      },
      {
        type: "tip",
        text: "Printing the bill doesn't charge it. The cashier, a supervisor or an administrator takes the payment.",
      },
    ],
    keywords: [
      "print bill",
      "pre-bill",
      "pre bill",
      "bill for the guest",
      "print receipt",
      "won't print",
      "no printer",
      "printer",
    ],
    related: ["waiter.guest-requests", "waiter.close-table"],
    routes: ["/staff"],
  },
  {
    id: "waiter.move-table",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "How to move a guest to another table",
    summary: "Move the bill, orders and kitchen tickets to a free table.",
    body: [
      {
        type: "steps",
        items: [
          "Tap the occupied table.",
          "Tap “Move to another table”.",
          "Under “Free tables”, choose the new table. If there are many, use “Find a table”.",
          "Tap the “Move to” button with the name of the table you chose.",
        ],
      },
      {
        type: "p",
        text: "The bill, orders and kitchen tickets move to the new table.",
      },
      {
        type: "warning",
        text: "Guests must scan the QR code of the new table. The old table's QR code becomes free: if someone uses it, a new bill is opened there.",
      },
      {
        type: "p",
        text: "You can't move a bill that has QR orders waiting for payment, and the table you choose must be free. Merging two bills is done by a cashier, a supervisor or an administrator. The virtual table can't be moved.",
      },
    ],
    keywords: [
      "move table",
      "change table",
      "move bill",
      "guest moved",
      "switch table",
      "merge tables",
    ],
    related: ["waiter.close-table", "waiter.virtual-table"],
    routes: ["/staff"],
  },
  {
    id: "waiter.close-table",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "How to close a table and what to do if it won't let you",
    summary:
      "A table closes when its bill has no remaining balance. If there are undelivered orders, the app tells you.",
    body: [
      {
        type: "steps",
        items: [
          "Open the table and check that the “Remaining balance” is zero.",
          "Scroll down to “Manual close”. If you want, tap “Add a closing reason” and write one.",
          "Tap “Close table”.",
        ],
      },
      {
        type: "p",
        text: "When you close it, the table becomes “Available” again.",
      },
      {
        type: "p",
        text: "If “Close table” is disabled, the bill still has a remaining balance. The cashier, a supervisor or an administrator takes the payment: let them know.",
      },
      {
        type: "p",
        text: "If you see “There are undelivered orders”, look at “What's been ordered”. Deliver the orders that say “Ready” with “Mark delivered”. If the kitchen hasn't finished one yet, wait or tell a cashier or a supervisor.",
      },
      {
        type: "p",
        text: "The “Close anyway” option is only accepted for cashiers, supervisors and administrators. With your role, the app shows an error.",
      },
      {
        type: "tip",
        text: "If you opened a table by mistake and nothing was ordered, the bill is zero: close it with “Close table”.",
      },
    ],
    keywords: [
      "close table",
      "can't close",
      "remaining balance",
      "paid table",
      "free the table",
      "undelivered orders",
      "close anyway",
      "opened a table by mistake",
    ],
    related: ["waiter.ready-and-deliver", "waiter.not-allowed"],
    routes: ["/staff"],
  },
  {
    id: "waiter.virtual-table",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "How to serve a walk-up guest on the virtual table",
    summary:
      "The virtual table is for guests without a table. Each one gets their own number and their own bill.",
    body: [
      {
        type: "steps",
        items: [
          "Above the tables, tap the “Virtual table” tab. The other tab is “Floor”.",
          "Tap “New virtual table”, at the bottom of the screen. The window to build the order opens.",
          "Build the order and tap “Send order”.",
          "To recognize the guest, tap “Add name” on their card and type a name of up to 40 characters.",
        ],
      },
      {
        type: "p",
        text: "The virtual table is created as soon as you tap “New virtual table”. If you close the window without sending anything, the card stays with “No items”. Tap “Add order” to continue.",
      },
      {
        type: "p",
        text: "When the order is ready, the card moves to “Ready to deliver”. Tap “Mark delivered” when you hand it over. Check “Only my virtual tables” to see just yours.",
      },
      {
        type: "p",
        text: "Unlike floor tables, here you can take payment: tap “Charge”, pick the “Payment method” and confirm. “Close” is enabled once the bill is paid and delivered, and under the button the app tells you what is missing. Bills ready to close are under “Paid and delivered”. If the guest left without paying, tap “Abandon” and write the reason.",
      },
      {
        type: "warning",
        text: "If your branch requires an open cash register, you can't take cash payments: use another payment method or ask the cashier to take the payment. “Discount” and “Split bill” aren't available to waiters. The virtual table can't be moved or merged.",
      },
    ],
    keywords: [
      "virtual table",
      "walk-up guest",
      "takeaway",
      "to go",
      "no table",
      "counter",
      "charge virtual table",
      "order number",
      "paid and delivered",
    ],
    related: ["waiter.add-order", "waiter.not-allowed"],
    routes: ["/staff"],
  },
  {
    id: "waiter.team-alerts",
    audience: ["waiter"],
    category: "daily-work",
    title: "How to alert the kitchen, the cashier or a supervisor",
    summary:
      "Use the “Team alerts” bell to send a short message to other roles at your branch.",
    body: [
      {
        type: "steps",
        items: [
          "Tap the “Team alerts” bell, at the top of the screen.",
          "Tap one of the “Quick phrases” or type your message (up to 140 characters).",
          "Under “Who should be alerted?”, check the roles: Admin, Supervisor, Cashier, Waiter, Kitchen or Bar.",
          "Tap “Send alert”.",
        ],
      },
      {
        type: "p",
        text: "The quick phrases are “Out of stock:”, “Urgent table”, “I need help at” and “Delayed order:”. Complete them with the product or the table.",
      },
      {
        type: "p",
        text: "The alert reaches the screen of people with those roles at your branch and, in the Android app, as a notification. Below you see the alerts from the “Last 24 hours”. The ones you haven't seen say “New”.",
      },
      {
        type: "tip",
        text: "To ask the cashier or a supervisor to come to your table, check them under “Who should be alerted?” and write the table number. As a waiter, the app suggests alerting Kitchen and Bar.",
      },
    ],
    keywords: [
      "alerts",
      "alert the kitchen",
      "call the supervisor",
      "call the cashier",
      "I need help",
      "bell",
      "message to the team",
      "out of stock",
      "delayed order",
    ],
    related: ["waiter.guest-requests", "waiter.sold-out", "waiter.not-allowed"],
    routes: ["/staff"],
  },
  {
    id: "waiter.sold-out",
    audience: ["waiter"],
    category: "troubleshooting",
    title: "What to do if a product is sold out",
    summary:
      "A sold-out product is flagged when you build the order and can't be added.",
    body: [
      {
        type: "p",
        text: "When you build an order, a sold-out product looks dimmed, with the “Sold out” tag and no + button. Sold-out options inside a product also look dimmed.",
      },
      {
        type: "steps",
        items: [
          "Tell the guest and offer another product.",
          "Let the team know with the “Team alerts” bell: tap the quick phrase “Out of stock:” and write the product.",
          "The kitchen, the bar, a cashier, a supervisor or an administrator can flag it with “Sold out” or turn it back on with “Restock”.",
        ],
      },
      {
        type: "p",
        text: "As a waiter you don't see those buttons, unless you also have one of those roles. That's normal.",
      },
      {
        type: "warning",
        text: "If you already sent the order and the product isn't available, tell a cashier, a supervisor or an administrator so they cancel it. If the kitchen already started preparing it, only a supervisor or an administrator can cancel it.",
      },
      {
        type: "tip",
        text: "If you can't find a product, it may be out of schedule: above the list you see “Out of schedule” with the categories and when they come back.",
      },
    ],
    keywords: [
      "sold out",
      "ran out",
      "out of stock",
      "product unavailable",
      "can't add",
      "product missing",
      "out of schedule",
      "restock",
    ],
    related: [
      "waiter.add-order",
      "waiter.team-alerts",
      "waiter.modifiers-notes",
    ],
    routes: ["/staff"],
  },
  {
    id: "waiter.not-allowed",
    audience: ["waiter"],
    category: "daily-work",
    title: "What you can't do as a waiter and who to ask",
    summary:
      "Some actions belong to cashiers, supervisors or administrators. Here is who does each one.",
    body: [
      {
        type: "p",
        text: "If you don't see a button, your role can't use that action. Let the right person know, for example with the “Team alerts” bell.",
      },
      {
        type: "list",
        items: [
          "Charge a table: cashier, supervisor or administrator. On the virtual table you can charge.",
          "Split the bill and apply discounts: cashier, supervisor or administrator.",
          "Cancel an order: cashier, supervisor or administrator. If the kitchen already started preparing it, only a supervisor or an administrator. The app cancels the whole order, not a single product.",
          "Abandon a floor table and merge bills: cashier, supervisor or administrator.",
          "Create tables and zones, or print QR codes: administrator or supervisor. Renew a QR or delete a table: only an administrator.",
          "With table assignment, reassign a table that another waiter is attending: an administrator or a supervisor. You will see “Attended by” and the name. If nobody has it, you can tap “Take this table”.",
          "Open the cash register: cashier, supervisor or administrator.",
        ],
      },
    ],
    keywords: [
      "can't charge",
      "can't split the bill",
      "can't cancel",
      "discount",
      "permissions",
      "role",
      "button missing",
      "who can",
      "it won't let me",
    ],
    related: [
      "waiter.team-alerts",
      "waiter.close-table",
      "waiter.virtual-table",
    ],
    routes: ["/staff"],
  },
  {
    id: "waiter.tablet-basics",
    audience: ["waiter"],
    category: "getting-started",
    title: "How to use Sazono on a tablet or phone",
    summary: "Screen on, no connection, app updates and signing out.",
    body: [
      {
        type: "p",
        text: "You can work from the browser or from the Sazono Staff Android app. You see the same tables and orders in both.",
      },
      {
        type: "list",
        items: [
          "“Screen on”: this button shows above the tables if your device supports it. It keeps the screen from turning off, but it uses more battery.",
          "No connection: a banner says you won't be able to send changes until the internet is back. When it returns, the app refreshes on its own and shows “Connection restored”.",
          "“Update the app”: if you see this screen, your version is no longer supported. Tap “Download update”, or ask your administrator for the new version file, then tap “Check again”.",
          "“Change password”, “Change PIN” and “Sign out” are at the top right. On small screens, tap “Open menu”. “Change PIN” asks for your current password.",
        ],
      },
      {
        type: "tip",
        text: "When you sign out you can check “Also sign out of my other devices”. Use it if you lost a phone or left your account open on another device. While you are signed out, that device doesn't get order alerts.",
      },
      {
        type: "p",
        text: "If you see “Your session expired”, sign in again.",
      },
    ],
    keywords: [
      "tablet",
      "phone",
      "Android app",
      "screen turns off",
      "no internet",
      "offline",
      "update app",
      "sign out",
      "change PIN",
      "change password",
      "session expired",
    ],
    related: ["waiter.sign-in", "waiter.floor-map"],
    routes: ["/staff"],
  },
  {
    id: "waiter.sign-in",
    audience: ["waiter"],
    category: "getting-started",
    title: "How to sign in with your email or your PIN",
    summary:
      "Use your restaurant's sign-in link. In the Android app you can later sign in with just a 4-digit PIN.",
    body: [
      {
        type: "p",
        text: "Your administrator shares your restaurant's sign-in link. Open it in the browser or in the Sazono Staff app.",
      },
      {
        type: "steps",
        items: [
          "Enter your “Email” and your “Password”.",
          "Tap “Sign in”. You will land on the tables screen.",
        ],
      },
      {
        type: "p",
        text: "If you don't have the link, on the “Sign in to continue” screen tap “Find my restaurant”. Type your restaurant's name (at least 2 letters) and pick it. If you landed in the wrong restaurant, tap “Switch restaurant”.",
      },
      {
        type: "p",
        text: "In the Android app, after you sign in with your password, the app offers to create a 4-digit PIN (you can tap “Not now”). Next time you only enter the PIN. If you prefer your password, tap “Sign in with email and password”.",
      },
      {
        type: "warning",
        text: "After 5 wrong PINs in a row, the PIN is locked for 15 minutes. Meanwhile, sign in with your password. The app doesn't accept very easy PINs, like 1111 or 1234.",
      },
      {
        type: "tip",
        text: "If you forgot your password, tap “Forgot your password?” on the sign-in screen. You get an email with a link that lasts 30 minutes. If it doesn't arrive, ask an administrator to reset your password from “Team”. If you forgot your PIN, sign in with your password and create another one with “Change PIN”.",
      },
    ],
    keywords: [
      "sign in",
      "log in",
      "login",
      "enter",
      "can't sign in",
      "password",
      "PIN",
      "forgot my password",
      "reset password",
      "forgot my PIN",
      "sign-in link",
      "Android app",
      "find my restaurant",
    ],
    related: ["waiter.tablet-basics", "waiter.floor-map"],
    routes: ["/r/[slug]/login"],
  },
  {
    id: "waiter.my-tips",
    audience: ["waiter", "cashier", "kitchen", "supervisor"],
    category: "account",
    title: "My tips",
    summary: "Check what is still owed to you, confirm what you received and decide about the team pool.",
    body: [
      {
        type: "p",
        text: "In “My tips” you see only your own data: what is pending, with the detail of each payment (date, method, total, consumption and tip), and the deliveries recorded for you.",
      },
      {
        type: "steps",
        items: [
          "Tap “Show detail” on a delivery to see which payments it covers and your share.",
          "Once you have the money, tap “Confirm I received it” and tap again to confirm. Deliveries where you get no amount are not confirmed.",
          "Tap “Show more” to see earlier deliveries.",
        ],
      },
      {
        type: "p",
        text: "The team pool is the team's agreement, not a rule of the business. You only take part if you tap “I accept” from your account, and you can use “Withdraw from the agreement” whenever you want.",
      },
      {
        type: "warning",
        text: "When you withdraw, the agreement ends for everyone. What is already in the pool stays with that version and is shared among its members, you included, according to who worked the period.",
      },
      {
        type: "p",
        text: "If an administrator set your password, change it in “My profile” before accepting an agreement.",
      },
      { type: "link", href: "/staff/propinas", label: "Go to My tips" },
    ],
    keywords: [
      "my tips",
      "pending tips",
      "confirm receipt",
      "team pool",
      "agreement",
      "withdraw",
    ],
    routes: ["/staff/propinas"],
  },
];

export default articles;
