import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "cashier.open-cash-register",
    audience: ["cashier"],
    category: "cash",
    title: "Cómo abrir tu caja antes de cobrar en efectivo",
    summary:
      "Abre tu caja con el fondo inicial al empezar el turno. Por defecto, sin caja abierta no puedes cobrar en efectivo.",
    body: [
      {
        type: "p",
        text: "Tu caja es tu turno de efectivo. Lo que cobras en efectivo y tus ingresos y egresos quedan anotados en ella hasta que la cierres.",
      },
      {
        type: "steps",
        items: [
          "En «Sala y mesas», toca la tarjeta «Mi caja». También puedes abrir «Caja» en el menú.",
          "Revisa el «Nombre de la caja». Si lo dejas vacío, se usa «Caja 1».",
          "Cuenta el efectivo con el que parte tu turno y escríbelo en «Fondo inicial». Si no hay fondo, escribe 0.",
          "Toca «Abrir caja». Verás el aviso «Caja abierta.»",
        ],
      },
      {
        type: "p",
        text: "Solo caja, supervisor o administrador pueden abrir una caja. En cada sucursal, cada persona puede tener una sola caja abierta, y un mismo nombre de caja no puede estar abierto por dos personas a la vez.",
      },
      {
        type: "tip",
        text: "Si ves «Esa caja ya está abierta por otro cajero.», cambia el «Nombre de la caja», por ejemplo a «Caja 2».",
      },
      {
        type: "warning",
        text: "Por defecto necesitas tu caja abierta para cobrar en efectivo. Si no la tienes, al cobrar ves «Abre tu caja para cobrar en efectivo.» y el enlace «Ir a Caja». Tu administrador puede apagar esta exigencia con «Exigir caja abierta». En ese caso, el efectivo cobrado sin caja no queda en el conteo (arqueo) de ninguna caja.",
      },
    ],
    keywords: [
      "abrir caja",
      "apertura de caja",
      "fondo inicial",
      "caja inicial",
      "iniciar turno",
      "empezar turno",
      "caja abierta",
      "no puedo cobrar en efectivo",
      "no me deja cobrar en efectivo",
      "abre tu caja para cobrar en efectivo",
      "ir a caja",
      "Caja 1",
      "exigir caja abierta",
      "caja abierta por otro cajero",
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
    title: "Cómo cobrar una cuenta",
    summary:
      "Elige el monto y el medio de pago, y registra el pago. Puedes cobrar la cuenta completa o por partes.",
    body: [
      {
        type: "p",
        text: "Cobra desde la cuenta de la mesa o desde la vista «Mesa virtual».",
      },
      {
        type: "steps",
        items: [
          "Abre la cuenta y toca «Cobrar».",
          "En «Monto» deja el saldo o escribe lo que paga esta persona. Toca «Monto completo» para volver al saldo.",
          "En «Medio de pago» elige «Efectivo», «Débito», «Crédito», «Transferencia», «Vale», «MACH» u «Otro».",
          "Si corresponde, agrega la propina.",
          "En efectivo, escribe «Efectivo recibido (opcional)» para ver el vuelto. Toca «Exacto» si pagó justo.",
          "Toca «Registrar pago».",
        ],
      },
      {
        type: "p",
        text: "Con esos medios, Sazono solo registra el pago: no cobra la tarjeta ni mueve la transferencia por ti. Si tu sucursal tiene un terminal de tarjeta, elige «Tarjeta (terminal)» para cobrar desde Sazono.",
      },
      {
        type: "p",
        text: "Al terminar verás si la cuenta quedó pagada por completo o cuánto queda pendiente.",
      },
      {
        type: "warning",
        text: "Si ves «No pudimos confirmar si el pago quedó registrado. Revisa el saldo de la cuenta antes de reintentar.», mira el saldo de la cuenta antes de volver a intentar. Así no cobras dos veces.",
      },
    ],
    keywords: [
      "cobrar",
      "cobro",
      "pagar cuenta",
      "registrar pago",
      "medio de pago",
      "vuelto",
      "efectivo recibido",
      "pago parcial",
      "cobrar mesa",
      "cobrar mesa virtual",
      "saldo pendiente",
      "pagar con débito",
      "pagar con crédito",
      "pago con transferencia",
      "no pudimos confirmar si el pago quedó registrado",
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
    title: "Cómo agregar la propina al cobrar",
    summary:
      "La propina es voluntaria y se suma al monto que cobras. Usa los botones de porcentaje o escribe el valor.",
    body: [
      {
        type: "steps",
        items: [
          "Al cobrar, toca un porcentaje o «Sin propina».",
          "Si el cliente da otro valor, escríbelo en pesos en «Propina (opcional)».",
          "Revisa «Total a cobrar». Suma el monto y la propina.",
        ],
      },
      {
        type: "p",
        text: "Tu administrador define los porcentajes de la sucursal. Si no definió otros, los botones son «Sin propina», 5 % y 10 %. Si configuró una propina sugerida, el campo ya viene con ese valor y puedes cambiarlo.",
      },
      {
        type: "list",
        items: [
          "La propina no puede ser mayor que el monto que cobras.",
          "Si pasa del 30 % del monto, Sazono te pide confirmar con «Revisar propina». Si el valor es correcto, toca «Sí, es correcta».",
        ],
      },
      {
        type: "tip",
        text: "En efectivo, la propina cuenta en tu caja: entra en «Ventas en efectivo (con propina)» y en el «Efectivo esperado».",
      },
    ],
    keywords: [
      "propina",
      "propina sugerida",
      "sin propina",
      "porcentaje de propina",
      "revisar propina",
      "propina muy alta",
      "quitar propina",
      "10%",
      "cobrar con propina",
    ],
    related: ["cashier.charge-a-bill", "cashier.card-terminal-charge"],
    routes: ["/staff"],
  },
  {
    id: "cashier.card-terminal-charge",
    audience: ["cashier"],
    category: "payments",
    title: "Cómo cobrar con el terminal de tarjeta",
    summary:
      "Envía el cobro al terminal, espera al cliente y revisa el resultado: aprobado, rechazado, cancelado o vencido.",
    body: [
      {
        type: "p",
        text: "La opción «Tarjeta (terminal)» aparece solo si tu sucursal tiene un terminal activo.",
      },
      {
        type: "steps",
        items: [
          "Al cobrar, define el «Monto» y la propina. En «Medio de pago» elige «Tarjeta (terminal)» y toca «Continuar».",
          "Elige el «Terminal». Si solo hay uno, ya viene elegido.",
          "Revisa el monto que se enviará al terminal y toca «Enviar al terminal».",
          "Pide al cliente que pague en el terminal. Verás «Esperando al cliente» y el «Tiempo restante».",
        ],
      },
      {
        type: "list",
        items: [
          "«Pago aprobado»: el pago queda registrado. Toca «Listo».",
          "«El pago fue rechazado», «El cobro fue cancelado» o «El cliente no pagó a tiempo»: no se cobró. Toca «Reintentar» o «Volver».",
          "«No sabemos si se cobró»: lee el artículo sobre cobros dudosos.",
        ],
      },
      {
        type: "p",
        text: "Para detener un cobro que aún espera al cliente, toca «Cancelar cobro». Si el terminal ya tomó el cobro, cancélalo en el propio terminal.",
      },
      {
        type: "p",
        text: "Mientras esperas al cliente no puedes cerrar la ventana. Si recargas la pantalla, abre otra vez el cobro de esa cuenta: en una mesa virtual verás «Cobro en terminal en curso» y el botón «Continuar cobro».",
      },
      {
        type: "warning",
        text: "Mientras hay un cobro con terminal en curso, la cuenta no admite otro cobro. Si el terminal está ocupado o no responde, revísalo antes de reintentar.",
      },
    ],
    keywords: [
      "terminal",
      "pos",
      "tarjeta",
      "cobrar con tarjeta",
      "máquina de tarjetas",
      "redcompra",
      "transbank",
      "enviar al terminal",
      "esperando al cliente",
      "pago rechazado",
      "cobro cancelado",
      "cancelar cobro",
      "terminal no responde",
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
    title: "Qué hacer si el terminal dice «No sabemos si se cobró»",
    summary:
      "El terminal no confirmó el resultado. No cobres de nuevo: revisa el voucher y registra qué pasó con la aprobación de un administrador.",
    body: [
      {
        type: "p",
        text: "Pasa cuando el terminal no confirma si el cliente pagó. Mientras no lo resuelvas, la cuenta no admite otros cobros ni descuentos.",
      },
      {
        type: "warning",
        text: "No cobres de nuevo todavía. Podrías cobrarle dos veces al cliente.",
      },
      {
        type: "steps",
        items: [
          "Revisa el voucher y la pantalla del terminal.",
          "Elige «No se cobró al cliente» o «Sí se cobró (tengo el voucher)».",
          "Si se cobró, escribe el «N° de operación del voucher», elige el «Tipo de tarjeta» y escribe los «Últimos 4 dígitos». Los tres datos son obligatorios.",
          "Toca «Confirmar resultado».",
          "Cuando aparezca «Requiere aprobación de un administrador», elige al «Administrador» y pídele que ingrese su PIN en «PIN del administrador». Luego toca «Confirmar resultado» otra vez.",
        ],
      },
      {
        type: "p",
        text: "Con «No se cobró al cliente», el cobro se cancela y puedes cobrar de nuevo. Con «Sí se cobró», el pago queda registrado como confirmado manualmente. Si eres administrador, no necesitas el PIN de otra persona.",
      },
      {
        type: "tip",
        text: "Si ves «No hay administradores con PIN configurado en esta sucursal.», avisa a un administrador para que configure su PIN.",
      },
    ],
    keywords: [
      "cobro dudoso",
      "no sabemos si se cobró",
      "resultado desconocido",
      "terminal sin respuesta",
      "terminal se colgó",
      "voucher",
      "número de operación",
      "confirmar resultado",
      "cobro duplicado",
      "cuenta bloqueada por terminal",
    ],
    related: ["cashier.card-terminal-charge", "cashier.approval-pin"],
    routes: ["/staff"],
  },
  {
    id: "cashier.split-payments",
    audience: ["cashier"],
    category: "payments",
    title: "Cómo cobrar una cuenta entre varias personas",
    summary:
      "Cobra por partes con montos parciales, o crea una división para que cada persona pague desde su celular.",
    body: [
      {
        type: "p",
        text: "Opción 1: cobrar por partes. Cada persona puede pagar con un medio distinto.",
      },
      {
        type: "steps",
        items: [
          "Toca «Cobrar» en la cuenta.",
          "En «Monto» escribe lo que paga la primera persona, elige su «Medio de pago» y toca «Registrar pago».",
          "Repite con cada persona. Cada vez verás cuánto queda pendiente, hasta llegar a cero.",
        ],
      },
      {
        type: "p",
        text: "Opción 2: «Dividir cuenta», para que cada persona pague su parte desde su celular.",
      },
      {
        type: "steps",
        items: [
          "Toca «Dividir cuenta».",
          "En «¿Entre cuántas personas?» escribe un número de 2 a 20 y toca «Dividir en partes iguales». También puedes editar el nombre y el monto de cada persona.",
          "Las partes deben sumar el total pendiente. Toca «Crear división».",
          "En la fila de cada persona, copia su enlace de pago, muestra su código QR o compártelo. Verás cuántas personas ya pagaron.",
        ],
      },
      {
        type: "warning",
        text: "Agregar productos, aplicar un descuento o cobrar un monto parcial cancela las partes sin pagar. Si pasa, toca «Cancelar división» y crea otra.",
      },
      {
        type: "tip",
        text: "«Dividir cuenta» aparece solo si tu sucursal lo tiene activado. Si el local aún no recibe pagos por QR, los clientes ven un aviso para que el personal cobre su parte. En ese caso usa la opción 1.",
      },
    ],
    keywords: [
      "dividir cuenta",
      "dividir la cuenta",
      "pago dividido",
      "pago mixto",
      "pagar por partes",
      "cada uno paga lo suyo",
      "pagar por separado",
      "partes iguales",
      "enlace de pago",
      "QR de pago",
      "pago parcial",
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
    title: "Qué hacer cuando el cliente paga desde su celular",
    summary:
      "Si tu local recibe pagos por QR, el cliente puede pagar solo. Mira el saldo antes de cobrar y no cobres dos veces.",
    body: [
      {
        type: "p",
        text: "Si tu local tiene pagos por QR activos, el cliente puede pagar su cuenta desde su celular. Tú no cobras ese pago: Sazono lo registra y el saldo baja.",
      },
      {
        type: "steps",
        items: [
          "Antes de cobrar una mesa, abre la cuenta y mira el «Saldo pendiente» («Pendiente» en una mesa virtual).",
          "Cobra solo ese saldo. Si ya es cero, la cuenta está pagada.",
          "Si no es cero, cobra lo que falta de la forma habitual.",
        ],
      },
      {
        type: "p",
        text: "Si el local aún no recibe pagos por QR, el cliente ve «Este local aún no recibe pagos por QR. Pide la cuenta al personal para pagar.» En ese caso, cóbrale tú.",
      },
      {
        type: "warning",
        text: "Si el cliente dice que pagó y el saldo no baja, no cobres de nuevo. Un pago por QR puede tardar unos minutos en confirmarse. Espera y vuelve a mirar el saldo. Si sigue igual, pide su comprobante del banco y avisa a un administrador.",
      },
      {
        type: "tip",
        text: "Si ves «Ya hay un cobro en curso para esta cuenta.», espera unos segundos e inténtalo de nuevo. Si ves «Otra persona ya cobró parte de esta cuenta.», revisa el saldo actual antes de cobrar.",
      },
    ],
    keywords: [
      "pago QR",
      "pago online",
      "cliente pagó desde el celular",
      "pago en línea",
      "no se refleja el pago",
      "pagó pero sigue pendiente",
      "doble cobro",
      "pagar en la mesa",
      "otra persona ya cobró",
    ],
    related: ["cashier.charge-a-bill", "cashier.split-payments"],
    routes: ["/staff"],
  },
  {
    id: "cashier.discounts",
    audience: ["cashier"],
    category: "payments",
    title: "Cómo aplicar un descuento a una cuenta",
    summary:
      "Elige si aplica a toda la cuenta o a una línea, y define el valor y el motivo. Los descuentos grandes necesitan el PIN de un administrador.",
    body: [
      {
        type: "p",
        text: "Puedes aplicar descuentos solo en cuentas abiertas o con pago parcial.",
      },
      {
        type: "steps",
        items: [
          "Abre la cuenta y toca «Descuento».",
          "En «Nuevo descuento», elige en «Aplicar a» «Toda la cuenta» o una línea.",
          "Elige el «Tipo de descuento», «Porcentaje» o «Monto ($)», y escribe el «Valor».",
          "Elige un «Motivo» y escribe el «Detalle del motivo» (mínimo 3 caracteres).",
          "Revisa «Nuevo total» y «Pendiente de pago». Toca «Aplicar descuento».",
        ],
      },
      {
        type: "p",
        text: "La cuenta completa puede tener un descuento, y cada línea también puede tener uno. Si ya hay uno en ese lugar, anúlalo primero. El descuento no puede superar lo que queda por cobrar.",
      },
      {
        type: "p",
        text: "Si supera el límite de la sucursal, verás «Requiere aprobación» y un administrador debe ingresar su PIN.",
      },
      {
        type: "p",
        text: "Para anular, toca «Anular», escribe el «Motivo de la anulación» (mínimo 3 caracteres) y toca «Confirmar anulación». Como cajero solo puedes anular descuentos que aplicaste tú y que no necesitaron aprobación. Para los demás, pide a un supervisor.",
      },
      {
        type: "warning",
        text: "No puedes cambiar los descuentos si la cuenta ya tiene reembolsos, si tiene una división con pagos o si hay un cobro con terminal en curso.",
      },
    ],
    keywords: [
      "descuento",
      "rebaja",
      "cortesía",
      "invitar",
      "promoción",
      "anular descuento",
      "descuento por porcentaje",
      "descuento por monto",
      "requiere aprobación",
      "descuento a una línea",
    ],
    related: ["cashier.approval-pin", "cashier.split-payments"],
    routes: ["/staff"],
  },
  {
    id: "cashier.approval-pin",
    audience: ["cashier"],
    category: "payments",
    title: "Cuándo se pide el PIN de un administrador y cómo usarlo",
    summary:
      "Algunos descuentos, reembolsos y cobros dudosos necesitan que un administrador apruebe con su PIN.",
    body: [
      {
        type: "p",
        text: "El PIN protege las acciones sensibles. Sazono lo pide en estos casos:",
      },
      {
        type: "list",
        items: [
          "Descuentos que, sumados en la cuenta, superan el límite de la sucursal. Lo define tu administrador y por defecto es 10 % de la cuenta. Dejar la cuenta en cero (cortesía total) siempre pide PIN.",
          "Reembolsos: todos, si tu sucursal no definió un tope diario; si lo definió, solo los que pasan tu tope.",
          "Cobros con terminal dudosos, cuando no sabemos si se cobró.",
        ],
      },
      {
        type: "steps",
        items: [
          "Cuando aparezca el aviso de aprobación, elige al «Administrador».",
          "Pídele que ingrese su PIN en «PIN del administrador».",
          "Termina la acción como siempre.",
        ],
      },
      {
        type: "p",
        text: "El aprobador debe ser un administrador activo de la sucursal con PIN configurado, y no puedes ser tú. Si eres administrador, estas acciones no piden aprobación. Si el PIN de un administrador se bloquea, elige a otro.",
      },
      {
        type: "warning",
        text: "Nunca pidas ni anotes el PIN de otra persona: que lo escriba el administrador. Con 5 intentos fallidos en 15 minutos, Sazono bloquea nuevos intentos y muestra una cuenta regresiva. Espera o pide a un administrador que haga la acción directamente.",
      },
    ],
    keywords: [
      "PIN",
      "PIN de administrador",
      "aprobación",
      "autorizar",
      "requiere aprobación",
      "PIN bloqueado",
      "PIN incorrecto",
      "demasiados intentos",
      "límite de descuento",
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
    title: "Cómo registrar un reembolso",
    summary:
      "Como cajero puedes reembolsar pagos en efectivo cobrados hoy. Los demás medios los registra un administrador.",
    body: [
      {
        type: "steps",
        items: [
          "Abre «Mis ventas» y, en «Pagos» o «Cierre por cuenta», toca la cuenta.",
          "En el pago que quieres devolver, toca «Reembolsar».",
          "Elige «Por monto» o «Por producto» y define cuánto devolver. En «Por monto», «Todo» llena el máximo.",
          "Si quieres devolver la propina, marca «Reembolsar propina». Según la sucursal, puede venir marcada.",
          "Elige el «Motivo» y escribe el «Detalle del motivo» (mínimo 3 caracteres). Queda en el registro de auditoría.",
          "Toca «Reembolsar» y entrega al cliente el efectivo que indica la pantalla.",
        ],
      },
      {
        type: "list",
        items: [
          "Solo puedes reembolsar efectivo cobrado hoy. Para otros medios o días anteriores, pídelo a un administrador.",
          "Si tu sucursal no definió un tope diario, cada reembolso pide el PIN de un administrador. Si lo definió, solo lo pide el reembolso que lo supere, y la pantalla te muestra cuánto te queda.",
          "Si «Exigir caja abierta» está activo, necesitas tu caja abierta. El reembolso en efectivo queda en tu caja como «Reembolsos en efectivo».",
          "Reembolsar devuelve el dinero, pero no reabre la cuenta: sigue pagada.",
          "Para dar un comprobante al cliente, toca «Imprimir comprobante de reembolso».",
        ],
      },
      {
        type: "warning",
        text: "Si la pantalla dice «El pedido sigue activo», avisa a cocina. Según el estado del pedido, puede ofrecerte «Anular pedido y avisar a cocina». Eso anula todos los pedidos activos de esa cuenta, no solo el que reembolsaste.",
      },
    ],
    keywords: [
      "reembolso",
      "devolver dinero",
      "devolución",
      "reembolsar pago",
      "reembolso en efectivo",
      "anular pago",
      "reversar cobro",
      "me equivoqué al cobrar",
      "cobré de más",
      "tope diario",
      "devolver propina",
      "error de caja",
      "cobro duplicado",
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
    title: "Cómo registrar un ingreso o un egreso de efectivo",
    summary:
      "Anota el efectivo que entra o sale de tu caja sin ser una venta, por ejemplo al pagar a un proveedor.",
    body: [
      {
        type: "steps",
        items: [
          "Abre «Caja» y toca «Ingreso / egreso».",
          "En «Tipo» elige «Egreso» o «Ingreso».",
          "Escribe el «Monto» en pesos enteros.",
          "Escribe el «Motivo». Es obligatorio y necesita mínimo 3 caracteres.",
          "Toca «Guardar movimiento». Verás «Movimiento registrado.»",
        ],
      },
      {
        type: "p",
        text: "Un egreso no puede superar el efectivo disponible. La pantalla muestra «Disponible en caja» y, si te pasas, «El egreso supera el efectivo disponible en caja.»",
      },
      {
        type: "p",
        text: "Los ingresos suman y los egresos restan en el «Efectivo esperado» de tu caja. Verás cada movimiento en la lista de tu caja.",
      },
      {
        type: "tip",
        text: "Registra el movimiento en el momento. Si no lo registras, tu conteo no cuadrará con el «Efectivo esperado».",
      },
      {
        type: "p",
        text: "No registres a mano los reembolsos en efectivo: quedan en tu caja solos como «Reembolsos en efectivo». El botón «Ingreso / egreso» aparece cuando tu caja está abierta.",
      },
    ],
    keywords: [
      "ingreso de efectivo",
      "egreso de efectivo",
      "retiro de efectivo",
      "retiro de caja",
      "sacar plata de la caja",
      "pagar a proveedor",
      "movimiento de caja",
      "ingreso / egreso",
      "agregar efectivo a la caja",
    ],
    related: ["cashier.open-cash-register", "cashier.close-cash-register"],
    routes: ["/staff/caja"],
  },
  {
    id: "cashier.close-cash-register",
    audience: ["cashier"],
    category: "cash",
    title: "Cómo cerrar tu caja al terminar el turno",
    summary:
      "Cuenta el efectivo, escríbelo y cierra. Sazono compara lo contado con lo esperado y te muestra la diferencia.",
    body: [
      {
        type: "steps",
        items: [
          "Termina los cobros que tengas en curso.",
          "Abre «Caja» y toca «Cerrar caja».",
          "Cuenta el efectivo del cajón. Escríbelo en «Efectivo contado», o toca «Contar por billetes y monedas».",
          "Mira el aviso de diferencia: «Cuadra perfecto: no hay diferencia.» o «Diferencia de…», donde un valor negativo es faltante.",
          "Si hay diferencia, escribe la «Nota o motivo (obligatorio)» (mínimo 3 caracteres).",
          "Toca «Cerrar caja». En el aviso verás «Esperado», «Contado» y «Diferencia». Toca «Cerrar caja» otra vez para confirmar.",
        ],
      },
      {
        type: "p",
        text: "El efectivo esperado es el «Fondo inicial» más las ventas en efectivo con propina y los ingresos, menos egresos y reembolsos en efectivo. Al terminar verás si cuadra perfecto, faltó o sobró efectivo.",
      },
      {
        type: "warning",
        text: "El cierre no se puede reabrir. Si quedan cuentas abiertas, siguen abiertas y se cobran en la próxima caja. Sazono no cierra tu caja solo: si te olvidas, un supervisor o administrador puede hacer un «Cierre forzado».",
      },
      {
        type: "tip",
        text: "En «Caja», «Mis cajas» muestra tus cierres anteriores. Después de cerrar, revisa tu «Z diario» en «Mis ventas».",
      },
    ],
    keywords: [
      "cerrar caja",
      "cierre de caja",
      "cerrar turno",
      "cerrar el día",
      "arqueo",
      "cuadrar caja",
      "efectivo contado",
      "diferencia de caja",
      "caja descuadrada",
      "faltante",
      "sobrante",
      "billetes y monedas",
      "cierre forzado",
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
    title: "Cómo ver tus ventas y tu cierre de caja de hoy",
    summary:
      "«Mis ventas» muestra solo los pagos que registraste tú hoy. Úsalo para revisar tu turno.",
    body: [
      {
        type: "p",
        text: "Abre «Mis ventas» en el menú. La pantalla se titula «Mi caja» y dice: «Tus cobros de hoy. Solo ves los pagos que registraste tú.»",
      },
      {
        type: "list",
        items: [
          "«Cierre por cuenta» y «Pagos»: tus cobros. Toca una cuenta para ver su detalle.",
          "«Resúmenes»: tus ventas por «Medio de pago», «Cajero» u «Hora y día».",
          "«Reembolsos» y «Propinas»: otras vistas de tu día.",
          "«Z diario»: el resumen de tu día, con tu cierre de caja.",
        ],
      },
      {
        type: "p",
        text: "En «Z diario», «Mi cierre de caja» muestra «Ventas en efectivo», «Ingresos», «Retiros», «Reembolsos», «Otros» y el «Efectivo esperado». Para sacarlo en papel, toca «Imprimir» o «Enviar a impresora de cuentas».",
      },
      {
        type: "warning",
        text: "El «Efectivo esperado» del «Z diario» no suma el fondo inicial. El cierre de tu caja sí lo suma, así que los dos valores pueden diferir.",
      },
      {
        type: "p",
        text: "El día de negocio empieza a la hora que fija tu administrador, por defecto las 4:00, y no a medianoche.",
      },
      {
        type: "tip",
        text: "Si además eres supervisor o administrador, el menú dice «Reportes» en vez de «Mis ventas».",
      },
    ],
    keywords: [
      "mis ventas",
      "mi caja",
      "ventas del día",
      "cuánto vendí hoy",
      "mis cobros",
      "z diario",
      "cierre z",
      "resumen del turno",
      "efectivo esperado",
      "reporte de caja",
    ],
    related: ["cashier.close-cash-register", "cashier.refunds"],
    routes: ["/admin/reports"],
  },
  {
    id: "cashier.receipts-and-boletas",
    audience: ["cashier"],
    category: "payments",
    title: "Qué es la cuenta, el comprobante y la boleta",
    summary:
      "«Imprimir cuenta» no es un documento tributario. La boleta electrónica se emite al pagar si tu local tiene facturación electrónica.",
    body: [
      {
        type: "list",
        items: [
          "«Imprimir cuenta»: es la cuenta para el cliente mientras está abierta o con pago parcial. Incluye una propina sugerida y voluntaria. No es una boleta ni un comprobante de pago.",
          "«Imprimir comprobante»: aparece cuando ya hay pagos. Es un comprobante de pago. Si no hay boleta, indica que no es documento tributario.",
        ],
      },
      {
        type: "p",
        text: "Si la facturación electrónica está activa, cuando la cuenta queda pagada aparece la sección «Boleta electrónica» con su folio. Puede tardar unos segundos. Toca «Ver boleta» para abrirla e imprimirla.",
      },
      {
        type: "p",
        text: "Con la facturación electrónica activa, Sazono emite boletas electrónicas y notas de crédito en los reembolsos. No emite facturas. Si un cliente pide factura, consulta a tu administrador.",
      },
      {
        type: "warning",
        text: "Si una boleta aparece «Rechazada» o «Requiere reintento», avisa a un administrador. Solo él puede usar «Reintentar» o «Volver a emitir». Un fallo de la boleta nunca bloquea el cobro.",
      },
      {
        type: "tip",
        text: "Si ves «No hay una impresora de cuentas.», pide a un administrador que marque una impresora de cuentas.",
      },
    ],
    keywords: [
      "boleta",
      "boleta electrónica",
      "comprobante",
      "imprimir cuenta",
      "imprimir boleta",
      "precuenta",
      "no sale la boleta",
      "boleta rechazada",
      "factura",
      "folio",
      "documento tributario",
      "nota de crédito",
    ],
    related: ["cashier.charge-a-bill", "cashier.refunds"],
    routes: ["/staff"],
  },
];

export default articles;
