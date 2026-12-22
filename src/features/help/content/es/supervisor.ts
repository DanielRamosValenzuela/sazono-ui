import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "supervisor.what-you-can-do",
    audience: ["supervisor"],
    category: "getting-started",
    title: "Qué puedes hacer como Supervisor",
    summary:
      "Qué permite tu rol en cada pantalla y qué le toca a un administrador.",
    body: [
      {
        type: "p",
        text: "Tus permisos dependen de tu rol en cada sucursal. Como Supervisor ves en el menú «Resumen», «Sala y mesas», «Cocina», «Caja» y «Reportes». Si tienes más de un rol en la misma sucursal, sumas los permisos de todos.",
      },
      { type: "p", text: "Con este rol puedes:" },
      {
        type: "list",
        items: [
          "Ver los reportes completos de la sucursal, no solo los de hoy",
          "Revisar el panel «Requiere atención» del Resumen",
          "Crear zonas, asignar mesas a zonas y a meseros, y gestionar mesas",
          "Cobrar, dividir cuentas y aplicar o anular descuentos",
          "Anular pedidos, incluso los que ya están en cocina, y cancelar tickets de cocina",
          "Abrir tu caja y hacer el cierre forzado de la caja de otra persona",
          "Enviar avisos al equipo con la campana",
        ],
      },
      { type: "p", text: "Con solo el rol Supervisor no puedes:" },
      {
        type: "list",
        items: [
          "Aprobar con PIN un descuento grande: lo hace un administrador",
          "Registrar reembolsos: los registran el cajero y el administrador. En «Reportes» los ves, pero no los haces",
          "Entrar a «Equipo», «Sucursales», «Pagos», «Facturación electrónica», «Impresoras», «Terminales de tarjeta», «Actividad» ni «Carta»",
        ],
      },
      {
        type: "tip",
        text: "Si ves «No tienes acceso a esta sección», tu rol no incluye esa pantalla. Pide el cambio a la persona que administra tu restaurante.",
      },
    ],
    keywords: [
      "permisos",
      "rol supervisor",
      "qué puedo hacer",
      "accesos",
      "no tengo acceso",
      "no puedo entrar a equipo",
      "menú",
      "limitaciones",
      "no puedo hacer reembolsos",
      "aprobar descuento",
    ],
    related: [
      "supervisor.discount-approval",
      "supervisor.attention-panel",
      "supervisor.reports-tabs",
    ],
    routes: ["/admin"],
  },
  {
    id: "supervisor.attention-panel",
    audience: ["supervisor"],
    category: "daily-work",
    title: "Qué hacer con las alertas de Requiere atención",
    summary:
      "Cómo leer el panel del Resumen y quién resuelve cada tipo de alerta.",
    body: [
      {
        type: "p",
        text: "En «Resumen», bajo los indicadores, está el panel «Requiere atención». Si todo está bien, dice «Todo en orden: sin alertas».",
      },
      {
        type: "p",
        text: "Si hay alertas, toca la barra para abrir la lista. Cada fila muestra el tipo, la cantidad y hasta tres ejemplos. El panel se actualiza solo, más o menos cada minuto, y el número de alertas aparece junto a «Resumen» en el menú.",
      },
      { type: "p", text: "Qué hacer con cada tipo:" },
      {
        type: "list",
        items: [
          "Mesas abiertas hace demasiado tiempo: llevan más de 30 minutos abiertas (la Mesa virtual no cuenta). Revísalas en «Sala y mesas».",
          "Productos agotados en el menú: confírmalo con cocina y reactívalos con el botón «Agotados» de «Cocina» cuando vuelvan.",
          "Cobros con terminal sin resultado claro: la cuenta no deja cobrar de nuevo hasta resolverlo. Abre la cuenta en «Sala y mesas» y entra a cobrar: ahí aparece «No sabemos si se cobró». Revisa el voucher y confirma el resultado con el PIN de un administrador.",
          "Boletas con error, impresoras sin conexión y cuentas de pago con problemas: avisa a un administrador.",
        ],
      },
      {
        type: "warning",
        text: "Algunas filas llevan a pantallas de administración. Si ves «No tienes acceso a esta sección», pasa el aviso a un administrador.",
      },
    ],
    keywords: [
      "alertas",
      "requiere atención",
      "panel de alertas",
      "mesa abierta mucho tiempo",
      "mesa olvidada",
      "impresora sin conexión",
      "boleta con error",
      "producto agotado",
      "cobro con terminal",
      "no sabemos si se cobró",
      "resumen",
    ],
    related: [
      "supervisor.kitchen-oversight",
      "supervisor.staff-alerts",
      "supervisor.what-you-can-do",
    ],
    routes: ["/admin"],
  },
  {
    id: "supervisor.zones-and-assignment",
    audience: ["supervisor"],
    category: "orders-and-tables",
    title: "Cómo crear zonas y asignar mesas",
    summary:
      "Agrupa las mesas en zonas, define qué meseros las atienden y reasigna una mesa en servicio.",
    body: [
      {
        type: "steps",
        items: [
          "En «Sala y mesas», toca «Gestionar zonas».",
          "Escribe el nombre en «Nombre de la zona nueva» y toca «Crear zona».",
          "Abre la zona con la flecha. En «Mesas de esta zona» marca sus mesas: cada marca se guarda al instante.",
          "En «Mesero(a)s en esta zona» marca a quienes la atienden y toca «Guardar equipo de la zona».",
        ],
      },
      {
        type: "p",
        text: "Cada mesa pertenece a una sola zona: si marcas una que está en otra, se mueve. Con el lápiz cambias el nombre de la zona. Para ver las mesas de una zona, usa los botones «Todas las zonas», el nombre de la zona o «Sin zona».",
      },
      {
        type: "warning",
        text: "Con la papelera eliminas una zona, después de confirmar: sus mesas quedan sin zona y se quitan los meseros asignados.",
      },
      {
        type: "p",
        text: "Para asignar una mesa a un mesero, un administrador debe activar «Asignación formal de mesas a un mesero» en «Sucursales». Después abre una mesa en servicio y elige a la persona en «Asignada a». Si la mesa la atiende otro mesero, «Tomar esta mesa» la pasa a tu nombre y te pide confirmar.",
      },
      {
        type: "tip",
        text: "Con la asignación activada, quien abre una mesa fuera de su zona ve un aviso, pero igual puede abrirla y la mesa queda a su nombre. Un mesero no puede quitarle una mesa a otro: solo un administrador o un supervisor la reasigna.",
      },
      { type: "link", href: "/staff", label: "Ir a Sala y mesas" },
    ],
    keywords: [
      "zonas",
      "crear zona",
      "asignar mesas",
      "reasignar mesa",
      "cambiar de mesero",
      "mesero asignado",
      "terraza",
      "salón",
      "mesa de otro mesero",
      "gestionar zonas",
      "eliminar zona",
    ],
    related: ["supervisor.staff-alerts", "supervisor.what-you-can-do"],
    routes: ["/staff"],
  },
  {
    id: "supervisor.kitchen-oversight",
    audience: ["supervisor"],
    category: "orders-and-tables",
    title: "Cómo supervisar la cocina y cancelar un ticket o un pedido",
    summary:
      "Qué ves en Cocina, cómo cancelar un ticket y qué hacer si el pedido ya está pagado.",
    body: [
      {
        type: "p",
        text: "En «Cocina» ves los tickets de todas las estaciones en tres columnas: «Pendiente», «En preparación» y «Listo». Con la lista «Estación» ves solo una. En «Pendiente» y «En preparación», el tiempo desde que llegó cada ticket cambia de color a los 10 y a los 20 minutos.",
      },
      { type: "p", text: "Para cancelar un ticket que aún no empezó:" },
      {
        type: "steps",
        items: [
          "En la columna «Pendiente», toca el ícono «Cancelar ticket» (un círculo tachado) de la tarjeta.",
          "Confirma con «Sí, cancelar ticket».",
        ],
      },
      {
        type: "p",
        text: "Si el ticket ya está «En preparación» o «Listo», anula el pedido en «Sala y mesas»: abre la mesa, toca «Anular pedido» en el pedido que corresponda y escribe el motivo.",
      },
      {
        type: "warning",
        text: "Si el pedido ya está pagado, cancelar un ticket no devuelve el dinero y «Anular pedido» no avanza hasta que se reembolse el pago. Pide el reembolso a un administrador, o a un cajero si el pago fue en efectivo y de hoy. Con el pago reembolsado, anula el pedido y avisa a cocina.",
      },
      {
        type: "p",
        text: "Cuando cocina o barra usa «Avisar a un supervisor», los administradores y supervisores reciben una notificación con el motivo en la app Android. Tú decides si cancelas el ticket. El botón «Agotados» sirve para marcar productos como agotados o reactivarlos.",
      },
      { type: "link", href: "/staff/kitchen", label: "Ir a Cocina" },
    ],
    keywords: [
      "cocina",
      "cancelar ticket",
      "anular pedido",
      "pedido duplicado",
      "pedido repetido",
      "avisar a un supervisor",
      "agotado",
      "pedido pagado",
      "tablero de cocina",
      "comanda",
    ],
    related: [
      "supervisor.attention-panel",
      "supervisor.staff-alerts",
      "supervisor.what-you-can-do",
    ],
    routes: ["/staff/kitchen", "/staff"],
  },
  {
    id: "supervisor.discount-approval",
    audience: ["supervisor"],
    category: "payments",
    title: "Cómo aplicar un descuento y qué hacer cuando pide PIN",
    summary:
      "Aplica o anula descuentos en una cuenta y consigue la aprobación de un administrador cuando se necesita.",
    body: [
      {
        type: "steps",
        items: [
          "En «Sala y mesas», abre la mesa y toca «Descuento».",
          "En «Nuevo descuento» elige «Aplicar a» (toda la cuenta o una línea), el «Tipo de descuento» («Porcentaje» o «Monto ($)»), el «Valor», el «Motivo» y el «Detalle del motivo».",
          "Revisa el «Nuevo total» de la vista previa y toca «Aplicar descuento».",
        ],
      },
      {
        type: "p",
        text: "Cada sucursal tiene un límite de descuento sin PIN, y una cortesía total siempre pide aprobación. Si lo superas, aparece «Requiere aprobación»: el administrador elige su nombre en «Administrador» y escribe él mismo su PIN en tu pantalla. Tú no puedes aprobar.",
      },
      {
        type: "warning",
        text: "Nunca le pidas su PIN a un administrador para escribirlo tú.",
      },
      {
        type: "p",
        text: "Para quitar un descuento, toca «Anular» en ese descuento, escribe el «Motivo de la anulación» y confirma con «Confirmar anulación». Puedes anular también los que aplicó otra persona.",
      },
      {
        type: "p",
        text: "Hay un solo descuento activo en toda la cuenta y uno por línea: para cambiarlo, anula el anterior. No se pueden aplicar ni anular descuentos si la cuenta ya está pagada, tiene reembolsos, tiene un pago en curso o una división con pagos.",
      },
      {
        type: "tip",
        text: "Si la cuenta estaba dividida y nadie ha pagado su parte, aplicar o anular un descuento cancela la división. Créala de nuevo si hace falta.",
      },
      {
        type: "p",
        text: "Si el PIN falla varias veces, la pantalla muestra cuántos intentos quedan y después una cuenta regresiva. Espera a que termine o pide a un administrador que aplique el descuento directamente.",
      },
    ],
    keywords: [
      "descuento",
      "pin de aprobación",
      "aprobación",
      "cortesía",
      "anular descuento",
      "quitar descuento",
      "pin bloqueado",
      "requiere aprobación",
      "pin del administrador",
    ],
    related: [
      "supervisor.what-you-can-do",
      "supervisor.kitchen-oversight",
      "supervisor.reports-tabs",
    ],
    routes: ["/staff"],
  },
  {
    id: "supervisor.force-close-register",
    audience: ["supervisor"],
    category: "cash",
    title: "Cómo cerrar la caja de otra persona (cierre forzado)",
    summary:
      "Cierra una caja que quedó abierta cuando quien la abrió no puede cerrarla.",
    body: [
      {
        type: "p",
        text: "Usa el cierre forzado cuando una caja quedó abierta y quien la abrió ya se fue. Sazono no cierra las cajas solas.",
      },
      {
        type: "steps",
        items: [
          "Abre «Caja» en el menú.",
          "En «Historial de cajas», busca la caja marcada «Abierta» y toca «Cierre forzado».",
          "Cuenta el efectivo y escribe el total en «Efectivo contado», o toca «Contar por billetes y monedas».",
          "Toca «Cierre forzado», escribe el motivo y confirma con «Forzar cierre».",
        ],
      },
      {
        type: "p",
        text: "Si en la sucursal hay cuentas abiertas, un aviso te lo dice antes de cerrar: siguen abiertas y se cobran en la próxima caja. Al terminar ves lo esperado, lo contado y la diferencia.",
      },
      {
        type: "warning",
        text: "El cierre forzado no se puede deshacer y la otra persona pierde su turno de caja. El motivo queda registrado.",
      },
      {
        type: "tip",
        text: "Para cerrar tu propia caja toca «Cerrar caja». Ahí la nota solo se pide si hay diferencia.",
      },
      { type: "link", href: "/staff/caja", label: "Ir a Caja" },
    ],
    keywords: [
      "cierre forzado",
      "cerrar caja de otro",
      "caja abierta",
      "caja olvidada",
      "forzar cierre",
      "arqueo",
      "cuadrar caja",
      "el cajero se fue",
    ],
    related: ["supervisor.daily-z", "supervisor.what-you-can-do"],
    routes: ["/staff/caja"],
  },
  {
    id: "supervisor.staff-alerts",
    audience: ["supervisor"],
    category: "daily-work",
    title: "Cómo enviar y leer avisos del equipo",
    summary:
      "Usa la campana para avisar a otros roles de tu sucursal, por ejemplo cuando algo se agota.",
    body: [
      {
        type: "steps",
        items: [
          "Toca la campana «Avisos del equipo», en la cabecera.",
          "Toca una frase rápida («Agotado:», «Urgente mesa», «Necesito ayuda en» o «Pedido demorado:») o escribe tu «Mensaje», de hasta 140 caracteres.",
          "En «¿A quién avisar?» elige los roles. Para un supervisor vienen marcados Mesero, Cocina y Barra.",
          "Toca «Enviar aviso».",
        ],
      },
      {
        type: "p",
        text: "El aviso llega a las personas de esos roles en la sucursal activa. Lo ven en pantalla y, en la app Android, como notificación.",
      },
      {
        type: "p",
        text: "Para leer los avisos, abre la campana. Si tiene un número, son avisos que aún no has visto. La lista «Últimas 24 horas» marca con «Nuevo» los recientes y con «Enviado por ti» los tuyos.",
      },
      {
        type: "tip",
        text: "Un aviso es solo un mensaje: avisar que algo se agotó no lo marca como agotado. Eso se hace en «Cocina», con el botón «Agotados».",
      },
    ],
    keywords: [
      "campana",
      "avisos",
      "notificaciones",
      "mensaje al equipo",
      "avisar a cocina",
      "avisar a meseros",
      "frases rápidas",
    ],
    related: ["supervisor.attention-panel", "supervisor.kitchen-oversight"],
    routes: ["/admin", "/staff", "/staff/kitchen"],
  },
  {
    id: "supervisor.reports-tabs",
    audience: ["supervisor"],
    category: "reports",
    title: "Qué muestra cada pestaña de Reportes",
    summary:
      "Para qué sirve cada reporte y cómo detectar descuentos, reembolsos o cuentas abiertas fuera de lo normal.",
    body: [
      {
        type: "p",
        text: "«Reportes» tiene diez pestañas. En «Cierre por cuenta», «Pagos», «Reembolsos» y «Cuentas abiertas» puedes tocar una fila para abrir el detalle de la cuenta.",
      },
      {
        type: "list",
        items: [
          "«Cierre por cuenta»: una fila por cuenta cerrada, con propina, reembolsado, neto, boleta y una columna por medio de pago.",
          "«Pagos»: cada pago o intento de pago, con medio, proveedor y estado.",
          "«Reembolsos»: motivo, quién lo registró, quién lo aprobó y la nota de crédito. Tú solo los ves, no los registras.",
          "«Resúmenes»: ventas por «Medio de pago», «Mesero», «Cajero» u «Hora y día».",
          "«Propinas»: por mesero y por día, con el plazo de pago de las propinas de tarjeta.",
          "«Descuentos»: por motivo, por quién lo aplicó y por quién lo aprobó. Marca «Muchos descuentos» si una persona aplicó cinco o más en el rango, y «80% o más de la cuenta» en cada descuento que cubre esa parte de la cuenta.",
          "«Merma»: productos ya preparados que se reembolsaron y se marcaron como merma de cocina, por estación y por producto.",
          "«Cuentas abiertas»: «Abiertas», «Abandonadas» o «Anuladas». En «Abiertas» se destacan las que llevan más de 3 horas.",
          "«Jerarquía»: ventas por «Categoría», «Producto» o «Estación».",
          "«Z diario»: el cierre de un día, con ventas, IVA, propinas, descuentos, reembolsos y efectivo esperado por cajero.",
        ],
      },
      { type: "link", href: "/admin/reports", label: "Ir a Reportes" },
    ],
    keywords: [
      "reportes",
      "ventas",
      "z diario",
      "cierre por cuenta",
      "descuentos",
      "merma",
      "propinas",
      "cuentas abiertas",
      "jerarquía",
      "resúmenes",
      "cuánto vendimos",
    ],
    related: [
      "supervisor.daily-z",
      "supervisor.reports-filters",
      "supervisor.saved-views",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "supervisor.daily-z",
    audience: ["supervisor"],
    category: "reports",
    title: "Cómo revisar el Z diario y el efectivo esperado",
    summary:
      "Mira el cierre de un día, compáralo con la caja y guárdalo o imprímelo.",
    body: [
      {
        type: "steps",
        items: [
          "En «Reportes», abre la pestaña «Z diario».",
          "Elige el día en «Fecha». Si no eliges nada, ves el día de negocio de hoy.",
          "Revisa el resumen: «Cuentas cerradas», «Total ventas», «Propinas», «Descuentos» y «Reembolsos».",
          "Baja a «Cierre de caja por cajero» y compara el «Efectivo esperado» de cada caja con el efectivo que contaste.",
          "Para guardarlo, toca «Exportar CSV» (un archivo que abres en Excel), «Imprimir» o «Enviar a impresora de cuentas».",
        ],
      },
      {
        type: "p",
        text: "El efectivo esperado es: ventas en efectivo (con la propina cobrada en efectivo), más ingresos, menos retiros y reembolsos en efectivo, más o menos otros movimientos.",
      },
      {
        type: "tip",
        text: "Una cuenta pagada en partes que cruza el cambio de día de negocio se cuenta completa en el día de su último pago, pero el efectivo esperado se calcula con la hora de cada pago. Por eso un cobro en efectivo puede aparecer en un día y su cuenta en las ventas del día siguiente.",
      },
      {
        type: "p",
        text: "Las diferencias de cada caja ya cerrada también están en «Historial de cajas», dentro de «Caja».",
      },
      { type: "link", href: "/admin/reports", label: "Ir a Reportes" },
    ],
    keywords: [
      "z diario",
      "cierre del día",
      "cierre de caja",
      "efectivo esperado",
      "cuadrar caja",
      "ventas del día",
      "imprimir z",
      "reporte diario",
      "cuadratura",
    ],
    related: [
      "supervisor.reports-tabs",
      "supervisor.force-close-register",
      "supervisor.business-day",
    ],
  },
  {
    id: "supervisor.tips-payout",
    audience: ["supervisor"],
    category: "reports",
    title: "Cómo revisar las propinas y su plazo de pago",
    summary:
      "Mira cuánta propina hay por mesero y qué propinas de tarjeta están por pagarse.",
    body: [
      {
        type: "steps",
        items: [
          "En «Reportes», abre la pestaña «Propinas» y elige el rango de fechas.",
          "Arriba ves «Propinas», «Propina sobre venta», «Propina devuelta» y «Propina a pagar» (la propina menos la devuelta).",
          "En «Plazo de pago de propinas con tarjeta» mira «Tarjeta dentro de plazo» y «Tarjeta con plazo vencido».",
          "En «Propinas por mesero» revisa la columna «Plazo de pago» de cada persona.",
        ],
      },
      {
        type: "p",
        text: "Las propinas cobradas con tarjeta u otro medio electrónico deben pagarse al mesero dentro del plazo que indica la pantalla (hoy, 7 días hábiles). «Plazo vencido» significa que ese plazo ya pasó.",
      },
      {
        type: "tip",
        text: "Las entregas se registran en «Propinas». Lo que ya registraste como entregado deja de contar como pendiente o vencido.",
      },
      {
        type: "p",
        text: "«Efectivo», «Tarjeta» y «Otros medios» muestran con qué se pagó la propina de cada mesero.",
      },
      { type: "link", href: "/admin/reports", label: "Ir a Reportes" },
    ],
    keywords: [
      "propinas",
      "propina por mesero",
      "plazo de pago",
      "propina de tarjeta",
      "plazo vencido",
      "pagar propinas",
      "cuánta propina",
    ],
    related: ["supervisor.reports-tabs", "supervisor.reports-filters"],
  },
  {
    id: "supervisor.reports-filters",
    audience: ["supervisor"],
    category: "reports",
    title: "Cómo cambiar el rango de fechas y filtrar un reporte",
    summary:
      "Elige el período, afina con «Filtros avanzados» y exporta el resultado a CSV.",
    body: [
      {
        type: "steps",
        items: [
          "Si trabajas en más de una sucursal, elige cuál en la primera lista.",
          "Elige el rango: «Hoy», «Ayer», «7 días», «Mes actual», «Mes anterior» o «Personalizado». Con «Personalizado» elige la fecha inicial y la final.",
          "Toca «Filtros avanzados» y elige lo que necesitas, por ejemplo «Cajero», «Mesero», «Zona», «Mesa», «Medio de pago», «Origen» u «Hora del día». También puedes usar «Buscar» para encontrar una cuenta, mesa o referencia.",
          "Cada filtro activo aparece como una etiqueta. Quita una con su X o toca «Limpiar todo».",
          "Toca «Exportar CSV» para descargar lo que ves. Es un archivo que abres en Excel.",
        ],
      },
      {
        type: "p",
        text: "En el celular los filtros se abren en una hoja: elige y toca «Aplicar».",
      },
      {
        type: "p",
        text: "El rango puede llegar a 366 días, pero el CSV admite hasta 92: con un rango más largo el botón «Exportar CSV» no se activa. No todas las pestañas aceptan todos los filtros: «Cuentas abiertas» filtra por mesero, mesa y zona, y «Descuentos» por cajero. «Merma» no tiene filtros y «Jerarquía» no se exporta a CSV. «Z diario» usa una «Fecha» en vez de un rango y tiene sus propios botones de exportar e imprimir.",
      },
    ],
    keywords: [
      "filtros",
      "rango de fechas",
      "exportar",
      "csv",
      "excel",
      "buscar cuenta",
      "filtrar por mesero",
      "filtrar por cajero",
      "limpiar filtros",
      "ventas de ayer",
    ],
    related: [
      "supervisor.reports-tabs",
      "supervisor.saved-views",
      "supervisor.business-day",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "supervisor.saved-views",
    audience: ["supervisor"],
    category: "reports",
    title: "Cómo guardar y reutilizar vistas de reportes",
    summary:
      "Guarda una combinación de filtros para abrirla de nuevo con un toque.",
    body: [
      {
        type: "steps",
        items: [
          "En la pestaña que quieres, aplica al menos un filtro.",
          "Toca «Vistas guardadas».",
          "En «Guardar los filtros actuales» escribe el nombre de la vista y toca «Guardar».",
        ],
      },
      {
        type: "p",
        text: "Para usarla, abre «Vistas guardadas» y elígela en «Mis vistas». Al aplicarla se cargan los filtros y el orden, y vuelves a la pestaña en que la guardaste. Ahí también están las «Vistas rápidas» «Con propina» y «Pagos mixtos»: se aplican en la pestaña donde estás y, si esa pestaña no acepta esos filtros, pasas a «Cierre por cuenta».",
      },
      {
        type: "p",
        text: "Puedes tener hasta 20 vistas por sucursal y son privadas: solo tú las ves. Si guardas con un nombre que ya existe, reemplaza a esa vista. Para borrar una, toca el ícono de papelera; si te equivocas, tienes unos segundos para tocar «Deshacer».",
      },
      {
        type: "warning",
        text: "Una vista no guarda el rango de fechas. Elígelo tú cada vez que la uses.",
      },
      {
        type: "tip",
        text: "«Z diario» y «Merma» no tienen filtros, así que ahí no aparece «Vistas guardadas».",
      },
    ],
    keywords: [
      "vistas guardadas",
      "guardar filtros",
      "filtros favoritos",
      "vista rápida",
      "pagos mixtos",
      "con propina",
      "eliminar vista",
    ],
    related: ["supervisor.reports-filters", "supervisor.reports-tabs"],
    routes: ["/admin/reports"],
  },
  {
    id: "supervisor.business-day",
    audience: ["supervisor"],
    category: "reports",
    title: "Qué es el día de negocio",
    summary:
      "Por qué una venta de madrugada aparece en el día anterior en tus reportes.",
    body: [
      {
        type: "p",
        text: "El día de negocio es el día de ventas de tu local, y puede empezar después de la medianoche. Cada sucursal tiene una hora de inicio. Si empieza a las 04:00, el día va desde las 04:00 hasta las 03:59 del día siguiente.",
      },
      {
        type: "p",
        text: "Con ese inicio, una venta a la 01:30 del sábado cuenta en el viernes. «Ventas de hoy» en «Resumen», y «Hoy» y «Ayer» en «Reportes» y en el «Z diario», siguen el día de negocio, no la medianoche.",
      },
      {
        type: "p",
        text: "Cuando la hora de inicio no es medianoche, «Reportes» muestra bajo los filtros un texto como «Día de negocio de 04:00 a 03:59: las ventas de madrugada cuentan en el día anterior».",
      },
      {
        type: "p",
        text: "Solo un administrador cambia esa hora, en «Sucursales», en «Hora en que empieza el día de negocio». Una sucursal nueva parte con las 04:00. Si tus reportes no calzan con tu horario, pídele que la revise.",
      },
    ],
    keywords: [
      "día de negocio",
      "madrugada",
      "ventas de ayer",
      "hora de corte",
      "cambio de día",
      "ventas de la noche",
      "z diario",
      "no cuadra la fecha",
    ],
    related: [
      "supervisor.reports-filters",
      "supervisor.reports-tabs",
      "supervisor.daily-z",
    ],
    routes: ["/admin/reports", "/admin"],
  },
  {
    id: "supervisor.tips-delivery",
    audience: ["supervisor"],
    category: "cash",
    title: "Cómo registrar la entrega de propinas",
    summary: "Mira lo que falta entregar a cada persona o al fondo del equipo, registra la entrega y anúlala si te equivocaste.",
    body: [
      {
        type: "p",
        text: "Las propinas son de quienes atienden y se entregan completas. En «Propinas», pestaña «Pendientes», ves lo que falta por persona y un fondo común por cada versión del acuerdo que tenga dinero pendiente, aunque ya haya terminado.",
      },
      {
        type: "steps",
        items: [
          "Toca «Registrar entrega» en la persona, o «Repartir fondo».",
          "En el fondo, deja marcados solo a quienes trabajaron el periodo y revisa cuánto recibe cada uno. Si dejas fuera a algún integrante, escribe el motivo: es obligatorio.",
          "Elige cómo se entrega: efectivo desde tu caja, efectivo fuera de la caja o transferencia.",
          "Confirma con «Confirmar entrega de…» y entrega el dinero.",
        ],
      },
      {
        type: "p",
        text: "«Efectivo de la caja» necesita tu caja abierta con efectivo suficiente. En «Historial» puedes anular una entrega con un motivo: no se borra y las propinas vuelven a estar pendientes.",
      },
      {
        type: "warning",
        text: "En Chile, las propinas que no se pagan en efectivo deben entregarse dentro de 7 días hábiles. Sazono muestra la fecha límite y avisa si venció.",
      },
      { type: "link", href: "/admin/propinas", label: "Ir a Propinas" },
    ],
    keywords: [
      "propinas",
      "entregar propinas",
      "fondo común",
      "pozo",
      "reparto",
      "anular entrega",
      "pagar propinas",
    ],
    related: ["supervisor.tips-payout"],
    routes: ["/admin/propinas"],
  },
];

export default articles;
