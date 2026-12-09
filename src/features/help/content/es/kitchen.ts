import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "kitchen.read-the-board",
    audience: ["kitchen"],
    category: "getting-started",
    title: "Cómo leer el tablero de cocina",
    summary: "Qué muestran las tres columnas y cada tarjeta de ticket.",
    body: [
      {
        type: "p",
        text: "El tablero «Cocina» muestra los tickets de los pedidos de tu sucursal en tres columnas: «Pendiente», «En preparación» y «Listo». Cada columna indica cuántos tickets tiene y los más antiguos van arriba. En pantallas pequeñas, como un teléfono, ves una columna a la vez y cambias entre ellas con las pestañas de arriba.",
      },
      {
        type: "p",
        text: "Si tu rol es solo Cocina o Barra, esta pantalla se abre sola al ingresar. Si no, entra a «Cocina» en el menú.",
      },
      {
        type: "list",
        items: [
          "Número grande: el número de la comanda, por ejemplo #01-023. Si la estación no numera sus comandas, ves el código de la mesa o #N si es una Mesa virtual.",
          "Etiqueta junto al número: la mesa o «Mesa virtual». Si hay nombre de cliente, aparece debajo.",
          "«QR» o «Mesero»: quién hizo el pedido.",
          "Nombre de la estación: solo se ve cuando miras «Todas las estaciones».",
          "En la esquina: el ícono de impresión y la hora de llegada. Debajo, los minutos de espera.",
          "Productos con su cantidad, opciones y notas.",
        ],
      },
      {
        type: "tip",
        text: "El tablero se actualiza solo cada pocos segundos. No necesitas recargar la página. Los botones «i» de arriba explican los colores del tiempo y las etiquetas de la tarjeta.",
      },
    ],
    keywords: [
      "tablero",
      "pantalla de cocina",
      "kds",
      "columnas",
      "tickets",
      "comandas",
      "pendiente",
      "en preparación",
      "listo",
      "mesa virtual",
      "barra",
      "número de comanda",
      "no entiendo la pantalla",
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
    title: "Cómo empezar un ticket y marcarlo listo",
    summary: "Mueve cada ticket por las columnas a medida que lo preparas.",
    body: [
      {
        type: "steps",
        items: [
          "En «Pendiente», pulsa «Empezar» en la tarjeta. El ticket pasa a «En preparación» y empieza a contarse el tiempo de preparación.",
          "Cuando el pedido esté terminado, pulsa «Marcar listo». El ticket pasa a «Listo» y el mesero ya puede entregarlo.",
        ],
      },
      {
        type: "p",
        text: "En pantallas grandes también puedes arrastrar la tarjeta, desde el ícono de puntos del borde izquierdo, a la columna de al lado. Si la sueltas en una columna que no corresponde, verás «No puedes mover el ticket a esa columna; usa el botón de la tarjeta.»",
      },
      {
        type: "p",
        text: "Para corregir un error, pulsa el botón con la flecha de deshacer de la tarjeta: se llama «Devolver a pendientes» en «En preparación» y «Devolver a preparación» en «Listo». Aparece un aviso con «Deshacer» para revertirlo.",
      },
      {
        type: "p",
        text: "Si ves «El ticket cambió de estado mientras tanto. Actualizamos el tablero; revisa e inténtalo de nuevo.», otra persona ya movió ese ticket. Mira cómo quedó y repite el paso si hace falta.",
      },
      {
        type: "warning",
        text: "Si el pedido ya se entregó, el ticket no se puede devolver.",
      },
      {
        type: "tip",
        text: "Los tickets en «Listo» salen solos del tablero unos minutos después, normalmente 10.",
      },
    ],
    keywords: [
      "empezar",
      "marcar listo",
      "avanzar ticket",
      "cambiar estado",
      "arrastrar",
      "devolver",
      "deshacer",
      "me equivoqué",
      "terminar pedido",
      "pedido listo",
      "pasar a listo",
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
    title: "Cómo ver solo los tickets de tu estación",
    summary:
      "Con Cocina o Barra ves todas las estaciones; el selector de estación te deja solo la tuya.",
    body: [
      {
        type: "p",
        text: "Con el rol Cocina o Barra ves los tickets de todas las estaciones de la sucursal, no solo los de tu estación. Por eso pueden aparecer tickets de otra estación.",
      },
      {
        type: "steps",
        items: [
          "Mira el primer selector de arriba: debe mostrar tu sucursal.",
          "Abre el selector que dice «Todas las estaciones» y elige tu estación.",
          "Para volver a verlo todo, elige «Todas las estaciones».",
        ],
      },
      {
        type: "list",
        items: [
          "Con una estación elegida, las tarjetas dejan de mostrar el nombre de la estación.",
          "La lista de «Agotados» y el aviso de pedido nuevo también se limitan a esa estación.",
          "El filtro no se guarda: si recargas la pantalla, vuelve a «Todas las estaciones».",
        ],
      },
      {
        type: "tip",
        text: "Si tu estación no aparece en el selector, pide a un administrador que revise que esté activa.",
      },
    ],
    keywords: [
      "estación",
      "filtro",
      "solo mi estación",
      "ver solo cocina",
      "ver solo barra",
      "otra estación",
      "sucursal",
      "todas las estaciones",
      "cambiar de sucursal",
    ],
    related: ["kitchen.read-the-board", "kitchen.no-tickets"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.new-order-alert",
    audience: ["kitchen"],
    category: "daily-work",
    title: "Cómo funciona el aviso de pedido nuevo",
    summary: "Sonido, vibración y marca «NUEVO» cuando llega un ticket.",
    body: [
      {
        type: "p",
        text: "Cuando llega un ticket nuevo a «Pendiente», la pantalla te avisa: suena un tono si el sonido está activado, el equipo vibra si puede, la tarjeta muestra «NUEVO» unos 10 segundos y abajo aparece el botón «Nuevos (n)». Púlsalo para ir al ticket.",
      },
      {
        type: "p",
        text: "Solo avisan los tickets que llegan después de abrir la pantalla o de cambiar de sucursal o de estación. Los que ya estaban no suenan.",
      },
      {
        type: "steps",
        items: [
          "Para activar o silenciar el tono, pulsa el botón del altavoz de la parte de arriba («Sonido de avisos»).",
          "Un mensaje confirma si quedó activado o desactivado.",
        ],
      },
      {
        type: "p",
        text: "El tono viene activado y tu elección se guarda en cada equipo. Si aparece «Toca para activar el sonido», el navegador aún no permite audio: tócalo una vez. Si al pulsar el altavoz ves «Activa las notificaciones de Sazono en los ajustes del teléfono», abre los ajustes de Android y permite las notificaciones de Sazono.",
      },
      {
        type: "tip",
        text: "Con la pestaña oculta, el título del navegador muestra cuántos tickets nuevos llegaron. En la app de Android también puede llegar una notificación.",
      },
    ],
    keywords: [
      "sonido",
      "alerta",
      "aviso",
      "pedido nuevo",
      "no suena",
      "silenciar",
      "activar sonido",
      "vibración",
      "notificación",
      "llegó un pedido",
    ],
    related: ["kitchen.station-filter", "kitchen.no-tickets"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.colors-and-timers",
    audience: ["kitchen"],
    category: "daily-work",
    title: "Qué significan los colores y los tiempos de las tarjetas",
    summary: "Los minutos de espera y los avisos de 10 y 20 minutos.",
    body: [
      {
        type: "p",
        text: "En «Pendiente» y «En preparación», cada tarjeta muestra los minutos que lleva el pedido desde que llegó a la estación, por ejemplo «12 min» o «1 h 5 min». El tiempo se actualiza cada medio minuto aproximadamente. En «Listo» no hay contador.",
      },
      {
        type: "list",
        items: [
          "Gris: menos de 10 minutos.",
          "Ámbar, en el borde y en el contador: 10 minutos o más.",
          "Rojo: 20 minutos o más.",
        ],
      },
      {
        type: "p",
        text: "En «En preparación» ves además el tiempo desde que pulsaste «Empezar», por ejemplo «En preparación: 5 min». Los límites de 10 y 20 minutos son fijos y no se pueden cambiar.",
      },
      {
        type: "tip",
        text: "El anillo con la marca «NUEVO» dura solo unos segundos e indica que el ticket acaba de llegar. No es un aviso de urgencia.",
      },
    ],
    keywords: [
      "colores",
      "tiempo",
      "minutos",
      "demora",
      "atrasado",
      "urgente",
      "rojo",
      "amarillo",
      "cronómetro",
      "temporizador",
      "cuánto lleva esperando",
    ],
    related: ["kitchen.read-the-board", "kitchen.start-and-mark-ready"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.allergies-and-notes",
    audience: ["kitchen"],
    category: "orders-and-tables",
    title: "Cómo leer las alergias y las notas de un ticket",
    summary: "La insignia «ALERGIA», la línea «Contiene» y las notas del pedido.",
    body: [
      {
        type: "p",
        text: "Antes de preparar, lee todo el ticket: productos, opciones y notas.",
      },
      {
        type: "list",
        items: [
          "Insignia roja «ALERGIA»: la nota del pedido o la de un producto menciona alergia, anafilaxia, intolerancia, celiaquía, gluten o lactosa. La nota del pedido marca los tickets de todas las estaciones; la de un producto, solo el de su estación.",
          "«Contiene: gluten, lactosa»: debajo de un producto, muestra los alérgenos que la carta declara para ese plato (gluten, lactosa, frutos secos, huevo o mariscos).",
          "Opciones y notas del producto: aparecen debajo de cada producto.",
          "Nota del pedido: aparece en un recuadro al final de la tarjeta.",
        ],
      },
      {
        type: "warning",
        text: "La insignia es una ayuda, no un control médico. Puede no aparecer si la nota solo nombra un ingrediente, como maní o mariscos. Lee siempre todas las notas y, si tienes dudas, pregunta al mesero o a un supervisor antes de cocinar.",
      },
      {
        type: "p",
        text: "La comanda impresa repite el aviso «ALERGIA» y la línea «CONTIENE».",
      },
    ],
    keywords: [
      "alergia",
      "alérgenos",
      "gluten",
      "lactosa",
      "celíaco",
      "intolerancia",
      "notas",
      "sin cebolla",
      "observaciones",
      "contiene",
      "maní",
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
    title: "Cómo avisar a un supervisor de un pedido con problema",
    summary:
      "Cocina y Barra no cancelan tickets: avisan a un supervisor con un motivo.",
    body: [
      {
        type: "p",
        text: "Con el rol Cocina o Barra no puedes cancelar tickets; eso lo hacen los supervisores y los administradores. Si un pedido está repetido, la mesa ya cerró o se pagó por error, avisa.",
      },
      {
        type: "steps",
        items: [
          "En la tarjeta del ticket, pulsa el botón de la bandera («Avisar a un supervisor»). Está en «Pendiente» y «En preparación».",
          "Escribe el motivo, de 3 a 200 caracteres. Por ejemplo: pedido repetido.",
          "Pulsa «Enviar aviso». Verás «Avisamos a un supervisor.»",
        ],
      },
      {
        type: "p",
        text: "Los administradores y supervisores de la sucursal reciben una notificación en la app de Android con el ticket y tu motivo. Ellos deciden si lo cancelan. Mientras tanto, el ticket y la cuenta no cambian.",
      },
      {
        type: "warning",
        text: "Si ves «No pudimos enviar el aviso. Avisa a un supervisor en persona.», o si el problema es urgente, habla con un supervisor en persona.",
      },
      {
        type: "tip",
        text: "Si el pedido ya estaba pagado, cancelar el ticket no devuelve el dinero: el reembolso se hace desde «Caja».",
      },
    ],
    keywords: [
      "cancelar ticket",
      "pedido repetido",
      "pedido duplicado",
      "error en pedido",
      "avisar supervisor",
      "bandera",
      "reportar",
      "anular",
      "no puedo cancelar",
      "mesa ya cerró",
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
    title: "Cómo marcar un producto como agotado",
    summary: "Con «Agotados» evitas que se pida lo que ya no tienes.",
    body: [
      {
        type: "p",
        text: "Cuando se acaba un producto o una opción, márcalo para que nadie lo pida. Los roles Cocina y Barra pueden hacerlo.",
      },
      {
        type: "steps",
        items: [
          "Pulsa «Agotados» en la parte de arriba. El botón muestra cuántos productos u opciones hay agotados.",
          "Escribe el nombre en «Buscar para marcar como agotado».",
          "Apaga el interruptor de disponibilidad que está junto al producto o la opción. Verás el aviso «marcado como agotado» con «Deshacer».",
        ],
      },
      {
        type: "p",
        text: "Para reactivarlo, abre «Agotados», busca el producto en la lista, donde aparece tachado, y vuelve a encender el interruptor.",
      },
      {
        type: "list",
        items: [
          "Un producto agotado deja de poder pedirse en la sucursal.",
          "Una opción agotada, como una salsa, se agota en todas las cartas que la usan.",
          "Si elegiste una estación, solo ves los productos de esa estación y sus opciones.",
        ],
      },
      {
        type: "tip",
        text: "Avisa al equipo con la campana «Avisos del equipo», si aparece en tu pantalla. Tiene la frase rápida «Agotado:».",
      },
    ],
    keywords: [
      "agotado",
      "se acabó",
      "sin stock",
      "no hay",
      "disponibilidad",
      "desactivar producto",
      "reactivar",
      "opción agotada",
      "ya no queda",
    ],
    related: ["kitchen.station-filter", "kitchen.team-alerts"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.team-alerts",
    audience: ["kitchen"],
    category: "daily-work",
    title: "Cómo mandar y leer avisos del equipo",
    summary:
      "Usa la campana «Avisos del equipo» para avisar a meseros u otros roles de tu sucursal.",
    body: [
      {
        type: "steps",
        items: [
          "Toca la campana «Avisos del equipo», en el encabezado.",
          "Toca una de las «Frases rápidas» o escribe tu mensaje (hasta 140 caracteres).",
          "En «¿A quién avisar?» deja marcados los roles que deben enterarse. Con Cocina o Barra, la app propone «Mesero».",
          "Toca «Enviar aviso».",
        ],
      },
      {
        type: "p",
        text: "Las frases rápidas son «Agotado:», «Urgente mesa», «Necesito ayuda en» y «Pedido demorado:». Complétalas con el producto o la mesa.",
      },
      {
        type: "p",
        text: "El aviso llega a la pantalla de las personas con esos roles en tu sucursal y, en la app de Android, como notificación. Abajo ves los avisos de las «Últimas 24 horas»; los que no has visto dicen «Nuevo».",
      },
      {
        type: "tip",
        text: "Si no ves la campana, esta función no está disponible en tu pantalla por ahora: avisa en persona.",
      },
    ],
    keywords: [
      "avisos",
      "avisar al mesero",
      "campana",
      "mensaje al equipo",
      "pedido demorado",
      "agotado",
      "necesito ayuda",
      "notificación",
    ],
    related: ["kitchen.sold-out", "kitchen.report-problem"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.reprint-comanda",
    audience: ["kitchen"],
    category: "printing",
    title: "Cómo reimprimir una comanda",
    summary: "El ícono de impresora de cada tarjeta y el botón «Reimprimir».",
    body: [
      {
        type: "p",
        text: "En la esquina de cada tarjeta, un ícono de impresora indica el estado de la comanda: verde, «Impresa»; ámbar, «Impresión pendiente»; rojo, «Falló la impresión»; gris, «Sin impresión».",
      },
      {
        type: "p",
        text: "Ámbar quiere decir que la comanda sigue en cola y saldrá sola cuando la impresora responda. Reimprime solo si está en rojo o si de verdad necesitas otra hoja.",
      },
      {
        type: "steps",
        items: [
          "Pulsa «Reimprimir», el botón con el ícono de impresora, en la tarjeta.",
          "Si la comanda ya salió impresa, aparece «¿Reimprimir esta comanda?». Confirma con «Reimprimir»: la hoja nueva sale marcada como reimpresión.",
          "Verás el mensaje «Reimpresión enviada a la cola.»",
        ],
      },
      {
        type: "p",
        text: "La copia sale en las impresoras de la estación. Con el ícono gris no aparece el botón: no hay comanda que repetir. Si ves «Este pedido aún no tiene comandas para reimprimir.», tampoco hay nada que repetir: avisa a un supervisor.",
      },
      {
        type: "tip",
        text: "Si ya tienes la primera hoja, prepara el pedido una sola vez aunque haya dos copias.",
      },
    ],
    keywords: [
      "reimprimir",
      "imprimir otra vez",
      "otra copia",
      "se perdió la comanda",
      "no salió la comanda",
      "papel",
      "impresora",
      "estado de impresión",
      "falló la impresión",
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
    title: "Cómo emparejar y revisar la pantalla que imprime",
    summary:
      "El botón de impresora del tablero y la pantalla «Esta pantalla imprime».",
    body: [
      {
        type: "p",
        text: "Cuando las comandas salen por una tablet o un computador, ese equipo tiene que estar emparejado con la sucursal. El botón de impresora de la parte de arriba del tablero muestra su estado y te lleva a «Esta pantalla imprime».",
      },
      {
        type: "steps",
        items: [
          "Pide a un administrador un código de 6 dígitos. Lo genera en «Impresoras», pestaña «Dispositivos», con «Emparejar dispositivo».",
          "En «Esta pantalla imprime», escribe el código en «Código de emparejamiento». El nombre del equipo es opcional.",
          "Pulsa «Emparejar». El código vence a los 10 minutos y sirve una sola vez.",
        ],
      },
      {
        type: "p",
        text: "Si ves «El código no es válido o ya venció. Pide uno nuevo al administrador.», pide un código nuevo. Si dice que el código es para otro tipo de dispositivo, el administrador debe generarlo con el tipo de equipo correcto (tablet Android o computador). Si ves «Demasiados intentos. Espera unos minutos.», espera antes de probar otra vez.",
      },
      {
        type: "list",
        items: [
          "Sin punto: el equipo no está emparejado. Si el botón está en rojo, un administrador lo desvinculó: pide un código nuevo.",
          "Punto verde: conectado y listo para imprimir.",
          "Punto ámbar: conectando, en modo vista previa, o en espera porque otra pestaña del mismo equipo ya imprime.",
          "Punto rojo: hay un problema (sin conexión, error de conexión o la última comanda falló). Toca el botón y mira «Último error».",
          "Un número junto al punto: comandas en cola en esta pantalla.",
        ],
      },
      {
        type: "warning",
        text: "«Modo vista previa (sin papel)» muestra la comanda en pantalla en vez de imprimirla y la da por impresa: el tablero dirá «Impresa» aunque no salga papel. Se apaga solo a las 4 horas. Úsalo solo para pruebas.",
      },
      {
        type: "warning",
        text: "«Desvincular este equipo» detiene la impresión: hazlo solo si un administrador te lo pide. Tampoco cambies las impresoras marcadas en «Impresoras de esta pantalla» sin avisarle.",
      },
      {
        type: "link",
        href: "/staff/printing",
        label: "Abrir «Esta pantalla imprime»",
      },
    ],
    keywords: [
      "emparejar",
      "código de emparejamiento",
      "tablet que imprime",
      "dispositivo de impresión",
      "esta pantalla imprime",
      "vincular",
      "desvincular",
      "vista previa",
      "estado de impresión",
      "punto rojo",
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
    title: "Qué significan las marcas de la comanda impresa",
    summary:
      "«REIMPRESO», «REINTENTO», «ATRASADA», «ANULADO» y «CAMBIO DE MESA».",
    body: [
      {
        type: "p",
        text: "La comanda impresa lleva la estación, el número y los productos. En #01-023, «01» es el código de la estación y «023» es la comanda número 23 de esa estación en el día de negocio. Estas marcas pueden aparecer en ella:",
      },
      {
        type: "list",
        items: [
          "«REIMPRESO #1», con la hora y quién la pidió: es otra copia de la misma comanda. La siguiente reimpresión dice «#2».",
          "«REINTENTO»: el sistema no recibió la confirmación de la primera copia y la envió otra vez. Puede haber dos hojas iguales.",
          "«ATRASADA», con la hora del pedido: la comanda salió más de 10 minutos después de hacerse el pedido.",
          "«ALERGIA» y «CONTIENE»: alergia en las notas y alérgenos del plato.",
          "«ANULADO»: se canceló el ticket después de imprimirlo. No lo prepares.",
          "«CAMBIO DE MESA»: hoja corta con la mesa anterior y la nueva. La comanda que ya tenías sigue diciendo la mesa antigua.",
        ],
      },
      {
        type: "p",
        text: "Los números pueden saltarse, por ejemplo de #01-022 a #01-024. Es normal; lo que no debería pasar es que se repitan.",
      },
      {
        type: "tip",
        text: "Las hojas «ANULADO» y «CAMBIO DE MESA» salen solo si un administrador activó «Imprimir hoja de anulación» en la impresora. Si el ticket se cancela antes de imprimirse, la comanda simplemente no sale.",
      },
    ],
    keywords: [
      "reimpreso",
      "reintento",
      "atrasada",
      "anulado",
      "cambio de mesa",
      "hoja doble",
      "dos hojas",
      "número de comanda",
      "comanda repetida",
      "qué significa",
    ],
    related: ["kitchen.reprint-comanda", "kitchen.allergies-and-notes"],
    routes: ["/staff/kitchen"],
  },
  {
    id: "kitchen.keep-awake",
    audience: ["kitchen"],
    category: "daily-work",
    title: "Cómo mantener la pantalla encendida y la app abierta",
    summary: "Para no perder avisos ni impresiones durante el servicio.",
    body: [
      {
        type: "p",
        text: "Mientras tienes abierta la pantalla «Cocina», Sazono le pide al equipo que no apague la pantalla, siempre que el navegador o la app lo permitan. En el navegador, si cambias de pestaña, lo vuelve a pedir cuando regresas.",
      },
      {
        type: "list",
        items: [
          "Deja la tablet con Sazono en primer plano y la pantalla encendida.",
          "En Android, desactiva el ahorro de batería para Sazono en los ajustes.",
          "Si esta tablet imprime, mantén la app abierta: en segundo plano la impresión puede detenerse.",
          "El botón de pantalla completa, el último de la derecha arriba del tablero, oculta el menú y deja más espacio al tablero. Para volver, pulsa el mismo botón («Salir de pantalla completa»).",
        ],
      },
      {
        type: "warning",
        text: "Si la pantalla se apaga o la app pasa a segundo plano, puedes dejar de oír los avisos y de imprimir hasta que la abras de nuevo.",
      },
    ],
    keywords: [
      "pantalla apagada",
      "se apaga la pantalla",
      "mantener encendida",
      "pantalla completa",
      "kiosco",
      "ahorro de batería",
      "segundo plano",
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
    title: "Qué hacer si dejan de llegar tickets",
    summary:
      "Qué revisar cuando esperas un pedido y no aparece en el tablero.",
    body: [
      {
        type: "p",
        text: "El tablero se actualiza solo. Si esperas un pedido y no aparece, revisa en este orden:",
      },
      {
        type: "steps",
        items: [
          "Conexión: si ves «Sin conexión: no podrás enviar cambios hasta que vuelva.» o «No pudimos cargar las comandas. Revisa tu conexión.», revisa el internet y pulsa «Reintentar». Al volver la conexión, el tablero se actualiza solo.",
          "Sucursal: mira el primer selector de arriba y confirma que es la correcta.",
          "Estación: elige «Todas las estaciones». Con otra estación elegida no ves las demás.",
          "Pedido por QR: el ticket llega a la estación cuando el comensal termina de pagar. Antes no aparece.",
          "Tiempo: los tickets en «Listo» salen del tablero a los pocos minutos y los que llevan más de 12 horas sin terminar se ocultan (valores normales). Los pedidos ya entregados o cancelados tampoco aparecen.",
          "Rol: si la pantalla dice «Para ver los tickets de cocina necesitas ser Administrador, Supervisor, Cocina o Barra en la sucursal elegida.» o «Todavía no tienes un rol asignado en ninguna sucursal.», pide a un administrador que revise tu rol.",
        ],
      },
      {
        type: "p",
        text: "Si todo está bien y el pedido sigue sin llegar, avisa a un supervisor o a un administrador.",
      },
    ],
    keywords: [
      "no llegan pedidos",
      "no llegan comandas",
      "no aparecen tickets",
      "tablero vacío",
      "no veo pedidos",
      "sin pedidos",
      "se perdió el pedido",
      "no carga",
      "sin conexión",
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
    title: "Qué hacer si la impresora está sin conexión o no imprime",
    summary:
      "Qué revisar ante el aviso «Impresora sin conexión» o una comanda que no sale.",
    body: [
      {
        type: "p",
        text: "El aviso «Impresora sin conexión» significa que el sistema no logra comunicarse con una impresora de la estación; por ejemplo, la tablet que imprime lleva más de 90 segundos sin dar señales. El tablero sigue funcionando: puedes seguir con «Empezar» y «Marcar listo».",
      },
      {
        type: "steps",
        items: [
          "Revisa la impresora: encendida, con papel, tapa cerrada y conectada (cable, red o Bluetooth).",
          "Revisa el equipo que imprime: con internet, con Sazono abierto y con la pantalla encendida.",
          "Pulsa el botón de impresora del tablero para abrir «Esta pantalla imprime». El punto debe estar verde. Mira «Último error» y prueba con «Imprimir prueba».",
          "Cuando vuelva, mira el ícono de cada tarjeta. En ámbar, la comanda sale sola. En rojo («Falló la impresión»), usa «Reimprimir».",
        ],
      },
      {
        type: "list",
        items: [
          "Una comanda que no sale queda en cola, con el ícono ámbar, y se reintenta sola. Si no logra salir, pasa a «Falló la impresión».",
          "Si un ticket llega a «Listo» antes de imprimirse, esa comanda original ya no se imprime.",
          "Si las tildes o la ñ salen mal, avisa a un administrador: se corrige en la configuración de la impresora.",
        ],
      },
      {
        type: "tip",
        text: "Los administradores y supervisores reciben un aviso cuando una impresora lleva unos minutos sin conexión. Si dura, avísales tú.",
      },
      {
        type: "link",
        href: "/staff/printing",
        label: "Abrir «Esta pantalla imprime»",
      },
    ],
    keywords: [
      "impresora sin conexión",
      "no imprime",
      "no sale la comanda",
      "impresora offline",
      "sin papel",
      "falló la impresión",
      "tildes rotas",
      "bluetooth",
      "impresora no funciona",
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
