import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "admin-payments.connect-mercado-pago",
    audience: ["admin"],
    category: "payments",
    title: "How to connect Mercado Pago to take QR payments",
    summary:
      "Connect the restaurant's Mercado Pago account so QR payments are deposited into it.",
    body: [
      {
        type: "p",
        text: "Payments your guests make through the QR code are deposited directly into your own Mercado Pago account. Only the restaurant owner (the administrator of every branch) can connect it.",
      },
      {
        type: "steps",
        items: [
          "In the Administration menu, open “Payments”.",
          "On the “Mercado Pago” card, press “Connect Mercado Pago”.",
          "Read the notice: the Mercado Pago account you are signed in to in this browser will be connected. If it is not the restaurant's, sign out of Mercado Pago or use an incognito window before continuing.",
          "Press “Continue to Mercado Pago” and authorize the connection.",
          "When you come back you will see “Your Mercado Pago account is now connected” and the status “Connected”, along with the “Environment” and “Connected since”.",
        ],
      },
      {
        type: "warning",
        text: "If the notice says “You are in test mode”, connect a test seller account, not your real account.",
      },
      {
        type: "tip",
        text: "If you do not see “Connect Mercado Pago”, it may already be connected (you will see “Pause” and “Disconnect”) or your account may not be an owner account: you can see the status but not change it. In that case, ask whoever administers every branch to connect it. If the connection keeps failing, tell Sazono: the gateway may not be enabled on the platform.",
      },
      { type: "link", href: "/admin/payments", label: "Go to Payments" },
    ],
    keywords: [
      "mercado pago",
      "mercadopago",
      "connect gateway",
      "connect payment account",
      "take qr payments",
      "online payment",
      "link mercado pago",
      "guests cannot pay",
      "payment account",
    ],
    related: [
      "admin-payments.gateway-status-and-controls",
      "admin-payments.connect-transbank",
      "admin-payments.payment-health",
    ],
    routes: ["/admin/payments"],
  },
  {
    id: "admin-payments.connect-transbank",
    audience: ["admin"],
    category: "payments",
    title: "How to connect Transbank (Webpay) with your commerce code",
    summary:
      "Enter your Transbank commerce code and choose the environment to take Webpay payments through QR.",
    body: [
      {
        type: "p",
        text: "Transbank is connected by typing in the commerce code that Transbank assigned to you. Only the restaurant owner (the administrator of every branch) can do it.",
      },
      {
        type: "steps",
        items: [
          "In the Administration menu, open “Payments” and find the “Transbank (Webpay)” card.",
          "In “Commerce code” type the 12 digits, with no spaces or dashes. The button turns on only when they are complete.",
          "In “Environment” choose “Integration (testing)” to try it out or “Production” to charge for real.",
          "Press “Connect Transbank”. If you chose “Production”, “Connect in production” opens: check the code and press “Connect”. Charges will be real with that code.",
          "You will see “Your Transbank account is now connected” and the status “Connected”.",
        ],
      },
      {
        type: "warning",
        text: "Check the code before confirming in production. From that moment charges are real.",
      },
      {
        type: "tip",
        text: "If you see “We couldn't connect the Transbank account”, check the code and try again. If the code is correct and it still fails, tell Sazono: Transbank may not be enabled on the platform.",
      },
    ],
    keywords: [
      "transbank",
      "webpay",
      "commerce code",
      "merchant code",
      "integration",
      "production",
      "gateway",
      "connect transbank",
      "pay by card through qr",
    ],
    related: [
      "admin-payments.gateway-status-and-controls",
      "admin-payments.connect-mercado-pago",
      "admin-payments.refunds-policy",
    ],
    routes: ["/admin/payments"],
  },
  {
    id: "admin-payments.gateway-status-and-controls",
    audience: ["admin"],
    category: "payments",
    title: "Gateway statuses and what Pause, Preferred and Disconnect do",
    summary:
      "Understand each Mercado Pago and Transbank status and what changes when you pause, mark as preferred or disconnect.",
    body: [
      {
        type: "p",
        text: "Each gateway shows a status on its card in Payments:",
      },
      {
        type: "list",
        items: [
          "“Connected”: it is offered to your guests through QR.",
          "“Paused”: it stays connected, but it is not offered until you press “Resume”.",
          "“Connection pending”: you started connecting Mercado Pago and did not finish. Press “Connect Mercado Pago” again.",
          "“Error”: Mercado Pago rejected the connection or could not renew access. Connect it again.",
          "“Disconnected” or “Not connected”: there is no active account. Connect it again.",
        ],
      },
      {
        type: "p",
        text: "The buttons on each card are for the owner only:",
      },
      {
        type: "list",
        items: [
          "“Pause”: asks you to confirm and stops offering the gateway without losing the connection. If it is the only active one, online payment will be unavailable.",
          "“Mark as preferred”: it shows on the gateway that is not the preferred one. The card then shows “Preferred” and your guests see that gateway first, with the label “Recommended”. If you change the preferred one, the notice has an “Undo” button.",
          "“Disconnect”: asks you to confirm with “Yes, disconnect”. Your guests cannot pay with that gateway until you connect it again.",
        ],
      },
      {
        type: "tip",
        text: "On the Overview, “Needs attention” warns about a “payment account with problems”.",
      },
    ],
    keywords: [
      "pause gateway",
      "resume",
      "preferred",
      "recommended",
      "disconnect",
      "connection status",
      "error status",
      "connection pending",
      "i cannot see the connect button",
      "owner only",
      "mercado pago or transbank",
    ],
    related: [
      "admin-payments.connect-mercado-pago",
      "admin-payments.connect-transbank",
    ],
    routes: ["/admin/payments"],
  },
  {
    id: "admin-payments.payment-health",
    audience: ["admin"],
    category: "payments",
    title: "How to check payments health and what to do with each alert",
    summary:
      "Check whether balances, refunds, terminal charges and payment attempts add up.",
    body: [
      {
        type: "p",
        text: "In Payments, below the gateway cards, is “Payments health” (any administrator can see it). It checks that bill balances, refunds, terminal charges and payment attempts add up. Choose the period in the selector (last 7, 30, 90 or 365 days; 30 by default) and press “Check again”. With no differences you will see “Everything adds up”. Each alert shows sample ids you can copy with “Copy ids”.",
      },
      {
        type: "list",
        items: [
          "“Bill balance does not match its payments”: the remaining balance is not the total minus what was paid. Open the bill in Reports, review its payments and discounts, and send the ids to support if there is no explanation.",
          "“Refund larger than the payment”: more money (or tip) was refunded than was charged. Do not refund that payment again, review its refunds in Reports and tell support the ids.",
          "“Approved terminal charge without a recorded payment”: the terminal approved the charge, but the bill has no payment; the customer may have paid and the bill may still be open. Check the receipt and the bill before charging again.",
          "“Payment attempt pending for too long”: a manual attempt has gone over 15 minutes without being resolved. If the customer already paid, record the payment; if not, charge again. Send the ids to support if it keeps happening.",
        ],
      },
      {
        type: "tip",
        text: "If you see “Too many checks in a row”, wait a minute and try again.",
      },
    ],
    keywords: [
      "payments health",
      "balance does not match",
      "mismatch",
      "refund larger than payment",
      "terminal charge without payment",
      "pending payment attempt",
      "payment integrity",
      "copy ids",
      "discrepancies",
    ],
    related: [
      "admin-payments.terminal-unknown-charge",
      "admin-payments.refunds-policy",
      "admin-payments.card-terminals-setup",
    ],
    routes: ["/admin/payments"],
  },
  {
    id: "admin-payments.card-terminals-setup",
    audience: ["admin"],
    category: "payments",
    title: "How to register a card terminal to take payments at the register",
    summary:
      "Add a simulated terminal to practice or a Mercado Pago Point to charge for real.",
    body: [
      {
        type: "p",
        text: "Active terminals appear as the “Card (terminal)” option under “Payment method” when charging a bill. They are registered per branch and only an administrator of that branch can do it.",
      },
      {
        type: "steps",
        items: [
          "In the Administration menu, open “Card terminals”. If you administer several branches, choose the “Branch”.",
          "In “Add terminal” type the “Name” and choose the “Terminal type”: “Simulated” or “Mercado Pago Point”.",
          "With “Simulated”, set the “Seconds it takes to approve”. It lets you practice without hardware: a total ending in 99 is declined and one ending in 98 leaves the charge in doubt. “How to test with the simulator” explains the other cases.",
          "With “Mercado Pago Point”, paste the “Terminal ID in Mercado Pago”. “Test mode” comes on by default and does not charge real money.",
          "Press “Add terminal”.",
        ],
      },
      {
        type: "warning",
        text: "If you turn off “Test mode”, every charge goes through the restaurant's connected Mercado Pago account and charges real money. Before saving, confirm with “Yes, charge for real”.",
      },
      {
        type: "tip",
        text: "To change the name, the ID or the test mode use “Edit”. A terminal with charges cannot be deleted: use “Deactivate”. With “Test mode” turned off, Sazono checks the ID in your Mercado Pago account: if it does not recognize it, check that it is typed correctly and that the terminal is linked to your account.",
      },
    ],
    keywords: [
      "card terminal",
      "card reader",
      "pos terminal",
      "card machine",
      "mercado pago point",
      "simulated terminal",
      "test mode",
      "charge by card at the register",
      "add terminal",
      "terminal id",
    ],
    related: [
      "admin-payments.terminal-unknown-charge",
      "admin-payments.payment-health",
      "admin-payments.connect-mercado-pago",
    ],
    routes: ["/admin/terminales"],
  },
  {
    id: "admin-payments.terminal-unknown-charge",
    audience: ["admin"],
    category: "troubleshooting",
    title:
      "What to do if a terminal charge says “We do not know if the card was charged”",
    summary:
      "Resolve a doubtful terminal charge using the receipt, without charging the customer twice.",
    body: [
      {
        type: "p",
        text: "If the terminal does not confirm the result, the charge is left in doubt and the bill cannot be charged again until it is resolved. Do not charge again yet.",
      },
      {
        type: "steps",
        items: [
          "Check the receipt or the terminal screen to see whether the customer was charged.",
          "In the charge window, choose “The customer was not charged” or “The customer was charged (I have the receipt)”.",
          "If it was charged, type the “Receipt operation number” (at least 4 characters), choose the “Card type” (“Credit” or “Debit”) and type the “Last 4 digits”.",
          "Press “Confirm result”.",
        ],
      },
      {
        type: "p",
        text: "An administrator resolves the charge directly. If you are a cashier or a supervisor, when you press “Confirm result” an administrator's approval is requested: they must choose their name under “Administrator”, enter their “Administrator PIN” and press “Confirm result” again. The PIN is personal: the administrator should type it themselves.",
      },
      {
        type: "tip",
        text: "On the Overview, “Needs attention” counts these charges as “terminal charge with unknown result”. If you close the window, the doubtful charge comes back when you reopen the charge for that bill.",
      },
      {
        type: "tip",
        text: "If, when cancelling a charge in progress, you see “The terminal already took the charge”, cancel it on the terminal itself.",
      },
    ],
    keywords: [
      "doubtful charge",
      "we do not know if the card was charged",
      "terminal not responding",
      "receipt",
      "resolve charge",
      "unknown result",
      "administrator pin",
      "charged twice",
    ],
    related: [
      "admin-payments.card-terminals-setup",
      "admin-payments.payment-health",
    ],
    routes: ["/admin/terminales", "/staff"],
  },
  {
    id: "admin-payments.invoicing-connect",
    audience: ["admin"],
    category: "payments",
    title: "How to connect electronic invoicing with OpenFactura",
    summary:
      "Connect your OpenFactura account so Sazono issues electronic receipts when each bill is paid.",
    body: [
      {
        type: "p",
        text: "With OpenFactura connected, Sazono issues an electronic receipt (boleta) when a bill is paid and a credit note on refunds. The receipt does not include the tip. Without a connected provider no receipts are issued, and a provider failure never blocks payments. The connection applies to the whole restaurant.",
      },
      {
        type: "steps",
        items: [
          "In the Administration menu, open “Electronic invoicing”.",
          "In “Environment” choose “Sandbox (testing)” or “Production”.",
          "Paste the “OpenFactura API key”. It is stored encrypted and never shown again.",
          "Press “Test connection and save”. You will see “Connection verified and saved” and the “Configured” label.",
        ],
      },
      {
        type: "warning",
        text: "Production requires your company to be enabled as a receipt issuer with the SII and to have the OpenFactura plan. The API key's RUT must match the restaurant's RUT. The sandbox issues test documents with no tax validity.",
      },
      {
        type: "tip",
        text: "If it says “The API key is not valid for that environment”, check that the key belongs to the environment you chose. If it says “The API key belongs to a different RUT than the restaurant's”, you are using another company's key. With “OpenFactura is not responding”, try later.",
      },
      {
        type: "tip",
        text: "If it says “Missing issuer data”, ask Sazono to complete the restaurant's tax data. To replace the key, paste the new one and press “Test and replace key”. To switch environment, paste the key for that environment and confirm “Change environment”; if there are pending receipts, wait for them to be issued. To turn it off use “Disable” and then “Confirm disable”.",
      },
    ],
    keywords: [
      "openfactura",
      "electronic receipt",
      "electronic invoicing",
      "sii",
      "api key",
      "sandbox",
      "production",
      "issue receipts",
      "rut mismatch",
      "tax data",
    ],
    related: [
      "admin-payments.invoicing-states",
      "admin-payments.refunds-policy",
    ],
    routes: ["/admin/invoicing"],
  },
  {
    id: "admin-payments.invoicing-states",
    audience: ["admin"],
    category: "payments",
    title: "Receipt statuses and when to use Retry or Re-issue",
    summary:
      "What each tax document status means and what to do when a receipt does not come out.",
    body: [
      {
        type: "p",
        text: "In “Electronic invoicing”, the “Tax documents” list shows the branch's receipts and credit notes. You can filter by status, type, folio and dates.",
      },
      {
        type: "list",
        items: [
          "“Pending”: it is queued and retries by itself.",
          "“Issued”: it already has a folio. “View receipt” opens the PDF (on a credit note, “View credit note”).",
          "“Rejected”: the provider or the SII did not accept it.",
          "“Needs retry”: automatic issuing ran out of attempts and you need to act.",
        ],
      },
      {
        type: "list",
        items: [
          "“Retry”: sends the same document again.",
          "“Retry all”: appears at the top, under “OpenFactura provider”, when some documents need a retry. It queues them again; the ones that can no longer be retried are left for “Re-issue”.",
          "“Re-issue”: only on rejected receipts or those that need review. It voids the receipt and creates a new one. It asks you to confirm with “Confirm re-issue”.",
        ],
      },
      {
        type: "warning",
        text: "If you see “This document is too old to retry automatically”, first check your OpenFactura panel to see if the receipt already exists. If it does not, use “Re-issue”.",
      },
      {
        type: "tip",
        text: "On the Overview, “Needs attention” counts receipts that “failed or need review”. A credit note waits until its receipt is “Issued”.",
      },
    ],
    keywords: [
      "pending receipt",
      "rejected receipt",
      "needs retry",
      "re-issue",
      "retry all",
      "folio",
      "credit note",
      "paid bill without receipt",
      "tax documents",
    ],
    related: [
      "admin-payments.invoicing-connect",
      "admin-payments.refunds-policy",
    ],
    routes: ["/admin/invoicing"],
  },
  {
    id: "admin-payments.printers-setup",
    audience: ["admin"],
    category: "printing",
    title: "How to add a kitchen ticket printer and test it",
    summary:
      "Register the printer, assign its stations and print a test to see how it looks.",
    body: [
      {
        type: "p",
        text: "Each order prints one ticket per station, and each printer prints the stations you assign to it. The kitchen board keeps working even if a printer fails.",
      },
      {
        type: "steps",
        items: [
          "In the Administration menu, open “Printers”. If you administer several branches, choose the “Branch”. Press “Add printer”.",
          "Type the “Name” and choose “How it connects”: “Simulated (no paper)”, “Computer or browser”, “Android tablet” or “Network printer (connected by the server)”.",
          "Choose the “Paper width”. If the ñ or accents print wrong, change “Special characters (ñ and accents)” under “Advanced options”.",
          "Check the “Stations it prints”. If it also prints the customer bill and receipts, turn on “Prints bills and receipts”.",
          "Press “Save”. Then, on the printer card, use “Print test” or “View ticket”.",
        ],
      },
      {
        type: "list",
        items: [
          "“Simulated (no paper)”: prints no paper. Useful to test and see how the ticket looks.",
          "“Computer or browser”: a computer with the kitchen screen open prints on its default printer.",
          "“Android tablet”: the tablet running the Sazono app prints over the network or Bluetooth. Under “Tablet connection” choose “Network (IP and port)” or “Bluetooth” (with Bluetooth, pair the printer first in the tablet settings).",
          "With “Network printer (connected by the server)”, or with “Android tablet” and “Network (IP and port)”, type the printer's “IP address” on your local network (for example 192.168.1.50) and the “Port” (from 9100 to 9110).",
        ],
      },
      {
        type: "tip",
        text: "“Network printer (connected by the server)” only appears if the Sazono server has direct network printing enabled, and it only works if the server can reach your local network. Otherwise use “Android tablet”. Tablet and computer printers need a paired device.",
      },
      {
        type: "warning",
        text: "Deleting a printer also deletes its whole print history. To keep it, deactivate the printer: under “Edit”, uncheck “Printer active”. A printer with pending tickets cannot be deleted.",
      },
    ],
    keywords: [
      "add printer",
      "kitchen printer",
      "ticket printer",
      "thermal printer",
      "print test",
      "simulated printer",
      "ñ and accents",
      "paper width",
      "stations",
      "network printer",
      "printer ip address",
      "bluetooth",
      "customer bill",
    ],
    related: [
      "admin-payments.printers-pairing",
      "admin-payments.printers-not-printing",
      "admin-payments.printers-station-codes",
    ],
    routes: ["/admin/impresion"],
  },
  {
    id: "admin-payments.printers-pairing",
    audience: ["admin"],
    category: "printing",
    title: "How to pair a tablet or a computer to print",
    summary:
      "Generate a code under Printers and enter it on the machine's kitchen screen.",
    body: [
      {
        type: "steps",
        items: [
          "Open “Printers”, go to the “Devices” tab and press “Pair device”.",
          "Type the “Device name”, choose the “Machine type” (“Android tablet” or “Computer or browser”) and check the “Printers it serves”.",
          "Press “Generate code”. A 6-digit code appears; it works only once, expires after 10 minutes and is not shown again.",
          "On the machine, sign in, open the kitchen screen and tap the printer icon “Set up printing on this screen”. “This screen prints” opens.",
          "Type the code in “Pairing code” and press “Pair”. You will see “Device paired”.",
        ],
      },
      {
        type: "p",
        text: "Under “Printers it serves” only compatible printers appear: a tablet serves “Android tablet” and “Computer or browser” printers; a computer serves only “Computer or browser” ones. If none appears, first create the printer in the “Printers” tab.",
      },
      {
        type: "p",
        text: "If you see “The code is not valid or has expired”, generate another one with “New code”. “Revoke” unpairs the machine and it stops printing immediately; it asks you to confirm with “Revoke device”. To use it again you will have to pair it again.",
      },
      {
        type: "tip",
        text: "On a computer, to print without a dialog open Chrome with the --kiosk-printing flag and keep the thermal printer as the default one. On the tablet, keep the app open and the screen on.",
      },
    ],
    keywords: [
      "pair device",
      "pairing code",
      "kitchen tablet",
      "this screen prints",
      "print devices",
      "revoke device",
      "kiosk printing",
      "print from computer",
    ],
    related: [
      "admin-payments.printers-setup",
      "admin-payments.printers-not-printing",
    ],
    routes: ["/admin/impresion", "/staff/printing"],
  },
  {
    id: "admin-payments.printers-not-printing",
    audience: ["admin"],
    category: "troubleshooting",
    title: "What to do if a kitchen ticket does not print",
    summary:
      "Check the station, printer, device and history to find out why nothing prints.",
    body: [
      {
        type: "steps",
        items: [
          "In “Printers”, “Stations” tab, check that the station has a printer. If it says “No printer: this station only shows on the kitchen board”, nothing is printed.",
          "In the “Printers” tab, look at the status: “Online”, “Offline”, “Error” or “No data”. If you see “Deactivated”, activate it under “Edit”. If a tablet or a computer prints, check in “Devices” that it is “Online” and has the kitchen screen open.",
          "In “History”, find the ticket: “Queued” is waiting for a machine (if it takes more than 2 minutes, check that the tablet or the computer is open), “Failed” can be sent again with “Retry” and “Printed” already came out. For another copy use “Reprint”.",
          "If the ñ or accents print broken, change “Special characters (ñ and accents)” on the printer and print a test.",
        ],
      },
      {
        type: "warning",
        text: "If you see “The server has direct network printing disabled”, that printer will not print. Use “Android tablet” or “Computer or browser”.",
      },
      {
        type: "tip",
        text: "On the tablet, keep the app open with the screen on and turn off battery saving for Sazono. On the Overview, “Needs attention” warns about printers offline or with failed jobs.",
      },
    ],
    keywords: [
      "not printing",
      "ticket does not come out",
      "printer offline",
      "print error",
      "retry print",
      "reprint",
      "print history",
      "queued",
      "broken accents",
      "kitchen without paper",
    ],
    related: [
      "admin-payments.printers-setup",
      "admin-payments.printers-pairing",
    ],
    routes: ["/admin/impresion", "/staff/kitchen"],
  },
  {
    id: "admin-payments.printers-station-codes",
    audience: ["admin"],
    category: "printing",
    title: "How to change the code and numbering of kitchen tickets",
    summary:
      "Choose each station's code and the hour the business day starts, which restarts the numbering.",
    body: [
      {
        type: "p",
        text: "Each ticket prints with a number like #01-023. The 01 is the station code and the 023 is the 23rd ticket of that station in the business day. Numbering starts at 1 each day and is never repeated.",
      },
      {
        type: "steps",
        items: [
          "Open “Printers” and go to the “Stations” tab.",
          "On the station you want, type the “Code”: 1 to 4 letters or numbers, for example PZ or BAR. If you leave it empty, it is assigned automatically (01, 02...).",
          "Open “Prints on” and check the printers where that station prints.",
          "Press “Save station”. The new code applies to new tickets.",
        ],
      },
      {
        type: "p",
        text: "Further down, under “Business day”, choose the “Hour the day starts” and press “Save hour”. When a new business day starts, the numbering goes back to 1.",
      },
      {
        type: "tip",
        text: "If two stations use the same code you will see “Another station in this branch already uses that code”. A venue that closes after midnight should pick an early-morning hour.",
      },
    ],
    keywords: [
      "ticket number",
      "station code",
      "change numbering",
      "business day",
      "cut-off hour",
      "repeated ticket number",
      "restart numbering",
      "stations",
    ],
    related: [
      "admin-payments.printers-setup",
      "admin-payments.printers-not-printing",
    ],
    routes: ["/admin/impresion"],
  },
  {
    id: "admin-payments.refunds-policy",
    audience: ["admin"],
    category: "payments",
    title: "Who can refund and how refunds work",
    summary:
      "Rules by role and by payment method: cash, Mercado Pago, Transbank and manual refunds.",
    body: [
      {
        type: "p",
        text: "Refunds are made from “Reports”, “Closing by bill” tab: open the bill and, under “Payments”, press “Refund” on the payment. You can refund “By amount” or “By product”, always with a reason. To refund the tip too, check “Refund tip”.",
      },
      {
        type: "list",
        items: [
          "Administrator: can refund any paid payment.",
          "Cashier: only cash collected today. Every refund asks for an administrator's PIN, unless the branch sets a daily limit: up to that amount accumulated in a day they refund without a PIN and above it they need one.",
          "Supervisor and waiter: cannot refund.",
        ],
      },
      {
        type: "list",
        items: [
          "Cash: it is recorded and the cash is handed to the customer.",
          "Mercado Pago and Transbank: Sazono returns the money from the gateway account. If it stays “Processing”, it resolves on its own. Transbank can take business days and an installment payment can only be refunded in full.",
          "Other methods, such as a card charged with a terminal: only an administrator can use “Record manual refund”. Sazono notes it and you return the money outside Sazono.",
        ],
      },
      {
        type: "warning",
        text: "If a gateway refund fails, an administrator can use “Retry” or “Register as manual”. Use the second only if you already returned the money: if the gateway also refunds, the customer gets the money twice.",
      },
      {
        type: "tip",
        text: "If you see the “Chargeback” badge on a payment, the customer disputed it with their bank or card.",
      },
    ],
    keywords: [
      "refund",
      "give money back",
      "who can refund",
      "manual refund",
      "gateway refund",
      "daily limit",
      "tip",
      "chargeback",
      "cancel payment",
    ],
    related: [
      "admin-payments.cash-settings",
      "admin-payments.invoicing-states",
      "admin-payments.payment-health",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "admin-payments.cash-settings",
    audience: ["admin"],
    category: "cash",
    title:
      "How to set up the cash register, the refund limit and discounts without PIN",
    summary:
      "Per-branch settings: require an open cash register, the cashier's daily refund limit and the discount threshold.",
    body: [
      {
        type: "steps",
        items: [
          "In the Administration menu, open “Branches” and press “Edit branch” on the branch you want to adjust.",
          "In “Cash drawer and refunds”, turn on “Require an open cash session” so cash can only be taken, moved or refunded with an open register.",
          "Turn on “Let cashiers refund without a PIN up to a daily limit” and type the “Daily limit per cashier without a PIN (CLP)”. Up to that amount accumulated in a day, the cashier refunds without a PIN; above it, they need an administrator's PIN. Without this option (no limit set) every cashier refund asks for an administrator's PIN.",
          "In “Discounts”, set “Discount without PIN up to (%)” or “($)”. Above that discount accumulated on a bill, an administrator's PIN is requested. Leave it empty to not use the threshold. A full courtesy always asks for it.",
          "Press “Save changes”. If you changed the cash register, refunds or discounts, confirm the “Confirm branch changes” notice.",
        ],
      },
      {
        type: "warning",
        text: "If you turn off “Require an open cash session”, cash collected without a register is not part of any cash count. Waiters cannot open a cash register.",
      },
      {
        type: "tip",
        text: "The limit's day is counted from the “Hour the business day starts”. “Refund the tip by default” only sets the default checkbox when refunding. If you do not see “Edit branch”, ask an administrator of that branch to do it.",
      },
    ],
    keywords: [
      "require open cash session",
      "mandatory cash register",
      "refund limit",
      "daily limit",
      "discount without pin",
      "discount threshold",
      "administrator pin",
      "courtesy",
      "branch settings",
    ],
    related: ["admin-payments.refunds-policy", "admin-payments.payment-health"],
    routes: ["/admin/branches"],
  },
  {
    id: "admin-payments.platform-fee",
    audience: ["admin"],
    category: "payments",
    title: "Where can I see Sazono's monthly fee",
    summary:
      "What Sazono calculates each month and why that statement does not appear in your panel.",
    body: [
      {
        type: "p",
        text: "Sazono charges a platform fee once a month on your net sales, not on each transaction. The price published on the Sazono site is 1% monthly. Your restaurant's percentage is set by Sazono.",
      },
      {
        type: "p",
        text: "Net sales are what was collected in the month, without tips, minus the refunds made that month. You pay the Mercado Pago and Transbank fees directly to each provider.",
      },
      {
        type: "p",
        text: "The monthly statement is issued and managed by Sazono. It does not appear in the restaurant panel, not even for the owner. If you have questions about an amount, contact Sazono.",
      },
    ],
    keywords: [
      "sazono fee",
      "1%",
      "monthly charge",
      "statement",
      "sazono invoice",
      "net sales",
      "how much does sazono charge",
      "price",
    ],
    related: ["admin-payments.refunds-policy"],
    routes: ["/admin/payments"],
  },
];

export default articles;
