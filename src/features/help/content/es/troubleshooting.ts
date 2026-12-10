import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "troubleshooting.printing-comanda-not-printing",
    audience: ["waiter", "kitchen", "supervisor", "admin", "support"],
    category: "troubleshooting",
    title: "Qué hacer si una comanda no sale en la impresora",
    summary:
      "Qué significa el ícono de impresora de cada ticket y qué revisar antes de reimprimir.",
    body: [
      {
        type: "p",
        text: "Cada ticket del tablero «Cocina» tiene un ícono de impresora que indica el estado de su comanda. Según lo que diga, revisa esto:",
      },
      {
        type: "list",
        items: [
          "«Sin impresión»: la estación del producto no tiene una impresora activa asignada. Un administrador la asigna en «Impresoras», pestaña «Estaciones». Sirve para los pedidos que lleguen después; los anteriores no se imprimen solos.",
          "«Impresión pendiente»: la comanda espera en la cola. Revisa que el equipo que imprime tenga la app abierta, la pantalla encendida e internet.",
          "«Falló la impresión»: la impresora o el equipo dieron un error. Revisa papel, tapa y conexión de la impresora y pulsa «Reimprimir» en el ticket.",
          "«Impresa», pero no la encuentras: una estación puede imprimir en más de una impresora. Un administrador ve cuáles tiene en «Impresoras», pestaña «Estaciones».",
          "«Impresora sin conexión» arriba del tablero: la impresora de alguna estación no responde. Revisa que esté encendida y con red.",
          "La ñ o las tildes salen mal: un administrador debe cambiar «Caracteres especiales (ñ y tildes)» al editar la impresora.",
        ],
      },
      {
        type: "warning",
        text: "«Reimprimir» crea otra hoja. Si la primera ya salió, la cocina tendrá dos hojas del mismo pedido y la segunda sale marcada como reimpresión.",
      },
      {
        type: "tip",
        text: "Si un ticket pasa a «Listo» antes de imprimirse, esa comanda ya no se imprime.",
      },
      {
        type: "tip",
        text: "Si eres mesero, no ves el tablero «Cocina»: avisa a cocina o a un supervisor.",
      },
      {
        type: "link",
        href: "/admin/impresion",
        label: "Ir a Impresoras (solo administradores)",
      },
    ],
    keywords: [
      "comanda no sale",
      "no sale la comanda",
      "no imprime",
      "la impresora no imprime",
      "comanda no llega a cocina",
      "imprimir comanda",
      "reimprimir",
      "falló la impresión",
      "impresión pendiente",
      "sin impresión",
      "impresora sin conexión",
      "tildes rotas",
      "papel",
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
    title: "Qué hacer si la pantalla que imprime no conecta o pide un código",
    summary:
      "Cómo volver a emparejar un equipo desvinculado o con el código vencido.",
    body: [
      {
        type: "p",
        text: "En la pantalla «Esta pantalla imprime» (se abre con el ícono de impresora de arriba del tablero «Cocina») ves el estado del equipo: «No emparejado», «En espera», «Conectando», «Conectado», «Sin conexión» o «Error de conexión». Si el equipo quedó desvinculado o el código no sirve, solo un administrador puede darte uno nuevo.",
      },
      {
        type: "steps",
        items: [
          "Un administrador abre «Impresoras», pestaña «Dispositivos», y mira si el equipo está «En línea», «Sin conexión» o «Esperando emparejar».",
          "Si está «Sin conexión», revisa que el equipo tenga internet, la app abierta y la pantalla encendida.",
          "Si el código solo venció, el administrador pulsa «Nuevo código» en ese equipo. Si lo había revocado, lo crea otra vez con «Emparejar dispositivo».",
          "En el equipo, abre «Esta pantalla imprime», escribe el «Código de emparejamiento» de 6 dígitos y pulsa «Emparejar».",
          "Marca las impresoras que atiende, pulsa «Guardar impresoras» y haz una «Imprimir prueba».",
        ],
      },
      {
        type: "list",
        items: [
          "«El código no es válido o ya venció»: dura 10 minutos y sirve una sola vez. Pide otro.",
          "«Demasiados intentos»: espera unos minutos antes de escribirlo otra vez.",
          "«Este código es para otro tipo de dispositivo»: al crearlo se eligió otro «Tipo de equipo». El administrador debe generar uno con el tipo correcto.",
          "«Un administrador desvinculó este equipo»: ya no imprime. Pide un código nuevo.",
        ],
      },
      {
        type: "warning",
        text: "«Nuevo código» detiene la impresión del equipo actual hasta que se empareje con el código nuevo. Hazlo solo si cambiaste el equipo o perdiste el acceso.",
      },
    ],
    keywords: [
      "emparejar",
      "código de emparejamiento",
      "dispositivo desvinculado",
      "esta pantalla imprime",
      "tablet que imprime",
      "tablet de cocina no imprime",
      "código vencido",
      "nuevo código",
      "revocado",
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
    title: "Qué hacer si un pago por QR queda pendiente",
    summary:
      "Cómo actuar cuando Mercado Pago o Webpay no confirman el pago de un comensal.",
    body: [
      {
        type: "warning",
        text: "Pide al comensal que no pague de nuevo. Antes de cobrar de otra forma, confirma si el banco le descontó el dinero.",
      },
      {
        type: "p",
        text: "Los pagos por QR se confirman con el proveedor de pagos. A veces la respuesta tarda: Sazono vuelve a consultarle por su cuenta. El aviso «El pago está en revisión con el proveedor» significa que se confirmará en unos minutos.",
      },
      {
        type: "steps",
        items: [
          "Espera unos minutos y revisa la cuenta de la mesa. Si ves «Hay un pago en curso sobre la cuenta», espera a que termine.",
          "Pregunta qué pantalla vio el comensal: «¡Pago aprobado!», «Pago rechazado», «No pudimos confirmar tu pago» o «Tu pago fue aprobado, pero no pudimos registrarlo».",
          "Si el banco no le cobró nada, puede intentarlo de nuevo desde el QR de su mesa o pagar con el personal del local.",
          "Si el banco sí cobró y el pago sigue sin aparecer en la cuenta, no cobres otra vez. Pide a un administrador que lo revise en «Salud de cobros», en «Pagos», y avisa a soporte con el comprobante del banco.",
        ],
      },
      {
        type: "tip",
        text: "Si al mover o unir una mesa Sazono dice que hay pedidos del QR esperando pago, espera a que paguen o a que se cancelen.",
      },
    ],
    keywords: [
      "pago pendiente",
      "pago no se confirma",
      "pago qr",
      "mercado pago",
      "webpay",
      "transbank",
      "pago en revisión",
      "me cobraron y no se registró",
      "me descontaron y no aparece",
      "pago en curso",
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
    title: "Qué hacer si el terminal dice «No sabemos si se cobró»",
    summary:
      "Cómo resolver un cobro con terminal de resultado dudoso sin cobrar dos veces.",
    body: [
      {
        type: "warning",
        text: "No cobres de nuevo todavía. Mientras el cobro siga sin resolverse, la cuenta y el terminal no aceptan otro cobro.",
      },
      {
        type: "p",
        text: "Este aviso sale cuando no se pudo confirmar el resultado del terminal, o cuando el terminal aprobó el cobro pero Sazono no alcanzó a registrar el pago. En ambos casos la tarjeta del cliente puede estar cobrada.",
      },
      {
        type: "steps",
        items: [
          "Revisa el voucher y la pantalla del terminal para saber si se cobró.",
          "En «Sala y mesas», pulsa «Cobrar» en esa cuenta. Se abre el cobro con terminal y ves «No sabemos si se cobró».",
          "En «Resultado del cobro», elige «No se cobró al cliente» o «Sí se cobró (tengo el voucher)».",
          "Si se cobró, escribe el «N° de operación del voucher», elige el «Tipo de tarjeta» y escribe los «Últimos 4 dígitos».",
          "Pulsa «Confirmar resultado».",
          "Si no eres administrador, aparece «Requiere aprobación de un administrador». Elige al «Administrador», pídele que escriba su «PIN del administrador» y pulsa «Confirmar resultado» otra vez.",
        ],
      },
      {
        type: "p",
        text: "Con «No se cobró al cliente», el cobro se cancela y puedes cobrar de nuevo. Con «Sí se cobró», el pago queda registrado.",
      },
      {
        type: "list",
        items: [
          "«No hay administradores con PIN configurado en esta sucursal»: un administrador debe crear su PIN con «Cambiar PIN».",
          "«Demasiados intentos fallidos»: pide a un administrador que resuelva el cobro.",
          "«El terminal ya tomó el cobro»: sale si intentas cancelar un cobro que el terminal ya tomó. Cancélalo directamente en el terminal.",
        ],
      },
      { type: "link", href: "/staff", label: "Ir a Sala y mesas" },
    ],
    keywords: [
      "no sabemos si se cobró",
      "cobro dudoso",
      "terminal",
      "terminal de tarjeta",
      "terminal no responde",
      "resultado dudoso",
      "voucher",
      "confirmar resultado",
      "pin del administrador",
      "se cobró dos veces",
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
    title: "Cómo leer Salud de cobros cuando muestra diferencias",
    summary: "Qué significa cada diferencia y qué hacer con ella.",
    body: [
      {
        type: "p",
        text: "«Salud de cobros», en «Pagos», revisa que los saldos de las cuentas, los reembolsos, los cobros de terminal y los intentos de pago cuadren entre sí. Elige el «Período a revisar» y pulsa «Revisar de nuevo». Si todo está bien, verás «Todo cuadra».",
      },
      {
        type: "list",
        items: [
          "«Saldo de cuenta no cuadra con los pagos»: abre la cuenta en «Reportes» y revisa sus pagos y descuentos.",
          "«Reembolso mayor que el pago»: no hagas más reembolsos sobre ese pago y revisa sus reembolsos en «Reportes».",
          "«Cobro de terminal aprobado sin pago registrado»: el cliente pudo pagar y la cuenta seguir abierta. Revisa el cobro en el terminal y en la cuenta antes de cobrar otra vez.",
          "«Intento de pago pendiente hace demasiado»: un intento de pago manual lleva más de 15 minutos sin resolverse ni cancelarse. Si el cliente ya pagó, registra el pago; si no, vuelve a cobrar.",
        ],
      },
      {
        type: "p",
        text: "Cada diferencia trae su guía en «Qué hacer:» y unos «Ids de ejemplo». Si no encuentras la explicación, pulsa «Copiar ids» y envíaselos a soporte.",
      },
      {
        type: "tip",
        text: "Si ves «Revisaste demasiadas veces seguidas», espera un minuto y vuelve a intentar.",
      },
      { type: "link", href: "/admin/payments", label: "Ir a Pagos" },
    ],
    keywords: [
      "salud de cobros",
      "cobros que no cuadran",
      "diferencias",
      "saldo no cuadra",
      "reembolso mayor que el pago",
      "cobro de terminal sin pago",
      "intento pendiente",
      "copiar ids",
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
    title: "Qué hacer si olvidaste tu contraseña",
    summary: "Cómo elegir una contraseña nueva con el enlace que llega a tu correo.",
    body: [
      {
        type: "steps",
        items: [
          "En la pantalla de ingreso, pulsa «¿Olvidaste tu contraseña?».",
          "Escribe el correo con el que ingresas y pulsa «Enviar enlace».",
          "Abre el correo y pulsa el enlace. Revisa también la carpeta de spam. El enlace vence en 30 minutos y sirve una sola vez.",
          "Escribe la contraseña nueva (mínimo 8 caracteres), repítela y pulsa «Guardar contraseña».",
          "Pulsa «Ir a iniciar sesión» y entra con la contraseña nueva.",
        ],
      },
      {
        type: "p",
        text: "Al guardarla, tus sesiones abiertas en otros dispositivos dejan de renovarse y se quita el bloqueo por intentos fallidos.",
      },
      {
        type: "list",
        items: [
          "«El enlace no es válido o ya venció»: pulsa «Pedir un enlace nuevo». Si ya guardaste una contraseña con ese enlace, inicia sesión con ella.",
          "«La recuperación por correo no está disponible por ahora»: pide a un administrador de tu restaurante que use «Restablecer contraseña» en «Equipo».",
          "Si eres administrador y restableces la contraseña de alguien: abre a la persona en «Equipo», pulsa «Restablecer contraseña» y copia la «Contraseña temporal». Se muestra una sola vez. Que la persona la cambie apenas entre, con «Cambiar contraseña».",
          "Si «Equipo» dice que la cuenta también pertenece a otro restaurante, la persona debe usar el correo con «¿Olvidaste tu contraseña?».",
          "Si ya no tienes acceso a ese correo y no hay otro administrador que pueda restablecer tu contraseña, contacta a soporte de Sazono. Un propietario de Sazono puede restablecer tu acceso, pero antes comprobará quién eres por un canal que ya conocía, por ejemplo devolviendo la llamada a un número registrado. Te dará una contraseña temporal: cámbiala apenas entres. Nunca dictes tu contraseña actual.",
        ],
      },
      {
        type: "tip",
        text: "Si eres administrador, no puedes restablecer tu propia contraseña desde «Equipo»: usa el correo o pide a otro administrador.",
      },
    ],
    keywords: [
      "olvidé mi contraseña",
      "olvidé mi clave",
      "recuperar contraseña",
      "restablecer contraseña",
      "cambiar contraseña",
      "enlace de recuperación",
      "contraseña temporal",
      "no puedo entrar",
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
    title: "Qué hacer si olvidaste tu PIN o quedó bloqueado",
    summary: "Cómo entrar con tu contraseña y crear un PIN nuevo.",
    body: [
      {
        type: "p",
        text: "El PIN de 4 dígitos sirve para entrar rápido en la app de Android. Los administradores también lo usan para aprobar descuentos, reembolsos y cobros dudosos de terminal.",
      },
      {
        type: "list",
        items: [
          "Tras 5 intentos fallidos, el PIN se bloquea por 15 minutos y verás «PIN bloqueado por demasiados intentos». Antes avisa: «Es tu último intento antes del bloqueo».",
          "Mientras está bloqueado, pulsa «Entrar con correo y contraseña». El bloqueo del PIN y el de la contraseña cuentan por separado.",
        ],
      },
      {
        type: "steps",
        items: [
          "Entra con tu correo y contraseña.",
          "Abre «Cambiar PIN», escribe tu «Contraseña actual» y elige un «PIN nuevo».",
          "Evita repeticiones y secuencias como 1111 o 1234.",
        ],
      },
      {
        type: "p",
        text: "Si tampoco recuerdas tu contraseña, un administrador puede abrirte en «Equipo» y pulsar «Restablecer PIN». Esto borra tu PIN y quita el bloqueo. Entra con tu contraseña y crea uno nuevo con «Cambiar PIN».",
      },
      {
        type: "warning",
        text: "No compartas tu PIN. Nadie puede verlo: un administrador solo puede restablecerlo. Si eres administrador, no puedes restablecer el tuyo desde «Equipo»: usa «Cambiar PIN» o pide a otro administrador.",
      },
    ],
    keywords: [
      "olvidé mi pin",
      "pin bloqueado",
      "pin incorrecto",
      "cambiar pin",
      "restablecer pin",
      "demasiados intentos",
      "entrar con contraseña",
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
    title: "Qué hacer si no puedes iniciar sesión",
    summary:
      "Qué significa cada aviso al ingresar: restaurante, sucursal o cuenta desactivados.",
    body: [
      {
        type: "p",
        text: "Cada restaurante tiene su propia pantalla de ingreso. Entra desde el enlace de tu restaurante; si no lo tienes, un administrador puede copiarlo en «Equipo», en «Enlace de acceso de tu equipo». Si eres del equipo Sazono, entra por «Administración de Sazono». Estos son los avisos más comunes:",
      },
      {
        type: "list",
        items: [
          "«Correo o contraseña incorrectos»: revisa lo que escribiste. Tras 5 intentos fallidos con el mismo correo, el ingreso se bloquea 15 minutos y verás cuánto falta para reintentar.",
          "«No encontramos este restaurante»: el enlace está mal. Pulsa «Buscar mi restaurante» y escribe al menos 2 letras del nombre.",
          "«Este restaurante está desactivado» o «Tu restaurante está suspendido»: contacta a Sazono para reactivar el acceso.",
          "«Tu cuenta fue desactivada»: habla con el administrador de tu restaurante.",
          "«Esta sucursal está desactivada» o «Tus sucursales están desactivadas»: pide a un administrador que las reactive.",
          "«Inicia sesión para continuar»: abriste una pantalla del personal sin sesión. Pulsa «Buscar mi restaurante».",
          "«No pudimos cargar el acceso»: revisa tu internet y pulsa «Reintentar».",
        ],
      },
      {
        type: "tip",
        text: "Si un administrador te restablece la contraseña, o la cambias con el enlace del correo, también se quita el bloqueo por intentos fallidos. Si olvidaste la tuya, usa «¿Olvidaste tu contraseña?».",
      },
    ],
    keywords: [
      "no puedo entrar",
      "no puedo iniciar sesión",
      "correo o contraseña incorrectos",
      "restaurante desactivado",
      "restaurante suspendido",
      "cuenta desactivada",
      "no encontramos este restaurante",
      "cuenta bloqueada",
      "enlace de acceso",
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
    title: "Qué hacer si la app pide actualizar",
    summary:
      "Qué significa la pantalla «Actualiza la app» y cómo seguir trabajando.",
    body: [
      {
        type: "p",
        text: "La pantalla «Actualiza la app» aparece en la app Sazono Staff de Android cuando su versión es más antigua que la mínima que acepta el servidor. No aparece en el navegador.",
      },
      {
        type: "steps",
        items: [
          "Mira «Tu versión». Si aparece «Versión disponible», esa es la que debes instalar.",
          "Si ves «Descargar actualización», púlsalo e instala la versión nueva.",
          "Si no hay botón, la pantalla dice «Pide a tu administrador el archivo de la nueva versión». Pídeselo y, si no lo tiene, que contacte a Sazono.",
          "Abre la app. Si la pantalla sigue, pulsa «Comprobar de nuevo». Si dice «Todavía necesitas actualizar la app», sigues con la versión antigua.",
        ],
      },
      {
        type: "tip",
        text: "Si eres propietario de la plataforma, la versión mínima se cambia en «Ajustes», grupo «App del personal», en «Versión mínima de la app del personal». El valor 0 no bloquea a nadie. Completa «Enlace de descarga de la app» para que aparezca el botón, y «Última versión publicada» para que se muestre «Versión disponible».",
      },
    ],
    keywords: [
      "actualiza la app",
      "actualización obligatoria",
      "versión de la app",
      "app sazono staff",
      "descargar actualización",
      "versión mínima",
      "tablet android",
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
    title: "Qué hacer si el QR de una mesa abre un error",
    summary:
      "Por qué un QR muestra «No pudimos encontrar tu mesa» y cómo arreglarlo.",
    body: [
      {
        type: "p",
        text: "Cada mesa tiene su propio QR. Si el comensal ve «No pudimos encontrar tu mesa», la carta de ese QR no está disponible. Las causas son:",
      },
      {
        type: "list",
        items: [
          "El QR impreso es viejo: se renovó con «Renovar QR» y el código anterior dejó de funcionar.",
          "La mesa está deshabilitada, o es la «Mesa virtual», que no tiene QR.",
          "La sucursal o el restaurante están desactivados.",
          "La sucursal no tiene una carta publicada. Un administrador debe usar «Publicar carta».",
          "El QR se imprimió con una dirección equivocada. Un administrador o supervisor puede revisarla en «Códigos QR para imprimir».",
        ],
      },
      {
        type: "steps",
        items: [
          "Escanea tú el QR de la mesa y mira qué pantalla sale.",
          "Un administrador o supervisor abre «Gestionar mesas», en «Sala y mesas». Si la mesa está deshabilitada, pulsa «Habilitar».",
          "Si el código es viejo, un administrador pulsa «Renovar QR» en esa mesa y se imprime el nuevo.",
        ],
      },
      {
        type: "tip",
        text: "Si la carta abre pero el comensal no puede pedir, un administrador debe revisar «Pedidos por código QR activados» y «Horario de atención» en «Sucursales».",
      },
      {
        type: "tip",
        text: "«Parece que no hay conexión» suele ser un problema de internet del comensal. Si le pasa a varios, avisa a soporte.",
      },
    ],
    keywords: [
      "qr no funciona",
      "no abre el qr",
      "no pudimos encontrar tu mesa",
      "qr viejo",
      "renovar qr",
      "mesa deshabilitada",
      "carta no publicada",
      "códigos qr",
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
    title: "Qué hacer si no llega el correo para cambiar tu contraseña",
    summary:
      "Qué revisar si pediste el enlace de recuperación y no aparece en tu bandeja.",
    body: [
      {
        type: "p",
        text: "Sazono solo envía por correo el enlace para restablecer la contraseña. No envía correos de confirmación de pedidos ni de pagos. Si pediste el enlace y no llega:",
      },
      {
        type: "steps",
        items: [
          "Espera unos minutos y revisa también la carpeta de spam.",
          "Comprueba que escribiste el mismo correo con el que ingresas.",
          "No pidas muchos enlaces seguidos: se pueden pedir hasta 3 por hora para una misma cuenta. Si se supera, no se envía otro.",
          "Abre el enlace antes de 30 minutos. Pasado ese tiempo, pulsa «Pedir un enlace nuevo».",
        ],
      },
      {
        type: "list",
        items: [
          "La pantalla dice lo mismo aunque el correo no exista: «Si el correo corresponde a una cuenta activa…». Si la cuenta o el restaurante están desactivados, no se envía nada.",
          "Si aparece «La recuperación por correo no está disponible por ahora», pide a un administrador de tu restaurante que use «Restablecer contraseña» en «Equipo».",
          "Si ya no tienes acceso a ese correo y no hay otro administrador, contacta a soporte de Sazono: un propietario puede restablecer tu acceso después de comprobar quién eres por un canal que ya conocía. Te dará una contraseña temporal que debes cambiar apenas entres.",
        ],
      },
    ],
    keywords: [
      "no llega el correo",
      "correo de recuperación",
      "enlace de contraseña",
      "spam",
      "restablecer contraseña",
      "correo no disponible",
      "revisa tu correo",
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
    title: "Qué hacer si tu sesión se cierra sola",
    summary: "Por qué Sazono te pide iniciar sesión de nuevo y qué hacer.",
    body: [
      {
        type: "p",
        text: "Tu sesión se renueva sola mientras usas Sazono. Si se cierra, verás un aviso y tendrás que ingresar otra vez. Estos son los avisos y su causa:",
      },
      {
        type: "list",
        items: [
          "«Tu sesión expiró»: la sesión caducó o dejó de ser válida.",
          "«Tu sesión fue cerrada desde otro dispositivo» o «Tu sesión fue cerrada»: alguien cerró tus sesiones. Puede ser que marcaste «Cerrar sesión también en mis otros dispositivos», que cambiaste o restablecieron tu contraseña, o que un administrador desactivó tu cuenta.",
          "«Cerramos tu sesión por seguridad porque se usó desde otro lugar»: si no fuiste tú, cambia tu contraseña con «Cambiar contraseña».",
          "«Tu cuenta fue desactivada»: habla con el administrador de tu restaurante.",
          "«Tu restaurante está suspendido»: contacta a Sazono para reactivarlo.",
          "«Tu sesión se renovó. Vuelve a intentar la acción»: no pasó nada grave. Repite lo que hacías.",
        ],
      },
      {
        type: "steps",
        items: [
          "Inicia sesión de nuevo con tu correo y contraseña, o con tu PIN en la app de Android.",
          "Usa solo tu cuenta: cada persona debe tener la suya.",
          "Si pasa seguido sin motivo, avisa a un administrador.",
        ],
      },
      {
        type: "tip",
        text: "Para cerrar tu sesión en todos tus dispositivos, pulsa «Cerrar sesión» y marca «Cerrar sesión también en mis otros dispositivos». Sirve si perdiste un teléfono.",
      },
    ],
    keywords: [
      "sesión expirada",
      "se cerró mi sesión",
      "me sacó de la cuenta",
      "iniciar sesión de nuevo",
      "cerrar sesión en otros dispositivos",
      "sesión cerrada por seguridad",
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
    title: "Qué significa el aviso de sin conexión",
    summary: "Qué pasa con tus cambios cuando se cae el internet.",
    body: [
      {
        type: "p",
        text: "El aviso «Sin conexión: no podrás enviar cambios hasta que vuelva» significa que el dispositivo perdió internet. Sazono no deja en cola lo que hagas sin conexión para enviarlo después: esos cambios no se envían.",
      },
      {
        type: "steps",
        items: [
          "Revisa el wifi o los datos del dispositivo.",
          "No repitas la acción varias veces. Espera a que desaparezca el aviso.",
          "Cuando vuelva el internet verás «Conexión restablecida» y la pantalla se actualiza sola.",
          "Revisa que lo último que hiciste haya quedado guardado, por ejemplo el pedido o el pago, antes de repetirlo.",
        ],
      },
      {
        type: "list",
        items: [
          "Si abres o recargas una página sin internet, verás la pantalla «Sin conexión» con una nota en inglés y el botón «Reintentar». Se recarga sola cuando vuelve la conexión.",
          "Mientras no hay conexión, lo que ves es lo último que se cargó y puede estar desactualizado.",
        ],
      },
      {
        type: "tip",
        text: "Si eres comensal y tu pedido no se envía, revisa en tus pedidos que no haya salido antes de reintentar.",
      },
    ],
    keywords: [
      "sin conexión",
      "sin internet",
      "no se envía",
      "conexión restablecida",
      "wifi",
      "datos móviles",
      "no podrás enviar cambios",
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
    title: "Qué hacer si un plato agotado sigue apareciendo para pedir",
    summary: "Quién puede agotar un plato y qué revisar si aún se puede pedir.",
    body: [
      {
        type: "p",
        text: "Un plato agotado no se puede pedir, ni por QR ni por el personal. Si aún se puede pedir, revisa esto:",
      },
      {
        type: "list",
        items: [
          "Quién lo marcó: pueden hacerlo administrador, supervisor, caja, cocina y barra. El mesero no puede: avisa a cocina o a un supervisor.",
          "Plato u opción: si solo se agotó una opción, el plato sigue disponible. Agota el plato entero si no se puede preparar.",
          "Pantalla sin actualizar: el cambio se aplica al momento, pero una pantalla abierta hace rato puede mostrar el plato como disponible. Recarga la página. En el celular del comensal la carta se actualiza sola cada pocos minutos.",
          "Si alguien envía un pedido con un plato agotado, el pedido no se envía y sale un error. Hay que quitar el plato y enviar de nuevo.",
        ],
      },
      {
        type: "steps",
        items: [
          "En el tablero «Cocina», pulsa «Agotados» y busca el plato. En «Sala y mesas», al agregar un pedido, también puedes pulsar «Agotar» junto al plato.",
          "Usa el interruptor del plato para marcarlo como agotado.",
          "Cuando vuelva a haber, mueve el interruptor otra vez o pulsa «Reactivar» en «Sala y mesas».",
        ],
      },
      {
        type: "tip",
        text: "Un plato agotado sigue agotado hasta que alguien lo reactive: no vuelve solo al día siguiente.",
      },
    ],
    keywords: [
      "plato agotado",
      "agotar",
      "reactivar",
      "agotados",
      "sigue apareciendo",
      "producto no disponible",
      "opción agotada",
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
    title: "Qué revisar si el número de cuenta o un total no cuadra",
    summary:
      "Descuentos, propina, reembolsos y día de negocio: dónde mirar primero.",
    body: [
      {
        type: "p",
        text: "El número de cuenta lo asigna el sistema solo, en orden, para cada sucursal, cuando se crea la cuenta. Nadie lo edita. No es el «N° de boleta» ni el número de la comanda, que son otros.",
      },
      {
        type: "list",
        items: [
          "Descuento: la cuenta puede tener un descuento aplicado. En el detalle de «Reportes» aparece como «Descuento».",
          "Propina: el total cobrado puede incluir propina. Los reportes la muestran aparte, en «Propinas».",
          "Reembolsos: en «Z diario», «Neto después de reembolsos» ya descuenta lo devuelto.",
          "IVA: el «Neto sin IVA» es menor que el total de la cuenta.",
          "Día de negocio: las ventas de madrugada cuentan en el día anterior. Un administrador define la «Hora en que empieza el día de negocio» en «Sucursales»; por defecto, las 4:00.",
        ],
      },
      {
        type: "steps",
        items: [
          "En «Reportes» (si eres de caja, «Mis ventas»), pestaña «Cierre por cuenta», busca la cuenta por su «N° cuenta».",
          "Revisa sus pagos, descuentos y reembolsos.",
          "Si el saldo no coincide con los pagos, pide a un administrador que mire «Salud de cobros» en «Pagos».",
        ],
      },
      { type: "link", href: "/admin/reports", label: "Ir a Reportes" },
    ],
    keywords: [
      "total no cuadra",
      "número de cuenta",
      "cuenta mal",
      "descuento",
      "propina",
      "reembolso",
      "día de negocio",
      "z diario",
      "cierre por cuenta",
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
    title: "A quién pedir ayuda cuando algo no se resuelve",
    summary: "Cuándo hablar con un administrador y cuándo contactar a soporte.",
    body: [
      {
        type: "list",
        items: [
          "Comensal: avisa a alguien del equipo del local.",
          "Tu cuenta, tu rol o tus credenciales: pide ayuda a un administrador de tu restaurante. Si una acción dice «No tienes permiso para hacer esto», tu rol no la incluye; un administrador puede revisarlo en «Equipo».",
          "Equipo Sazono: tu cuenta y tu rol los administra un propietario de la plataforma, en «Equipo de plataforma».",
          "Un problema de la plataforma, como un restaurante desactivado, un error que se repite o cobros que no cuadran: contacta a soporte.",
        ],
      },
      {
        type: "p",
        text: "Para contactar a soporte usa «Contactar a soporte» en el panel de ayuda «?» (arriba, junto a la campana) o en el menú lateral. También aparece en el «Centro de ayuda» cuando una búsqueda no encuentra nada. Abren el contacto de Sazono y solo aparecen si ese contacto está configurado; si no los ves, pregunta a tu administrador cómo contactar a Sazono.",
      },
      {
        type: "steps",
        items: [
          "Revisa que el mensaje traiga el restaurante, la sucursal y la pantalla donde ocurrió, con el idioma y la versión de la app: el botón los completa solo cuando el contacto lo permite. Si faltan, escríbelos.",
          "Copia el mensaje tal como apareció. Si la pantalla dice «Algo salió mal» y muestra un «Código», inclúyelo.",
          "Agrega la fecha, la hora y el número de cuenta o de comanda, si aplica.",
        ],
      },
      {
        type: "warning",
        text: "Nunca envíes contraseñas, PIN ni códigos de emparejamiento por mensaje, ni siquiera a soporte.",
      },
    ],
    keywords: [
      "contactar a soporte",
      "ayuda",
      "a quién le aviso",
      "soporte",
      "hablar con un administrador",
      "no tengo permiso",
      "código de error",
    ],
    related: [
      "troubleshooting.cannot-login",
      "troubleshooting.payment-not-confirming",
      "troubleshooting.app-update-required",
    ],
  },
];

export default articles;
