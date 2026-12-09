import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "diner.view-menu",
    audience: ["diner"],
    category: "getting-started",
    title: "How to see the menu with your table's QR code",
    summary:
      "Scan your table's code, browse the menu, search for dishes and change the language.",
    body: [
      {
        type: "p",
        text: "You don't need to download anything or create an account. Scan the QR code on your table with your phone's camera and the venue's menu opens.",
      },
      {
        type: "steps",
        items: [
          "At the top you'll see the venue's name and “Table” with your table code.",
          "Tap a category in the bar to jump to that part of the menu.",
          "Type in the “Search dish, drink or ingredient” field to find what you want.",
          "Under “Filter by diet or allergens” pick options like “Vegetarian” or “Gluten-free”. Only the filters that apply to this menu appear; if the venue hasn't labeled its dishes, you won't see this section. “Clear filters” shows everything again.",
          "To change the language, tap “Spanish” or “English” at the top left. You stay at the same table.",
        ],
      },
      {
        type: "p",
        text: "The button at the top right switches between light and dark mode.",
      },
      {
        type: "warning",
        text: "Filters such as “Gluten-free” or “Seafood-free” only hide dishes the venue declared with that allergen. A dish without a label may still appear. If you have an allergy, tell your waiter before ordering.",
      },
      {
        type: "p",
        text: "Dish names show up in the other language only if the venue translated them.",
      },
      {
        type: "p",
        text: "At the bottom of the menu, “Need help?” opens this help.",
      },
    ],
    keywords: [
      "menu",
      "scan qr",
      "qr code",
      "search dish",
      "filters",
      "allergy",
      "allergens",
      "vegan",
      "gluten free",
      "language",
      "spanish",
      "change language",
      "dark mode",
    ],
    related: [
      "diner.place-order",
      "diner.cannot-order-now",
      "diner.qr-not-working",
    ],
    routes: ["/qr"],
  },
  {
    id: "diner.place-order",
    audience: ["diner"],
    category: "orders-and-tables",
    title: "How to place an order from your phone",
    summary:
      "Pick your dishes, review your order and send it. The kitchen starts once payment is confirmed.",
    body: [
      {
        type: "steps",
        items: [
          "Tap “Add” next to the dish. If it has no options, it's added right away and you change the quantity with the + and − buttons.",
          "If the dish has options, a sheet opens. Complete the ones marked “required”: while one is missing you'll see “Choice needed”.",
          "On that sheet you can write a note for the dish, for example “no salt on the meat only”. Tap “Add” to include it.",
          "When you're done, tap “Order” on the bar at the bottom and check quantities and total in “Your order”.",
          "Use “Anything we should know?” to tell us about allergies or changes for the whole order.",
          "Tap “Send order” and confirm with “Send and pay”.",
        ],
      },
      {
        type: "p",
        text: "After you send it, payment opens. The kitchen starts preparing your order once the payment is confirmed. Each order is paid when you send it: if you want something else later, place another order.",
      },
      {
        type: "tip",
        text: "If you close “Your order” or reload the page, your selection stays there as long as you don't close the browser tab.",
      },
      {
        type: "tip",
        text: "If you see “The connection is slow”, first check “Your orders” to see whether the order already went through. That way you won't send it twice.",
      },
      {
        type: "tip",
        text: "If you see “Some prices changed” or “We updated the menu”, review “Your order” and send it again.",
      },
    ],
    keywords: [
      "order",
      "place order",
      "cart",
      "add dish",
      "note",
      "no onion",
      "required options",
      "send order",
      "choice needed",
      "order more",
    ],
    related: [
      "diner.pay-from-phone",
      "diner.order-status",
      "diner.cannot-order-now",
    ],
    routes: ["/qr"],
  },
  {
    id: "diner.pay-from-phone",
    audience: ["diner"],
    category: "payments",
    title: "How to pay for your order or the bill from your phone",
    summary:
      "Choose a tip and a payment method. You can pay later or cancel an unpaid order.",
    body: [
      {
        type: "p",
        text: "For a new order, payment opens by itself when you send it. If it stayed pending, tap “Pay” on the notice at the top; if it failed, tap “Retry”. For the table's bill, tap “View and pay” on the pending balance notice.",
      },
      {
        type: "steps",
        items: [
          "Choose a tip: “No tip”, a percentage or “Custom amount”. Check which option is selected.",
          "Look at the “Total to pay”.",
          "If the venue accepts more than one method, pick one under “Choose how to pay”: “Card with Mercado Pago” or “Webpay (Transbank)”.",
          "With Mercado Pago, enter your card details on the same page.",
          "With Webpay, tap “Continue to Webpay (Transbank)”. We take you to a secure site outside Sazono and then you come back.",
        ],
      },
      {
        type: "list",
        items: [
          "The tip is optional. If you don't see “No tip”, type 0 in “Custom amount”. It can't be more than the amount you're paying, and if you type a very high amount you'll be asked to confirm it in “Check tip”.",
          "“Pay later” closes the sheet without charging you. The notice at the top stays there so you can pay later.",
          "“Cancel order” only appears when paying a new order. It voids the order without paying: you aren't charged and it doesn't reach the kitchen. An unpaid order is also cancelled on its own after about 30 minutes.",
        ],
      },
      {
        type: "warning",
        text: "If you see “This venue does not accept QR payments yet”, you can't pay from your phone. If it was an order, the staff will confirm it and let you know. If it was the bill, ask your waiter for it.",
      },
    ],
    keywords: [
      "pay",
      "payment",
      "tip",
      "card",
      "mercado pago",
      "webpay",
      "transbank",
      "pay the bill",
      "pay later",
      "total to pay",
      "leave a tip",
      "retry payment",
    ],
    related: [
      "diner.split-bill",
      "diner.payment-not-confirmed",
      "diner.receipt",
      "diner.cancel-order",
    ],
    routes: ["/qr"],
  },
  {
    id: "diner.order-status",
    audience: ["diner"],
    category: "orders-and-tables",
    title: "What your order's status means",
    summary: "See which stage each order at your table is in.",
    body: [
      {
        type: "p",
        text: "When there are orders at your table, tap “Your orders” to open the list. It shows the orders of the whole table and refreshes by itself every few seconds.",
      },
      {
        type: "list",
        items: [
          "“Awaiting payment”: only the payment is missing before we start preparing it.",
          "“Payment failed”: the payment didn't go through. You can try again.",
          "“Received”: your order is on its way to the kitchen.",
          "“In the kitchen”: it has reached the kitchen.",
          "“Preparing”: it's being prepared.",
          "“Partly ready”: part of it is ready and on its way.",
          "“Ready”: we'll bring it right over.",
          "“Delivered”: it's on your table.",
          "“Cancelled”: the order was cancelled. If that was a mistake, tell the staff.",
        ],
      },
      {
        type: "p",
        text: "When the table has finished paying and everything is delivered, the list disappears.",
      },
      {
        type: "tip",
        text: "While an order is “Awaiting payment” or “Payment failed” you can tap “Cancel order”. If you already paid and want to change something, talk to your waiter.",
      },
    ],
    keywords: [
      "order status",
      "where is my order",
      "my order is not coming",
      "awaiting payment",
      "payment failed",
      "in the kitchen",
      "preparing",
      "delivered",
      "cancelled",
      "your orders",
    ],
    related: [
      "diner.place-order",
      "diner.pay-from-phone",
      "diner.cancel-order",
      "diner.call-waiter",
    ],
    routes: ["/qr"],
  },
  {
    id: "diner.cancel-order",
    audience: ["diner"],
    category: "orders-and-tables",
    title: "How to cancel an order or change something after sending it",
    summary:
      "You can cancel an order yourself if you haven't paid for it yet. If you already paid, tell your waiter.",
    body: [
      {
        type: "p",
        text: "From your phone you can only cancel an order that isn't paid yet.",
      },
      {
        type: "steps",
        items: [
          "Open “Your orders” and find the order marked “Awaiting payment” or “Payment failed”.",
          "Tap “Cancel order”. It's also on the order's payment sheet.",
          "Confirm with “Yes, cancel order”. If you change your mind, tap “Keep order”.",
        ],
      },
      {
        type: "p",
        text: "Once cancelled, you aren't charged and the order doesn't reach the kitchen. An unpaid order is also cancelled on its own after about 30 minutes.",
      },
      {
        type: "list",
        items: [
          "“A payment is in progress for this order”: wait a few seconds and try again.",
          "“This order can no longer be cancelled”: it was already paid or already cancelled. Check its status in “Your orders”.",
        ],
      },
      {
        type: "warning",
        text: "If the order is already paid (“Received”, “In the kitchen” or later), it can't be cancelled from your phone. Tell your waiter as soon as possible.",
      },
    ],
    keywords: [
      "cancel order",
      "void order",
      "i made a mistake",
      "change order",
      "remove a dish",
      "ordered by mistake",
      "i don't want to pay",
    ],
    related: [
      "diner.order-status",
      "diner.pay-from-phone",
      "diner.call-waiter",
    ],
    routes: ["/qr"],
  },
  {
    id: "diner.call-waiter",
    audience: ["diner"],
    category: "orders-and-tables",
    title: "How to call the waiter or ask for the bill",
    summary: "Notify the staff with one tap, no need to raise your hand.",
    body: [
      {
        type: "steps",
        items: [
          "Above the menu there are two buttons: “Call the waiter” and “Ask for the bill”.",
          "Tap the one you need. The button changes to “Request sent” and you'll see a confirmation message.",
          "With “Call the waiter”, a waiter will come to your table. With “Ask for the bill”, they'll bring the bill to your table.",
        ],
      },
      {
        type: "p",
        text: "After you ask, the button stays on “Request sent” for about 30 seconds. If someone at your table asked a moment ago, you'll see “We already notified the staff a moment ago”. Wait a few seconds before asking again.",
      },
      {
        type: "p",
        text: "If it says “We could not notify the staff”, try again or let someone on the team know.",
      },
      {
        type: "tip",
        text: "If there's a pending balance, you can also pay the bill from your phone without waiting for the waiter.",
      },
    ],
    keywords: [
      "call the waiter",
      "call the server",
      "ask for the bill",
      "ask for the check",
      "notify the staff",
      "i need help",
      "waiter",
      "check please",
      "request sent",
    ],
    related: ["diner.pay-from-phone", "diner.order-status"],
    routes: ["/qr"],
  },
  {
    id: "diner.split-bill",
    audience: ["diner"],
    category: "payments",
    title: "How to split the bill between several people",
    summary:
      "Split the bill equally or pay only your items, and share each person's link.",
    body: [
      {
        type: "p",
        text: "It depends on the venue. The options appear inside “Your bill” when the venue has splitting turned on, accepts QR payments and the balance allows shares of at least $500. If you don't see them, ask your waiter for help.",
      },
      {
        type: "steps",
        items: [
          "Tap “View and pay” on the pending bill notice. “Your bill” opens.",
          "Under “Paying separately?” choose “Split equally” or “Pay only my items”.",
          "For equal shares, enter how many people (from 2 to 10) and tap “Create split”.",
          "With “Pay only my items”, mark what you had and tap “Pay my items”. It takes you to your payment page and whatever you don't pick stays as “Rest of the bill”.",
          "Under “Bill split” you see each share. Tap “Pay this share” or use the icons to show that person's QR, share their link (if your phone allows it) or copy it.",
        ],
      },
      {
        type: "p",
        text: "Each person pays their share from their own phone and picks their own tip. Each share must be at least $500 and the screen warns you if it isn't. To see the shares again, tap “View shares” on the notice at the top.",
      },
      {
        type: "warning",
        text: "If items are added or a payment is recorded, the split is cancelled: you'll see “The bill changed” and can tap “Split again” to split what's left. If you pay the whole bill, the unpaid shares are cancelled.",
      },
      {
        type: "tip",
        text: "“Cancel split” voids the unpaid shares and keeps the ones already paid. If the staff created the split, ask them to cancel it.",
      },
    ],
    keywords: [
      "split the bill",
      "separate checks",
      "pay separately",
      "equal shares",
      "pay only my items",
      "share link",
      "everyone pays their own",
      "bill split",
    ],
    related: ["diner.pay-your-share", "diner.pay-from-phone"],
    routes: ["/qr"],
  },
  {
    id: "diner.pay-your-share",
    audience: ["diner"],
    category: "payments",
    title: "How to pay your share with the split link or QR",
    summary:
      "Open your link, check the amount and pay your share without creating an account.",
    body: [
      {
        type: "steps",
        items: [
          "Open the link you were sent or scan the QR for your share.",
          "Check “Your share” and, if they appear, the “Items in your share”.",
          "Choose a tip or “No tip”. The tip cannot exceed your share.",
          "Pay as the venue offers: with Mercado Pago you enter your card details on the page; with Webpay you tap “Continue to Webpay (Transbank)”.",
        ],
      },
      {
        type: "p",
        text: "When you finish you'll see “You already paid your share!” with your payment details: date and time, tip and receipt code.",
      },
      {
        type: "list",
        items: [
          "“Missing payment link”: ask whoever organized the bill to share it with you again.",
          "“We couldn't find your share of the bill”: the link may no longer be active. Let someone on the team know.",
          "“We couldn't load your share”: check your connection and try again.",
          "“This split was cancelled”: ask someone on the team for a new payment link.",
          "“This bill is already closed”: it no longer accepts payments. If you think this is a mistake, let the team know.",
          "“This venue does not accept QR payments yet”: ask the staff to collect your share.",
        ],
      },
      {
        type: "warning",
        text: "Share each link only with the person who pays that share.",
      },
    ],
    keywords: [
      "pay my share",
      "payment link",
      "payment qr",
      "bill split",
      "pay link",
      "someone sent me a link",
      "i paid my share",
    ],
    related: ["diner.split-bill", "diner.payment-not-confirmed"],
    routes: ["/split"],
  },
  {
    id: "diner.receipt",
    audience: ["diner"],
    category: "payments",
    title: "How to see your payment receipt",
    summary:
      "Check what you paid and download the electronic receipt if the venue issues one.",
    body: [
      {
        type: "p",
        text: "Once the table's bill is fully paid, “Your payment receipt” appears at the top. Tap “View”.",
      },
      {
        type: "p",
        text: "The receipt shows the items, the subtotal, the tip, the total paid and how you paid.",
      },
      {
        type: "list",
        items: [
          "“Download PDF”: downloads your electronic receipt once it has been issued.",
          "“Your receipt is being issued”: the page refreshes by itself. Wait a moment.",
          "“It could not be issued. Ask the restaurant for help.”: tell the staff.",
          "“This restaurant has not issued an electronic receipt for this payment yet.”: the venue hasn't issued one. Ask the staff.",
          "“Print receipt” opens your phone's or browser's print screen. “Back to the table” takes you back to the menu.",
        ],
      },
      {
        type: "tip",
        text: "If you only paid your share with the split link, your receipt appears on that same page.",
      },
      {
        type: "p",
        text: "If the table has already been closed, the notice only appears on the same phone and browser where you saw the bill.",
      },
      {
        type: "p",
        text: "If the page says the receipt appears once the payment is confirmed, wait a few seconds and try again. If it says “Receipt missing”, open the link from your table screen. If it says “We could not show the receipt”, try again in a few minutes.",
      },
    ],
    keywords: [
      "receipt",
      "electronic receipt",
      "proof of payment",
      "download pdf",
      "print",
      "payment receipt",
      "invoice",
    ],
    related: ["diner.pay-from-phone", "diner.pay-your-share"],
    routes: ["/qr/receipt", "/qr"],
  },
  {
    id: "diner.payment-not-confirmed",
    audience: ["diner"],
    category: "troubleshooting",
    title: "What to do if your payment isn't confirmed",
    summary:
      "What the pending, rejected or approved-but-unrecorded payment messages mean.",
    body: [
      {
        type: "warning",
        text: "Don't pay twice. Wait and check before trying again.",
      },
      {
        type: "list",
        items: [
          "“We're confirming your payment”: it can take a few seconds. Don't close the window.",
          "“We couldn't confirm your payment in time”: check with your waiter before trying again. In “Your orders”, if the order shows “Received” or later, the payment went through. If you were paying the bill, see whether the pending balance went down.",
          "“Your card was declined”: you can try another one.",
          "“A payment is already in progress”: wait a few seconds.",
          "“The bill changed while you were paying”: check the updated balance.",
          "“The staff is collecting this bill right now”: wait a few seconds and try again.",
        ],
      },
      {
        type: "p",
        text: "On your share's link, if the payment couldn't be confirmed you'll see “Check payment status” and “Try another card”. Check the status before trying another card.",
      },
      {
        type: "p",
        text: "When you come back from Webpay you'll see one of these screens:",
      },
      {
        type: "list",
        items: [
          "“Confirming your payment”: wait a few seconds.",
          "“Payment approved!”: all done.",
          "“Payment rejected”, “Payment cancelled” or “Session expired”: the payment wasn't completed. You can try again from your table.",
          "“Your payment was approved, but we could not record it”: do not pay again. Tell the staff and show them your bank receipt.",
          "“We could not find this payment”: if you were charged, tell the staff and show them your bank receipt.",
          "“We couldn't confirm your payment”: check with your waiter before trying again.",
          "“No payment information”: that link has no payment data. If you paid, check with your waiter.",
        ],
      },
      {
        type: "tip",
        text: "If “Back to your table” doesn't appear, scan your table's QR code again.",
      },
      {
        type: "tip",
        text: "If you think you were charged too much, tell the staff and show them your bank receipt.",
      },
    ],
    keywords: [
      "pending payment",
      "payment not confirmed",
      "charged twice",
      "charged too much",
      "payment rejected",
      "card declined",
      "webpay",
      "back from webpay",
      "payment approved",
      "payment not recorded",
      "bank receipt",
    ],
    related: ["diner.pay-from-phone", "diner.pay-your-share", "diner.receipt"],
    routes: ["/pago/retorno", "/qr", "/split"],
  },
  {
    id: "diner.cannot-order-now",
    audience: ["diner"],
    category: "troubleshooting",
    title: "What to do if you can't order or a dish isn't available",
    summary:
      "What the outside-hours, sold-out and available-later notices mean.",
    body: [
      {
        type: "list",
        items: [
          "“We are outside opening hours right now”: you can read the menu, but you can't order by QR until the time the notice shows. This also applies to tables already open: ask your waiter to take your order.",
          "“This branch does not take orders by QR”: ask your waiter to take your order.",
          "“Available later”: some categories open up depending on the time. Each one says from when.",
          "“No dishes available right now”: check back in a while.",
          "“Sold out today”: the dish looks dimmed and can't be added.",
          "An option marked “unavailable” inside a dish: pick another one.",
        ],
      },
      {
        type: "p",
        text: "If a dish in your order stops being available, we remove it and tell you with “We removed what is no longer available from your order” and the dish name. Review your order before sending it.",
      },
      {
        type: "tip",
        text: "The menu refreshes by itself, but a change by the venue can take a few minutes to show. If you don't see it, reload the page.",
      },
    ],
    keywords: [
      "i can't order",
      "won't let me order",
      "outside opening hours",
      "sold out",
      "not available",
      "available later",
      "no add button",
      "closed",
    ],
    related: ["diner.view-menu", "diner.place-order", "diner.qr-not-working"],
    routes: ["/qr"],
  },
  {
    id: "diner.qr-not-working",
    audience: ["diner"],
    category: "troubleshooting",
    title: "What to do if the QR code doesn't work",
    summary: "What the messages mean when your table's menu doesn't open.",
    body: [
      {
        type: "list",
        items: [
          "“Scan the QR code on your table”: you opened the page without the code. Scan the QR code that's on your table.",
          "“We couldn't find your table”: the code may no longer be active, for example if the venue replaced it, or the menu may not be ready yet.",
          "“Looks like you're offline”: check your internet connection.",
          "“The menu is taking a break”: the venue is still getting its dishes ready. Check back in a while.",
        ],
      },
      {
        type: "steps",
        items: [
          "Check your internet connection.",
          "Tap “Try again”.",
          "Scan your table's QR code again.",
          "If nothing changes, let someone on the team know so they can help you.",
        ],
      },
    ],
    keywords: [
      "qr not working",
      "qr won't open",
      "couldn't find your table",
      "scan qr",
      "menu won't load",
      "offline",
      "menu paused",
      "old qr code",
    ],
    related: ["diner.view-menu", "diner.cannot-order-now"],
    routes: ["/qr"],
  },
];

export default articles;
