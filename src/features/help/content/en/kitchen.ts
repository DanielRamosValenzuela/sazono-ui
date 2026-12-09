import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "kitchen.read-the-board",
    audience: ["kitchen"],
    category: "getting-started",
    title: "How to read the kitchen board",
    summary: "What the three columns and each ticket card show.",
    body: [
      {
        type: "p",
        text: "The “Kitchen” board shows the tickets of your branch's orders in three columns: “Pending”, “Being prepared” and “Ready”. Each column shows how many tickets it holds, and the oldest ones are at the top. On small screens, such as a phone, you see one column at a time and switch between them with the tabs at the top.",
      },
      {
        type: "p",
        text: "If your role is only Kitchen or Bar, this screen opens by itself when you sign in. Otherwise, open “Kitchen” in the menu.",
      },
      {
        type: "list",
        items: [
          "Large number: the number of the printed slip, for example #01-023. If the station does not number its slips, you see the table code, or #N for a Virtual table.",
          "Label next to the number: the table or “Virtual table”. If there is a customer name, it appears below.",
          "“QR” or “Waiter”: who placed the order.",
          "Station name: only shown when you are looking at “All stations”.",
          "In the corner: the print icon and the arrival time. Below, the minutes waiting.",
          "Products with their quantity, options and notes.",
        ],
      },
      {
        type: "tip",
        text: "The board refreshes by itself every few seconds. You do not need to reload the page. The “i” buttons at the top explain the time colors and the card labels.",
      },
    ],
    keywords: [
      "board",
      "kitchen screen",
      "kds",
      "columns",
      "tickets",
      "kitchen tickets",
      "pending",
      "being prepared",
      "ready",
      "virtual table",
      "bar",
      "slip number",
      "i don't understand the screen",
    ],
    related: [
      "kitchen.start-and-mark-ready",
      "kitchen.colors-and-timers",
      "kitchen.station-filter",
    ],
    routes: ["/staff/kitchen"],
    tour: "kitchen",
  },
  {
    id: "kitchen.start-and-mark-ready",
    audience: ["kitchen"],
    category: "daily-work",
    title: "How to start a ticket and mark it ready",
    summary: "Move each ticket across the columns as you prepare it.",
    body: [
      {
        type: "steps",
        items: [
          "In “Pending”, tap “Start” on the card. The ticket moves to “Being prepared” and the preparation time starts counting.",
          "When the order is finished, tap “Mark ready”. The ticket moves to “Ready” and the waiter can serve it.",
        ],
      },
      {
        type: "p",
        text: "On large screens you can also drag the card, using the dotted handle on its left edge, to the neighboring column. If you drop it on a column that does not apply, you will see “You cannot move the ticket to that column; use the card button.”",
      },
      {
        type: "p",
        text: "To fix a mistake, tap the card's undo-arrow button: it is named “Return to pending” in “Being prepared” and “Return to preparation” in “Ready”. A message appears with “Undo” to reverse it.",
      },
      {
        type: "p",
        text: "If you see “The ticket changed status in the meantime. The board was refreshed; check and try again.”, someone else already moved that ticket. Look at where it is now and repeat the step if needed.",
      },
      {
        type: "warning",
        text: "If the order has already been served, the ticket cannot be returned.",
      },
      {
        type: "tip",
        text: "Tickets in “Ready” leave the board by themselves a few minutes later, normally 10.",
      },
    ],
    keywords: [
      "start",
      "mark ready",
      "advance ticket",
      "change status",
      "drag",
      "return",
      "undo",
      "i made a mistake",
      "finish order",
      "order is ready",
      "move to ready",
    ],
    related: [
      "kitchen.read-the-board",
      "kitchen.report-problem",
      "kitchen.colors-and-timers",
    ],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.station-filter",
    audience: ["kitchen"],
    category: "daily-work",
    title: "How to see only your station's tickets",
    summary:
      "With Kitchen or Bar you see every station; the station selector leaves only yours.",
    body: [
      {
        type: "p",
        text: "With the Kitchen or Bar role you see the tickets of every station in the branch, not just your own. That is why tickets from another station can appear.",
      },
      {
        type: "steps",
        items: [
          "Look at the first selector at the top: it should show your branch.",
          "Open the selector that says “All stations” and choose your station.",
          "To see everything again, choose “All stations”.",
        ],
      },
      {
        type: "list",
        items: [
          "With a station chosen, the cards stop showing the station name.",
          "The “Sold out” list and the new order alert are also limited to that station.",
          "The filter is not saved: if you reload the screen, it goes back to “All stations”.",
        ],
      },
      {
        type: "tip",
        text: "If your station is missing from the selector, ask an administrator to check that it is active.",
      },
    ],
    keywords: [
      "station",
      "filter",
      "only my station",
      "see only kitchen",
      "see only bar",
      "other station",
      "branch",
      "all stations",
      "change branch",
    ],
    related: ["kitchen.read-the-board", "kitchen.no-tickets"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.new-order-alert",
    audience: ["kitchen"],
    category: "daily-work",
    title: "How the new order alert works",
    summary: "Sound, vibration and the “NEW” mark when a ticket arrives.",
    body: [
      {
        type: "p",
        text: "When a new ticket reaches “Pending”, the screen alerts you: a tone plays if the sound is on, the device vibrates if it can, the card shows “NEW” for about 10 seconds, and a “New (n)” button appears at the bottom. Tap it to jump to the ticket.",
      },
      {
        type: "p",
        text: "Only tickets that arrive after you open the screen, or after you change branch or station, trigger the alert. Tickets that were already there stay silent.",
      },
      {
        type: "steps",
        items: [
          "To turn the tone on or off, tap the speaker button at the top (“Alert sound”).",
          "A message confirms whether it is now on or off.",
        ],
      },
      {
        type: "p",
        text: "The tone is on by default and your choice is saved on each device. If you see “Tap to enable sound”, the browser does not allow audio yet: tap it once. If you tap the speaker and see “Turn on Sazono notifications in the phone settings”, open the Android settings and allow Sazono notifications.",
      },
      {
        type: "tip",
        text: "When the tab is hidden, the browser title shows how many new tickets arrived. In the Android app a notification can also arrive.",
      },
    ],
    keywords: [
      "sound",
      "alert",
      "notification",
      "new order",
      "no sound",
      "mute",
      "turn on sound",
      "vibration",
      "an order arrived",
    ],
    related: ["kitchen.station-filter", "kitchen.no-tickets"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.colors-and-timers",
    audience: ["kitchen"],
    category: "daily-work",
    title: "What the colors and timers on the cards mean",
    summary: "The waiting minutes and the 10 and 20 minute warnings.",
    body: [
      {
        type: "p",
        text: "In “Pending” and “Being prepared”, each card shows the minutes the order has been waiting since it reached the station, for example “12 min” or “1 h 5 min”. The time refreshes about every half minute. “Ready” has no timer.",
      },
      {
        type: "list",
        items: [
          "Gray: under 10 minutes.",
          "Amber, on the border and on the timer: 10 minutes or more.",
          "Red: 20 minutes or more.",
        ],
      },
      {
        type: "p",
        text: "In “Being prepared” you also see the time since you tapped “Start”, for example “Preparing: 5 min”. The 10 and 20 minute limits are fixed and cannot be changed.",
      },
      {
        type: "tip",
        text: "The ring with the “NEW” mark lasts only a few seconds and means the ticket just arrived. It is not an urgency warning.",
      },
    ],
    keywords: [
      "colors",
      "time",
      "minutes",
      "delay",
      "late",
      "urgent",
      "red",
      "yellow",
      "stopwatch",
      "timer",
      "how long has it been waiting",
    ],
    related: ["kitchen.read-the-board", "kitchen.start-and-mark-ready"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.allergies-and-notes",
    audience: ["kitchen"],
    category: "orders-and-tables",
    title: "How to read allergies and notes on a ticket",
    summary: "The “ALLERGY” badge, the “Contains” line and the order notes.",
    body: [
      {
        type: "p",
        text: "Before you prepare anything, read the whole ticket: products, options and notes.",
      },
      {
        type: "list",
        items: [
          "Red “ALLERGY” badge: the order note or a product note mentions allergy, anaphylaxis, intolerance, celiac disease, gluten or lactose. An order note marks the tickets of every station; a product note marks only the ticket of its station.",
          "“Contains: gluten, lactose”: under a product, it shows the allergens the menu declares for that dish (gluten, lactose, nuts, egg or seafood).",
          "Product options and notes: they appear under each product.",
          "Order note: it appears in a box at the bottom of the card.",
        ],
      },
      {
        type: "warning",
        text: "The badge is a help, not a medical control. It may not appear if the note only names an ingredient, such as peanuts or seafood. Always read every note and, if you have doubts, ask the waiter or a supervisor before cooking.",
      },
      {
        type: "p",
        text: "The printed slip repeats the warning with the words “ALERGIA” and “CONTIENE”.",
      },
    ],
    keywords: [
      "allergy",
      "allergens",
      "gluten",
      "lactose",
      "celiac",
      "intolerance",
      "notes",
      "no onion",
      "special requests",
      "contains",
      "peanuts",
    ],
    related: [
      "kitchen.read-the-board",
      "kitchen.report-problem",
      "kitchen.printed-slip-marks",
    ],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.report-problem",
    audience: ["kitchen"],
    category: "orders-and-tables",
    title: "How to report a problem order to a supervisor",
    summary:
      "Kitchen and Bar do not cancel tickets: they report to a supervisor with a reason.",
    body: [
      {
        type: "p",
        text: "With the Kitchen or Bar role you cannot cancel tickets; supervisors and administrators do that. If an order is duplicated, the table already closed or it was paid by mistake, report it.",
      },
      {
        type: "steps",
        items: [
          "On the ticket card, tap the flag button (“Report to a supervisor”). It is available in “Pending” and “Being prepared”.",
          "Write the reason, from 3 to 200 characters. For example: duplicate order.",
          "Tap “Send report”. You will see “We notified a supervisor.”",
        ],
      },
      {
        type: "p",
        text: "The administrators and supervisors of the branch get a notification in the Android app with the ticket and your reason. They decide whether to cancel it. Meanwhile, the ticket and the bill do not change.",
      },
      {
        type: "warning",
        text: "If you see “We couldn't send the report. Tell a supervisor in person.”, or if the problem is urgent, speak to a supervisor in person.",
      },
      {
        type: "tip",
        text: "If the order was already paid, cancelling the ticket does not return the money: the refund is done from the “Cash register”.",
      },
    ],
    keywords: [
      "cancel ticket",
      "duplicate order",
      "repeated order",
      "wrong order",
      "alert supervisor",
      "flag",
      "report",
      "void",
      "i can't cancel",
      "table already closed",
    ],
    related: [
      "kitchen.start-and-mark-ready",
      "kitchen.allergies-and-notes",
      "kitchen.team-alerts",
    ],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.sold-out",
    audience: ["kitchen"],
    category: "menu",
    title: "How to mark a product as sold out",
    summary: "Use “Sold out” so nobody orders what you no longer have.",
    body: [
      {
        type: "p",
        text: "When a product or an option runs out, mark it so nobody orders it. The Kitchen and Bar roles can do it.",
      },
      {
        type: "steps",
        items: [
          "Tap “Sold out” at the top. The button shows how many products or options are sold out.",
          "Type the name in “Search to mark as sold out”.",
          "Turn off the availability switch next to the product or option. You will see the message “marked as sold out” with “Undo”.",
        ],
      },
      {
        type: "p",
        text: "To turn it back on, open “Sold out”, find the product in the list, where it appears crossed out, and switch it on again.",
      },
      {
        type: "list",
        items: [
          "A sold-out product can no longer be ordered at the branch.",
          "A sold-out option, such as a sauce, is sold out in every menu that uses it.",
          "If you chose a station, you only see that station's products and their options.",
        ],
      },
      {
        type: "tip",
        text: "Warn the team with the “Team alerts” bell, if it shows on your screen. It has the quick phrase “Out of stock:”.",
      },
    ],
    keywords: [
      "sold out",
      "ran out",
      "out of stock",
      "unavailable",
      "availability",
      "disable product",
      "turn back on",
      "option sold out",
      "we have none left",
    ],
    related: ["kitchen.station-filter", "kitchen.team-alerts"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.team-alerts",
    audience: ["kitchen"],
    category: "daily-work",
    title: "How to send and read team alerts",
    summary:
      "Use the “Team alerts” bell to alert waiters or other roles at your branch.",
    body: [
      {
        type: "steps",
        items: [
          "Tap the “Team alerts” bell in the header.",
          "Tap one of the “Quick phrases” or write your message (up to 140 characters).",
          "Under “Who should be alerted?”, leave the roles that need to know selected. With Kitchen or Bar, the app suggests “Waiter”.",
          "Tap “Send alert”.",
        ],
      },
      {
        type: "p",
        text: "The quick phrases are “Out of stock:”, “Urgent table”, “I need help at” and “Delayed order:”. Complete them with the product or the table.",
      },
      {
        type: "p",
        text: "The alert reaches the screens of people with those roles at your branch and, in the Android app, as a notification. Below you see the alerts from the “Last 24 hours”; the ones you have not seen say “New”.",
      },
      {
        type: "tip",
        text: "If you do not see the bell, this feature is not available on your screen right now: tell people in person.",
      },
    ],
    keywords: [
      "alerts",
      "alert the waiter",
      "bell",
      "message the team",
      "delayed order",
      "out of stock",
      "i need help",
      "notification",
    ],
    related: ["kitchen.sold-out", "kitchen.report-problem"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.reprint-comanda",
    audience: ["kitchen"],
    category: "printing",
    title: "How to reprint a ticket",
    summary: "The printer icon on each card and the “Reprint” button.",
    body: [
      {
        type: "p",
        text: "In the corner of each card, a printer icon shows the print status: green, “Printed”; amber, “Print pending”; red, “Print failed”; gray, “Not printed”.",
      },
      {
        type: "p",
        text: "Amber means the slip is still in the queue and will come out by itself once the printer responds. Reprint only if it is red or if you really need another sheet.",
      },
      {
        type: "steps",
        items: [
          "Tap “Reprint”, the button with the printer icon, on the card.",
          "If the slip already came out, “Reprint this ticket?” appears. Confirm with “Reprint”: the new sheet comes out marked as a reprint.",
          "You will see the message “Reprint sent to the queue.”",
        ],
      },
      {
        type: "p",
        text: "The copy prints on the station's printers. With a gray icon the button does not appear: there is no slip to repeat. If you see “This order has no kitchen tickets to reprint yet.”, there is also nothing to repeat: tell a supervisor.",
      },
      {
        type: "tip",
        text: "If you already have the first slip, prepare the order only once even if there are two copies.",
      },
    ],
    keywords: [
      "reprint",
      "print again",
      "another copy",
      "lost slip",
      "slip did not print",
      "paper",
      "printer",
      "print status",
      "print failed",
    ],
    related: [
      "kitchen.printing-screen",
      "kitchen.printed-slip-marks",
      "kitchen.printer-offline",
    ],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.printing-screen",
    audience: ["kitchen"],
    category: "printing",
    title: "How to pair and check the screen that prints",
    summary:
      "The printer button on the board and the “This screen prints” page.",
    body: [
      {
        type: "p",
        text: "When slips are printed by a tablet or a computer, that device has to be paired with the branch. The printer button at the top of the board shows its status and takes you to “This screen prints”.",
      },
      {
        type: "steps",
        items: [
          "Ask an administrator for a 6-digit code. They generate it under “Printers”, “Devices” tab, with “Pair device”.",
          "On “This screen prints”, type the code in “Pairing code”. The device name is optional.",
          "Tap “Pair”. The code expires after 10 minutes and works only once.",
        ],
      },
      {
        type: "p",
        text: "If you see “The code is not valid or has expired. Ask the administrator for a new one.”, ask for a new code. If it says the code is for a different kind of device, the administrator must generate it with the right machine type (Android tablet or computer). If you see “Too many attempts. Wait a few minutes.”, wait before trying again.",
      },
      {
        type: "list",
        items: [
          "No dot: the device is not paired. If the button is red, an administrator unpaired it: ask for a new code.",
          "Green dot: connected and ready to print.",
          "Amber dot: connecting, in preview mode, or on standby because another tab on the same device is already printing.",
          "Red dot: there is a problem (offline, connection error or the last slip failed). Tap the button and look at “Last error”.",
          "A number next to the dot: slips queued on this screen.",
        ],
      },
      {
        type: "warning",
        text: "“Preview mode (no paper)” shows the slip on screen instead of printing it and counts it as printed: the board will say “Printed” even though no paper comes out. It turns itself off after 4 hours. Use it only for tests.",
      },
      {
        type: "warning",
        text: "“Unpair this device” stops printing: do it only if an administrator asks you to. Also, do not change the printers ticked under “Printers for this screen” without telling them.",
      },
      {
        type: "link",
        href: "/staff/printing",
        label: "Open “This screen prints”",
      },
    ],
    keywords: [
      "pair",
      "pairing code",
      "printing tablet",
      "print device",
      "this screen prints",
      "link device",
      "unpair",
      "preview mode",
      "print status",
      "red dot",
    ],
    related: [
      "kitchen.reprint-comanda",
      "kitchen.printer-offline",
      "kitchen.keep-awake",
    ],
    routes: ["/staff/printing", "/staff/kitchen"],
  },
  {
    id: "kitchen.printed-slip-marks",
    audience: ["kitchen"],
    category: "printing",
    title: "What the marks on the printed slip mean",
    summary:
      "“REIMPRESO”, “REINTENTO”, “ATRASADA”, “ANULADO” and “CAMBIO DE MESA”.",
    body: [
      {
        type: "p",
        text: "The printed slip carries the station, the number and the products. In #01-023, “01” is the station code and “023” is the 23rd slip of that station in the business day. These marks are printed in Spanish and can appear on it:",
      },
      {
        type: "list",
        items: [
          "“REIMPRESO #1”, with the time and who requested it: another copy of the same slip. The next reprint says “#2”.",
          "“REINTENTO”: the system did not receive confirmation of the first copy and sent it again. There may be two identical slips.",
          "“ATRASADA”, with the order time: the slip came out more than 10 minutes after the order was placed.",
          "“ALERGIA” and “CONTIENE”: an allergy in the notes and the dish's allergens.",
          "“ANULADO”: the ticket was cancelled after its slip printed. Do not prepare it.",
          "“CAMBIO DE MESA”: a short slip with the old and the new table. The slip you already had still shows the old table.",
        ],
      },
      {
        type: "p",
        text: "Numbers can skip, for example from #01-022 to #01-024. That is normal; what should not happen is a repeated number.",
      },
      {
        type: "tip",
        text: "The “ANULADO” and “CAMBIO DE MESA” slips only come out if an administrator turned on “Print a void slip” on the printer. If the ticket is cancelled before it prints, the slip simply does not come out.",
      },
    ],
    keywords: [
      "reimpreso",
      "reintento",
      "atrasada",
      "anulado",
      "table change",
      "double slip",
      "two slips",
      "slip number",
      "repeated slip",
      "what does it mean",
    ],
    related: ["kitchen.reprint-comanda", "kitchen.allergies-and-notes"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.keep-awake",
    audience: ["kitchen"],
    category: "daily-work",
    title: "How to keep the screen on and the app open",
    summary: "So you do not miss alerts or printing during service.",
    body: [
      {
        type: "p",
        text: "While the “Kitchen” screen is open, Sazono asks the device not to turn the screen off, as long as the browser or the app allows it. In the browser, if you switch tabs, it asks again when you come back.",
      },
      {
        type: "list",
        items: [
          "Leave the tablet with Sazono in the foreground and the screen on.",
          "On Android, turn off battery saving for Sazono in the settings.",
          "If this tablet prints, keep the app open: in the background, printing can stop.",
          "The full screen button, the last one on the right above the board, hides the menu and gives the board more room. To go back, tap the same button (“Exit full screen”).",
        ],
      },
      {
        type: "warning",
        text: "If the screen turns off or the app goes to the background, you may stop hearing alerts and stop printing until you open it again.",
      },
    ],
    keywords: [
      "screen off",
      "screen turns off",
      "keep awake",
      "full screen",
      "kiosk",
      "battery saving",
      "background",
      "tablet",
    ],
    related: [
      "kitchen.printing-screen",
      "kitchen.printer-offline",
      "kitchen.new-order-alert",
    ],
    routes: ["/staff/kitchen", "/staff/printing"],
  },
  {
    id: "kitchen.no-tickets",
    audience: ["kitchen"],
    category: "troubleshooting",
    title: "What to do if tickets stop arriving",
    summary:
      "What to check when you expect an order and it is not on the board.",
    body: [
      {
        type: "p",
        text: "The board refreshes by itself. If you expect an order and it does not appear, check in this order:",
      },
      {
        type: "steps",
        items: [
          "Connection: if you see “No connection: you will not be able to send changes until it is back.” or “We could not load the tickets. Check your connection.”, check the internet and tap “Retry”. When the connection returns, the board refreshes by itself.",
          "Branch: look at the first selector at the top and confirm it is the right one.",
          "Station: choose “All stations”. With another station chosen you do not see the rest.",
          "QR order: the ticket reaches the station once the guest finishes paying. It does not appear before that.",
          "Time: tickets in “Ready” leave the board after a few minutes, and tickets unfinished for more than 12 hours are hidden (normal values). Orders already served or cancelled do not appear either.",
          "Role: if the screen says “To see kitchen tickets you need to be Admin, Supervisor, Kitchen or Bar in the selected branch.” or “You don't have a role assigned in any branch yet.”, ask an administrator to check your role.",
        ],
      },
      {
        type: "p",
        text: "If everything is fine and the order still does not arrive, tell a supervisor or an administrator.",
      },
    ],
    keywords: [
      "orders not arriving",
      "tickets not arriving",
      "tickets not showing",
      "empty board",
      "i can't see orders",
      "no orders",
      "lost order",
      "not loading",
      "no connection",
    ],
    related: [
      "kitchen.station-filter",
      "kitchen.new-order-alert",
      "kitchen.printer-offline",
    ],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.printer-offline",
    audience: ["kitchen"],
    category: "troubleshooting",
    title: "What to do if the printer is offline or not printing",
    summary:
      "What to check when you see “Printer offline” or a slip does not come out.",
    body: [
      {
        type: "p",
        text: "The “Printer offline” warning means the system cannot reach a printer of the station; for example, the tablet that prints has sent no signal for more than 90 seconds. The board keeps working: you can carry on with “Start” and “Mark ready”.",
      },
      {
        type: "steps",
        items: [
          "Check the printer: powered on, with paper, cover closed and connected (cable, network or Bluetooth).",
          "Check the device that prints: with internet, with Sazono open and with the screen on.",
          "Tap the printer button on the board to open “This screen prints”. The dot should be green. Look at “Last error” and try “Print test”.",
          "Once it is back, look at the icon on each card. If it is amber, the slip comes out by itself. If it is red (“Print failed”), use “Reprint”.",
        ],
      },
      {
        type: "list",
        items: [
          "A slip that does not come out stays in the queue, with the amber icon, and is retried by itself. If it never comes out, it turns to “Print failed”.",
          "If a ticket reaches “Ready” before its slip prints, that original slip is no longer printed.",
          "If accents or the ñ print wrong, tell an administrator: it is fixed in the printer settings.",
        ],
      },
      {
        type: "tip",
        text: "Administrators and supervisors get an alert when a printer has been offline for a few minutes. If it lasts, tell them yourself.",
      },
      {
        type: "link",
        href: "/staff/printing",
        label: "Open “This screen prints”",
      },
    ],
    keywords: [
      "printer offline",
      "not printing",
      "slip did not come out",
      "printer down",
      "out of paper",
      "print failed",
      "broken accents",
      "bluetooth",
      "printer not working",
    ],
    related: [
      "kitchen.reprint-comanda",
      "kitchen.printing-screen",
      "kitchen.no-tickets",
    ],
    routes: ["/staff/kitchen", "/staff/printing"],
  },
];

export default articles;
