import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "diner.view-menu",
    audience: ["diner"],
    category: "getting-started",
    title: "Cómo ver la carta con el QR de tu mesa",
    summary:
      "Escanea el código de tu mesa, mira la carta, busca platos y cambia el idioma.",
    body: [
      {
        type: "p",
        text: "No necesitas descargar nada ni crear una cuenta. Escanea con la cámara de tu celular el código QR que está sobre tu mesa y se abre la carta del local.",
      },
      {
        type: "steps",
        items: [
          "Arriba verás el nombre del local y «Mesa» con el código de tu mesa.",
          "Toca una categoría de la barra para saltar a esa parte de la carta.",
          "Escribe en el campo «Buscar plato, bebida o ingrediente» para encontrar lo que quieras.",
          "En «Filtrar por dieta o alérgenos» elige opciones como «Vegetariano» o «Sin gluten». Solo aparecen los filtros que sirven para esta carta; si el local no marcó sus platos, no verás esta sección. Con «Limpiar filtros» vuelves a ver todo.",
          "Para cambiar el idioma, toca «Español» o «Inglés» arriba a la izquierda. Sigues en la misma mesa.",
        ],
      },
      {
        type: "p",
        text: "El botón de arriba a la derecha cambia entre modo claro y modo oscuro.",
      },
      {
        type: "warning",
        text: "Los filtros como «Sin gluten» o «Sin mariscos» solo ocultan los platos que el local declaró con ese alérgeno. Un plato sin etiqueta puede aparecer igual. Si tienes una alergia, avísale a tu mesero antes de pedir.",
      },
      {
        type: "p",
        text: "Los nombres de los platos se ven en el otro idioma solo si el local los tradujo.",
      },
      {
        type: "p",
        text: "Al final de la carta, «¿Necesitas ayuda?» abre esta ayuda.",
      },
    ],
    keywords: [
      "carta",
      "menú",
      "escanear qr",
      "código qr",
      "buscar plato",
      "filtros",
      "alergia",
      "alérgenos",
      "vegano",
      "sin gluten",
      "idioma",
      "inglés",
      "cambiar idioma",
      "modo oscuro",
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
    title: "Cómo hacer un pedido desde tu celular",
    summary:
      "Elige tus platos, revisa tu pedido y envíalo. La cocina empieza cuando se confirma el pago.",
    body: [
      {
        type: "steps",
        items: [
          "Toca «Agregar» junto al plato. Si no tiene opciones, se agrega de inmediato y cambias la cantidad con los botones + y −.",
          "Si el plato tiene opciones, se abre una hoja. Completa las marcadas como «obligatorio»: mientras falte alguna verás «Falta elegir».",
          "En esa hoja puedes escribir una nota para el plato, por ejemplo «sin sal solo en la carne». Toca «Agregar» para sumarlo.",
          "Cuando termines, toca «Pedir» en la barra de abajo y revisa cantidades y total en «Tu pedido».",
          "En «¿Algo que debamos saber?» cuéntanos de alergias o cambios para todo el pedido.",
          "Toca «Enviar pedido» y confirma con «Enviar y pagar».",
        ],
      },
      {
        type: "p",
        text: "Después de enviarlo se abre el pago. La cocina empieza a preparar tu pedido cuando el pago se confirma. Cada pedido se paga al enviarlo: si después quieres algo más, haz otro pedido.",
      },
      {
        type: "tip",
        text: "Si cierras «Tu pedido» o recargas la página, tu selección sigue ahí mientras no cierres la pestaña del navegador.",
      },
      {
        type: "tip",
        text: "Si aparece «La conexión está lenta», mira primero en «Tus pedidos» si el pedido ya salió. Así no lo envías dos veces.",
      },
      {
        type: "tip",
        text: "Si ves «Algunos precios cambiaron» o «Actualizamos la carta», revisa «Tu pedido» y envíalo de nuevo.",
      },
    ],
    keywords: [
      "pedir",
      "hacer pedido",
      "carrito",
      "agregar plato",
      "nota",
      "sin cebolla",
      "opciones obligatorias",
      "enviar pedido",
      "falta elegir",
      "pedir más",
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
    title: "Cómo pagar tu pedido o la cuenta desde el celular",
    summary:
      "Elige la propina y el medio de pago. Puedes dejar el pago para después o cancelar un pedido sin pagar.",
    body: [
      {
        type: "p",
        text: "Para un pedido nuevo, el pago se abre solo al enviarlo. Si quedó pendiente, toca «Pagar» en el aviso de arriba; si falló, toca «Reintentar». Para la cuenta de la mesa, toca «Ver y pagar» en el aviso de saldo pendiente.",
      },
      {
        type: "steps",
        items: [
          "Elige la propina: «Sin propina», un porcentaje u «Otro monto». Revisa cuál opción está marcada.",
          "Mira el «Total a pagar».",
          "Si el local acepta más de un medio, elige en «Elige cómo pagar»: «Tarjeta con Mercado Pago» o «Webpay (Transbank)».",
          "Con Mercado Pago, completa los datos de tu tarjeta en la misma página.",
          "Con Webpay, toca «Continuar a Webpay (Transbank)». Te llevamos a un sitio seguro fuera de Sazono y después vuelves.",
        ],
      },
      {
        type: "list",
        items: [
          "La propina es opcional. Si no ves «Sin propina», escribe 0 en «Otro monto». No puede superar el monto a pagar, y si escribes un monto muy alto te pedirá confirmarlo en «Revisar propina».",
          "«Pagar más tarde» cierra la hoja sin cobrar. El aviso de arriba sigue ahí para que pagues después.",
          "«Cancelar pedido» solo aparece al pagar un pedido nuevo. Lo anula sin pagar: no se cobra y no llega a la cocina. Un pedido sin pagar también se cancela solo pasados unos 30 minutos.",
        ],
      },
      {
        type: "warning",
        text: "Si ves «Este local aún no recibe pagos por QR», no puedes pagar desde el celular. Si era un pedido, el personal lo confirmará y te avisará. Si era la cuenta, pídela al mesero.",
      },
    ],
    keywords: [
      "pagar",
      "pago",
      "propina",
      "tarjeta",
      "mercado pago",
      "webpay",
      "transbank",
      "pagar cuenta",
      "pagar más tarde",
      "total a pagar",
      "dejar propina",
      "reintentar pago",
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
    title: "Qué significa el estado de tu pedido",
    summary: "Mira en qué etapa va cada pedido de tu mesa.",
    body: [
      {
        type: "p",
        text: "Cuando hay pedidos en tu mesa, toca «Tus pedidos» para abrir la lista. Aparecen los pedidos de toda la mesa y se actualiza sola cada pocos segundos.",
      },
      {
        type: "list",
        items: [
          "«Por pagar»: solo falta el pago para que empecemos a prepararlo.",
          "«Pago fallido»: el pago no se completó. Puedes intentarlo de nuevo.",
          "«Recibido»: tu pedido va camino a la cocina.",
          "«En cocina»: ya llegó a la cocina.",
          "«Preparando»: lo están preparando.",
          "«Parcialmente listo»: una parte ya está lista y viene en camino.",
          "«Listo»: te lo llevamos enseguida.",
          "«Entregado»: ya está en tu mesa.",
          "«Cancelado»: el pedido se canceló. Si fue un error, avisa al personal.",
        ],
      },
      {
        type: "p",
        text: "Cuando la mesa termina de pagar y todo está entregado, la lista desaparece.",
      },
      {
        type: "tip",
        text: "Mientras un pedido esté «Por pagar» o «Pago fallido» puedes tocar «Cancelar pedido». Si ya pagaste y quieres cambiar algo, habla con el mesero.",
      },
    ],
    keywords: [
      "estado del pedido",
      "dónde está mi pedido",
      "mi pedido no llega",
      "por pagar",
      "pago fallido",
      "en cocina",
      "preparando",
      "entregado",
      "cancelado",
      "tus pedidos",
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
    title: "Cómo cancelar un pedido o cambiar algo después de enviarlo",
    summary:
      "Puedes cancelar tú mismo un pedido que aún no pagaste. Si ya pagaste, avisa al mesero.",
    body: [
      {
        type: "p",
        text: "Desde tu celular solo se puede cancelar un pedido que todavía no está pagado.",
      },
      {
        type: "steps",
        items: [
          "Abre «Tus pedidos» y busca el pedido en «Por pagar» o «Pago fallido».",
          "Toca «Cancelar pedido». También está en la hoja de pago del pedido.",
          "Confirma con «Sí, cancelar pedido». Si te arrepientes, toca «Conservar pedido».",
        ],
      },
      {
        type: "p",
        text: "Al cancelarlo no se cobra nada y el pedido no llega a la cocina. Un pedido sin pagar también se cancela solo pasados unos 30 minutos.",
      },
      {
        type: "list",
        items: [
          "«Hay un pago en curso para este pedido»: espera unos segundos e inténtalo de nuevo.",
          "«Este pedido ya no se puede cancelar»: ya se pagó o ya estaba cancelado. Revisa su estado en «Tus pedidos».",
        ],
      },
      {
        type: "warning",
        text: "Si el pedido ya está pagado («Recibido», «En cocina» o más adelante), no se cancela desde el celular. Avisa al mesero cuanto antes.",
      },
    ],
    keywords: [
      "cancelar pedido",
      "anular pedido",
      "me equivoqué",
      "cambiar pedido",
      "quitar un plato",
      "pedido por error",
      "no quiero pagar",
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
    title: "Cómo llamar al mesero o pedir la cuenta",
    summary: "Avisa al personal con un toque, sin levantar la mano.",
    body: [
      {
        type: "steps",
        items: [
          "Arriba de la carta hay dos botones: «Llamar al mesero» y «Pedir la cuenta».",
          "Toca el que necesites. El botón cambia a «Aviso enviado» y verás un mensaje de confirmación.",
          "Con «Llamar al mesero», un mesero irá a tu mesa. Con «Pedir la cuenta», te llevarán la cuenta a la mesa.",
        ],
      },
      {
        type: "p",
        text: "Después de avisar, el botón queda en «Aviso enviado» unos 30 segundos. Si alguien de tu mesa ya avisó hace un momento, verás «Ya avisamos al personal hace un momento». Espera unos segundos antes de volver a avisar.",
      },
      {
        type: "p",
        text: "Si dice «No pudimos avisar al personal», inténtalo otra vez o avisa a alguien del equipo.",
      },
      {
        type: "tip",
        text: "Si hay saldo pendiente, también puedes pagar la cuenta desde tu celular, sin esperar al mesero.",
      },
    ],
    keywords: [
      "llamar al mesero",
      "llamar al garzón",
      "camarero",
      "pedir la cuenta",
      "avisar al personal",
      "necesito ayuda",
      "mesero",
      "la cuenta por favor",
      "aviso enviado",
    ],
    related: ["diner.pay-from-phone", "diner.order-status"],
    routes: ["/qr"],
  },
  {
    id: "diner.split-bill",
    audience: ["diner"],
    category: "payments",
    title: "Cómo dividir la cuenta entre varias personas",
    summary:
      "Reparte la cuenta en partes iguales o paga solo tus productos, y comparte el enlace de cada parte.",
    body: [
      {
        type: "p",
        text: "Depende del local. Las opciones aparecen dentro de «Tu cuenta» cuando el local tiene activada la división, acepta pagos por QR y el saldo alcanza para partes de al menos $500. Si no las ves, pide ayuda al mesero.",
      },
      {
        type: "steps",
        items: [
          "Toca «Ver y pagar» en el aviso de la cuenta pendiente. Se abre «Tu cuenta».",
          "En «¿Van a pagar por separado?» elige «Dividir en partes iguales» o «Pagar solo lo mío».",
          "En partes iguales, indica entre cuántas personas (de 2 a 10) y toca «Crear división».",
          "Con «Pagar solo lo mío», marca lo que consumiste y toca «Pagar mis productos». Te lleva a tu página de pago y lo que no elijas queda como «Resto de la cuenta».",
          "En «Cuenta dividida» ves cada parte. Toca «Pagar esta parte» o usa los íconos para mostrar el QR de esa persona, compartir su enlace (si tu celular lo permite) o copiarlo.",
        ],
      },
      {
        type: "p",
        text: "Cada persona paga su parte desde su celular y elige su propina. Cada parte debe ser de al menos $500 y la pantalla te avisa si no se cumple. Para volver a ver las partes, toca «Ver partes» en el aviso de arriba.",
      },
      {
        type: "warning",
        text: "Si se agregan productos o se registra un pago, la división se cancela: verás «La cuenta cambió» y podrás tocar «Dividir de nuevo» para dividir lo que queda. Si pagas toda la cuenta, las partes sin pagar se cancelan.",
      },
      {
        type: "tip",
        text: "«Cancelar división» deja sin efecto las partes sin pagar y mantiene las ya pagadas. Si el personal creó la división, pídele que la cancele.",
      },
    ],
    keywords: [
      "dividir cuenta",
      "separar cuenta",
      "pagar por separado",
      "partes iguales",
      "pagar solo lo mío",
      "compartir enlace",
      "cada uno paga lo suyo",
      "cuenta dividida",
    ],
    related: ["diner.pay-your-share", "diner.pay-from-phone"],
    routes: ["/qr"],
  },
  {
    id: "diner.pay-your-share",
    audience: ["diner"],
    category: "payments",
    title: "Cómo pagar tu parte con el enlace o el QR de división",
    summary: "Abre tu enlace, revisa el monto y paga tu parte sin crear cuenta.",
    body: [
      {
        type: "steps",
        items: [
          "Abre el enlace que te compartieron o escanea el QR de tu parte.",
          "Revisa «Tu parte» y, si aparecen, los «Productos de tu parte».",
          "Elige la propina o «Sin propina». La propina no puede superar tu parte.",
          "Paga según lo que ofrezca el local: con Mercado Pago completas los datos de tu tarjeta en la página; con Webpay tocas «Continuar a Webpay (Transbank)».",
        ],
      },
      {
        type: "p",
        text: "Al terminar verás «¡Ya pagaste tu parte!» con los datos de tu pago: fecha y hora, propina y código de comprobante.",
      },
      {
        type: "list",
        items: [
          "«Falta el enlace de pago»: pide a quien organizó la cuenta que te lo comparta de nuevo.",
          "«No encontramos tu parte de la cuenta»: puede que el enlace ya no esté activo. Avisa a alguien del equipo.",
          "«No pudimos cargar tu parte»: revisa tu conexión e inténtalo de nuevo.",
          "«Esta división fue cancelada»: pide un nuevo enlace de pago a alguien del equipo.",
          "«Esta cuenta ya fue cerrada»: ya no admite pagos. Si crees que es un error, avisa al equipo.",
          "«Este local aún no recibe pagos por QR»: pídele al personal que cobre tu parte.",
        ],
      },
      {
        type: "warning",
        text: "Comparte cada enlace solo con la persona que paga esa parte.",
      },
    ],
    keywords: [
      "pagar mi parte",
      "enlace de pago",
      "qr de pago",
      "división de cuenta",
      "link de pago",
      "me pasaron un link",
      "pagué mi parte",
    ],
    related: ["diner.split-bill", "diner.payment-not-confirmed"],
    routes: ["/split"],
  },
  {
    id: "diner.receipt",
    audience: ["diner"],
    category: "payments",
    title: "Cómo ver tu comprobante de pago",
    summary:
      "Revisa lo que pagaste y descarga la boleta electrónica si el local la emite.",
    body: [
      {
        type: "p",
        text: "Cuando la cuenta de la mesa queda pagada completa, arriba aparece «Tu comprobante de pago». Toca «Ver».",
      },
      {
        type: "p",
        text: "El comprobante muestra los productos, el consumo, la propina, el total pagado y cómo pagaste.",
      },
      {
        type: "list",
        items: [
          "«Descargar PDF»: baja tu boleta electrónica cuando ya fue emitida.",
          "«Tu boleta se está emitiendo»: la página se actualiza sola. Espera un momento.",
          "«No se pudo emitir. Pide ayuda al local.»: avisa al personal.",
          "«Este local aún no emite boleta electrónica para este pago.»: el local no la emitió. Consulta con el personal.",
          "«Imprimir comprobante» abre la impresión de tu celular o navegador. «Volver a la mesa» te lleva de vuelta a la carta.",
        ],
      },
      {
        type: "tip",
        text: "Si pagaste solo tu parte con el enlace de división, tu comprobante aparece en esa misma página.",
      },
      {
        type: "p",
        text: "Si ya cerraron la mesa, el aviso solo aparece en el mismo celular y navegador donde viste la cuenta.",
      },
      {
        type: "p",
        text: "Si la página dice que el comprobante aparece cuando el pago está confirmado, espera unos segundos y vuelve a intentar. Si dice «Falta el comprobante», abre el enlace desde la pantalla de tu mesa. Si dice «No pudimos mostrar el comprobante», inténtalo de nuevo en unos minutos.",
      },
    ],
    keywords: [
      "comprobante",
      "boleta",
      "boleta electrónica",
      "recibo",
      "descargar pdf",
      "imprimir",
      "ticket de pago",
    ],
    related: ["diner.pay-from-phone", "diner.pay-your-share"],
    routes: ["/qr/receipt", "/qr"],
  },
  {
    id: "diner.payment-not-confirmed",
    audience: ["diner"],
    category: "troubleshooting",
    title: "Qué hacer si tu pago no se confirma",
    summary:
      "Qué significan los mensajes de pago pendiente, rechazado o aprobado sin registrar.",
    body: [
      {
        type: "warning",
        text: "No pagues dos veces. Espera y revisa antes de reintentar.",
      },
      {
        type: "list",
        items: [
          "«Estamos confirmando tu pago»: puede tardar unos segundos. No cierres la ventana.",
          "«No pudimos confirmar tu pago a tiempo»: revisa con el mesero antes de reintentar. En «Tus pedidos», si el pedido aparece como «Recibido» o más adelante, el pago entró. Si pagabas la cuenta, mira si el saldo pendiente bajó.",
          "«Tu tarjeta fue rechazada»: puedes probar con otra.",
          "«Ya hay un pago en curso»: espera unos segundos.",
          "«La cuenta cambió mientras pagabas»: revisa el saldo actualizado.",
          "«El personal está cobrando esta cuenta ahora»: espera unos segundos e inténtalo de nuevo.",
        ],
      },
      {
        type: "p",
        text: "En el enlace de tu parte, si no se pudo confirmar verás «Revisar estado del pago» y «Probar con otra tarjeta». Revisa el estado antes de probar con otra.",
      },
      {
        type: "p",
        text: "Al volver de Webpay verás una de estas pantallas:",
      },
      {
        type: "list",
        items: [
          "«Confirmando tu pago»: espera unos segundos.",
          "«¡Pago aprobado!»: todo listo.",
          "«Pago rechazado», «Pago cancelado» o «Tiempo agotado»: el pago no se completó. Puedes intentarlo de nuevo desde tu mesa.",
          "«Tu pago fue aprobado, pero no pudimos registrarlo»: no vuelvas a pagar. Avisa al personal y muestra tu comprobante del banco.",
          "«No encontramos este pago»: si te cobraron, avisa al personal y muestra tu comprobante del banco.",
          "«No pudimos confirmar tu pago»: revisa con el mesero antes de intentarlo de nuevo.",
          "«No hay información de pago»: ese enlace no trae datos de un pago. Si pagaste, revisa con el mesero.",
        ],
      },
      {
        type: "tip",
        text: "Si no aparece «Volver a tu mesa», escanea de nuevo el QR de tu mesa.",
      },
      {
        type: "tip",
        text: "Si crees que te cobraron de más, avisa al personal y muestra el comprobante de tu banco.",
      },
    ],
    keywords: [
      "pago pendiente",
      "pago no se confirma",
      "me cobraron dos veces",
      "me cobraron de más",
      "pago rechazado",
      "tarjeta rechazada",
      "webpay",
      "volver de webpay",
      "pago aprobado",
      "no se registró el pago",
      "comprobante del banco",
    ],
    related: ["diner.pay-from-phone", "diner.pay-your-share", "diner.receipt"],
    routes: ["/pago/retorno", "/qr", "/split"],
  },
  {
    id: "diner.cannot-order-now",
    audience: ["diner"],
    category: "troubleshooting",
    title: "Qué hacer si no puedes pedir o un plato no está disponible",
    summary:
      "Qué significan los avisos de fuera de horario, agotado o disponible más tarde.",
    body: [
      {
        type: "list",
        items: [
          "«Ahora estamos fuera de horario»: puedes mirar la carta, pero no pedir por QR hasta la hora que indica el aviso. Esto vale también para mesas ya abiertas: pídele tu pedido al mesero.",
          "«Esta sucursal no recibe pedidos por QR»: pídele tu pedido al mesero.",
          "«Disponible más tarde»: algunas categorías se habilitan según el horario. Cada una indica desde cuándo.",
          "«Ahora no hay platos disponibles»: vuelve a mirar en un rato.",
          "«Agotado por hoy»: el plato se ve atenuado y no se puede agregar.",
          "Opción «no disponible» dentro de un plato: elige otra.",
        ],
      },
      {
        type: "p",
        text: "Si un plato de tu pedido deja de estar disponible, lo quitamos y te avisamos con «Quitamos de tu pedido lo que ya no está disponible» y el nombre del plato. Revisa tu pedido antes de enviarlo.",
      },
      {
        type: "tip",
        text: "La carta se actualiza sola, pero un cambio del local puede tardar unos minutos en verse. Si no lo ves, recarga la página.",
      },
    ],
    keywords: [
      "no puedo pedir",
      "no me deja pedir",
      "fuera de horario",
      "agotado",
      "no disponible",
      "disponible más tarde",
      "no aparece el botón agregar",
      "cerrado",
    ],
    related: ["diner.view-menu", "diner.place-order", "diner.qr-not-working"],
    routes: ["/qr"],
  },
  {
    id: "diner.qr-not-working",
    audience: ["diner"],
    category: "troubleshooting",
    title: "Qué hacer si el QR no funciona",
    summary:
      "Qué significan los mensajes cuando no se abre la carta de tu mesa.",
    body: [
      {
        type: "list",
        items: [
          "«Escanea el código QR de tu mesa»: abriste la página sin el código. Escanea el QR que está sobre tu mesa.",
          "«No pudimos encontrar tu mesa»: puede que el código ya no esté activo, por ejemplo si el local lo reemplazó, o que la carta aún no esté lista.",
          "«Parece que no hay conexión»: revisa tu internet.",
          "«La carta está en pausa»: el local todavía prepara sus platos. Vuelve a mirar en un rato.",
        ],
      },
      {
        type: "steps",
        items: [
          "Revisa tu conexión a internet.",
          "Toca «Volver a intentar».",
          "Escanea de nuevo el QR de tu mesa.",
          "Si sigue igual, avisa a alguien del equipo para que te ayude.",
        ],
      },
    ],
    keywords: [
      "qr no funciona",
      "no abre el qr",
      "no encontramos tu mesa",
      "escanear qr",
      "no carga la carta",
      "sin conexión",
      "carta en pausa",
      "código qr viejo",
    ],
    related: ["diner.view-menu", "diner.cannot-order-now"],
    routes: ["/qr"],
  },
];

export default articles;
