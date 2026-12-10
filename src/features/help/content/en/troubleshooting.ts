import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "troubleshooting.printing-comanda-not-printing",
    audience: ["waiter", "kitchen", "supervisor", "admin", "support"],
    category: "troubleshooting",
    title: "What to do if a kitchen ticket does not print",
    summary:
      "What the printer icon on each ticket means and what to check before reprinting.",
    body: [
      {
        type: "p",
        text: "Each ticket on the “Kitchen” board has a printer icon that shows the status of its kitchen ticket. Depending on what it says, check this:",
      },
      {
        type: "list",
        items: [
          "“Not printed”: the dish's station has no active printer assigned. An administrator assigns one in “Printers”, “Stations” tab. It works for orders that arrive afterwards; earlier ones are not printed by themselves.",
          "“Print pending”: the ticket is waiting in the queue. Check that the device that prints has the app open, the screen on and internet.",
          "“Print failed”: the printer or the device gave an error. Check the printer's paper, cover and connection, then press “Reprint” on the ticket.",
          "“Printed”, but you cannot find it: a station can print on more than one printer. An administrator can see which ones it has in “Printers”, “Stations” tab.",
          "“Printer offline” above the board: the printer of some station is not responding. Check that it is on and connected to the network.",
          "The ñ or the accents come out wrong: an administrator must change “Special characters (ñ and accents)” when editing the printer.",
        ],
      },
      {
        type: "warning",
        text: "“Reprint” creates another sheet. If the first one already came out, the kitchen will have two sheets for the same order, and the second one is marked as a reprint.",
      },
      {
        type: "tip",
        text: "If a ticket moves to “Ready” before it prints, that kitchen ticket is no longer printed.",
      },
      {
        type: "tip",
        text: "If you are a waiter, you cannot see the “Kitchen” board: tell the kitchen or a supervisor.",
      },
      {
        type: "link",
        href: "/admin/impresion",
        label: "Go to Printers (administrators only)",
      },
    ],
    keywords: [
      "ticket not coming out",
      "kitchen ticket not printing",
      "does not print",
      "printer not printing",
      "order not reaching the kitchen",
      "print ticket",
      "reprint",
      "print failed",
      "print pending",
      "not printed",
      "printer offline",
      "broken accents",
      "paper",
    ],
    related: [
      "troubleshooting.printing-screen-pairing",
      "troubleshooting.who-to-contact",
    ],
    routes: ["/staff/kitchen", "/admin/impresion"],
  },
  {
    id: "troubleshooting.printing-screen-pairing",
    audience: ["kitchen", "supervisor", "admin", "support"],
    category: "troubleshooting",
    title: "What to do if the printing screen will not connect or asks for a code",
    summary:
      "How to pair a device again when it was unpaired or its code has expired.",
    body: [
      {
        type: "p",
        text: "On the “This screen prints” screen (open it with the printer icon at the top of the “Kitchen” board) you see the device status: “Not paired”, “Standby”, “Connecting”, “Connected”, “Offline” or “Connection error”. If the device was unpaired or the code does not work, only an administrator can give you a new one.",
      },
      {
        type: "steps",
        items: [
          "An administrator opens “Printers”, “Devices” tab, and checks whether the device is “Online”, “Offline” or “Waiting to pair”.",
          "If it is “Offline”, check that the device has internet, the app open and the screen on.",
          "If the code only expired, the administrator presses “New code” on that device. If the device had been revoked, they create it again with “Pair device”.",
          "On the device, open “This screen prints”, type the 6-digit “Pairing code” and press “Pair”.",
          "Tick the printers it serves, press “Save printers” and do a “Print test”.",
        ],
      },
      {
        type: "list",
        items: [
          "“The code is not valid or has expired”: it lasts 10 minutes and works only once. Ask for another one.",
          "“Too many attempts”: wait a few minutes before typing it again.",
          "“This code is for a different kind of device”: another “Machine type” was chosen when it was created. The administrator must generate one with the right type.",
          "“An administrator unpaired this device”: it no longer prints. Ask for a new code.",
        ],
      },
      {
        type: "warning",
        text: "“New code” stops the current device from printing until it is paired with the new code. Do it only if you changed the device or lost access.",
      },
    ],
    keywords: [
      "pair",
      "pairing code",
      "unpaired device",
      "this screen prints",
      "printing tablet",
      "kitchen tablet not printing",
      "expired code",
      "new code",
      "revoked",
    ],
    related: [
      "troubleshooting.printing-comanda-not-printing",
      "troubleshooting.who-to-contact",
    ],
    routes: ["/staff/printing", "/admin/impresion"],
  },
  {
    id: "troubleshooting.payment-not-confirming",
    audience: ["waiter", "cashier", "supervisor", "admin", "support"],
    category: "troubleshooting",
    title: "What to do if a QR payment stays pending",
    summary:
      "How to act when Mercado Pago or Webpay do not confirm a guest's payment.",
    body: [
      {
        type: "warning",
        text: "Ask the guest not to pay again. Before charging in another way, check whether the bank took the money.",
      },
      {
        type: "p",
        text: "QR payments are confirmed with the payment provider. Sometimes the answer takes a while: Sazono asks the provider again on its own. The notice “The payment is under review by the provider” means it will be confirmed in a few minutes.",
      },
      {
        type: "steps",
        items: [
          "Wait a few minutes and check the table's bill. If you see “A payment is in progress on the bill”, wait for it to finish.",
          "Ask which screen the guest saw: “Payment approved!”, “Payment rejected”, “We couldn't confirm your payment” or “Your payment was approved, but we could not record it”.",
          "If the bank did not charge anything, the guest can try again from the table's QR or pay with the staff.",
          "If the bank did charge and the payment still does not show on the bill, do not charge again. Ask an administrator to check it in “Payments health”, in “Payments”, and tell support, with the bank's receipt.",
        ],
      },
      {
        type: "tip",
        text: "If Sazono says there are QR orders waiting for payment when you move or merge a table, wait until they are paid or cancelled.",
      },
    ],
    keywords: [
      "pending payment",
      "payment not confirming",
      "qr payment",
      "mercado pago",
      "webpay",
      "transbank",
      "payment under review",
      "I was charged and it was not recorded",
      "money taken but not showing",
      "payment in progress",
    ],
    related: [
      "troubleshooting.terminal-charge-unknown",
      "troubleshooting.payment-health-panel",
      "troubleshooting.who-to-contact",
    ],
    routes: ["/staff"],
  },
  {
    id: "troubleshooting.terminal-charge-unknown",
    audience: ["cashier", "supervisor", "admin"],
    category: "troubleshooting",
    title: "What to do if the terminal says “We do not know if the card was charged”",
    summary:
      "How to resolve a card terminal charge with an unclear result without charging twice.",
    body: [
      {
        type: "warning",
        text: "Do not charge again yet. While the charge is unresolved, the bill and the terminal do not accept another charge.",
      },
      {
        type: "p",
        text: "This notice appears when the terminal's result could not be confirmed, or when the terminal approved the charge but Sazono could not record the payment. In both cases the customer's card may have been charged.",
      },
      {
        type: "steps",
        items: [
          "Check the receipt and the terminal screen to see whether the card was charged.",
          "In “Floor & tables”, press “Charge” on that bill. The terminal charge opens and you see “We do not know if the card was charged”.",
          "Under “Charge result”, choose “The customer was not charged” or “The customer was charged (I have the receipt)”.",
          "If it was charged, type the “Receipt operation number”, choose the “Card type” and type the “Last 4 digits”.",
          "Press “Confirm result”.",
          "If you are not an administrator, “Administrator approval required” appears. Choose the “Administrator”, ask them to type their “Administrator PIN” and press “Confirm result” again.",
        ],
      },
      {
        type: "p",
        text: "With “The customer was not charged”, the charge is cancelled and you can charge again. With “The customer was charged (I have the receipt)”, the payment is recorded.",
      },
      {
        type: "list",
        items: [
          "“There are no administrators with a PIN set up in this branch”: an administrator must create their PIN with “Change PIN”.",
          "“Too many failed attempts”: ask an administrator to resolve the charge.",
          "“The terminal already took the charge”: appears if you try to cancel a charge the terminal already took. Cancel it on the terminal itself.",
        ],
      },
      { type: "link", href: "/staff", label: "Go to Floor & tables" },
    ],
    keywords: [
      "we do not know if the card was charged",
      "doubtful charge",
      "terminal",
      "card terminal",
      "terminal not responding",
      "unclear result",
      "receipt",
      "confirm result",
      "administrator pin",
      "charged twice",
    ],
    related: [
      "troubleshooting.payment-not-confirming",
      "troubleshooting.payment-health-panel",
      "troubleshooting.forgot-pin-or-locked",
    ],
    routes: ["/staff"],
  },
  {
    id: "troubleshooting.payment-health-panel",
    audience: ["admin", "support"],
    category: "troubleshooting",
    title: "How to read Payments health when it shows differences",
    summary: "What each difference means and what to do about it.",
    body: [
      {
        type: "p",
        text: "“Payments health”, in “Payments”, checks that bill balances, refunds, terminal charges and payment attempts add up to each other. Choose the “Period to check” and press “Check again”. If everything is fine, you will see “Everything adds up”.",
      },
      {
        type: "list",
        items: [
          "“Bill balance does not match its payments”: open the bill in “Reports” and check its payments and discounts.",
          "“Refund larger than the payment”: do not make more refunds on that payment, and check its refunds in “Reports”.",
          "“Approved terminal charge without a recorded payment”: the customer may have paid while the bill is still open. Check the charge on the terminal and on the bill before charging again.",
          "“Payment attempt pending for too long”: a manual payment attempt has been neither resolved nor cancelled for more than 15 minutes. If the customer already paid, record the payment; if not, charge again.",
        ],
      },
      {
        type: "p",
        text: "Each difference comes with its own guide under “What to do:” and some “Sample ids”. If you cannot find the explanation, press “Copy ids” and send them to support.",
      },
      {
        type: "tip",
        text: "If you see “Too many checks in a row”, wait a minute and try again.",
      },
      { type: "link", href: "/admin/payments", label: "Go to Payments" },
    ],
    keywords: [
      "payments health",
      "payments that do not add up",
      "differences",
      "balance does not match",
      "refund larger than the payment",
      "terminal charge without payment",
      "pending attempt",
      "copy ids",
    ],
    related: [
      "troubleshooting.terminal-charge-unknown",
      "troubleshooting.payment-not-confirming",
      "troubleshooting.totals-look-wrong",
    ],
    routes: ["/admin/payments"],
  },
  {
    id: "troubleshooting.forgot-password",
    audience: [
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
      "platform",
      "support",
    ],
    category: "troubleshooting",
    title: "What to do if you forgot your password",
    summary: "How to choose a new password with the link sent to your email.",
    body: [
      {
        type: "steps",
        items: [
          "On the sign-in screen, press “Forgot your password?”.",
          "Type the email you sign in with and press “Send link”.",
          "Open the email and press the link. Check your spam folder too. The link expires in 30 minutes and works only once.",
          "Type the new password (at least 8 characters), repeat it and press “Save password”.",
          "Press “Go to sign in” and sign in with the new password.",
        ],
      },
      {
        type: "p",
        text: "When you save it, your sessions open on other devices stop renewing and the lockout from failed attempts is removed.",
      },
      {
        type: "list",
        items: [
          "“The link is not valid or has expired”: press “Request a new link”. If you already saved a password with that link, sign in with it.",
          "“Email recovery is not available right now”: ask an administrator of your restaurant to use “Reset password” in “Team”.",
          "If you are an administrator and you reset someone's password: open the person in “Team”, press “Reset password” and copy the “Temporary password”. It is shown only once. The person should change it as soon as they sign in, with “Change password”.",
          "If “Team” says the account also belongs to another restaurant, the person must use the email link with “Forgot your password?”.",
          "If you no longer have access to that email and no other administrator can reset your password, contact Sazono support. A Sazono owner can reset your access, but first they will check who you are through a channel they already knew, for example calling back a number on record. They will give you a temporary password: change it as soon as you sign in. Never read out your current password.",
        ],
      },
      {
        type: "tip",
        text: "If you are an administrator, you cannot reset your own password from “Team”: use the email link or ask another administrator.",
      },
    ],
    keywords: [
      "I forgot my password",
      "forgot my password",
      "recover password",
      "reset password",
      "change password",
      "recovery link",
      "temporary password",
      "cannot sign in",
    ],
    related: [
      "troubleshooting.emails-not-arriving",
      "troubleshooting.cannot-login",
      "troubleshooting.forgot-pin-or-locked",
    ],
  },
  {
    id: "troubleshooting.forgot-pin-or-locked",
    audience: [
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
      "support",
    ],
    category: "troubleshooting",
    title: "What to do if you forgot your PIN or it is locked",
    summary: "How to sign in with your password and create a new PIN.",
    body: [
      {
        type: "p",
        text: "The 4-digit PIN lets you sign in quickly in the Android app. Administrators also use it to approve discounts, refunds and doubtful terminal charges.",
      },
      {
        type: "list",
        items: [
          "After 5 failed attempts, the PIN is locked for 15 minutes and you will see “PIN locked after too many attempts”. Before that, you get a warning: “This is your last attempt before the lockout”.",
          "While it is locked, press “Sign in with email and password”. The PIN lockout and the password lockout are counted separately.",
        ],
      },
      {
        type: "steps",
        items: [
          "Sign in with your email and password.",
          "Open “Change PIN”, type your “Current password” and choose a “New PIN”.",
          "Avoid repeats and sequences like 1111 or 1234.",
        ],
      },
      {
        type: "p",
        text: "If you do not remember your password either, an administrator can open you in “Team” and press “Reset PIN”. This deletes your PIN and removes the lockout. Sign in with your password and create a new one with “Change PIN”.",
      },
      {
        type: "warning",
        text: "Do not share your PIN. Nobody can see it: an administrator can only reset it. If you are an administrator, you cannot reset your own from “Team”: use “Change PIN” or ask another administrator.",
      },
    ],
    keywords: [
      "I forgot my pin",
      "pin locked",
      "wrong pin",
      "change pin",
      "reset pin",
      "too many attempts",
      "sign in with password",
    ],
    related: [
      "troubleshooting.forgot-password",
      "troubleshooting.cannot-login",
      "troubleshooting.terminal-charge-unknown",
    ],
    routes: ["/admin/team"],
  },
  {
    id: "troubleshooting.cannot-login",
    audience: [
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
      "platform",
      "support",
    ],
    category: "troubleshooting",
    title: "What to do if you cannot sign in",
    summary:
      "What each notice means when signing in: restaurant, branch or account deactivated.",
    body: [
      {
        type: "p",
        text: "Each restaurant has its own sign-in screen. Sign in from your restaurant's link; if you do not have it, an administrator can copy it in “Team”, under “Your team's sign-in link”. If you are on the Sazono team, sign in through “Sazono administration”. These are the most common notices:",
      },
      {
        type: "list",
        items: [
          "“Incorrect email or password”: check what you typed. After 5 failed attempts with the same email, sign-in is blocked for 15 minutes and you will see how long is left before you can retry.",
          "“We couldn't find this restaurant”: the link is wrong. Press “Find my restaurant” and type at least 2 letters of the name.",
          "“This restaurant is deactivated” or “Your restaurant is suspended”: contact Sazono to reactivate access.",
          "“Your account was deactivated”: talk to your restaurant's administrator.",
          "“This branch is deactivated” or “Your branches are deactivated”: ask an administrator to reactivate them.",
          "“Sign in to continue”: you opened a staff screen without a session. Press “Find my restaurant”.",
          "“We couldn't load the sign-in”: check your internet and press “Try again”.",
        ],
      },
      {
        type: "tip",
        text: "If an administrator resets your password, or you change it with the email link, the lockout from failed attempts is also removed. If you forgot yours, use “Forgot your password?”.",
      },
    ],
    keywords: [
      "cannot sign in",
      "cannot log in",
      "incorrect email or password",
      "restaurant deactivated",
      "restaurant suspended",
      "account deactivated",
      "we couldn't find this restaurant",
      "account locked",
      "sign-in link",
    ],
    related: [
      "troubleshooting.forgot-password",
      "troubleshooting.forgot-pin-or-locked",
      "troubleshooting.who-to-contact",
    ],
  },
  {
    id: "troubleshooting.app-update-required",
    audience: [
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
      "platform",
      "support",
    ],
    category: "troubleshooting",
    title: "What to do if the app asks you to update",
    summary:
      "What the “Update the app” screen means and how to keep working.",
    body: [
      {
        type: "p",
        text: "The “Update the app” screen appears in the Sazono Staff Android app when its version is older than the minimum the server accepts. It does not appear in the browser.",
      },
      {
        type: "steps",
        items: [
          "Look at “Your version”. If “Available version” appears, that is the one you must install.",
          "If you see “Download update”, press it and install the new version.",
          "If there is no button, the screen says “Ask your administrator for the new version file”. Ask for it and, if they do not have it, they should contact Sazono.",
          "Open the app. If the screen is still there, press “Check again”. If it says “You still need to update the app”, you are still on the old version.",
        ],
      },
      {
        type: "tip",
        text: "If you are a platform owner, the minimum version is changed in “Settings”, “Staff app” group, under “Minimum staff app version”. The value 0 blocks nobody. Fill in “Staff app download link” so the button appears, and “Latest published version” so “Available version” is shown.",
      },
    ],
    keywords: [
      "update the app",
      "mandatory update",
      "app version",
      "sazono staff app",
      "download update",
      "minimum version",
      "android tablet",
    ],
    related: [
      "troubleshooting.who-to-contact",
      "troubleshooting.cannot-login",
    ],
  },
  {
    id: "troubleshooting.qr-opens-error",
    audience: ["diner", "waiter", "supervisor", "admin", "support"],
    category: "troubleshooting",
    title: "What to do if a table's QR opens an error",
    summary:
      "Why a QR shows “We couldn't find your table” and how to fix it.",
    body: [
      {
        type: "p",
        text: "Each table has its own QR. If the guest sees “We couldn't find your table”, the menu for that QR is not available. The causes are:",
      },
      {
        type: "list",
        items: [
          "The printed QR is old: it was renewed with “Renew QR” and the previous code stopped working.",
          "The table is disabled, or it is the “Virtual table”, which has no QR.",
          "The branch or the restaurant is deactivated.",
          "The branch has no published menu. An administrator must use “Publish menu”.",
          "The QR was printed with a wrong address. An administrator or supervisor can check it in “QR codes to print”.",
        ],
      },
      {
        type: "steps",
        items: [
          "Scan the table's QR yourself and see which screen comes up.",
          "An administrator or supervisor opens “Manage tables”, in “Floor & tables”. If the table is disabled, press “Enable”.",
          "If the code is old, an administrator presses “Renew QR” on that table and the new one is printed.",
        ],
      },
      {
        type: "tip",
        text: "If the menu opens but the guest cannot order, an administrator must check “QR ordering enabled” and “Opening hours” in “Branches”.",
      },
      {
        type: "tip",
        text: "“Looks like you're offline” is usually a problem with the guest's internet. If it happens to several people, tell support.",
      },
    ],
    keywords: [
      "qr not working",
      "qr will not open",
      "we couldn't find your table",
      "old qr",
      "renew qr",
      "disabled table",
      "menu not published",
      "qr codes",
    ],
    related: [
      "troubleshooting.offline-banner",
      "troubleshooting.sold-out-still-orderable",
      "troubleshooting.who-to-contact",
    ],
    routes: ["/staff", "/admin/branches"],
  },
  {
    id: "troubleshooting.emails-not-arriving",
    audience: [
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
      "platform",
      "support",
    ],
    category: "troubleshooting",
    title: "What to do if the email to change your password does not arrive",
    summary:
      "What to check if you asked for the recovery link and it is not in your inbox.",
    body: [
      {
        type: "p",
        text: "Sazono only sends the link to reset the password by email. It does not send order or payment confirmation emails. If you asked for the link and it does not arrive:",
      },
      {
        type: "steps",
        items: [
          "Wait a few minutes and check your spam folder too.",
          "Make sure you typed the same email you sign in with.",
          "Do not ask for many links in a row: up to 3 per hour can be requested for the same account. If that is exceeded, no other one is sent.",
          "Open the link within 30 minutes. After that, press “Request a new link”.",
        ],
      },
      {
        type: "list",
        items: [
          "The screen says the same thing even if the email does not exist: “If the email belongs to an active account…”. If the account or the restaurant is deactivated, nothing is sent.",
          "If “Email recovery is not available right now” appears, ask an administrator of your restaurant to use “Reset password” in “Team”.",
          "If you no longer have access to that email and there is no other administrator, contact Sazono support: an owner can reset your access after checking who you are through a channel they already knew. They will give you a temporary password that you must change as soon as you sign in.",
        ],
      },
    ],
    keywords: [
      "email not arriving",
      "recovery email",
      "password link",
      "spam",
      "reset password",
      "email not available",
      "check your email",
    ],
    related: [
      "troubleshooting.forgot-password",
      "troubleshooting.cannot-login",
      "troubleshooting.who-to-contact",
    ],
  },
  {
    id: "troubleshooting.session-expired",
    audience: [
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
      "platform",
      "support",
    ],
    category: "troubleshooting",
    title: "What to do if your session closes by itself",
    summary: "Why Sazono asks you to sign in again and what to do.",
    body: [
      {
        type: "p",
        text: "Your session renews by itself while you use Sazono. If it closes, you will see a notice and you will have to sign in again. These are the notices and their cause:",
      },
      {
        type: "list",
        items: [
          "“Your session expired”: the session ran out or stopped being valid.",
          "“Your session was closed from another device” or “Your session was closed”: someone closed your sessions. You may have ticked “Also sign out of my other devices”, your password may have been changed or reset, or an administrator may have deactivated your account.",
          "“We closed your session for security because it was used from somewhere else”: if it was not you, change your password with “Change password”.",
          "“Your account was deactivated”: talk to your restaurant's administrator.",
          "“Your restaurant is suspended”: contact Sazono to reactivate it.",
          "“Your session was renewed. Please try the action again”: nothing serious happened. Repeat what you were doing.",
        ],
      },
      {
        type: "steps",
        items: [
          "Sign in again with your email and password, or with your PIN in the Android app.",
          "Use only your own account: each person should have theirs.",
          "If it happens often for no reason, tell an administrator.",
        ],
      },
      {
        type: "tip",
        text: "To sign out on all your devices, press “Sign out” and tick “Also sign out of my other devices”. It helps if you lost a phone.",
      },
    ],
    keywords: [
      "session expired",
      "my session closed",
      "it signed me out",
      "sign in again",
      "sign out on other devices",
      "session closed for security",
    ],
    related: [
      "troubleshooting.cannot-login",
      "troubleshooting.forgot-password",
      "troubleshooting.offline-banner",
    ],
  },
  {
    id: "troubleshooting.offline-banner",
    audience: [
      "diner",
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
      "platform",
      "support",
    ],
    category: "troubleshooting",
    title: "What the offline notice means",
    summary: "What happens to your changes when the internet goes down.",
    body: [
      {
        type: "p",
        text: "The notice “No connection: you will not be able to send changes until it is back” means the device lost internet. Sazono does not queue what you do offline to send it later: those changes are not sent.",
      },
      {
        type: "steps",
        items: [
          "Check the device's wifi or mobile data.",
          "Do not repeat the action several times. Wait for the notice to disappear.",
          "When the internet is back you will see “Connection restored” and the screen updates by itself.",
          "Check that your last action was saved, for example the order or the payment, before repeating it.",
        ],
      },
      {
        type: "list",
        items: [
          "If you open or reload a page without internet, you will see a “Sin conexión” page with a note in English and a “Reintentar” button. It reloads by itself when the connection returns.",
          "While there is no connection, what you see is what loaded last and it may be out of date.",
        ],
      },
      {
        type: "tip",
        text: "If you are a guest and your order is not sent, check in your orders that it did not go through before trying again.",
      },
    ],
    keywords: [
      "offline",
      "no internet",
      "not sending",
      "connection restored",
      "wifi",
      "mobile data",
      "you will not be able to send changes",
    ],
    related: [
      "troubleshooting.session-expired",
      "troubleshooting.qr-opens-error",
      "troubleshooting.printing-comanda-not-printing",
    ],
  },
  {
    id: "troubleshooting.sold-out-still-orderable",
    audience: ["waiter", "kitchen", "cashier", "supervisor", "admin", "support"],
    category: "troubleshooting",
    title: "What to do if a sold-out dish can still be ordered",
    summary:
      "Who can mark a dish as sold out and what to check if it can still be ordered.",
    body: [
      {
        type: "p",
        text: "A sold-out dish cannot be ordered, neither by QR nor by the staff. If it can still be ordered, check this:",
      },
      {
        type: "list",
        items: [
          "Who marked it: administrators, supervisors, cashiers, kitchen and bar can do it. Waiters cannot: tell the kitchen or a supervisor.",
          "Dish or option: if only one option ran out, the dish is still available. Mark the whole dish as sold out if it cannot be prepared.",
          "Screen not updated: the change applies right away, but a screen that has been open for a while may still show the dish as available. Reload the page. On the guest's phone the menu refreshes by itself every few minutes.",
          "If someone sends an order with a sold-out dish, the order is not sent and an error appears. Remove the dish and send again.",
        ],
      },
      {
        type: "steps",
        items: [
          "On the “Kitchen” board, press “Sold out” and look for the dish. In “Floor & tables”, when adding an order, you can also press “Sold out” next to the dish.",
          "Use the dish's switch to mark it as sold out.",
          "When it is back, flip the switch again or press “Restock” in “Floor & tables”.",
        ],
      },
      {
        type: "tip",
        text: "A sold-out dish stays sold out until someone restocks it: it does not come back by itself the next day.",
      },
    ],
    keywords: [
      "sold-out dish",
      "mark as sold out",
      "restock",
      "sold out",
      "still showing",
      "unavailable product",
      "sold-out option",
    ],
    related: [
      "troubleshooting.qr-opens-error",
      "troubleshooting.who-to-contact",
    ],
    routes: ["/staff/kitchen", "/staff"],
  },
  {
    id: "troubleshooting.totals-look-wrong",
    audience: ["cashier", "supervisor", "admin", "support"],
    category: "troubleshooting",
    title: "What to check if a bill number or a total does not add up",
    summary:
      "Discounts, tips, refunds and business day: where to look first.",
    body: [
      {
        type: "p",
        text: "The system assigns the bill number by itself, in order, for each branch, when the bill is created. Nobody edits it. It is not the “Receipt no.” or the kitchen ticket number, which are different.",
      },
      {
        type: "list",
        items: [
          "Discount: the bill may have a discount applied. In the “Reports” detail it appears as “Discount”.",
          "Tip: the total charged may include a tip. Reports show it separately, under “Tips”.",
          "Refunds: in “Daily Z”, “Net after refunds” already subtracts what was returned.",
          "VAT: “Net (ex. VAT)” is lower than the bill total.",
          "Business day: late-night sales count toward the previous day. An administrator sets the “Hour the business day starts” in “Branches”; by default, 4:00.",
        ],
      },
      {
        type: "steps",
        items: [
          "In “Reports” (if you are a cashier, “My sales”), “Closing by bill” tab, look for the bill by its “Bill no.”.",
          "Check its payments, discounts and refunds.",
          "If the balance does not match the payments, ask an administrator to look at “Payments health” in “Payments”.",
        ],
      },
      { type: "link", href: "/admin/reports", label: "Go to Reports" },
    ],
    keywords: [
      "total does not add up",
      "bill number",
      "wrong bill",
      "discount",
      "tip",
      "refund",
      "business day",
      "daily z",
      "closing by bill",
    ],
    related: [
      "troubleshooting.payment-health-panel",
      "troubleshooting.payment-not-confirming",
      "troubleshooting.who-to-contact",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "troubleshooting.who-to-contact",
    audience: [
      "diner",
      "waiter",
      "kitchen",
      "cashier",
      "supervisor",
      "admin",
      "platform",
      "support",
    ],
    category: "troubleshooting",
    title: "Who to ask for help when something is not resolved",
    summary: "When to talk to an administrator and when to contact support.",
    body: [
      {
        type: "list",
        items: [
          "Guest: tell someone from the venue's team.",
          "Your account, your role or your credentials: ask an administrator of your restaurant. If an action says “You don't have permission to do this”, your role does not include it; an administrator can check it in “Team”.",
          "Sazono team: your account and role are managed by a platform owner, in “Platform team”.",
          "A platform problem, such as a deactivated restaurant, an error that keeps happening or payments that do not add up: contact support.",
        ],
      },
      {
        type: "p",
        text: "To contact support, use “Contact support” in the “?” help panel (at the top, next to the bell) or in the side menu. It also appears in the “Help center” when a search finds nothing. They open Sazono's contact and only appear if that contact is set up; if you do not see them, ask your administrator how to reach Sazono.",
      },
      {
        type: "steps",
        items: [
          "Check that the message has the restaurant, the branch and the screen where it happened, with the language and the app version: the button fills them in on its own when the contact allows it. If they are missing, type them.",
          "Copy the message exactly as it appeared. If the screen says “Something went wrong” and shows a “Code”, include it.",
          "Add the date, the time and the bill or kitchen ticket number, if it applies.",
        ],
      },
      {
        type: "warning",
        text: "Never send passwords, PINs or pairing codes in a message, not even to support.",
      },
    ],
    keywords: [
      "contact support",
      "help",
      "who do I tell",
      "support",
      "talk to an administrator",
      "no permission",
      "error code",
    ],
    related: [
      "troubleshooting.cannot-login",
      "troubleshooting.payment-not-confirming",
      "troubleshooting.app-update-required",
    ],
  },
];

export default articles;
