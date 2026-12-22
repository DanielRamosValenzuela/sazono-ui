import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "admin-operations.menu-change-safely",
    audience: ["admin"],
    category: "menu",
    title: "Cómo cambiar la carta sin afectar a tus clientes",
    summary:
      "Una carta publicada no se edita: duplícala como borrador, haz los cambios y publícala.",
    body: [
      {
        type: "p",
        text: "Una carta publicada no se puede editar. Los cambios se hacen en una versión en borrador y tus clientes los ven cuando la publicas. Solo los administradores de la sucursal usan «Carta».",
      },
      {
        type: "steps",
        items: [
          "Entra a «Carta», en la sección Operación del menú lateral. Si administras varias sucursales, elige la «Sucursal activa».",
          "Abre la carta publicada (la que dice «Publicada» y «Carta activa») y pulsa «Duplicar y editar». También sirve el ícono «Duplicar como borrador» de su fila en «Versiones de la carta». Revisa el nombre y pulsa «Duplicar».",
          "Haz los cambios en el borrador: precios, productos, categorías y orden.",
          "Pulsa «Vista previa» para ver cómo la verán tus clientes.",
          "Pulsa «Publicar carta» y confirma con «Sí, publicar».",
        ],
      },
      {
        type: "warning",
        text: "Publicar no se puede deshacer: la carta publicada actual queda archivada y tus clientes ven los cambios enseguida. En la carta QR puede tardar hasta 90 segundos.",
      },
      {
        type: "tip",
        text: "Si te equivocas, duplica la versión archivada anterior (están al final de «Versiones de la carta»), ajústala y publícala. Un borrador que ya no sirve se quita con «Eliminar borrador».",
      },
      {
        type: "p",
        text: "En la carta publicada, marcar un producto como agotado y poner horario a una categoría no piden publicar: se aplican de inmediato.",
      },
      { type: "link", href: "/staff/menu", label: "Abrir la carta" },
    ],
    keywords: [
      "cambiar precio",
      "subir precios",
      "editar carta",
      "actualizar carta",
      "modificar menú",
      "borrador",
      "versión",
      "duplicar carta",
      "publicar carta",
      "la carta publicada no se puede editar",
    ],
    related: [
      "admin-operations.menu-publish-blocked",
      "admin-operations.menu-add-category-product",
      "admin-operations.menu-sold-out",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-publish-blocked",
    audience: ["admin"],
    category: "menu",
    title: "Qué hacer si no puedes publicar la carta",
    summary:
      "El botón «Publicar carta» está apagado o aparece «Todavía no se puede publicar»: qué revisar.",
    body: [
      {
        type: "p",
        text: "Al pulsar «Publicar carta», Sazono revisa el borrador. Si algo impediría que tus clientes pidan, verás «Todavía no se puede publicar» con la lista de problemas. El botón queda apagado mientras no haya al menos una categoría activa con productos.",
      },
      { type: "p", text: "Estos problemas bloquean la publicación:" },
      {
        type: "list",
        items: [
          "No hay ningún producto que se pueda pedir: todos están agotados, en una estación inactiva o en categorías ocultas o archivadas.",
          "Un grupo de opciones obligatorio pide elegir más opciones de las que tiene.",
          "Un producto tiene un precio negativo o con decimales.",
        ],
      },
      {
        type: "p",
        text: "Estos avisos no bloquean y salen en la ventana de confirmación, pero conviene revisarlos:",
      },
      {
        type: "list",
        items: [
          "Un producto con precio 0.",
          "Un producto en una estación inactiva: no se podrá pedir. Reactívala con «Reactivar», en «Cocina, barra y más». En pantallas pequeñas ábrela antes con «Mostrar estaciones».",
          "Un grupo de opciones sin opciones.",
          "Una opción que no se podrá elegir porque su sub-elección obligatoria no tiene opciones disponibles.",
        ],
      },
      {
        type: "tip",
        text: "Corrige el borrador y vuelve a pulsar «Publicar carta».",
      },
    ],
    keywords: [
      "no puedo publicar",
      "no deja publicar",
      "publicar bloqueado",
      "botón publicar apagado",
      "todavía no se puede publicar",
      "error al publicar",
      "carta no se publica",
    ],
    related: [
      "admin-operations.menu-change-safely",
      "admin-operations.menu-modifier-groups",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-add-category-product",
    audience: ["admin"],
    category: "menu",
    title: "Cómo agregar categorías y productos a la carta",
    summary:
      "Crea categorías, agrega productos con su precio y deja listas la foto, los alérgenos y la traducción.",
    body: [
      {
        type: "steps",
        items: [
          "En «Carta», abre una versión en borrador. Si no tienes una, créala en «Nueva versión en borrador» con «Crear versión».",
          "En «Nueva categoría» escribe el nombre y pulsa «Agregar categoría». Con «Categoría padre» la anidas, hasta 3 niveles.",
          "En la categoría pulsa «Agregar producto» y completa Nombre, Precio, Tipo de producto y Estación de preparación.",
          "Pulsa «Guardar producto». Se abre el producto para que agregues foto, alérgenos, traducción y extras.",
        ],
      },
      { type: "p", text: "Lo que conviene saber:" },
      {
        type: "list",
        items: [
          "Todo esto se hace en un borrador. La carta publicada no se edita.",
          "El precio es final, con impuesto incluido y sin decimales.",
          "Necesitas al menos una estación de preparación activa. Si no hay, créala primero en «Cocina, barra y más» con «Crear estación».",
          "La foto puede ser JPEG, PNG o WEBP, de hasta 4MB. Se reduce sola al subirla.",
          "«Alérgenos y dieta» se muestra a tus clientes en la carta QR.",
          "«Traducción» (por ejemplo «Traducción (en)» si tu carta está en español) es opcional y la ven quienes usan la carta en ese idioma.",
          "Para ordenar, arrastra el asa de la categoría o del producto. Para pasar un producto a otra categoría, ábrelo y usa «Mover a».",
        ],
      },
      {
        type: "tip",
        text: "Marca bien los alérgenos: los filtros como «Sin gluten» de tus clientes solo ocultan los platos que declaraste con ese alérgeno.",
      },
    ],
    keywords: [
      "crear categoría",
      "agregar producto",
      "agregar plato",
      "nuevo plato",
      "crear producto",
      "poner precio",
      "subir foto",
      "traducir carta",
      "carta en inglés",
      "alérgenos",
      "ordenar productos",
      "mover producto",
    ],
    related: [
      "admin-operations.menu-modifier-groups",
      "admin-operations.menu-change-safely",
      "admin-operations.menu-category-schedule",
    ],
    routes: ["/staff/menu"],
    tour: "menu-studio",
  },
  {
    id: "admin-operations.menu-modifier-groups",
    audience: ["admin"],
    category: "menu",
    title: "Cómo crear extras y variantes para un producto",
    summary:
      "Los grupos de opciones permiten elegir punto de cocción, acompañamientos o salsas, con costo extra si hace falta.",
    body: [
      {
        type: "steps",
        items: [
          "En un borrador, pulsa el lápiz junto al producto para editarlo.",
          "En «Extensiones y variantes» pulsa «Crear grupo».",
          "Escribe el nombre y elige el «Tipo de selección»: «Una opción» o «Varias opciones». Marca «Obligatorio» si el cliente debe elegir. Con «Varias opciones» puedes fijar «Mínimo» y «Máximo»; un «Máximo» vacío no limita.",
          "Pulsa «Crear grupo» otra vez para guardarlo. El grupo queda agregado al producto.",
          "Despliega el grupo con la flecha de su derecha y pulsa «Agregar opción». Escribe el nombre y el «Costo extra»; usa un valor negativo para descontar. Pulsa «Agregar».",
          "Para reutilizar un grupo que ya existe, márcalo en la lista del producto. Se guarda al instante.",
        ],
      },
      {
        type: "p",
        text: "Una opción guardada puede pedir otra elección: pulsa «Sub-elección». Se permiten hasta 3 niveles.",
      },
      {
        type: "warning",
        text: "Los grupos son de la sucursal y los usan todas sus cartas. Si cambias un grupo o una opción, el cambio llega también a la carta publicada, sin publicar de nuevo.",
      },
      {
        type: "tip",
        text: "Un grupo no se puede eliminar mientras la carta publicada lo use. Quítalo de esos productos en un borrador y publícalo antes.",
      },
    ],
    keywords: [
      "modificadores",
      "extras",
      "variantes",
      "acompañamientos",
      "salsas",
      "punto de cocción",
      "opciones obligatorias",
      "costo adicional",
      "grupo de opciones",
    ],
    related: [
      "admin-operations.menu-add-category-product",
      "admin-operations.menu-sold-out",
      "admin-operations.menu-publish-blocked",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-sold-out",
    audience: ["admin"],
    category: "menu",
    title: "Cómo marcar un producto o una opción como agotado",
    summary:
      "Apaga un producto o una opción en la carta publicada cuando se acaba y vuelve a encenderlo cuando regrese.",
    body: [
      {
        type: "steps",
        items: [
          "Entra a «Carta» y abre la carta publicada (la que dice «Carta activa»).",
          "En el producto, usa el interruptor que dice «Disponible». Al apagarlo pasa a «Agotado».",
          "Si se acabó solo una opción, como una salsa, pulsa «Opciones» en el producto y apaga esa opción. El botón aparece solo si el producto tiene extras.",
          "Para volver a vender, enciende el interruptor. Justo después de apagarlo, el aviso que aparece trae un botón «Deshacer».",
        ],
      },
      {
        type: "p",
        text: "El cambio es inmediato y no necesitas publicar la carta. Un producto agotado deja de poder pedirse y el personal lo ve como «Agotado». Cocina, barra, caja y supervisión también pueden marcarlo desde sus pantallas; los meseros no.",
      },
      {
        type: "warning",
        text: "Las opciones son compartidas: agotar una opción la apaga en todas las cartas que la usan.",
      },
      {
        type: "tip",
        text: "Los productos agotados aparecen entre las alertas del Resumen, para que no olvides reactivarlos. Los clientes del QR pueden tardar hasta 90 segundos en ver el cambio.",
      },
    ],
    keywords: [
      "agotado",
      "se acabó",
      "sin stock",
      "desactivar producto",
      "quitar producto temporalmente",
      "disponibilidad",
      "reactivar producto",
    ],
    related: [
      "admin-operations.menu-modifier-groups",
      "admin-operations.attention-panel",
      "admin-operations.staff-alerts",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-category-schedule",
    audience: ["admin"],
    category: "menu",
    title: "Cómo mostrar una categoría solo en ciertos horarios",
    summary:
      "Dale días y horas a una categoría, por ejemplo para que el menú de almuerzo solo se pida al mediodía.",
    body: [
      {
        type: "p",
        text: "Una categoría con horario solo se muestra y se puede pedir dentro de ese horario. Sin horario, siempre está disponible.",
      },
      {
        type: "steps",
        items: [
          "En «Carta», abre una versión (borrador o publicada) y busca la categoría.",
          "Pulsa el ícono del reloj junto al nombre de la categoría.",
          "Marca los «Días». Si no marcas ninguno, vale para todos los días.",
          "Para fijar horas, desmarca «Todo el día» y completa «Desde» y «Hasta».",
          "Pulsa «Guardar horario». Debes elegir al menos un día o un rango de horas.",
        ],
      },
      {
        type: "p",
        text: "Para quitarlo, vuelve a pulsar el reloj y elige «Quitar horario». En el aviso que aparece puedes pulsar «Deshacer».",
      },
      {
        type: "list",
        items: [
          "En la carta publicada se aplica de inmediato, sin publicar. Los clientes del QR pueden tardar hasta 90 segundos en verlo. En un borrador queda guardado y rige cuando publiques.",
          "Las horas son las de la zona horaria de tu restaurante.",
          "También rige para el personal: fuera del horario nadie puede pedir esa categoría.",
          "No es el «Horario de atención» de la sucursal, que se configura en «Sucursales».",
        ],
      },
    ],
    keywords: [
      "horario de categoría",
      "menú de almuerzo",
      "menú ejecutivo",
      "desayuno",
      "disponible solo a ciertas horas",
      "ventana horaria",
      "fuera de horario",
    ],
    related: [
      "admin-operations.menu-add-category-product",
      "admin-operations.menu-change-safely",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-import-export",
    audience: ["admin"],
    category: "menu",
    title: "Cómo exportar, importar y copiar la carta",
    summary:
      "Descarga la carta en JSON o CSV, edítala en una planilla y súbela como borrador, o cópiala a otra sucursal.",
    body: [
      {
        type: "p",
        text: "En «Carta» pulsa «Importar y exportar». Solo los administradores pueden hacerlo. Lo que importes o copies queda como una carta nueva en borrador: la carta publicada no se toca.",
      },
      {
        type: "steps",
        items: [
          "«Exportar»: elige la «Carta a exportar» y pulsa «Descargar JSON completo» (con categorías, productos, modificadores y traducciones) o «Descargar CSV de productos» (solo productos, ideal para cambiar precios en Excel; guárdalo como CSV UTF-8).",
          "«Importar»: pulsa «Elegir archivo» (.json o .csv, hasta 1 MB), luego «Revisar archivo» y corrige los errores que aparezcan. Después pulsa «Importar como borrador».",
          "«Copiar»: elige la «Carta a copiar» y la «Sucursal destino», pulsa «Revisar copia» y luego «Copiar como borrador».",
        ],
      },
      {
        type: "list",
        items: [
          "Para copiar necesitas ser administrador de otra sucursal activa.",
          "Si faltan estaciones en el destino, la revisión te deja crearlas o elegir una para los productos sin estación.",
          "Un CSV solo puede usar grupos de modificadores que ya existan en la sucursal.",
          "En la app de Android no se pueden descargar archivos: exporta desde un navegador.",
        ],
      },
      {
        type: "tip",
        text: "Importar y copiar quedan en «Actividad». Exportar no.",
      },
    ],
    keywords: [
      "exportar carta",
      "importar carta",
      "copiar carta a otra sucursal",
      "cambiar precios en excel",
      "csv",
      "json",
      "planilla",
      "respaldo de la carta",
    ],
    related: [
      "admin-operations.menu-change-safely",
      "admin-operations.activity-log",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.menu-delete-hide",
    audience: ["admin"],
    category: "menu",
    title: "Cómo ocultar o eliminar categorías, productos y versiones de la carta",
    summary:
      "Eliminar solo se puede en un borrador. Para esconder una categoría sin borrarla, cambia su estado.",
    body: [
      {
        type: "p",
        text: "En la carta publicada no hay botones para eliminar. Haz los cambios en un borrador y luego publícalo.",
      },
      {
        type: "steps",
        items: [
          "En «Carta», abre el borrador y pulsa el lápiz del producto.",
          "Abajo a la izquierda pulsa «Eliminar producto» y confirma.",
        ],
      },
      {
        type: "list",
        items: [
          "Una categoría se elimina con el ícono del basurero junto a su nombre. Si tiene productos, el botón de confirmar dice «Eliminar con sus productos».",
          "Una categoría con subcategorías no se puede eliminar: elimínalas o muévelas antes.",
          "Para quitar una versión completa, pulsa «Eliminar borrador» en «Versiones de la carta». Las cartas publicadas y archivadas no se eliminan.",
          "Para esconder una categoría sin borrarla, pulsa su lápiz, cambia el «Estado» a «Oculta» y pulsa «Guardar». Una categoría oculta o archivada no se muestra a tus clientes ni al personal.",
        ],
      },
      {
        type: "warning",
        text: "Eliminar no se puede deshacer y borra también las fotos y traducciones. Los pedidos que ya se hicieron conservan su detalle.",
      },
      {
        type: "tip",
        text: "Si un producto solo se acabó por hoy, no lo elimines: márcalo como agotado.",
      },
    ],
    keywords: [
      "borrar producto",
      "eliminar plato",
      "quitar plato de la carta",
      "borrar categoría",
      "eliminar categoría",
      "ocultar categoría",
      "eliminar carta",
      "eliminar borrador",
    ],
    related: [
      "admin-operations.menu-sold-out",
      "admin-operations.menu-change-safely",
    ],
    routes: ["/staff/menu"],
  },
  {
    id: "admin-operations.reports-read",
    audience: ["admin"],
    category: "reports",
    title: "Cómo leer los reportes de ventas",
    summary:
      "Elige sucursal y fechas, cambia de pestaña y afina con filtros avanzados.",
    body: [
      {
        type: "p",
        text: "Entra a «Reportes», en la sección Operación. Arriba eliges la sucursal, si tienes varias, y el rango: «Hoy», «Ayer», «7 días», «Mes actual», «Mes anterior» o «Personalizado» (hasta 366 días). Cada pestaña responde una pregunta distinta:",
      },
      {
        type: "list",
        items: [
          "«Cierre por cuenta»: una fila por cuenta. Pulsa una fila para ver su detalle.",
          "«Pagos»: cada pago o intento, con su medio de pago y su estado.",
          "«Reembolsos»: lo que se devolvió.",
          "«Resúmenes»: ventas por medio de pago, mesero, cajero, o por hora y día.",
          "«Propinas»: propina por mesero y por día, lo que debes pagar y el plazo de las propinas con tarjeta.",
          "«Descuentos» y «Merma»: lo que se rebajó, y los productos preparados que se reembolsaron y se perdieron.",
          "«Cuentas abiertas»: abiertas, abandonadas o anuladas.",
          "«Jerarquía»: ventas por categoría, producto o estación.",
          "«Z diario»: el cierre de un día.",
        ],
      },
      {
        type: "tip",
        text: "Usa «Filtros avanzados» y pulsa «Aplicar». Para guardar una combinación, aplica al menos un filtro y guárdala en «Vistas guardadas» (hasta 20).",
      },
      {
        type: "p",
        text: "Si tu día de negocio empieza de madrugada, las ventas de esas horas cuentan en el día anterior. La pantalla te lo avisa y la hora de inicio se define en «Sucursales».",
      },
      { type: "link", href: "/admin/reports", label: "Abrir reportes" },
    ],
    keywords: [
      "reporte de ventas",
      "ver ventas",
      "cuánto vendí",
      "ventas del mes",
      "ventas por mesero",
      "ventas por cajero",
      "ventas por producto",
      "producto más vendido",
      "propinas por mesero",
      "filtros",
      "vistas guardadas",
      "ticket promedio",
    ],
    related: [
      "admin-operations.reports-export",
      "admin-operations.consolidated-view",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "admin-operations.reports-export",
    audience: ["admin"],
    category: "reports",
    title: "Cómo exportar un reporte y sacar el Z diario",
    summary:
      "«Exportar CSV» descarga lo que ves en pantalla; el Z diario se imprime o se exporta aparte.",
    body: [
      {
        type: "steps",
        items: [
          "En «Reportes», elige la pestaña, la sucursal, el rango y los filtros que quieras.",
          "Pulsa «Exportar CSV». El archivo trae el mismo rango y los mismos filtros.",
        ],
      },
      {
        type: "warning",
        text: "El CSV admite hasta 92 días. Si el rango es más largo, el botón se desactiva: acórtalo. «Jerarquía» no se exporta.",
      },
      {
        type: "p",
        text: "Para el cierre del día abre «Z diario», elige la «Fecha» y usa «Imprimir», «Enviar a impresora de cuentas» o «Exportar CSV». Incluye ventas, propinas, descuentos, reembolsos, ventas por medio de pago, por categoría y por producto, y el cierre de caja por cajero.",
      },
      {
        type: "tip",
        text: "Una cuenta pagada en partes que cruza el cambio de día se cuenta completa en el día de su último pago. El efectivo del cierre de caja se cuenta en el día en que se cobró, así que ambos días pueden no calzar por separado.",
      },
    ],
    keywords: [
      "exportar reporte",
      "descargar excel",
      "csv",
      "z diario",
      "cierre del día",
      "imprimir z",
      "reporte para el contador",
      "92 días",
    ],
    related: [
      "admin-operations.reports-read",
      "admin-operations.consolidated-view",
    ],
    routes: ["/admin/reports"],
  },
  {
    id: "admin-operations.consolidated-view",
    audience: ["admin"],
    category: "reports",
    title: "Cómo comparar las ventas de todas tus sucursales",
    summary:
      "«Todas las sucursales» suma y compara las ventas de las sucursales que administras.",
    body: [
      {
        type: "p",
        text: "«Todas las sucursales» aparece en la sección Administración del menú lateral solo si administras dos o más sucursales activas. Es una vista de solo lectura.",
      },
      {
        type: "steps",
        items: [
          "Elige el «Período»: «Hoy», «Ayer», «Últimos 7 días», «Últimos 30 días», «Este mes», «Mes pasado» o «Personalizado» (hasta 92 días).",
          "En «Sucursales incluidas» desmarca las que no quieras sumar. Debe quedar al menos una.",
          "Marca «Comparar con el período anterior» si quieres ver la variación.",
          "Lee «Comparación por sucursal»: venta neta, % del total, cuentas, ticket promedio, propinas y reembolsado.",
          "Pulsa «Ver reportes» en una fila para ir al detalle de esa sucursal con las mismas fechas, o «Descargar CSV» para llevarte el resumen.",
        ],
      },
      {
        type: "p",
        text: "«Estado ahora» muestra, por sucursal, las cuentas abiertas, las mesas ocupadas y las alertas. Más abajo ves «Medios de pago» y «Venta neta por día» de las sucursales incluidas.",
      },
      {
        type: "tip",
        text: "Solo suma las sucursales donde eres administrador. Cada sucursal usa su propio día de negocio, así que las filas pueden mostrar fechas distintas.",
      },
    ],
    keywords: [
      "consolidado",
      "reporte consolidado",
      "varias sucursales",
      "comparar sucursales",
      "ventas totales",
      "ventas de todos mis locales",
      "todas las sucursales",
      "mejor sucursal",
    ],
    related: [
      "admin-operations.reports-read",
      "admin-operations.reports-export",
    ],
    routes: ["/admin/consolidated"],
  },
  {
    id: "admin-operations.attention-panel",
    audience: ["admin"],
    category: "daily-work",
    title: "Qué son las alertas del Resumen y cómo resolver cada una",
    summary:
      "El Resumen avisa de problemas que necesitan acción; cada línea te lleva a la pantalla donde se resuelve.",
    body: [
      {
        type: "p",
        text: "En el «Resumen» ves una barra con el total de alertas de la sucursal elegida, por ejemplo «3 alertas requieren atención». El mismo número aparece junto a «Resumen» en el menú lateral. Pulsa la barra para desplegarlas: cada línea es un enlace y se actualiza cada minuto.",
      },
      {
        type: "list",
        items: [
          "Boletas con error o por revisar: abre «Facturación electrónica».",
          "Impresoras sin conexión o con trabajos fallidos: abre «Impresoras».",
          "Cobros con terminal sin resultado claro: abre «Terminales de tarjeta».",
          "Cuentas de pago con problemas: abre «Pagos».",
          "Mesas abiertas hace demasiado tiempo: abre «Sala y mesas».",
          "Productos agotados en el menú: abre «Carta».",
        ],
      },
      {
        type: "p",
        text: "Una mesa cuenta como abierta hace demasiado tiempo cuando pasaron más de 30 minutos desde que se abrió, incluso si ya se pagó y nadie la cerró.",
      },
      {
        type: "tip",
        text: "«Todo en orden: sin alertas» significa que no hay nada pendiente. Si dice «No se pudieron comprobar las alertas», recarga la página.",
      },
    ],
    keywords: [
      "alertas",
      "requiere atención",
      "avisos del resumen",
      "qué revisar hoy",
      "supervisar el día",
      "mesa abierta mucho tiempo",
      "impresora sin conexión",
    ],
    related: [
      "admin-operations.menu-sold-out",
      "admin-operations.activity-log",
    ],
    routes: ["/admin"],
  },
  {
    id: "admin-operations.activity-log",
    audience: ["admin"],
    category: "reports",
    title: "Cómo leer Actividad, el registro de lo que pasa en tu sucursal",
    summary:
      "Actividad muestra quién hizo qué y cuándo: cambios de ajustes, reembolsos, descuentos, cancelaciones y más.",
    body: [
      {
        type: "p",
        text: "«Actividad», en la sección Administración, es solo para administradores. Lo más reciente va primero. Cada entrada indica la acción, la fecha y hora, quién la hizo (nombre y rol, «Equipo Sazono» o «Sistema»), la cuenta o mesa si corresponde y el «Motivo» si lo hay. «Ver detalle» muestra el «Antes» y el «Después».",
      },
      {
        type: "steps",
        items: [
          "Elige la sucursal, si administras varias.",
          "Filtra por «Acción», «Origen» («Personas», «Equipo Sazono» o «Sistema y comensales»), «Responsable» o por fechas con «Desde» y «Hasta».",
          "Pulsa «Cargar más» para ver entradas antiguas y «Limpiar filtros» para empezar de nuevo.",
        ],
      },
      {
        type: "tip",
        text: "Para saber quién agotó un producto, filtra «Acción» por «Disponibilidad de producto modificada».",
      },
      {
        type: "p",
        text: "Si no eres el dueño (quien administra todas las sucursales activas), ves la actividad de tu sucursal y lo que hiciste tú; el resto del restaurante lo ve el dueño. Los datos sensibles, como contraseñas, PIN, teléfonos o correos de clientes, aparecen como [oculto].",
      },
      { type: "link", href: "/admin/actividad", label: "Abrir Actividad" },
    ],
    keywords: [
      "registro de actividad",
      "bitácora",
      "auditoría",
      "historial",
      "quién hizo",
      "quién cambió",
      "quién anuló",
      "quién agotó un producto",
      "quién dio un descuento",
      "historial de cambios",
    ],
    related: [
      "admin-operations.activity-sazono-team",
      "admin-operations.menu-import-export",
    ],
    routes: ["/admin/actividad"],
  },
  {
    id: "admin-operations.activity-sazono-team",
    audience: ["admin"],
    category: "reports",
    title: "Qué significa «Equipo Sazono» en Actividad",
    summary:
      "Son acciones hechas por personal de Sazono, no por tu equipo. Así las reconoces y las filtras.",
    body: [
      {
        type: "p",
        text: "Cuando alguien de Sazono cambia algo de tu restaurante o abre una vista de soporte, la entrada aparece en «Actividad» con «Equipo Sazono» en lugar de un nombre. Por ejemplo, «Datos del restaurante actualizados por Sazono» o «Estado de cuenta modificado».",
      },
      {
        type: "steps",
        items: [
          "Abre «Actividad».",
          "En «Origen» elige «Equipo Sazono».",
          "Pulsa «Ver detalle» para comparar el «Antes» y el «Después».",
        ],
      },
      {
        type: "p",
        text: "Estas entradas no traen notas internas ni datos de contacto de la persona de Sazono. No pertenecen a una sucursal, así que las ve el dueño: el administrador de todas las sucursales activas.",
      },
      {
        type: "p",
        text: "Si la entrada es de una vista de soporte, muestra el «Motivo» que escribió la persona. Cómo funcionan esas vistas está en el artículo relacionado.",
      },
      {
        type: "tip",
        text: "Si no reconoces una entrada de «Equipo Sazono», contacta a Sazono.",
      },
    ],
    keywords: [
      "equipo sazono",
      "soporte",
      "quién de sazono entró",
      "cambios hechos por sazono",
      "acceso de soporte",
      "motivo de soporte",
    ],
    related: [
      "admin-operations.support-view-as",
      "admin-operations.activity-log",
    ],
    routes: ["/admin/actividad"],
  },
  {
    id: "admin-operations.support-view-as",
    audience: ["admin"],
    category: "account",
    title: "Cuando el soporte de Sazono mira tu restaurante: la vista de soporte",
    summary:
      "Es una vista de solo lectura, de 30 minutos y con el motivo registrado. No pueden cambiar nada ni usar tu contraseña.",
    body: [
      {
        type: "p",
        text: "Para ayudarte con un problema, una persona autorizada de Sazono puede abrir una vista de soporte: una vista de tu restaurante tal como la ve un administrador. Se abre en una pestaña aparte de esa persona, sin usar tu contraseña ni la de tu equipo. No necesita tu aprobación, pero siempre queda registrada.",
      },
      {
        type: "list",
        items: [
          "Es de solo lectura: no puede cambiar nada en tu restaurante.",
          "Dura 30 minutos y se cierra sola. No se renueva: para seguir, tiene que abrir otra.",
          "Debe escribir un motivo para abrirla.",
          "No puede descargar archivos, como reportes en CSV, la exportación de la carta o los PDF de boletas.",
          "Algunos datos delicados se le ocultan, como los códigos QR de las mesas y los datos de tus cuentas de pago.",
        ],
      },
      {
        type: "p",
        text: "Al abrirla queda una entrada en «Actividad» con «Equipo Sazono» y el «Motivo». También queda una al cerrarla a mano; si vence sola, no. Las entradas las ve el dueño.",
      },
      {
        type: "tip",
        text: "Si ves en «Actividad» una vista de soporte que no esperabas, contacta a Sazono.",
      },
    ],
    keywords: [
      "ver como",
      "sesión de soporte",
      "soporte entró a mi restaurante",
      "acceso de soporte",
      "solo lectura",
      "quién de sazono vio mi cuenta",
      "privacidad",
      "acceso del equipo de sazono",
    ],
    related: [
      "admin-operations.activity-sazono-team",
      "admin-operations.activity-log",
    ],
    routes: ["/admin/actividad"],
  },
  {
    id: "admin-operations.staff-alerts",
    audience: ["admin"],
    category: "daily-work",
    title: "Cómo enviar un aviso a tu equipo",
    summary:
      "Manda un mensaje corto a otros roles de la sucursal desde la campana «Avisos del equipo».",
    body: [
      {
        type: "steps",
        items: [
          "Pulsa la campana «Avisos del equipo» en el encabezado.",
          "Escribe el mensaje (hasta 140 caracteres) o parte con una de las «Frases rápidas», como «Agotado:» o «Pedido demorado:».",
          "En «¿A quién avisar?» marca los roles. Si eres administrador o supervisor, vienen marcados Mesero, Cocina y Barra.",
          "Pulsa «Enviar aviso».",
        ],
      },
      {
        type: "list",
        items: [
          "El aviso va a la sucursal que tienes activa. Quienes tienen ese rol lo ven en pantalla y, en la app Android, como notificación.",
          "La lista muestra las últimas 24 horas. Ves los avisos dirigidos a tus roles y los que enviaste tú («Enviado por ti»). Los nuevos llevan la etiqueta «Nuevo».",
        ],
      },
      {
        type: "tip",
        text: "Un aviso solo informa: no agota productos ni cambia pedidos. Para agotar un producto usa «Carta».",
      },
    ],
    keywords: [
      "avisar al equipo",
      "mensaje a cocina",
      "mensaje a meseros",
      "campana",
      "notificación",
      "comunicar al personal",
      "aviso urgente",
    ],
    related: [
      "admin-operations.menu-sold-out",
      "admin-operations.attention-panel",
    ],
    routes: ["/admin", "/staff"],
  },
  {
    id: "admin-operations.tips",
    audience: ["admin"],
    category: "team",
    title: "Propinas: entregas y acuerdo del equipo",
    summary: "Registra lo que se entrega a cada persona y carga el acuerdo de reparto que el equipo haya conversado.",
    body: [
      {
        type: "p",
        text: "Las propinas son de quienes atienden: se entregan completas y el local no decide ni impone el reparto. Sin acuerdo, cada persona conserva las suyas.",
      },
      {
        type: "p",
        text: "En «Propinas», pestaña «Pendientes», registras cada entrega. En «Historial» puedes anularla con un motivo.",
      },
      {
        type: "steps",
        items: [
          "Para un fondo común, abre «Reglas y acuerdo».",
          "Elige qué entra al fondo, cómo se reparte y quiénes participan.",
          "Toca «Proponer acuerdo».",
          "Pide a cada integrante que lo acepte desde «Mis propinas», con su propia cuenta.",
        ],
      },
      {
        type: "warning",
        text: "El acuerdo rige cuando todos aceptan. Si alguien lo rechaza o se retira, se cierra. Quien ingrese después no participa hasta aceptar una nueva versión. Lo que entró al fondo se queda en la versión que lo juntó, también si la terminas o la reemplazas.",
      },
      {
        type: "p",
        text: "«Atribuir por zona» sirve cuando una mesa no tiene mesero identificado y su zona tiene un solo mesero asignado.",
      },
      { type: "link", href: "/admin/propinas", label: "Ir a Propinas" },
    ],
    keywords: [
      "propinas",
      "acuerdo de propinas",
      "fondo común",
      "pozo",
      "reparto",
      "porcentajes",
      "atribuir por zona",
      "entregar propinas",
    ],
    routes: ["/admin/propinas"],
  },
];

export default articles;
