import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "cashier.open-cash-register",
    audience: ["cashier"],
    category: "cash",
    title: "How to open your register before taking cash",
    summary:
      "Open your register with the opening float when your shift starts. By default, without an open register you cannot take cash payments.",
    body: [
      {
        type: "p",
        text: "Your register is your cash shift. The cash you collect and your cash in and out are recorded on it until you close it.",
      },
      {
        type: "steps",
        items: [
          "On “Floor & tables”, tap the “My register” card. You can also open “Cash register” in the menu.",
          "Check the “Register name”. If you leave it empty, “Caja 1” is used.",
          "Count the cash your shift starts with and enter it in “Opening float”. If there is no float, enter 0.",
          "Tap “Open register”. You will see “Register opened.”",
        ],
      },
      {
        type: "p",
        text: "Only cashiers, supervisors and admins can open a cash register. At each branch, each person can have only one register open, and the same register name cannot be open for two people at once.",
      },
      {
        type: "tip",
        text: "If you see “That cash register is already open by another cashier.”, change the “Register name”, for example to “Caja 2”.",
      },
      {
        type: "warning",
        text: "By default you need your register open to take cash. If you do not have one, the charge screen shows “Open your cash register to take cash payments.” and the “Go to Cash register” link. Your administrator can turn this off with “Require an open cash session”. In that case, cash collected without a register is not part of any register's cash count.",
      },
    ],
    keywords: [
      "open register",
      "open cash drawer",
      "opening float",
      "starting cash",
      "starting float",
      "start shift",
      "shift start",
      "register open",
      "cannot take cash",
      "will not let me take cash",
      "open your cash register",
      "go to cash register",
      "Caja 1",
      "require open cash session",
      "register already open by another cashier",
      "till",
    ],
    related: [
      "cashier.charge-a-bill",
      "cashier.cash-movements",
      "cashier.close-cash-register",
    ],
    routes: ["/staff/caja", "/staff"],
    tour: "caja",
  },
  {
    id: "cashier.charge-a-bill",
    audience: ["cashier"],
    category: "payments",
    title: "How to charge a bill",
    summary:
      "Choose the amount and the payment method, then register the payment. You can charge the whole bill or part of it.",
    body: [
      {
        type: "p",
        text: "Charge from the table's bill or from the “Virtual table” view.",
      },
      {
        type: "steps",
        items: [
          "Open the bill and tap “Charge”.",
          "In “Amount”, keep the balance or enter what this person pays. Tap “Full amount” to go back to the balance.",
          "In “Payment method”, choose “Cash”, “Debit”, “Credit”, “Transfer”, “Voucher”, “MACH” or “Other”.",
          "If it applies, add the tip.",
          "For cash, enter “Cash received (optional)” to see the change. Tap “Exact” if they paid the exact amount.",
          "Tap “Register payment”.",
        ],
      },
      {
        type: "p",
        text: "With those methods, Sazono only records the payment: it does not charge the card or move the transfer for you. If your branch has a card terminal, choose “Card (terminal)” to charge from Sazono.",
      },
      {
        type: "p",
        text: "When you finish, you will see whether the bill is fully paid or how much is still pending.",
      },
      {
        type: "warning",
        text: "If you see “We could not confirm whether the payment was recorded. Check the bill balance before retrying.”, check the bill balance before trying again. That way you do not charge twice.",
      },
    ],
    keywords: [
      "charge",
      "take payment",
      "pay bill",
      "register payment",
      "payment method",
      "change",
      "cash received",
      "partial payment",
      "charge table",
      "charge virtual table",
      "remaining balance",
      "pay by debit",
      "pay by credit",
      "pay by transfer",
      "we could not confirm whether the payment was recorded",
    ],
    related: [
      "cashier.tips",
      "cashier.card-terminal-charge",
      "cashier.split-payments",
      "cashier.open-cash-register",
    ],
    routes: ["/staff"],
  },
  {
    id: "cashier.tips",
    audience: ["cashier"],
    category: "payments",
    title: "How to add the tip when you charge",
    summary:
      "The tip is voluntary and is added to the amount you charge. Use the percentage buttons or type the value.",
    body: [
      {
        type: "steps",
        items: [
          "When charging, tap a percentage or “No tip”.",
          "If the customer gives another value, enter it in pesos in “Tip (optional)”.",
          "Check “Total to charge”. It adds the amount and the tip.",
        ],
      },
      {
        type: "p",
        text: "Your administrator sets the percentages for the branch. If no others were set, the buttons are “No tip”, 5% and 10%. If a suggested tip was set, the field already comes with that value and you can change it.",
      },
      {
        type: "list",
        items: [
          "The tip cannot be higher than the amount you charge.",
          "If it goes over 30% of the amount, Sazono asks you to confirm with “Check tip”. If the value is right, tap “Yes, it is correct”.",
        ],
      },
      {
        type: "tip",
        text: "For cash, the tip counts in your register: it is part of “Cash sales (including tips)” and of the “Expected cash”.",
      },
    ],
    keywords: [
      "tip",
      "suggested tip",
      "no tip",
      "tip percentage",
      "check tip",
      "tip too high",
      "remove tip",
      "gratuity",
      "10%",
      "charge with tip",
    ],
    related: ["cashier.charge-a-bill", "cashier.card-terminal-charge"],
    routes: ["/staff"],
  },
  {
    id: "cashier.card-terminal-charge",
    audience: ["cashier"],
    category: "payments",
    title: "How to charge with the card terminal",
    summary:
      "Send the charge to the terminal, wait for the customer and check the result: approved, declined, cancelled or expired.",
    body: [
      {
        type: "p",
        text: "The “Card (terminal)” option only appears if your branch has an active terminal.",
      },
      {
        type: "steps",
        items: [
          "When charging, set the “Amount” and the tip. In “Payment method” choose “Card (terminal)” and tap “Continue”.",
          "Choose the “Terminal”. If there is only one, it is already selected.",
          "Check the amount that will be sent to the terminal and tap “Send to terminal”.",
          "Ask the customer to pay on the terminal. You will see “Waiting for the customer” and the “Time left”.",
        ],
      },
      {
        type: "list",
        items: [
          "“Payment approved”: the payment is recorded. Tap “Done”.",
          "“The payment was declined”, “The charge was cancelled” or “The customer did not pay in time”: nothing was charged. Tap “Try again” or “Back”.",
          "“We do not know if the card was charged”: read the article about uncertain charges.",
        ],
      },
      {
        type: "p",
        text: "To stop a charge that is still waiting for the customer, tap “Cancel charge”. If the terminal already took the charge, cancel it on the terminal itself.",
      },
      {
        type: "p",
        text: "While you wait for the customer you cannot close the window. If you reload the screen, open the charge for that bill again: on a virtual table you will see “Terminal charge in progress” and the “Continue charge” button.",
      },
      {
        type: "warning",
        text: "While a terminal charge is in progress, the bill does not accept another charge. If the terminal is busy or does not respond, check it before trying again.",
      },
    ],
    keywords: [
      "terminal",
      "pos",
      "card",
      "charge by card",
      "card machine",
      "card reader",
      "send to terminal",
      "waiting for the customer",
      "payment declined",
      "charge cancelled",
      "cancel charge",
      "terminal not responding",
    ],
    related: [
      "cashier.card-terminal-unknown",
      "cashier.charge-a-bill",
      "cashier.tips",
    ],
    routes: ["/staff"],
  },
  {
    id: "cashier.card-terminal-unknown",
    audience: ["cashier"],
    category: "troubleshooting",
    title: "What to do if the terminal says “We do not know if the card was charged”",
    summary:
      "The terminal did not confirm the result. Do not charge again: check the receipt and record what happened with an administrator's approval.",
    body: [
      {
        type: "p",
        text: "This happens when the terminal does not confirm whether the customer paid. Until you resolve it, the bill does not accept other charges or discounts.",
      },
      {
        type: "warning",
        text: "Do not charge again yet. You could charge the customer twice.",
      },
      {
        type: "steps",
        items: [
          "Check the receipt and the terminal screen.",
          "Choose “The customer was not charged” or “The customer was charged (I have the receipt)”.",
          "If it was charged, enter the “Receipt operation number”, choose the “Card type” and enter the “Last 4 digits”. All three are required.",
          "Tap “Confirm result”.",
          "When “Administrator approval required” appears, choose the “Administrator” and ask them to enter their PIN in “Administrator PIN”. Then tap “Confirm result” again.",
        ],
      },
      {
        type: "p",
        text: "With “The customer was not charged”, the charge is cancelled and you can charge again. With “The customer was charged”, the payment is recorded as manually confirmed. If you are an administrator, you do not need another person's PIN.",
      },
      {
        type: "tip",
        text: "If you see “There are no administrators with a PIN set up in this branch.”, tell an administrator so they can set up their PIN.",
      },
    ],
    keywords: [
      "uncertain charge",
      "unknown result",
      "we do not know if the card was charged",
      "terminal no response",
      "terminal froze",
      "receipt",
      "operation number",
      "confirm result",
      "double charge",
      "bill blocked by terminal",
    ],
    related: ["cashier.card-terminal-charge", "cashier.approval-pin"],
    routes: ["/staff"],
  },
  {
    id: "cashier.split-payments",
    audience: ["cashier"],
    category: "payments",
    title: "How to charge a bill between several people",
    summary:
      "Charge in parts with partial amounts, or create a split so each person pays from their phone.",
    body: [
      {
        type: "p",
        text: "Option 1: charge in parts. Each person can pay with a different method.",
      },
      {
        type: "steps",
        items: [
          "Tap “Charge” on the bill.",
          "In “Amount” enter what the first person pays, choose their “Payment method” and tap “Register payment”.",
          "Repeat for each person. Each time you will see how much is still pending, until it reaches zero.",
        ],
      },
      {
        type: "p",
        text: "Option 2: “Split bill”, so each person pays their share from their phone.",
      },
      {
        type: "steps",
        items: [
          "Tap “Split bill”.",
          "In “Split between how many people?” enter a number from 2 to 20 and tap “Split evenly”. You can also edit each person's name and amount.",
          "The parts must add up to the pending total. Tap “Create split”.",
          "On each person's row, copy their payment link, show their QR code or share it. You will see how many people have already paid.",
        ],
      },
      {
        type: "warning",
        text: "Adding items, applying a discount or taking a partial payment cancels the unpaid shares. If that happens, tap “Cancel split” and create a new one.",
      },
      {
        type: "tip",
        text: "“Split bill” only appears if your branch has it turned on. If the venue does not accept QR payments yet, customers see a notice asking staff to collect their share. In that case use option 1.",
      },
    ],
    keywords: [
      "split bill",
      "split the bill",
      "split payment",
      "mixed payment",
      "pay in parts",
      "everyone pays their own",
      "pay separately",
      "split evenly",
      "payment link",
      "payment QR",
      "partial payment",
    ],
    related: [
      "cashier.charge-a-bill",
      "cashier.customer-pays-online",
      "cashier.discounts",
    ],
    routes: ["/staff"],
  },
  {
    id: "cashier.customer-pays-online",
    audience: ["cashier"],
    category: "payments",
    title: "What to do when the customer pays from their phone",
    summary:
      "If your venue accepts QR payments, customers can pay on their own. Check the balance before charging and do not charge twice.",
    body: [
      {
        type: "p",
        text: "If your venue has QR payments on, the customer can pay their bill from their phone. You do not charge that payment: Sazono records it and the balance goes down.",
      },
      {
        type: "steps",
        items: [
          "Before charging a table, open the bill and check the “Remaining balance” (“Remaining” on a virtual table).",
          "Charge only that balance. If it is already zero, the bill is paid.",
          "If it is not zero, charge what is missing the usual way.",
        ],
      },
      {
        type: "p",
        text: "If the venue does not accept QR payments yet, the customer sees “This venue does not accept QR payments yet. Ask staff for the bill to pay.” In that case, charge them yourself.",
      },
      {
        type: "warning",
        text: "If the customer says they paid and the balance does not go down, do not charge again. A QR payment can take a few minutes to be confirmed. Wait and check the balance again. If it stays the same, ask for their bank receipt and tell an administrator.",
      },
      {
        type: "tip",
        text: "If you see “A payment is already in progress for this bill.”, wait a few seconds and try again. If you see “Someone else already collected part of this bill.”, check the current balance before charging.",
      },
    ],
    keywords: [
      "QR payment",
      "online payment",
      "customer paid from phone",
      "payment not showing",
      "paid but still pending",
      "double charge",
      "pay at the table",
      "someone else already collected",
    ],
    related: ["cashier.charge-a-bill", "cashier.split-payments"],
    routes: ["/staff"],
  },
  {
    id: "cashier.discounts",
    audience: ["cashier"],
    category: "payments",
    title: "How to apply a discount to a bill",
    summary:
      "Choose whether it applies to the whole bill or to one line, then set the value and the reason. Large discounts need an administrator's PIN.",
    body: [
      {
        type: "p",
        text: "You can apply discounts only on open or partially paid bills.",
      },
      {
        type: "steps",
        items: [
          "Open the bill and tap “Discount”.",
          "In “New discount”, choose in “Apply to” either “Whole bill” or a line.",
          "Choose the “Discount type”, “Percent” or “Amount ($)”, and enter the “Value”.",
          "Choose a “Reason” and write the “Reason details” (at least 3 characters).",
          "Check “New total” and “Left to pay”. Tap “Apply discount”.",
        ],
      },
      {
        type: "p",
        text: "The whole bill can have one discount, and each line can have one too. If there is already one in that place, void it first. A discount cannot be higher than what is left to collect.",
      },
      {
        type: "p",
        text: "If it goes over the branch limit, you will see “Approval required” and an administrator must enter their PIN.",
      },
      {
        type: "p",
        text: "To void, tap “Void”, write the “Reason for voiding” (at least 3 characters) and tap “Confirm void”. As a cashier you can only void discounts you applied yourself that did not need approval. For the others, ask a supervisor.",
      },
      {
        type: "warning",
        text: "You cannot change discounts if the bill already has refunds, has a split with payments, or has a card terminal charge in progress.",
      },
    ],
    keywords: [
      "discount",
      "markdown",
      "courtesy",
      "comp",
      "promotion",
      "void discount",
      "percent discount",
      "amount discount",
      "approval required",
      "line discount",
    ],
    related: ["cashier.approval-pin", "cashier.split-payments"],
    routes: ["/staff"],
  },
  {
    id: "cashier.approval-pin",
    audience: ["cashier"],
    category: "payments",
    title: "When an administrator's PIN is needed and how to use it",
    summary:
      "Some discounts, refunds and uncertain charges need an administrator to approve with their PIN.",
    body: [
      {
        type: "p",
        text: "The PIN protects sensitive actions. Sazono asks for it in these cases:",
      },
      {
        type: "list",
        items: [
          "Discounts that, added up on the bill, go over the branch limit. Your administrator sets it and by default it is 10% of the bill. Taking the bill down to zero (a full courtesy) always asks for a PIN.",
          "Refunds: all of them if your branch has no daily limit; if it has one, only those that go over your limit.",
          "Uncertain terminal charges, when we do not know if the card was charged.",
        ],
      },
      {
        type: "steps",
        items: [
          "When the approval notice appears, choose the “Administrator” (“Admin” when refunding).",
          "Ask them to enter their PIN in “Administrator PIN” (“Admin PIN” when refunding).",
          "Finish the action as usual.",
        ],
      },
      {
        type: "p",
        text: "The approver must be an active administrator of the branch with a PIN set up, and it cannot be you. If you are an administrator, these actions do not ask for approval. If an administrator's PIN gets locked, choose another one.",
      },
      {
        type: "warning",
        text: "Never ask for or write down another person's PIN: the administrator types it. After 5 failed attempts in 15 minutes, Sazono blocks new attempts and shows a countdown. Wait, or ask an administrator to do the action directly.",
      },
    ],
    keywords: [
      "PIN",
      "administrator PIN",
      "approval",
      "authorize",
      "approval required",
      "PIN locked",
      "wrong PIN",
      "too many attempts",
      "discount limit",
    ],
    related: [
      "cashier.discounts",
      "cashier.refunds",
      "cashier.card-terminal-unknown",
    ],
    routes: ["/staff", "/admin/reports"],
  },
  {
    id: "cashier.refunds",
    audience: ["cashier"],
    category: "payments",
    title: "How to record a refund",
    summary:
      "As a cashier you can refund cash payments collected today. An administrator records the other methods.",
    body: [
      {
        type: "steps",
        items: [
          "Open “My sales” and, in “Payments” or “Closing by bill”, tap the bill.",
          "On the payment you want to return, tap “Refund”.",
          "Choose “By amount” or “By product” and set how much to return. In “By amount”, “All” fills the maximum.",
          "If you want to return the tip, tick “Refund tip”. Depending on the branch, it may already be ticked.",
          "Choose the “Reason” and write the “Reason details” (at least 3 characters). It is kept in the audit log.",
          "Tap “Refund” and hand the customer the cash shown on the screen.",
        ],
      },
      {
        type: "list",
        items: [
          "You can only refund cash collected today. For other methods or earlier days, ask an administrator.",
          "If your branch has no daily limit, every refund asks for an administrator's PIN. If it has one, only a refund over it does, and the screen shows how much you have left.",
          "If “Require an open cash session” is on, you need your register open. The cash refund stays in your register as “Cash refunds”.",
          "A refund returns the money but does not reopen the bill: it stays paid.",
          "To give the customer a slip, tap “Print refund receipt”.",
        ],
      },
      {
        type: "warning",
        text: "If the screen says “The order is still active”, tell the kitchen. Depending on the order's status, it may offer you “Cancel order and notify kitchen”. That cancels all the active orders on that bill, not only the one you refunded.",
      },
    ],
    keywords: [
      "refund",
      "return money",
      "give money back",
      "refund payment",
      "cash refund",
      "void payment",
      "reverse charge",
      "charged by mistake",
      "overcharged",
      "daily limit",
      "refund tip",
      "cashier error",
      "duplicate charge",
    ],
    related: [
      "cashier.approval-pin",
      "cashier.cash-movements",
      "cashier.my-sales",
      "cashier.receipts-and-boletas",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "cashier.cash-movements",
    audience: ["cashier"],
    category: "cash",
    title: "How to record cash in or cash out",
    summary:
      "Record cash that enters or leaves your register without being a sale, for example when paying a supplier.",
    body: [
      {
        type: "steps",
        items: [
          "Open “Cash register” and tap “Cash in / out”.",
          "In “Type” choose “Cash out” or “Cash in”.",
          "Enter the “Amount” in whole pesos.",
          "Enter the “Reason”. It is required and needs at least 3 characters.",
          "Tap “Save movement”. You will see “Movement recorded.”",
        ],
      },
      {
        type: "p",
        text: "A cash out cannot exceed the cash available. The screen shows “Available in the drawer” and, if you go over, “The cash-out exceeds the cash available in the drawer.”",
      },
      {
        type: "p",
        text: "Cash in adds and cash out subtracts in your register's “Expected cash”. You will see each movement in your register's list.",
      },
      {
        type: "tip",
        text: "Record the movement right away. If you do not, your count will not match the “Expected cash”.",
      },
      {
        type: "p",
        text: "Do not record cash refunds by hand: they are added to your register on their own as “Cash refunds”. The “Cash in / out” button appears when your register is open.",
      },
    ],
    keywords: [
      "cash in",
      "cash out",
      "take money out of the register",
      "pay a supplier",
      "register movement",
      "cash movement",
      "withdrawal",
      "add cash",
      "add cash to the register",
    ],
    related: ["cashier.open-cash-register", "cashier.close-cash-register"],
    routes: ["/staff/caja"],
  },
  {
    id: "cashier.close-cash-register",
    audience: ["cashier"],
    category: "cash",
    title: "How to close your register at the end of your shift",
    summary:
      "Count the cash, enter it and close. Sazono compares what you counted with what was expected and shows the difference.",
    body: [
      {
        type: "steps",
        items: [
          "Finish any charges in progress.",
          "Open “Cash register” and tap “Close register”.",
          "Count the cash in the drawer. Enter it in “Counted cash”, or tap “Count by bills and coins”.",
          "Look at the difference notice: “Balanced: no difference.” or “Difference of…”, where a negative value means short.",
          "If there is a difference, write the “Note or reason (required)” (at least 3 characters).",
          "Tap “Close register”. In the notice you will see “Expected”, “Counted” and “Difference”. Tap “Close register” again to confirm.",
        ],
      },
      {
        type: "p",
        text: "Expected cash is the “Opening float” plus cash sales with tips and cash in, minus cash out and cash refunds. When you finish, you will see whether it balanced, the cash was short or it was over.",
      },
      {
        type: "warning",
        text: "A closing cannot be reopened. If bills are still open, they stay open and are collected in the next register. Sazono does not close your register on its own: if you forget, a supervisor or administrator can do a “Force close”.",
      },
      {
        type: "tip",
        text: "In “Cash register”, “My registers” shows your previous closings. After closing, check your “Daily Z” in “My sales”.",
      },
    ],
    keywords: [
      "close register",
      "register closing",
      "close shift",
      "end of day",
      "cash count",
      "balance the register",
      "counted cash",
      "register difference",
      "register does not balance",
      "short",
      "over",
      "bills and coins",
      "force close",
    ],
    related: [
      "cashier.open-cash-register",
      "cashier.cash-movements",
      "cashier.my-sales",
    ],
    routes: ["/staff/caja"],
  },
  {
    id: "cashier.my-sales",
    audience: ["cashier"],
    category: "reports",
    title: "How to see your sales and your cash closing for today",
    summary:
      "“My sales” shows only the payments you registered today. Use it to review your shift.",
    body: [
      {
        type: "p",
        text: "Open “My sales” in the menu. The screen is titled “My register” and says: “Your payments for today. You only see the payments you registered.”",
      },
      {
        type: "list",
        items: [
          "“Closing by bill” and “Payments”: your charges. Tap a bill to see its detail.",
          "“Breakdowns”: your sales by “Payment method”, “Cashier” or “Hour and day”.",
          "“Refunds” and “Tips”: other views of your day.",
          "“Daily Z”: the summary of your day, with your cash closing.",
        ],
      },
      {
        type: "p",
        text: "In “Daily Z”, “My cash closing” shows “Cash sales”, “Cash in”, “Cash out”, “Refunds”, “Other” and the “Expected cash”. To get it on paper, tap “Print” or “Send to receipt printer”.",
      },
      {
        type: "warning",
        text: "The “Expected cash” in “Daily Z” does not add the opening float. Your register closing does, so the two values can differ.",
      },
      {
        type: "p",
        text: "The business day starts at the hour your administrator sets, 4:00 a.m. by default, not at midnight.",
      },
      {
        type: "tip",
        text: "If you are also a supervisor or administrator, the menu says “Reports” instead of “My sales”.",
      },
    ],
    keywords: [
      "my sales",
      "my register",
      "sales of the day",
      "how much did I sell today",
      "my payments",
      "daily z",
      "z report",
      "shift summary",
      "expected cash",
      "register report",
    ],
    related: ["cashier.close-cash-register", "cashier.refunds"],
    routes: ["/admin/reports"],
  },
  {
    id: "cashier.receipts-and-boletas",
    audience: ["cashier"],
    category: "payments",
    title: "What the bill, the receipt and the boleta are",
    summary:
      "“Print bill” is not a tax document. The boleta (electronic receipt) is issued when the bill is paid if your venue has electronic invoicing.",
    body: [
      {
        type: "list",
        items: [
          "“Print bill”: the bill for the customer while it is open or partially paid. It includes a voluntary suggested tip. It is not a boleta or a payment receipt.",
          "“Print receipt”: appears once there are payments. It is a payment receipt. If there is no boleta, it says it is not a tax document.",
        ],
      },
      {
        type: "p",
        text: "If electronic invoicing is on, when the bill is paid the “Electronic receipt” section appears with its folio. It can take a few seconds. Tap “View receipt” to open and print it.",
      },
      {
        type: "p",
        text: "With electronic invoicing on, Sazono issues electronic receipts (boletas) and credit notes on refunds. It does not issue invoices (facturas). If a customer asks for an invoice, check with your administrator.",
      },
      {
        type: "warning",
        text: "If a boleta shows “Rejected” or “Needs retry”, tell an administrator. Only they can use “Retry” or “Re-issue”. A boleta failure never blocks the charge.",
      },
      {
        type: "tip",
        text: "If you see “There is no receipt printer.”, ask an administrator to mark a receipt printer.",
      },
    ],
    keywords: [
      "boleta",
      "electronic receipt",
      "receipt",
      "print bill",
      "print receipt",
      "pre-bill",
      "boleta not printing",
      "boleta rejected",
      "invoice",
      "factura",
      "folio",
      "tax document",
      "credit note",
    ],
    related: ["cashier.charge-a-bill", "cashier.refunds"],
    routes: ["/staff"],
  },
];

export default articles;
