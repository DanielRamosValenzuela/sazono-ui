import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "admin-payments.connect-mercado-pago",
    audience: ["admin"],
    category: "payments",
    title: "Cómo conectar Mercado Pago para cobrar por QR",
    summary:
      "Conecta la cuenta de Mercado Pago del restaurante para que los pagos por QR se depositen en ella.",
    body: [
      {
        type: "p",
        text: "Los pagos que tus clientes hacen por código QR se depositan directamente en tu propia cuenta de Mercado Pago. Solo el dueño del restaurante (administrador de todas las sucursales) puede conectarla.",
      },
      {
        type: "steps",
        items: [
          "En el menú Administración, entra a «Pagos».",
          "En la tarjeta «Mercado Pago», pulsa «Conectar Mercado Pago».",
          "Lee el aviso: se conectará la cuenta de Mercado Pago que tengas abierta en este navegador. Si no es la del restaurante, cierra sesión en Mercado Pago o usa una ventana de incógnito antes de seguir.",
          "Pulsa «Continuar a Mercado Pago» y autoriza la conexión.",
          "Al volver verás «Tu cuenta de Mercado Pago quedó conectada» y el estado «Conectado», junto con el «Ambiente» y «Conectado desde».",
        ],
      },
      {
        type: "warning",
        text: "Si el aviso dice «Estás en modo de pruebas», conecta una cuenta de vendedor de prueba, no tu cuenta real.",
      },
      {
        type: "tip",
        text: "Si no ves «Conectar Mercado Pago», puede que ya esté conectada (verás «Pausar» y «Desconectar») o que tu cuenta no sea de dueño: puedes ver el estado, pero no cambiarlo. En ese caso, pídele a quien administra todas las sucursales que lo conecte. Si la conexión falla varias veces, avisa a Sazono: la pasarela puede no estar habilitada en la plataforma.",
      },
      { type: "link", href: "/admin/payments", label: "Ir a Pagos" },
    ],
    keywords: [
      "mercado pago",
      "mercadopago",
      "conectar pasarela",
      "conectar cuenta de pago",
      "cobrar por qr",
      "pago online",
      "vincular mercado pago",
      "los clientes no pueden pagar",
      "cuenta de pago",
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
    title: "Cómo conectar Transbank (Webpay) con tu código de comercio",
    summary:
      "Ingresa el código de comercio de Transbank y elige el ambiente para cobrar con Webpay por QR.",
    body: [
      {
        type: "p",
        text: "Transbank se conecta ingresando a mano el código de comercio que Transbank te asignó. Solo el dueño del restaurante (administrador de todas las sucursales) puede hacerlo.",
      },
      {
        type: "steps",
        items: [
          "En el menú Administración, entra a «Pagos» y busca la tarjeta «Transbank (Webpay)».",
          "En «Código de comercio» escribe los 12 dígitos, sin espacios ni guiones. El botón se activa solo cuando están completos.",
          "En «Ambiente» elige «Integración (pruebas)» para probar o «Producción» para cobrar de verdad.",
          "Pulsa «Conectar Transbank». Si elegiste «Producción», se abre «Conectar en producción»: revisa el código y pulsa «Conectar». Los cobros serán reales con ese código.",
          "Verás «Tu cuenta de Transbank quedó conectada» y el estado «Conectado».",
        ],
      },
      {
        type: "warning",
        text: "Antes de confirmar en producción, revisa el código. Desde ese momento los cobros son reales.",
      },
      {
        type: "tip",
        text: "Si aparece «No pudimos conectar la cuenta de Transbank», revisa el código e inténtalo de nuevo. Si el código es correcto y falla igual, avisa a Sazono: Transbank puede no estar habilitado en la plataforma.",
      },
    ],
    keywords: [
      "transbank",
      "webpay",
      "código de comercio",
      "commerce code",
      "integración",
      "producción",
      "pasarela",
      "conectar transbank",
      "pagar con tarjeta por qr",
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
    title:
      "Estados de una pasarela y qué hacen Pausar, Preferida y Desconectar",
    summary:
      "Entiende cada estado de Mercado Pago y Transbank y qué cambia al pausar, marcar como preferida o desconectar.",
    body: [
      {
        type: "p",
        text: "Cada pasarela muestra un estado en su tarjeta de Pagos:",
      },
      {
        type: "list",
        items: [
          "«Conectado»: se ofrece a tus clientes por QR.",
          "«Pausado»: sigue conectada, pero no se ofrece hasta que pulses «Reanudar».",
          "«Conexión pendiente»: empezaste a conectar Mercado Pago y no terminó. Pulsa «Conectar Mercado Pago» otra vez.",
          "«Con error»: Mercado Pago rechazó la conexión o no pudo renovar el acceso. Conéctalo de nuevo.",
          "«Desconectado» o «No conectado»: no hay una cuenta activa. Conéctala de nuevo.",
        ],
      },
      {
        type: "p",
        text: "Los botones de cada tarjeta son solo para el dueño:",
      },
      {
        type: "list",
        items: [
          "«Pausar»: pide confirmar y deja de ofrecer la pasarela sin perder la conexión. Si es la única activa, no habrá pago en línea.",
          "«Marcar como preferida»: aparece en la pasarela que no es la preferida. La tarjeta pasa a mostrar «Preferida» y tus clientes la ven primero, con la etiqueta «Recomendado». Si cambias la preferida, el aviso trae «Deshacer».",
          "«Desconectar»: pide confirmar con «Sí, desconectar». Tus clientes no podrán pagar con esa pasarela hasta que la conectes de nuevo.",
        ],
      },
      {
        type: "tip",
        text: "En el Resumen, «Requiere atención» avisa de una «cuenta de pago con problemas».",
      },
    ],
    keywords: [
      "pausar pasarela",
      "reanudar",
      "preferida",
      "recomendado",
      "desconectar",
      "estado de la conexión",
      "con error",
      "conexión pendiente",
      "no veo el botón conectar",
      "solo el dueño",
      "mercado pago o transbank",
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
    title: "Cómo revisar la salud de los cobros y qué hacer con cada aviso",
    summary:
      "Revisa si saldos, reembolsos, cobros de terminal e intentos de pago cuadran entre sí.",
    body: [
      {
        type: "p",
        text: "En Pagos, bajo las tarjetas de las pasarelas, está «Salud de cobros» (la ve cualquier administrador). Revisa que los saldos de las cuentas, los reembolsos, los cobros de terminal y los intentos de pago cuadren entre sí. Elige el período en el selector (últimos 7, 30, 90 o 365 días; por defecto, 30) y pulsa «Revisar de nuevo». Sin diferencias verás «Todo cuadra». Cada aviso muestra ids de ejemplo que puedes copiar con «Copiar ids».",
      },
      {
        type: "list",
        items: [
          "«Saldo de cuenta no cuadra con los pagos»: el saldo pendiente no es el total menos lo pagado. Abre la cuenta en Reportes, revisa sus pagos y descuentos, y pasa los ids a soporte si no hay explicación.",
          "«Reembolso mayor que el pago»: se reembolsó más dinero (o propina) que lo cobrado. No hagas más reembolsos sobre ese pago, revisa los reembolsos en Reportes y avisa a soporte con los ids.",
          "«Cobro de terminal aprobado sin pago registrado»: el terminal aprobó el cobro, pero la cuenta no tiene el pago; puede que el cliente haya pagado y la cuenta siga abierta. Revisa el voucher y la cuenta antes de volver a cobrar.",
          "«Intento de pago pendiente hace demasiado»: un intento manual lleva más de 15 minutos sin resolverse. Si el cliente ya pagó, registra el pago; si no, vuelve a cobrar. Pasa los ids a soporte si se repite.",
        ],
      },
      {
        type: "tip",
        text: "Si ves «Revisaste demasiadas veces seguidas», espera un minuto y vuelve a intentar.",
      },
    ],
    keywords: [
      "salud de cobros",
      "saldo no cuadra",
      "descuadre",
      "reembolso mayor que el pago",
      "cobro de terminal sin pago",
      "intento de pago pendiente",
      "integridad de pagos",
      "copiar ids",
      "diferencias",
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
    title: "Cómo registrar un terminal de tarjeta para cobrar en caja",
    summary:
      "Agrega un terminal simulado para practicar o un Mercado Pago Point para cobrar de verdad.",
    body: [
      {
        type: "p",
        text: "Los terminales activos aparecen como opción «Tarjeta (terminal)» en «Medio de pago» al cobrar una cuenta. Se registran por sucursal y solo un administrador de esa sucursal puede hacerlo.",
      },
      {
        type: "steps",
        items: [
          "En el menú Administración, entra a «Terminales de tarjeta». Si administras varias sucursales, elige la «Sucursal».",
          "En «Agregar terminal» escribe el «Nombre» y elige el «Tipo de terminal»: «Simulado» o «Mercado Pago Point».",
          "Con «Simulado», define los «Segundos que demora en aprobar». Sirve para ensayar sin hardware: un total que termina en 99 se rechaza y uno que termina en 98 deja el cobro en duda. «Cómo probar con el simulador» explica los demás casos.",
          "Con «Mercado Pago Point», pega el «ID del terminal en Mercado Pago». El «Modo de prueba» viene activado y no cobra dinero real.",
          "Pulsa «Agregar terminal».",
        ],
      },
      {
        type: "warning",
        text: "Si apagas «Modo de prueba», cada cobro se hace en la cuenta de Mercado Pago conectada del restaurante y cobra dinero real. Antes de guardar, confirma en «Sí, cobrar de verdad».",
      },
      {
        type: "tip",
        text: "Para cambiar el nombre, el ID o el modo de prueba usa «Editar». Un terminal con cobros no se puede borrar: usa «Desactivar». Con el «Modo de prueba» apagado, Sazono comprueba el ID en tu cuenta de Mercado Pago: si no lo reconoce, revisa que esté bien escrito y que el terminal esté vinculado a tu cuenta.",
      },
    ],
    keywords: [
      "terminal de tarjeta",
      "datáfono",
      "máquina de tarjetas",
      "mercado pago point",
      "terminal simulado",
      "modo de prueba",
      "cobrar con tarjeta en caja",
      "agregar terminal",
      "id del terminal",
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
    title: "Qué hacer si un cobro con terminal dice «No sabemos si se cobró»",
    summary:
      "Resuelve un cobro de terminal dudoso con el voucher, sin cobrar dos veces al cliente.",
    body: [
      {
        type: "p",
        text: "Si el terminal no confirma el resultado, el cobro queda en duda y la cuenta no se puede cobrar de nuevo hasta resolverlo. No cobres otra vez todavía.",
      },
      {
        type: "steps",
        items: [
          "Revisa el voucher o la pantalla del terminal para saber si se cobró al cliente.",
          "En la ventana del cobro, elige «No se cobró al cliente» o «Sí se cobró (tengo el voucher)».",
          "Si se cobró, escribe el «N° de operación del voucher» (mínimo 4 caracteres), elige el «Tipo de tarjeta» («Crédito» o «Débito») y escribe los «Últimos 4 dígitos».",
          "Pulsa «Confirmar resultado».",
        ],
      },
      {
        type: "p",
        text: "Un administrador resuelve el cobro directamente. Si eres cajero o supervisor, al pulsar «Confirmar resultado» se pide la aprobación de un administrador: debe elegir su nombre en «Administrador», escribir su «PIN del administrador» y pulsar «Confirmar resultado» otra vez. El PIN es personal: que lo escriba el propio administrador.",
      },
      {
        type: "tip",
        text: "En el Resumen, «Requiere atención» cuenta estos cobros como «cobro con terminal sin resultado claro». Si cierras la ventana, el cobro dudoso reaparece al volver a abrir el cobro de esa cuenta.",
      },
      {
        type: "tip",
        text: "Si al cancelar un cobro en curso aparece «El terminal ya tomó el cobro», cancélalo directamente en el terminal.",
      },
    ],
    keywords: [
      "cobro dudoso",
      "no sabemos si se cobró",
      "terminal no responde",
      "voucher",
      "resolver cobro",
      "cobro sin resultado claro",
      "pin del administrador",
      "cobrar dos veces",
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
    title: "Cómo conectar la facturación electrónica con OpenFactura",
    summary:
      "Conecta tu cuenta de OpenFactura para que Sazono emita boletas electrónicas al pagar cada cuenta.",
    body: [
      {
        type: "p",
        text: "Con OpenFactura conectada, Sazono emite una boleta electrónica cuando una cuenta queda pagada y una nota de crédito en los reembolsos. La boleta no incluye la propina. Sin proveedor conectado no se emiten boletas, y un fallo del proveedor nunca bloquea los cobros. La conexión vale para todo el restaurante.",
      },
      {
        type: "steps",
        items: [
          "En el menú Administración, entra a «Facturación electrónica».",
          "En «Ambiente» elige «Sandbox (pruebas)» o «Producción».",
          "Pega la «API key de OpenFactura». Se guarda cifrada y no se vuelve a mostrar.",
          "Pulsa «Probar conexión y guardar». Verás «Conexión verificada y guardada» y la etiqueta «Configurada».",
        ],
      },
      {
        type: "warning",
        text: "Producción requiere que tu empresa esté habilitada como emisor de boletas en el SII y tener contratado el plan con OpenFactura. El RUT de la API key debe coincidir con el del restaurante. El sandbox emite documentos de prueba sin validez tributaria.",
      },
      {
        type: "tip",
        text: "Si dice «La API key no es válida para ese ambiente», revisa que la key sea del ambiente elegido. Si dice «La API key pertenece a otro RUT distinto al del restaurante», estás usando la key de otra empresa. Con «OpenFactura no responde», intenta más tarde.",
      },
      {
        type: "tip",
        text: "Si dice «Faltan datos del emisor», pídele a Sazono que complete los datos fiscales del restaurante. Para reemplazar la key, pega la nueva y pulsa «Probar y reemplazar key». Para cambiar de ambiente, pega la key de ese ambiente y confirma «Cambiar entorno»; si hay boletas pendientes, espera a que se emitan. Para apagarla usa «Desactivar» y luego «Confirmar desactivación».",
      },
    ],
    keywords: [
      "openfactura",
      "boleta electrónica",
      "facturación electrónica",
      "sii",
      "api key",
      "sandbox",
      "producción",
      "emitir boletas",
      "rut no coincide",
      "datos fiscales",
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
    title: "Estados de las boletas y cuándo usar Reintentar o Volver a emitir",
    summary:
      "Qué significa cada estado de un documento tributario y qué hacer cuando una boleta no sale.",
    body: [
      {
        type: "p",
        text: "En «Facturación electrónica», la lista «Documentos tributarios» muestra las boletas y notas de crédito de la sucursal. Puedes filtrar por estado, tipo, folio y fechas.",
      },
      {
        type: "list",
        items: [
          "«Pendiente»: está en cola y se reintenta sola.",
          "«Emitida»: ya tiene folio. «Ver boleta» abre el PDF (en una nota de crédito, «Ver nota de crédito»).",
          "«Rechazada»: el proveedor o el SII no la aceptó.",
          "«Requiere reintento»: la emisión automática se agotó y hace falta que actúes.",
        ],
      },
      {
        type: "list",
        items: [
          "«Reintentar»: vuelve a enviar el mismo documento.",
          "«Reintentar todos»: aparece arriba, en «Proveedor OpenFactura», cuando hay documentos que requieren reintento. Los vuelve a poner en cola; los que ya no se pueden reintentar quedan para «Volver a emitir».",
          "«Volver a emitir»: solo en boletas rechazadas o que requieren revisión. Anula la boleta y crea una nueva. Pide confirmar con «Confirmar re-emisión».",
        ],
      },
      {
        type: "warning",
        text: "Si ves «Este documento es muy antiguo para reintentarse solo», revisa primero en tu panel de OpenFactura si la boleta ya existe. Si no existe, usa «Volver a emitir».",
      },
      {
        type: "tip",
        text: "En el Resumen, «Requiere atención» cuenta las boletas «con error o por revisar». Una nota de crédito espera a que su boleta esté «Emitida».",
      },
    ],
    keywords: [
      "boleta pendiente",
      "boleta rechazada",
      "requiere reintento",
      "volver a emitir",
      "reintentar todos",
      "folio",
      "nota de crédito",
      "cuenta pagada sin boleta",
      "documentos tributarios",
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
    title: "Cómo agregar una impresora de comandas y probarla",
    summary:
      "Registra la impresora, asígnale estaciones e imprime una prueba para ver cómo queda.",
    body: [
      {
        type: "p",
        text: "Cada pedido imprime una comanda por estación, y cada impresora imprime las estaciones que le asignes. El tablero de cocina sigue funcionando aunque una impresora falle.",
      },
      {
        type: "steps",
        items: [
          "En el menú Administración, entra a «Impresoras». Si administras varias sucursales, elige la «Sucursal». Pulsa «Agregar impresora».",
          "Escribe el «Nombre» y elige «Cómo se conecta»: «Simulada (sin papel)», «Computador o navegador», «Tablet Android» o «Impresora de red (la conecta el servidor)».",
          "Elige el «Ancho de papel». Si la ñ o las tildes salen mal, cambia «Caracteres especiales (ñ y tildes)» en «Opciones avanzadas».",
          "Marca las «Estaciones que imprime». Si también saca la cuenta del cliente y los comprobantes, activa «Imprime cuentas y comprobantes».",
          "Pulsa «Guardar». Luego, en la tarjeta de la impresora, usa «Imprimir prueba» o «Ver comanda».",
        ],
      },
      {
        type: "list",
        items: [
          "«Simulada (sin papel)»: no imprime papel. Sirve para probar y ver cómo queda la comanda.",
          "«Computador o navegador»: un computador con la pantalla de cocina abierta imprime con su impresora predeterminada.",
          "«Tablet Android»: la tablet con la app Sazono imprime por red o por Bluetooth. En «Conexión de la tablet» elige «Red (IP y puerto)» o «Bluetooth» (con Bluetooth, empareja antes la impresora en los ajustes de la tablet).",
          "Con «Impresora de red (la conecta el servidor)», o con «Tablet Android» y «Red (IP y puerto)», escribe la «Dirección IP» de la impresora en tu red local (por ejemplo 192.168.1.50) y el «Puerto» (de 9100 a 9110).",
        ],
      },
      {
        type: "tip",
        text: "«Impresora de red (la conecta el servidor)» solo aparece si el servidor de Sazono tiene habilitada la impresión por red directa, y solo sirve si llega a tu red local. Si no, usa «Tablet Android». Las impresoras de tablet o computador necesitan un dispositivo emparejado.",
      },
      {
        type: "warning",
        text: "Eliminar una impresora borra todo su historial de impresión. Para conservarlo, desactívala: en «Editar», desmarca «Impresora activa». Si tiene comandas pendientes, no se puede eliminar.",
      },
    ],
    keywords: [
      "agregar impresora",
      "impresora de comandas",
      "impresora térmica",
      "comanda",
      "imprimir prueba",
      "impresora simulada",
      "ñ y tildes",
      "ancho de papel",
      "estaciones",
      "impresora de red",
      "ip de la impresora",
      "bluetooth",
      "cuenta del cliente",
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
    title: "Cómo emparejar una tablet o un computador para imprimir",
    summary:
      "Genera un código en Impresoras y escríbelo en la pantalla de cocina del equipo.",
    body: [
      {
        type: "steps",
        items: [
          "Entra a «Impresoras», abre la pestaña «Dispositivos» y pulsa «Emparejar dispositivo».",
          "Escribe el «Nombre del dispositivo», elige el «Tipo de equipo» («Tablet Android» o «Computador o navegador») y marca las «Impresoras que atiende».",
          "Pulsa «Generar código». Aparece un código de 6 dígitos que sirve una sola vez, vence a los 10 minutos y no se vuelve a mostrar.",
          "En el equipo, inicia sesión, abre la pantalla de cocina y toca el ícono de impresora «Configurar impresión en esta pantalla». Se abre «Esta pantalla imprime».",
          "Escribe el código en «Código de emparejamiento» y pulsa «Emparejar». Verás «Equipo emparejado».",
        ],
      },
      {
        type: "p",
        text: "En «Impresoras que atiende» solo aparecen las impresoras compatibles: una tablet atiende «Tablet Android» y «Computador o navegador»; un computador, solo «Computador o navegador». Si no aparece ninguna, crea antes la impresora en la pestaña «Impresoras».",
      },
      {
        type: "p",
        text: "Si aparece «El código no es válido o ya venció», genera otro con «Nuevo código». «Revocar» desvincula el equipo y deja de imprimir de inmediato; pide confirmar con «Revocar dispositivo». Para usarlo otra vez tendrás que emparejarlo de nuevo.",
      },
      {
        type: "tip",
        text: "En un computador, para imprimir sin diálogo abre Chrome con la bandera --kiosk-printing y deja la impresora térmica como predeterminada. En la tablet, mantén la app abierta y la pantalla encendida.",
      },
    ],
    keywords: [
      "emparejar dispositivo",
      "código de emparejamiento",
      "tablet de cocina",
      "esta pantalla imprime",
      "dispositivos de impresión",
      "revocar dispositivo",
      "kiosk printing",
      "imprimir desde el computador",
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
    title: "Qué hacer si una comanda no sale en la impresora",
    summary:
      "Revisa estación, impresora, dispositivo e historial para encontrar por qué no imprime.",
    body: [
      {
        type: "steps",
        items: [
          "En «Impresoras», pestaña «Estaciones», revisa que la estación tenga una impresora. Si dice «Sin impresora: esta estación solo se ve en el tablero de cocina», no se imprime nada.",
          "En la pestaña «Impresoras», mira el estado: «En línea», «Sin conexión», «Con error» o «Sin datos». Si ves «Desactivada», actívala en «Editar». Si imprime una tablet o un computador, revisa en «Dispositivos» que esté «En línea» y con la pantalla de cocina abierta.",
          "En «Historial», busca la comanda: «En cola» espera a un equipo (si pasan más de 2 minutos, revisa que la tablet o el computador estén abiertos), «Con error» se puede «Reintentar» e «Impresa» ya salió. Para otra copia usa «Reimprimir».",
          "Si la ñ o las tildes salen rotas, cambia «Caracteres especiales (ñ y tildes)» en la impresora e imprime una prueba.",
        ],
      },
      {
        type: "warning",
        text: "Si ves «El servidor no tiene habilitada la impresión por red directa», esa impresora no imprimirá. Usa «Tablet Android» o «Computador o navegador».",
      },
      {
        type: "tip",
        text: "En la tablet, deja la app abierta con la pantalla encendida y desactiva el ahorro de batería para Sazono. En el Resumen, «Requiere atención» avisa de impresoras sin conexión o con trabajos fallidos.",
      },
    ],
    keywords: [
      "no imprime",
      "comanda no sale",
      "impresora sin conexión",
      "impresión con error",
      "reintentar impresión",
      "reimprimir",
      "historial de impresión",
      "en cola",
      "tildes rotas",
      "cocina sin papel",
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
    title: "Cómo cambiar el código y la numeración de las comandas",
    summary:
      "Elige el código de cada estación y la hora en que empieza el día de negocio, que reinicia la numeración.",
    body: [
      {
        type: "p",
        text: "Cada comanda sale con un número como #01-023. El 01 es el código de la estación y el 023 es la comanda número 23 de esa estación en el día de negocio. La numeración parte de 1 cada día y no se repite.",
      },
      {
        type: "steps",
        items: [
          "Entra a «Impresoras» y abre la pestaña «Estaciones».",
          "En la estación que quieras, escribe el «Código»: de 1 a 4 letras o números, por ejemplo PZ o BAR. Si lo dejas vacío, se asigna solo (01, 02...).",
          "Abre «Imprime en» y marca las impresoras donde sale esa estación.",
          "Pulsa «Guardar estación». El código nuevo vale para las comandas nuevas.",
        ],
      },
      {
        type: "p",
        text: "Más abajo, en «Día de negocio», elige la «Hora en que empieza el día» y pulsa «Guardar hora». Cuando empieza un nuevo día de negocio, la numeración vuelve a 1.",
      },
      {
        type: "tip",
        text: "Si dos estaciones usan el mismo código verás «Ese código ya lo usa otra estación de la sucursal». Un local que cierra pasada la medianoche debería elegir una hora de la madrugada.",
      },
    ],
    keywords: [
      "número de comanda",
      "código de estación",
      "cambiar numeración",
      "día de negocio",
      "hora de corte",
      "comanda repetida",
      "reiniciar numeración",
      "estaciones",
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
    title: "Quién puede reembolsar y cómo funcionan los reembolsos",
    summary:
      "Reglas por rol y por medio de pago: efectivo, Mercado Pago, Transbank y reembolso manual.",
    body: [
      {
        type: "p",
        text: "Los reembolsos se hacen desde «Reportes», pestaña «Cierre por cuenta»: abre la cuenta y, en «Pagos», pulsa «Reembolsar» en el pago. Puedes devolver «Por monto» o «Por producto», siempre con un motivo. Para devolver también la propina, marca «Reembolsar propina».",
      },
      {
        type: "list",
        items: [
          "Administrador: puede reembolsar cualquier pago cobrado.",
          "Cajero: solo efectivo cobrado hoy. Cada reembolso pide el PIN de un administrador, salvo que la sucursal defina un tope diario: hasta ese monto acumulado en el día reembolsa sin PIN y, sobre él, lo necesita.",
          "Supervisor y mesero: no pueden reembolsar.",
        ],
      },
      {
        type: "list",
        items: [
          "Efectivo: queda registrado y se entrega el efectivo al cliente.",
          "Mercado Pago y Transbank: Sazono devuelve el dinero desde la cuenta de la pasarela. Si queda «Procesando», se resuelve sola. Transbank puede tardar días hábiles y un pago en cuotas solo se devuelve completo.",
          "Otros medios, como tarjeta cobrada con terminal: solo un administrador puede usar «Registrar reembolso manual». Sazono lo anota y tú devuelves el dinero fuera de Sazono.",
        ],
      },
      {
        type: "warning",
        text: "Si un reembolso por pasarela falla, un administrador puede «Reintentar» o «Registrar como manual». Usa lo segundo solo si ya devolviste el dinero: si la pasarela también reembolsa, el cliente recibe el dinero dos veces.",
      },
      {
        type: "tip",
        text: "Si ves la insignia «Contracargo» en un pago, el cliente lo disputó con su banco o tarjeta.",
      },
    ],
    keywords: [
      "reembolso",
      "devolver dinero",
      "devolución",
      "quién puede reembolsar",
      "reembolso manual",
      "reembolso por pasarela",
      "tope diario",
      "propina",
      "contracargo",
      "anular pago",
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
      "Cómo configurar la caja, el tope de reembolsos y los descuentos sin PIN",
    summary:
      "Ajustes por sucursal: exigir caja abierta, tope diario de reembolsos del cajero y umbral de descuentos.",
    body: [
      {
        type: "steps",
        items: [
          "En el menú Administración, entra a «Sucursales» y pulsa «Editar sucursal» en la sucursal que quieras ajustar.",
          "En «Caja y reembolsos», activa «Exigir caja abierta» para cobrar efectivo, mover efectivo y devolver efectivo solo con una caja abierta.",
          "Activa «Permitir reembolsos del cajero sin PIN hasta un tope diario» y escribe el «Tope diario sin PIN por cajero (CLP)». Hasta ese monto acumulado en el día, el cajero reembolsa sin PIN; sobre él, necesita el PIN de un administrador. Sin esta opción (sin tope definido) cada reembolso del cajero pide el PIN de un administrador.",
          "En «Descuentos», define «Descuento sin PIN hasta (%)» o «($)». Sobre ese descuento acumulado en la cuenta se pide el PIN de un administrador. Déjalo vacío para no usar el umbral. Una cortesía total siempre lo pide.",
          "Pulsa «Guardar cambios». Si cambiaste caja, reembolsos o descuentos, confirma el aviso «Confirmar cambios de sucursal».",
        ],
      },
      {
        type: "warning",
        text: "Si apagas «Exigir caja abierta», el efectivo cobrado sin caja no entra en ningún cierre. Los meseros no pueden abrir caja.",
      },
      {
        type: "tip",
        text: "El día del tope se cuenta desde la «Hora en que empieza el día de negocio». «Reembolsar la propina por defecto» solo deja marcada la casilla al reembolsar. Si no ves «Editar sucursal», pídele a un administrador de esa sucursal que lo haga.",
      },
    ],
    keywords: [
      "exigir caja abierta",
      "caja obligatoria",
      "tope de reembolso",
      "límite diario",
      "descuento sin pin",
      "umbral de descuento",
      "pin de administrador",
      "cortesía",
      "ajustes de sucursal",
    ],
    related: ["admin-payments.refunds-policy", "admin-payments.payment-health"],
    routes: ["/admin/branches"],
  },
  {
    id: "admin-payments.platform-fee",
    audience: ["admin"],
    category: "payments",
    title: "Dónde veo la comisión mensual de Sazono",
    summary:
      "Qué calcula Sazono cada mes y por qué ese estado de cuenta no aparece en tu panel.",
    body: [
      {
        type: "p",
        text: "Sazono cobra una comisión de plataforma una vez al mes sobre tus ventas netas, no por cada transacción. El precio publicado en el sitio de Sazono es 1% mensual. El porcentaje de tu restaurante lo fija Sazono.",
      },
      {
        type: "p",
        text: "Las ventas netas son lo cobrado en el mes, sin propinas, menos los reembolsos hechos ese mes. Las comisiones de Mercado Pago y Transbank las pagas directamente a cada proveedor.",
      },
      {
        type: "p",
        text: "El estado de cuenta mensual lo emite y administra Sazono. No aparece en el panel del restaurante, ni siquiera para el dueño. Si tienes dudas sobre un monto, contacta a Sazono.",
      },
    ],
    keywords: [
      "comisión de sazono",
      "1%",
      "cobro mensual",
      "estado de cuenta",
      "factura de sazono",
      "ventas netas",
      "cuánto cobra sazono",
      "precio",
    ],
    related: ["admin-payments.refunds-policy"],
    routes: ["/admin/payments"],
  },
];

export default articles;
