import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "waiter.floor-map",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "Cómo leer el mapa de mesas",
    summary:
      "Qué significan los colores, los íconos, las zonas y los filtros de la pantalla de mesas.",
    body: [
      {
        type: "p",
        text: "En «Mesas de la sucursal», cada tarjeta es una mesa. Muestra su código y, si está ocupada, cuánto tiempo lleva abierta. Toca una mesa para ver su detalle. Si trabajas en más de una sucursal, elige la «Sucursal activa» arriba.",
      },
      {
        type: "p",
        text: "La «Leyenda» explica los colores:",
      },
      {
        type: "list",
        items: [
          "«Disponible»: la mesa está libre.",
          "«Ocupada»: tiene una cuenta abierta.",
          "«Pagada, por cerrar»: la cuenta está pagada y falta cerrar la mesa.",
          "«Con saldo pendiente»: la cuenta tiene deuda. Solo se marca para caja, supervisor y administrador. Tú ves el saldo al abrir la mesa.",
          "«Deshabilitada»: la mesa está fuera de servicio.",
        ],
      },
      {
        type: "p",
        text: "Sobre una mesa también puedes ver marcas. Un reloj significa que lleva 30 minutos abierta o más. Un número es la cantidad de pedidos listos para entregar. Una campana significa que el comensal pidió ayuda.",
      },
      {
        type: "p",
        text: "Arriba puedes filtrar por «Todas», «Libres», «Ocupadas» o «Abiertas +30 min». También puedes buscar por nombre o código. Si tu sucursal tiene zonas, elige «Todas las zonas», una zona o «Sin zona». Solo un administrador o un supervisor crea y cambia las zonas.",
      },
    ],
    keywords: [
      "mesas",
      "mapa",
      "salón",
      "colores",
      "estados de mesa",
      "leyenda",
      "zonas",
      "filtros",
      "buscar mesa",
      "mesa libre",
      "mesa ocupada",
      "reloj",
      "cambiar de sucursal",
    ],
    related: ["waiter.open-table", "waiter.ready-and-deliver"],
    routes: ["/staff"],
    tour: "floor",
  },
  {
    id: "waiter.open-table",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "Cómo abrir una mesa",
    summary:
      "Abre la mesa con la cantidad de personas para empezar a tomar pedidos.",
    body: [
      {
        type: "steps",
        items: [
          "En el mapa, toca una mesa «Disponible».",
          "Toca «Abrir mesa».",
          "En «Personas en la mesa», elige cuántas personas se sentaron (de 1 a 30).",
          "Toca «Abrir mesa» para confirmar.",
        ],
      },
      {
        type: "p",
        text: "La app propone la capacidad de la mesa. Cámbiala por la cantidad real de personas.",
      },
      {
        type: "p",
        text: "Si tu sucursal asigna mesas, la mesa queda a tu nombre. Si no es de tu zona habitual, la app te avisa y la abre igual.",
      },
      {
        type: "tip",
        text: "Si la mesa ya está «Ocupada», tócala para retomar su cuenta. Una mesa «Deshabilitada» no se puede abrir.",
      },
    ],
    keywords: [
      "abrir mesa",
      "sentar clientes",
      "comensales",
      "cuántas personas",
      "personas en la mesa",
      "nueva mesa",
      "asignar mesa",
      "mesa asignada",
      "zona",
    ],
    related: ["waiter.add-order", "waiter.floor-map"],
    routes: ["/staff"],
  },
  {
    id: "waiter.add-order",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "Cómo agregar un pedido y enviarlo a cocina",
    summary:
      "Arma el pedido en la mesa y envíalo. Se carga a la cuenta y llega a cocina o a la barra.",
    body: [
      {
        type: "steps",
        items: [
          "Toca la mesa y luego «Agregar pedido».",
          "Busca el producto en el buscador o recorre la lista por categorías.",
          "Toca + junto al producto. Si ya está en el pedido, cambia la cantidad con − y +.",
          "Revisa «Pedido a enviar» y el «Total del pedido», y toca «Enviar pedido». Para quitar una línea, toca la X.",
        ],
      },
      {
        type: "p",
        text: "El pedido se carga a la cuenta de la mesa y llega a cocina o a la barra, según el producto. El cobro lo hace caja después. Si no ves «Agregar pedido», la mesa no está abierta o su cuenta ya está pagada.",
      },
      {
        type: "p",
        text: "Si cierras la ventana con productos sin enviar, la app pregunta si quieres «Descartar pedido».",
      },
      {
        type: "warning",
        text: "Si ves «No pudimos confirmar si el pedido se envió», revisa primero «Lo que se ha pedido» en la mesa. Si el pedido aparece ahí, no lo envíes de nuevo.",
      },
      {
        type: "tip",
        text: "Cada pedido admite hasta 50 líneas. Si llegas al máximo, envía este pedido y crea otro.",
      },
    ],
    keywords: [
      "tomar pedido",
      "agregar pedido",
      "enviar a cocina",
      "comanda",
      "pedido nuevo",
      "ronda",
      "agregar productos",
      "carta",
      "menú",
      "no aparece agregar pedido",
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
    title: "Cómo ver los pedidos listos y marcarlos como entregados",
    summary:
      "Los pedidos listos aparecen en «Pendientes de entregar». Márcalos como entregados cuando lleguen a la mesa.",
    body: [
      {
        type: "p",
        text: "Cuando cocina o la barra termina un pedido, aparece sobre las mesas la franja «Pendientes de entregar». Tiene un botón por mesa con la cantidad de pedidos listos. También ves un aviso con el botón «Abrir mesa» y un número sobre la mesa. En la app Android también puedes recibir una notificación.",
      },
      {
        type: "steps",
        items: [
          "Toca la mesa, en la franja o en el mapa.",
          "En «Lo que se ha pedido», busca el pedido cuyos productos dicen «Listo».",
          "Lleva el pedido a la mesa y toca «Marcar entregado».",
        ],
      },
      {
        type: "p",
        text: "«Solo mis mesas» viene marcado: la franja y los números sobre las mesas cuentan solo tus mesas. Son las que abriste o, si tu sucursal asigna mesas, las que tienes asignadas. Para ver las de todos, desmárcalo en la franja.",
      },
      {
        type: "p",
        text: "Si tu sucursal activó la entrega parcial, cuando una estación termina antes aparece un botón «Entregar» seguido del nombre de esa estación.",
      },
      {
        type: "tip",
        text: "Si tu sucursal activó la entrega automática, los pedidos de mesa listos se marcan como entregados solos después de un tiempo. Si no, hazlo tú. En la mesa virtual siempre se marcan a mano.",
      },
    ],
    keywords: [
      "pedido listo",
      "entregar",
      "marcar entregado",
      "pendientes de entregar",
      "cocina avisó",
      "notificación",
      "entrega parcial",
      "solo mis mesas",
      "entrega automática",
    ],
    related: ["waiter.add-order", "waiter.close-table"],
    routes: ["/staff"],
  },
  {
    id: "waiter.modifiers-notes",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "Cómo elegir opciones y escribir notas",
    summary:
      "Completa las opciones obligatorias de cada plato y deja notas para cocina, por plato o para todo el pedido.",
    body: [
      {
        type: "p",
        text: "Algunos productos tienen opciones, como acompañamientos o extras. Al tocar + se abre la lista de opciones de ese producto.",
      },
      {
        type: "list",
        items: [
          "Un asterisco rojo junto al nombre marca un grupo obligatorio. Mientras falte elegir, ves «Falta elegir» en rojo y el botón dice «Falta elegir:» con el nombre del grupo.",
          "Algunos grupos limitan cuántas opciones puedes elegir. Un contador, por ejemplo 1/2, te lo muestra.",
          "Las opciones con costo extra muestran su precio con +.",
          "Una opción agotada se ve apagada y no se puede elegir.",
          "Cuando todo está completo, el botón dice «Agregar» y el precio.",
        ],
      },
      {
        type: "p",
        text: "Para las notas, escribe en «Nota para este plato (opcional)», bajo el producto en «Pedido a enviar» (hasta 200 caracteres). Para todo el pedido usa «Notas del pedido (opcional)» (hasta 500 caracteres). En pantallas chicas toca «Agregar nota» para ver ese campo.",
      },
      {
        type: "tip",
        text: "Cocina ve las notas de cada plato y las del pedido. Escribe las alergias con claridad.",
      },
    ],
    keywords: [
      "modificadores",
      "opciones",
      "extras",
      "notas",
      "sin cebolla",
      "alergia",
      "falta elegir",
      "obligatorio",
      "acompañamiento",
      "nota para cocina",
    ],
    related: ["waiter.add-order", "waiter.sold-out"],
    routes: ["/staff"],
  },
  {
    id: "waiter.guest-requests",
    audience: ["waiter"],
    category: "daily-work",
    title: "Cómo atender los avisos de los comensales",
    summary:
      "Cuando un comensal llama al mesero o pide la cuenta desde su QR, aparece en «Avisos de los comensales».",
    body: [
      {
        type: "p",
        text: "Los comensales pueden avisar desde el QR de su mesa. El aviso aparece sobre el mapa, en «Avisos de los comensales», como «Llama al mesero» o «Pide la cuenta», con el tiempo que lleva esperando. La mesa también muestra una campana. En la app Android también llega una notificación.",
      },
      {
        type: "steps",
        items: [
          "Toca el aviso para abrir la mesa.",
          "Atiende al comensal.",
          "Vuelve al aviso y toca «Atendido».",
        ],
      },
      {
        type: "p",
        text: "Si pidió la cuenta, puedes imprimirla dentro de la mesa. El cobro lo hace caja, un supervisor o un administrador.",
      },
      {
        type: "tip",
        text: "Si nadie marca el aviso como «Atendido», desaparece solo a los 20 minutos.",
      },
    ],
    keywords: [
      "llamar al mesero",
      "pedir la cuenta",
      "aviso del cliente",
      "comensal llama",
      "atendido",
      "campana",
      "cliente pide la cuenta",
    ],
    related: ["waiter.print-bill", "waiter.team-alerts", "waiter.not-allowed"],
    routes: ["/staff"],
  },
  {
    id: "waiter.print-bill",
    audience: ["waiter"],
    category: "daily-work",
    title: "Cómo imprimir la cuenta para el cliente",
    summary:
      "Imprime la cuenta desde la mesa para que el comensal revise lo que consumió.",
    body: [
      {
        type: "steps",
        items: [
          "Toca la mesa para abrir su detalle.",
          "En «Cuenta actual», toca «Imprimir cuenta». Si hay varias impresoras, elige una en la lista antes de tocar.",
          "Espera el aviso «Enviado a» con el nombre de la impresora.",
        ],
      },
      {
        type: "p",
        text: "«Imprimir cuenta» aparece mientras la cuenta está abierta o tiene un pago parcial. Cuando ya hay pagos, aparece «Imprimir comprobante».",
      },
      {
        type: "p",
        text: "Si la impresora está sin conexión, la app avisa que imprimirá cuando vuelva, hasta 15 minutos. Si tocas el botón dos veces, la app avisa que ya se envió hace un momento y no imprime otra copia.",
      },
      {
        type: "warning",
        text: "Si ves «No hay una impresora de cuentas», pide a un administrador que marque una en «Impresión».",
      },
      {
        type: "tip",
        text: "Imprimir la cuenta no la cobra. El cobro lo hace caja, un supervisor o un administrador.",
      },
    ],
    keywords: [
      "imprimir cuenta",
      "precuenta",
      "pre cuenta",
      "cuenta para el cliente",
      "imprimir comprobante",
      "no imprime",
      "no hay impresora",
      "impresora",
    ],
    related: ["waiter.guest-requests", "waiter.close-table"],
    routes: ["/staff"],
  },
  {
    id: "waiter.move-table",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "Cómo cambiar a un cliente de mesa",
    summary: "Pasa la cuenta, los pedidos y las comandas a una mesa libre.",
    body: [
      {
        type: "steps",
        items: [
          "Toca la mesa ocupada.",
          "Toca «Cambiar de mesa».",
          "En «Mesas libres», elige la mesa nueva. Si hay muchas, usa «Buscar mesa».",
          "Toca el botón «Mover a» con el nombre de la mesa elegida.",
        ],
      },
      {
        type: "p",
        text: "La cuenta, los pedidos y las comandas pasan a la mesa nueva.",
      },
      {
        type: "warning",
        text: "Los comensales deben escanear el QR de la mesa nueva. El QR de la mesa anterior queda libre: si alguien lo usa, se abre una cuenta nueva allí.",
      },
      {
        type: "p",
        text: "No se puede mover una cuenta con pedidos del QR esperando pago, y la mesa elegida debe estar libre. Unir dos cuentas lo hacen caja, un supervisor o un administrador. La mesa virtual no se puede mover.",
      },
    ],
    keywords: [
      "cambiar de mesa",
      "mover cuenta",
      "mover mesa",
      "pasar a otra mesa",
      "cliente se cambió",
      "unir mesas",
    ],
    related: ["waiter.close-table", "waiter.virtual-table"],
    routes: ["/staff"],
  },
  {
    id: "waiter.close-table",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "Cómo cerrar una mesa y qué hacer si no te deja",
    summary:
      "Una mesa se cierra cuando su cuenta no tiene saldo pendiente. Si hay pedidos sin entregar, la app lo avisa.",
    body: [
      {
        type: "steps",
        items: [
          "Abre la mesa y revisa que el «Saldo pendiente» sea cero.",
          "Baja hasta «Cierre manual». Si quieres, toca «Agregar motivo del cierre» y escribe uno.",
          "Toca «Cerrar mesa».",
        ],
      },
      {
        type: "p",
        text: "Al cerrar, la mesa vuelve a quedar «Disponible».",
      },
      {
        type: "p",
        text: "Si «Cerrar mesa» está apagado, la cuenta aún tiene saldo pendiente. El cobro lo hace caja, un supervisor o un administrador: avísales.",
      },
      {
        type: "p",
        text: "Si aparece «Hay pedidos sin entregar», mira «Lo que se ha pedido». Entrega los pedidos que dicen «Listo» con «Marcar entregado». Si cocina aún no termina alguno, espera o avisa a caja o a un supervisor.",
      },
      {
        type: "p",
        text: "La opción «Cerrar igual» solo la aceptan caja, un supervisor o un administrador. Con tu rol, la app muestra un error.",
      },
      {
        type: "tip",
        text: "Si abriste una mesa por error y no pidieron nada, la cuenta está en cero: ciérrala con «Cerrar mesa».",
      },
    ],
    keywords: [
      "cerrar mesa",
      "no puedo cerrar",
      "saldo pendiente",
      "mesa pagada",
      "liberar mesa",
      "pedidos sin entregar",
      "cerrar igual",
      "abrí una mesa por error",
    ],
    related: ["waiter.ready-and-deliver", "waiter.not-allowed"],
    routes: ["/staff"],
  },
  {
    id: "waiter.virtual-table",
    audience: ["waiter"],
    category: "orders-and-tables",
    title: "Cómo atender a un cliente de paso en la mesa virtual",
    summary:
      "La mesa virtual es para clientes sin mesa. Cada uno tiene su propio número y su propia cuenta.",
    body: [
      {
        type: "steps",
        items: [
          "Sobre las mesas, toca la pestaña «Mesa virtual». La otra pestaña es «Salón».",
          "Toca «Nueva mesa virtual», abajo en la pantalla. Se abre la ventana para armar el pedido.",
          "Arma el pedido y toca «Enviar pedido».",
          "Para reconocer al cliente, toca «Agregar nombre» en su tarjeta y escribe un nombre de hasta 40 caracteres.",
        ],
      },
      {
        type: "p",
        text: "La mesa virtual se crea apenas tocas «Nueva mesa virtual». Si cierras la ventana sin enviar nada, la tarjeta queda con «Sin productos». Toca «Agregar pedido» para seguir.",
      },
      {
        type: "p",
        text: "Cuando el pedido está listo, la tarjeta pasa a «Listos para entregar». Toca «Marcar entregado» al entregarlo. Marca «Solo mis mesas virtuales» para ver solo las tuyas.",
      },
      {
        type: "p",
        text: "A diferencia de las mesas del salón, aquí sí puedes cobrar: toca «Cobrar», elige el «Medio de pago» y confirma. «Cerrar» se habilita cuando la cuenta está pagada y entregada, y debajo del botón la app dice qué falta. Las cuentas listas para cerrar están en «Pagados y entregados». Si el cliente se fue sin pagar, toca «Abandonar» y escribe el motivo.",
      },
      {
        type: "warning",
        text: "Si tu sucursal exige caja abierta, no puedes cobrar en efectivo: usa otro medio de pago o pide a caja que cobre. «Descuento» y «Dividir cuenta» no están disponibles para meseros. La mesa virtual no se puede mover ni unir.",
      },
    ],
    keywords: [
      "mesa virtual",
      "cliente de paso",
      "para llevar",
      "sin mesa",
      "mostrador",
      "cobrar mesa virtual",
      "número de pedido",
      "pagados y entregados",
    ],
    related: ["waiter.add-order", "waiter.not-allowed"],
    routes: ["/staff"],
  },
  {
    id: "waiter.team-alerts",
    audience: ["waiter"],
    category: "daily-work",
    title: "Cómo avisar a cocina, caja o a un supervisor",
    summary:
      "Usa la campana «Avisos del equipo» para mandar un mensaje corto a otros roles de tu sucursal.",
    body: [
      {
        type: "steps",
        items: [
          "Toca la campana «Avisos del equipo», arriba en la pantalla.",
          "Toca una de las «Frases rápidas» o escribe tu mensaje (hasta 140 caracteres).",
          "En «¿A quién avisar?», marca los roles: Administrador, Supervisor, Cajero, Mesero, Cocina o Barra.",
          "Toca «Enviar aviso».",
        ],
      },
      {
        type: "p",
        text: "Las frases rápidas son «Agotado:», «Urgente mesa», «Necesito ayuda en» y «Pedido demorado:». Complétalas con el producto o la mesa.",
      },
      {
        type: "p",
        text: "El aviso llega a la pantalla de las personas con esos roles en tu sucursal y, en la app Android, como notificación. Abajo ves los avisos de las «Últimas 24 horas». Los que no has visto dicen «Nuevo».",
      },
      {
        type: "tip",
        text: "Para pedir que caja o un supervisor vaya a tu mesa, márcalos en «¿A quién avisar?» y escribe el número de mesa. Como mesero, la app propone avisar a Cocina y Barra.",
      },
    ],
    keywords: [
      "avisos",
      "avisar a cocina",
      "llamar al supervisor",
      "llamar a caja",
      "necesito ayuda",
      "campana",
      "mensaje al equipo",
      "agotado",
      "pedido demorado",
    ],
    related: ["waiter.guest-requests", "waiter.sold-out", "waiter.not-allowed"],
    routes: ["/staff"],
  },
  {
    id: "waiter.sold-out",
    audience: ["waiter"],
    category: "troubleshooting",
    title: "Qué hacer si un producto está agotado",
    summary:
      "Un producto agotado se ve marcado al armar el pedido y no se puede sumar.",
    body: [
      {
        type: "p",
        text: "Al armar un pedido, un producto agotado se ve apagado, con la etiqueta «Agotado» y sin botón +. Las opciones agotadas dentro de un producto también se ven apagadas.",
      },
      {
        type: "steps",
        items: [
          "Cuéntale al cliente y ofrécele otro producto.",
          "Avisa al equipo con la campana «Avisos del equipo»: toca la frase rápida «Agotado:» y escribe el producto.",
          "Cocina, barra, caja, un supervisor o un administrador pueden marcarlo con «Agotar» y volver a activarlo con «Reactivar».",
        ],
      },
      {
        type: "p",
        text: "Como mesero no ves esos botones, salvo que tengas también uno de esos roles. Es normal.",
      },
      {
        type: "warning",
        text: "Si ya enviaste el pedido y el producto no hay, avisa a caja, a un supervisor o a un administrador para que lo anulen. Si cocina ya empezó a prepararlo, solo lo anula un supervisor o un administrador.",
      },
      {
        type: "tip",
        text: "Si no encuentras un producto, puede estar fuera de horario: arriba de la lista verás «Fuera de horario» con las categorías y cuándo vuelven.",
      },
    ],
    keywords: [
      "agotado",
      "se acabó",
      "sin stock",
      "no hay producto",
      "no puedo agregar",
      "producto no aparece",
      "fuera de horario",
      "reactivar",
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
    title: "Qué no puedes hacer como mesero y a quién pedirlo",
    summary:
      "Algunas acciones son de caja, supervisor o administrador. Aquí ves quién hace cada una.",
    body: [
      {
        type: "p",
        text: "Si no ves un botón, tu rol no puede usar esa acción. Avisa a la persona indicada, por ejemplo con la campana «Avisos del equipo».",
      },
      {
        type: "list",
        items: [
          "Cobrar una mesa: caja, supervisor o administrador. En la mesa virtual sí puedes cobrar.",
          "Dividir la cuenta y aplicar descuentos: caja, supervisor o administrador.",
          "Anular un pedido: caja, supervisor o administrador. Si cocina ya empezó a prepararlo, solo un supervisor o un administrador. La app anula el pedido completo, no un producto suelto.",
          "Abandonar una mesa del salón y unir cuentas: caja, supervisor o administrador.",
          "Crear mesas y zonas, o imprimir los QR: administrador o supervisor. Renovar un QR o eliminar una mesa: solo un administrador.",
          "Con asignación de mesas, reasignar una mesa que atiende otro mesero: un administrador o un supervisor. Verás «Atendida por» y el nombre. Si nadie la tiene, puedes tocar «Tomar esta mesa».",
          "Abrir caja: caja, supervisor o administrador.",
        ],
      },
    ],
    keywords: [
      "no puedo cobrar",
      "no puedo dividir la cuenta",
      "no puedo anular",
      "descuento",
      "permisos",
      "rol",
      "botón no aparece",
      "quién puede",
      "no me deja",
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
    title: "Cómo usar Sazono en la tablet o el celular",
    summary:
      "Pantalla encendida, falta de conexión, actualización de la app y cierre de sesión.",
    body: [
      {
        type: "p",
        text: "Puedes trabajar desde el navegador o desde la app Android Sazono Staff. Ves las mismas mesas y pedidos en los dos.",
      },
      {
        type: "list",
        items: [
          "«Pantalla encendida»: este botón aparece arriba de las mesas si tu dispositivo lo permite. Evita que la pantalla se apague, pero gasta más batería.",
          "Sin conexión: una franja avisa que no podrás enviar cambios hasta que vuelva internet. Cuando vuelve, la app se actualiza sola y muestra «Conexión restablecida».",
          "«Actualiza la app»: si aparece esta pantalla, tu versión ya no es compatible. Toca «Descargar actualización», o pide a tu administrador el archivo de la nueva versión, y luego toca «Comprobar de nuevo».",
          "«Cambiar contraseña», «Cambiar PIN» y «Cerrar sesión» están arriba a la derecha. En pantallas chicas, toca «Abrir menú». «Cambiar PIN» te pide tu contraseña actual.",
        ],
      },
      {
        type: "tip",
        text: "Al cerrar sesión puedes marcar «Cerrar sesión también en mis otros dispositivos». Úsalo si perdiste un teléfono o dejaste tu cuenta abierta en otro equipo. Mientras estés sin sesión, ese dispositivo no recibe avisos de pedidos.",
      },
      {
        type: "p",
        text: "Si ves «Tu sesión expiró», inicia sesión de nuevo.",
      },
    ],
    keywords: [
      "tablet",
      "celular",
      "app Android",
      "pantalla se apaga",
      "sin internet",
      "sin conexión",
      "actualizar app",
      "cerrar sesión",
      "cambiar PIN",
      "cambiar contraseña",
      "sesión expiró",
    ],
    related: ["waiter.sign-in", "waiter.floor-map"],
    routes: ["/staff"],
  },
  {
    id: "waiter.sign-in",
    audience: ["waiter"],
    category: "getting-started",
    title: "Cómo entrar con tu correo o con tu PIN",
    summary:
      "Entra con el enlace de tu restaurante. En la app Android puedes entrar después solo con un PIN de 4 números.",
    body: [
      {
        type: "p",
        text: "Tu administrador te comparte el enlace de acceso de tu restaurante. Ábrelo en el navegador o en la app Sazono Staff.",
      },
      {
        type: "steps",
        items: [
          "Escribe tu «Correo electrónico» y tu «Contraseña».",
          "Toca «Entrar». Llegarás a la pantalla de mesas.",
        ],
      },
      {
        type: "p",
        text: "Si no tienes el enlace, en la pantalla «Inicia sesión para continuar» toca «Buscar mi restaurante». Escribe el nombre del restaurante (al menos 2 letras) y elígelo. Si entraste a otro restaurante, toca «Cambiar de restaurante».",
      },
      {
        type: "p",
        text: "En la app Android, después de entrar con tu contraseña, la app te ofrece crear un PIN de 4 números (puedes tocar «Ahora no»). La próxima vez escribes solo el PIN. Si prefieres la contraseña, toca «Entrar con correo y contraseña».",
      },
      {
        type: "warning",
        text: "Con 5 PIN incorrectos seguidos, el PIN se bloquea por 15 minutos. Mientras tanto, entra con tu contraseña. La app no acepta PIN muy fáciles, como 1111 o 1234.",
      },
      {
        type: "tip",
        text: "Si olvidaste tu contraseña, toca «¿Olvidaste tu contraseña?» en la pantalla de acceso. Te llega un correo con un enlace que dura 30 minutos. Si no llega, pide a un administrador que restablezca tu contraseña desde «Equipo». Si olvidaste el PIN, entra con tu contraseña y crea otro con «Cambiar PIN».",
      },
    ],
    keywords: [
      "iniciar sesión",
      "login",
      "entrar",
      "ingresar",
      "no puedo entrar",
      "contraseña",
      "PIN",
      "clave",
      "olvidé mi contraseña",
      "recuperar contraseña",
      "olvidé mi PIN",
      "enlace de acceso",
      "app Android",
      "buscar mi restaurante",
    ],
    related: ["waiter.tablet-basics", "waiter.floor-map"],
    routes: ["/r/[slug]/login"],
  },
  {
    id: "waiter.my-tips",
    audience: ["waiter", "cashier", "kitchen", "supervisor"],
    category: "account",
    title: "Mis propinas",
    summary: "Revisa lo que falta entregarte, confirma lo que recibiste y decide sobre el fondo común del equipo.",
    body: [
      {
        type: "p",
        text: "En «Mis propinas» ves solo tus datos: lo pendiente, con el detalle de cada pago (fecha, medio, total, consumo y propina), y las entregas que te registraron.",
      },
      {
        type: "steps",
        items: [
          "Toca «Ver detalle» en una entrega para revisar qué pagos cubre y cuánto es tu parte.",
          "Cuando tengas el dinero, toca «Confirmar que la recibí» y luego otra vez para confirmar. Las entregas en que no recibes monto no se confirman.",
          "Toca «Ver más» para revisar entregas anteriores.",
        ],
      },
      {
        type: "p",
        text: "El fondo común es un acuerdo del equipo, no una regla del local. Solo participas si tocas «Acepto» desde tu cuenta, y puedes usar «Retirarme del acuerdo» cuando quieras.",
      },
      {
        type: "warning",
        text: "Al retirarte, el acuerdo termina para todos. Lo que ya entró al fondo sigue siendo de esa versión y se reparte entre sus integrantes, tú incluido, según quiénes trabajaron el periodo.",
      },
      {
        type: "p",
        text: "Si un administrador te puso la contraseña, cámbiala en «Mi perfil» antes de aceptar un acuerdo.",
      },
      { type: "link", href: "/staff/propinas", label: "Ir a Mis propinas" },
    ],
    keywords: [
      "mis propinas",
      "propinas pendientes",
      "confirmar recibo",
      "fondo común",
      "pozo",
      "acuerdo",
      "retirarme",
    ],
    routes: ["/staff/propinas"],
  },
];

export default articles;
