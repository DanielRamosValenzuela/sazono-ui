import type { HelpArticle } from "../../model/types";

const articles: HelpArticle[] = [
  {
    id: "admin-setup.setup-checklist",
    audience: ["admin"],
    category: "getting-started",
    title: "Cómo usar la lista «Deja tu restaurante listo para operar»",
    summary:
      "Qué pasos tiene la lista del Resumen, cómo saber cuáles faltan y cómo ocultarla.",
    body: [
      {
        type: "p",
        text: "En el Resumen, la tarjeta «Deja tu restaurante listo para operar» te dice cuánto falta antes de recibir clientes, por ejemplo «3 de 7 pasos listos». Cada fila es un enlace a la pantalla donde se resuelve el paso.",
      },
      {
        type: "steps",
        items: [
          "Estaciones de preparación: crea al menos una, por ejemplo cocina o barra. Se crean en «Carta», con «Crear estación». La fila te lleva a Impresoras, donde después defines su código y su impresora.",
          "Carta publicada: arma tu carta y publícala con «Publicar carta».",
          "Mesas: crea al menos una mesa en «Sala y mesas».",
          "Cuenta de pago: conecta Mercado Pago o Transbank en «Pagos». Solo lo puede hacer el dueño del restaurante.",
          "Impresora: registra al menos una en «Impresoras».",
          "Equipo: agrega en «Equipo» al menos a una persona más, además de ti.",
          "Primera caja: abre una caja en «Caja».",
          "Boleta electrónica (opcional): conecta tu proveedor en «Facturación electrónica» cuando lo tengas. No cuenta para el avance.",
        ],
      },
      {
        type: "p",
        text: "Un visto marca el paso listo y un círculo vacío, el que falta. Si ves un signo de pregunta y el texto «No pudimos comprobar este paso. Revísalo a mano.», la pantalla no pudo revisar ese paso: entra y míralo tú.",
      },
      {
        type: "tip",
        text: "La lista solo aparece para Administradores de la sucursal. Para ocultarla, pulsa la «X» de la esquina («Ocultar lista»): se esconde en ese navegador y para esa sucursal. Desaparece sola cuando completas los 7 pasos obligatorios.",
      },
    ],
    keywords: [
      "primeros pasos",
      "puesta en marcha",
      "checklist",
      "lista de pendientes",
      "configurar restaurante",
      "empezar",
      "qué falta",
      "pasos iniciales",
      "ocultar lista",
      "qué hago primero",
      "restaurante nuevo",
    ],
    related: [
      "admin-setup.first-branch",
      "admin-setup.create-tables",
      "admin-setup.add-staff",
    ],
    routes: ["/admin"],
    tour: "admin-overview",
  },
  {
    id: "admin-setup.first-branch",
    audience: ["admin"],
    category: "getting-started",
    title: "Cómo crear la primera sucursal",
    summary:
      "Qué hacer cuando entras por primera vez y ves el mensaje de bienvenida.",
    body: [
      {
        type: "p",
        text: "Si al entrar ves «¡Bienvenido a Sazono!», tu cuenta todavía no tiene ninguna sucursal. Crearla es el primer paso: después podrás agregar mesas, armar tu carta e invitar a tu equipo.",
      },
      {
        type: "steps",
        items: [
          "Escribe el «Nombre de la sucursal». Es obligatorio.",
          "Si quieres, escribe la «Dirección».",
          "Revisa las casillas «Pedidos por código QR activados», «Dividir la cuenta activado», «Entrega parcial activada» y «Exigir caja abierta». Vienen marcadas.",
          "Pulsa «Crear primera sucursal».",
        ],
      },
      {
        type: "list",
        items: [
          "«Pedidos por código QR activados»: tus clientes piden escaneando el QR de su mesa y pagan en el momento de hacer el pedido.",
          "«Dividir la cuenta activado»: permite dividir una cuenta entre varias personas.",
          "«Entrega parcial activada»: permite entregar lo que ya está listo de una estación, por ejemplo la barra, mientras otra sigue preparando el resto del pedido.",
          "«Exigir caja abierta»: pide tener una caja abierta para cobrar, mover o devolver efectivo. Los meseros no pueden abrir caja.",
        ],
      },
      {
        type: "p",
        text: "Al terminar, tu cuenta pasa a ser Administrador de esa sucursal y ya puedes dar de alta a tu equipo.",
      },
      {
        type: "tip",
        text: "Todo lo que elegiste se puede cambiar después en «Sucursales», con el lápiz «Editar sucursal».",
      },
      {
        type: "warning",
        text: "Si tu restaurante ya tiene sucursales y igual ves esta pantalla, no puedes crear otra desde aquí. Pide a un Administrador que te asigne un rol en alguna sucursal.",
      },
    ],
    keywords: [
      "bienvenida",
      "primera sucursal",
      "crear sucursal",
      "local nuevo",
      "empezar",
      "registrar local",
      "no tengo sucursal",
      "qué es entrega parcial",
      "exigir caja abierta",
    ],
    related: [
      "admin-setup.setup-checklist",
      "admin-setup.create-branch",
      "admin-setup.add-staff",
    ],
    routes: ["/admin"],
  },
  {
    id: "admin-setup.create-branch",
    audience: ["admin"],
    category: "getting-started",
    title: "Cómo crear otra sucursal",
    summary:
      "Agrega una sucursal nueva y entiende quién puede hacerlo y qué es el cupo.",
    body: [
      {
        type: "steps",
        items: [
          "Entra a «Sucursales».",
          "Baja hasta «Agregar otra sucursal». Escribe el «Nombre de la sucursal» y, si quieres, la «Dirección».",
          "Revisa las mismas casillas de la primera sucursal: «Pedidos por código QR activados», «Dividir la cuenta activado», «Entrega parcial activada» y «Exigir caja abierta».",
          "Pulsa «Crear sucursal».",
        ],
      },
      {
        type: "p",
        text: "Quedas como Administrador de la nueva sucursal. Después asígnale equipo en «Equipo» y arma su propia carta. Lo demás se ajusta con el lápiz «Editar sucursal».",
      },
      {
        type: "warning",
        text: "Solo el dueño del restaurante, es decir, el administrador de todas las sucursales activas, ve este formulario. Si administras solo algunas, verás un aviso: puedes editar tus sucursales, pero no crear nuevas.",
      },
      {
        type: "warning",
        text: "Si aparece «Llegaste al cupo de sucursales de tu plan.», ya usaste las sucursales que incluye tu plan. El cupo cuenta todas las sucursales, también las inactivas. Contacta a Sazono para aumentarlo.",
      },
      {
        type: "link",
        href: "/admin/branches",
        label: "Ir a Sucursales",
      },
    ],
    keywords: [
      "nueva sucursal",
      "agregar local",
      "segundo local",
      "cupo de sucursales",
      "límite de sucursales",
      "no puedo crear sucursal",
      "dueño",
    ],
    related: [
      "admin-setup.first-branch",
      "admin-setup.deactivate-branch",
      "admin-setup.add-staff",
      "admin-setup.opening-hours",
    ],
    routes: ["/admin/branches"],
  },
  {
    id: "admin-setup.deactivate-branch",
    audience: ["admin"],
    category: "getting-started",
    title: "Cómo desactivar o reactivar una sucursal",
    summary:
      "Cierra una sucursal sin borrarla y entiende qué cambia mientras está inactiva.",
    body: [
      {
        type: "steps",
        items: [
          "Entra a «Sucursales» y pulsa el lápiz «Editar sucursal» de esa sucursal.",
          "En «Estado de la sucursal», elige «Inactiva». Para abrirla de nuevo, elige «Activa».",
          "Pulsa «Guardar cambios» y confirma en «Confirmar cambios de sucursal».",
        ],
      },
      {
        type: "p",
        text: "Mientras la sucursal está inactiva, su personal no puede trabajar en ella y ve un aviso de sucursal desactivada. Los clientes no pueden ver la carta ni pedir con los QR de sus mesas. Las demás sucursales siguen funcionando igual.",
      },
      {
        type: "p",
        text: "No se borra nada: la sucursal conserva su carta, sus mesas y su equipo. Puedes reactivarla cuando quieras desde el mismo lugar.",
      },
      {
        type: "warning",
        text: "Una sucursal inactiva sigue contando para el cupo de sucursales de tu plan.",
      },
      {
        type: "tip",
        text: "Si desactivas tu única sucursal, las pantallas de operación dejan de funcionar para ti, pero «Sucursales» sigue abierta para que puedas reactivarla.",
      },
    ],
    keywords: [
      "desactivar sucursal",
      "cerrar sucursal",
      "reactivar sucursal",
      "sucursal inactiva",
      "sucursal desactivada",
      "cerré el local",
      "dar de baja un local",
    ],
    related: [
      "admin-setup.create-branch",
      "admin-setup.opening-hours",
      "admin-setup.manage-staff-account",
    ],
    routes: ["/admin/branches"],
  },
  {
    id: "admin-setup.create-tables",
    audience: ["admin"],
    category: "orders-and-tables",
    title: "Cómo crear y administrar mesas",
    summary: "Crea una mesa con su código QR, edítala o retírala del servicio.",
    body: [
      {
        type: "p",
        text: "Las mesas se crean en «Sala y mesas». Cada mesa nace con su propio código QR y queda lista para recibir clientes.",
      },
      {
        type: "steps",
        items: [
          "En la tarjeta «Crear una nueva mesa», escribe el «Código corto», por ejemplo M01. Es obligatorio, admite hasta 20 caracteres y no puede repetirse en la sucursal.",
          "Escribe el «Nombre visible». Es opcional: si lo dejas vacío usamos «Mesa» y el código.",
          "Indica la «Capacidad», un número entre 1 y 24.",
          "Pulsa «Crear mesa».",
        ],
      },
      {
        type: "p",
        text: "Para cambiar una mesa, pulsa «Gestionar mesas». «Editar» cambia código, nombre y capacidad. «Deshabilitar» la retira del servicio y deja de recibir pedidos por QR. «Habilitar» la devuelve.",
      },
      {
        type: "warning",
        text: "Para deshabilitar una mesa o cambiar su código, primero cierra su cuenta abierta. «Eliminar» solo funciona con mesas que nunca tuvieron cuentas: si ya se usó, deshabilítala.",
      },
      {
        type: "tip",
        text: "Administrador y Supervisor crean, editan y deshabilitan mesas. «Eliminar» y «Renovar QR» son solo del Administrador.",
      },
    ],
    keywords: [
      "crear mesa",
      "agregar mesas",
      "mesa nueva",
      "capacidad de la mesa",
      "código de mesa",
      "cambiar código de mesa",
      "deshabilitar mesa",
      "eliminar mesa",
      "editar mesa",
      "plano del salón",
    ],
    related: ["admin-setup.table-zones", "admin-setup.print-table-qr"],
    routes: ["/staff"],
  },
  {
    id: "admin-setup.table-zones",
    audience: ["admin"],
    category: "orders-and-tables",
    title: "Cómo agrupar tus mesas en zonas",
    summary: "Crea zonas como Terraza o Salón y asígnales mesas y meseros.",
    body: [
      {
        type: "p",
        text: "Una zona es una sección del salón con el nombre que quieras. Sirve para filtrar el mapa de mesas y, si activas la asignación de mesas, para saber qué meseros atienden cada zona. Administrador y Supervisor pueden gestionarlas.",
      },
      {
        type: "steps",
        items: [
          "En «Sala y mesas», pulsa «Gestionar zonas».",
          "Escribe el «Nombre de la zona nueva» y pulsa «Crear zona». El nombre no puede repetirse.",
          "Abre la zona con la flecha «Mostrar mesas y personal de…».",
          "En «Mesas de esta zona», marca las mesas. Se guardan al marcarlas y cada mesa pertenece a una sola zona.",
          "En «Mesero(a)s en esta zona», marca a las personas y pulsa «Guardar equipo de la zona».",
        ],
      },
      {
        type: "p",
        text: "Cuando hay zonas, el mapa muestra los filtros «Todas las zonas», cada zona y «Sin zona». Para cambiar el nombre de una zona usa el lápiz «Renombrar zona…». Para borrarla usa el basurero «Eliminar zona…»: sus mesas quedan sin zona y se quitan las asignaciones de meseros.",
      },
      {
        type: "tip",
        text: "La opción «Asignación formal de mesas a un mesero» se activa en «Sucursales», al editar la sucursal. Con ella encendida, la mesa queda a nombre de quien la abre. Si la abre alguien fuera de la zona de la mesa, ve un aviso, pero no se lo impide.",
      },
    ],
    keywords: [
      "zonas",
      "terraza",
      "secciones del salón",
      "asignar mesas",
      "asignar meseros",
      "gestionar zonas",
      "mesas por mesero",
      "renombrar zona",
    ],
    related: ["admin-setup.create-tables"],
    routes: ["/staff"],
  },
  {
    id: "admin-setup.print-table-qr",
    audience: ["admin"],
    category: "orders-and-tables",
    title: "Cómo imprimir los códigos QR de las mesas",
    summary:
      "Imprime las tarjetas de todas las mesas, descarga un QR y qué pasa si lo renuevas.",
    body: [
      {
        type: "steps",
        items: [
          "Entra a «Sala y mesas».",
          "Pulsa «Códigos QR». Se abre «Códigos QR para imprimir», con una tarjeta por mesa.",
          "Si aparece el aviso «Estos códigos apuntan a…», revisa que esa sea la dirección pública de tu app. Si no lo es, no imprimas todavía.",
          "Pulsa «Imprimir» y usa el diálogo de impresión del navegador.",
        ],
      },
      {
        type: "p",
        text: "Cada tarjeta lleva el nombre de la sucursal, el nombre y el código de la mesa, el QR y la frase «Escanea para pedir». Para una sola mesa, toca la mesa y abre «QR de mesa»: ahí están «Descargar PNG», «Imprimir» y «Copiar enlace». Estas opciones las ven el Administrador y el Supervisor.",
      },
      {
        type: "warning",
        text: "«Renovar QR» (en «Gestionar mesas», solo Administrador) deja de funcionar el QR impreso de inmediato. Tendrás que imprimir el nuevo y cambiarlo en la mesa. Lo mismo pasa si eliminas la mesa.",
      },
      {
        type: "tip",
        text: "El enlace del QR no depende del idioma: cada cliente ve la carta en el idioma de su teléfono.",
      },
    ],
    keywords: [
      "imprimir qr",
      "código qr de la mesa",
      "descargar qr",
      "tarjetas qr",
      "pegar qr en la mesa",
      "renovar qr",
      "qr no funciona",
      "qr de las mesas",
    ],
    related: ["admin-setup.create-tables", "admin-setup.languages"],
    routes: ["/staff"],
  },
  {
    id: "admin-setup.opening-hours",
    audience: ["admin"],
    category: "orders-and-tables",
    title: "Cómo definir el horario de atención de los pedidos por QR",
    summary:
      "Abre y cierra los pedidos por QR automáticamente según días y horas.",
    body: [
      {
        type: "steps",
        items: [
          "Entra a «Sucursales», busca la sucursal y pulsa el lápiz «Editar sucursal».",
          "En «Pedidos por código QR», marca «Abrir y cerrar los pedidos por QR según horario». Aparece un horario de lunes a viernes, de 08:00 a 20:00.",
          "Ajusta la apertura y el cierre de cada día. «Agregar franja» suma otra (hasta 4 por día) y «Copiar a todos los días» repite las franjas de ese día en toda la semana. Un día sin franjas queda «Cerrado».",
          "Pulsa «Guardar cambios» y confirma.",
        ],
      },
      {
        type: "p",
        text: "La hora de cierre es la última hora en que se aceptan pedidos por QR, también para mesas con la cuenta abierta. Fuera de horario el cliente ve la carta, pero no puede pedir. El personal sigue tomando pedidos en el local.",
      },
      {
        type: "p",
        text: "Si el cierre es antes que la apertura, por ejemplo de 20:00 a 02:00, la franja termina al día siguiente. Para cerrar a medianoche, escribe 00:00. Las franjas de un mismo día no pueden traslaparse y la apertura no puede ser igual al cierre.",
      },
      {
        type: "warning",
        text: "El interruptor «Pedidos por código QR activados» manda sobre el horario: si está apagado, los pedidos por QR siempre quedan cerrados.",
      },
      {
        type: "tip",
        text: "La zona horaria es de solo lectura. Si no es la correcta, pide a Sazono que la cambie. Los cambios pueden tardar hasta 90 segundos en verse en el teléfono del cliente. El servidor siempre rechaza un pedido fuera de horario.",
      },
      {
        type: "tip",
        text: "Este horario es solo para los pedidos por QR. Para dar horario a una categoría de la carta, busca en la ayuda «Cómo mostrar una categoría solo en ciertos horarios».",
      },
    ],
    keywords: [
      "horario de atención",
      "horario",
      "abrir y cerrar pedidos",
      "hora de cierre",
      "franjas",
      "fuera de horario",
      "pedidos por qr cerrados",
      "horario de pedidos",
    ],
    related: ["admin-setup.create-branch", "admin-setup.deactivate-branch"],
    routes: ["/admin/branches"],
  },
  {
    id: "admin-setup.add-staff",
    audience: ["admin"],
    category: "team",
    title: "Cómo agregar a una persona a tu equipo",
    summary:
      "Crea la cuenta de un mesero, cajero o cocina y compártele el acceso.",
    body: [
      {
        type: "steps",
        items: [
          "Entra a «Equipo».",
          "En «Agregar a tu equipo», escribe el «Correo electrónico», el «Nombre» y el «Apellido».",
          "Escribe una «Contraseña temporal» de al menos 8 caracteres.",
          "Elige la «Sucursal» y el «Rol». Debajo verás qué hace ese rol.",
          "Pulsa «Agregar al equipo».",
          "En «Enlace de acceso de tu equipo», usa «Copiar enlace» o «Compartir por WhatsApp», y entrega la contraseña temporal a la persona.",
        ],
      },
      {
        type: "p",
        text: "La persona entra con su correo y esa contraseña desde el enlace de acceso. Pídele que la cambie al ingresar. El mensaje de WhatsApp lleva solo el enlace, no la contraseña: entrégasela por otro medio privado. Si el correo ya tiene una cuenta en Sazono, la contraseña que escribiste se ignora: conserva la suya.",
      },
      {
        type: "tip",
        text: "Solo puedes asignar roles en las sucursales activas donde eres Administrador. Si la misma persona necesita más roles, agrégalos después con «Editar».",
      },
      {
        type: "warning",
        text: "El mismo correo no se puede agregar dos veces al mismo restaurante. Si la persona ya está en la lista, edítala.",
      },
      {
        type: "link",
        href: "/admin/team",
        label: "Ir a Equipo",
      },
    ],
    keywords: [
      "agregar mesero",
      "agregar cajero",
      "crear usuario",
      "crear cuenta",
      "invitar al equipo",
      "dar de alta",
      "nuevo empleado",
      "enlace de acceso",
      "contraseña temporal",
      "whatsapp",
    ],
    related: [
      "admin-setup.staff-roles",
      "admin-setup.manage-staff-account",
      "admin-setup.reset-staff-access",
    ],
    routes: ["/admin/team"],
    tour: "admin-team",
  },
  {
    id: "admin-setup.staff-roles",
    audience: ["admin"],
    category: "team",
    title: "Qué puede hacer cada rol",
    summary:
      "Administrador, Supervisor, Cajero, Mesero, Cocina y Barra: qué ve cada uno.",
    body: [
      {
        type: "list",
        items: [
          "Administrador: administra el restaurante, el menú, el equipo y los pagos. Ve todas las secciones de Administración y la Carta.",
          "Supervisor: supervisa el local y ve los reportes. Ve Resumen, Sala y mesas, Cocina, Caja y Reportes. No ve Equipo, Sucursales ni Pagos.",
          "Cajero: cobra, maneja la caja y hace reembolsos. Ve Sala y mesas, Caja y Mis ventas.",
          "Mesero: toma pedidos y atiende las mesas. Ve Sala y mesas.",
          "Cocina: ve y prepara las comandas de cocina. Ve Cocina.",
          "Barra: ve y prepara las comandas de la barra. Ve Cocina.",
        ],
      },
      {
        type: "p",
        text: "Los roles se asignan por sucursal: una misma persona puede ser Mesero en una sucursal y Administrador en otra.",
      },
      {
        type: "p",
        text: "El dueño no es un rol aparte: es quien es Administrador de todas las sucursales activas. Solo el dueño crea sucursales y conecta las cuentas de pago.",
      },
      {
        type: "tip",
        text: "El Supervisor no hace reembolsos: eso lo hacen el Cajero y el Administrador. Si alguien no ve una pantalla que necesita, revisa su rol en «Equipo».",
      },
    ],
    keywords: [
      "roles",
      "permisos",
      "qué puede hacer un mesero",
      "qué ve el cajero",
      "administrador",
      "supervisor",
      "cocina",
      "barra",
      "no veo una sección",
      "quién es el dueño",
    ],
    related: ["admin-setup.add-staff", "admin-setup.manage-staff-account"],
    routes: ["/admin/team"],
  },
  {
    id: "admin-setup.manage-staff-account",
    audience: ["admin"],
    category: "team",
    title: "Cómo cambiar el rol de una persona o desactivar su cuenta",
    summary:
      "Edita los roles por sucursal, desactiva una cuenta y vuelve a activarla.",
    body: [
      {
        type: "steps",
        items: [
          "En «Equipo», busca a la persona en «Tu equipo» y pulsa el lápiz «Editar».",
          "Para cambiar roles, usa «Roles por sucursal»: quita uno con «Quitar este rol», o elige sucursal y rol y pulsa «Añadir».",
          "Para desactivar la cuenta, en «Estado de la cuenta» elige «Desactivado».",
          "Pulsa «Guardar cambios». Si desactivas la cuenta o das el rol de Administrador, te pide confirmar.",
        ],
      },
      {
        type: "p",
        text: "«Añadir» y «Quitar este rol» solo preparan el cambio: no se guarda hasta que pulses «Guardar cambios». Ahí mismo puedes corregir el «Nombre» y el «Apellido».",
      },
      {
        type: "p",
        text: "Una persona desactivada no podrá iniciar sesión. Su cuenta no se borra: para reactivarla, elige «Activo» y guarda.",
      },
      {
        type: "warning",
        text: "No puedes desactivar tu propia cuenta ni quitarte tu último rol de Administrador. El restaurante siempre debe conservar al menos un Administrador activo.",
      },
      {
        type: "tip",
        text: "Solo cambias los roles de las sucursales que administras. Para desactivar o reactivar a alguien, todos sus roles deben estar en sucursales que administras. Si tiene un rol de Administrador en otra sucursal, no puedes modificar a esa persona.",
      },
    ],
    keywords: [
      "cambiar rol",
      "quitar rol",
      "desactivar usuario",
      "dar de baja",
      "reactivar cuenta",
      "deshabilitar empleado",
      "ya no trabaja",
      "dar permisos de administrador",
    ],
    related: ["admin-setup.staff-roles", "admin-setup.reset-staff-access"],
    routes: ["/admin/team"],
  },
  {
    id: "admin-setup.reset-staff-access",
    audience: ["admin"],
    category: "team",
    title: "Qué hacer si alguien olvidó su contraseña o su PIN",
    summary:
      "Restablece la contraseña o el PIN de una persona de tu equipo desde Equipo.",
    body: [
      {
        type: "steps",
        items: [
          "Entra a «Equipo» y pulsa «Editar» en la persona.",
          "En «Acceso de esta persona», elige «Restablecer contraseña» o «Restablecer PIN» y confirma.",
          "Si restableciste la contraseña, copia la «Contraseña temporal» con «Copiar contraseña» y entrégasela. Solo la verás una vez.",
          "Pídele que entre con ella y la cambie en «Cambiar contraseña».",
        ],
      },
      {
        type: "p",
        text: "Al restablecer la contraseña, la anterior deja de funcionar, se cierran las sesiones abiertas de la persona y se quita el bloqueo por intentos fallidos. Al restablecer el PIN, se borran también sus bloqueos por intentos fallidos y la persona crea uno nuevo la próxima vez que entra con su contraseña.",
      },
      {
        type: "p",
        text: "La persona también puede pedir un enlace con «¿Olvidaste tu contraseña?» en la pantalla de ingreso. El enlace vence en 30 minutos. Si dice que la recuperación por correo no está disponible, restablécela tú.",
      },
      {
        type: "warning",
        text: "No puedes restablecer el acceso de alguien que tiene roles en sucursales que no administras, ni de alguien sin ningún rol. Tampoco puedes restablecer la contraseña si su cuenta también está en otro restaurante: esa persona debe cambiarla desde su propio perfil. En tu propia cuenta usa «Cambiar contraseña» y «Cambiar PIN».",
      },
    ],
    keywords: [
      "olvidé mi contraseña",
      "olvidó su contraseña",
      "restablecer contraseña",
      "resetear pin",
      "pin bloqueado",
      "no puede entrar",
      "contraseña temporal",
      "recuperar acceso",
    ],
    related: [
      "admin-setup.change-own-password-pin",
      "admin-setup.manage-staff-account",
    ],
    routes: ["/admin/team"],
  },
  {
    id: "admin-setup.change-own-password-pin",
    audience: ["admin"],
    category: "account",
    title: "Cómo cambiar tu contraseña o tu PIN",
    summary:
      "Cambia tu contraseña y tu PIN, y qué hacer si pierdes un dispositivo.",
    body: [
      {
        type: "p",
        text: "En pantallas grandes, las dos opciones son botones con ícono junto a tu nombre, abajo en el menú lateral: la llave es «Cambiar contraseña» y el símbolo # es «Cambiar PIN». En pantallas chicas, abre «Abrir menú»: ahí los botones llevan su nombre.",
      },
      {
        type: "list",
        items: [
          "Contraseña: pulsa «Cambiar contraseña», escribe tu contraseña actual y la nueva (mínimo 8 caracteres), repítela y pulsa «Guardar contraseña».",
          "PIN: pulsa «Cambiar PIN», escribe tu contraseña actual y un PIN nuevo de 4 dígitos, repítelo y pulsa «Guardar PIN».",
        ],
      },
      {
        type: "p",
        text: "El PIN sirve para entrar rápido en la app Sazono de un teléfono o tablet. En el navegador siempre se entra con correo y contraseña. No se aceptan PIN con dígitos repetidos o en secuencia, como 1111 o 1234.",
      },
      {
        type: "tip",
        text: "Si eres Administrador, tu PIN también aprueba lo que supera los límites de la sucursal: descuentos, reembolsos de un cajero (todos, si la sucursal no definió un tope diario; si lo definió, los que lo superan) y cobros dudosos de un terminal de tarjeta. Sin PIN no apareces entre los aprobadores.",
      },
      {
        type: "warning",
        text: "Al entrar con el PIN, 5 intentos incorrectos seguidos lo bloquean por 15 minutos. Mientras tanto entra con tu contraseña. Si perdiste un teléfono, al cerrar sesión marca «Cerrar sesión también en mis otros dispositivos».",
      },
    ],
    keywords: [
      "cambiar contraseña",
      "cambiar pin",
      "crear pin",
      "mi contraseña",
      "pin de aprobación",
      "perdí mi teléfono",
      "cerrar sesión en otros dispositivos",
    ],
    related: ["admin-setup.reset-staff-access"],
  },
  {
    id: "admin-setup.languages",
    audience: ["admin"],
    category: "account",
    title: "Cómo cambiar el idioma de la pantalla y de la carta",
    summary:
      "Cambia Sazono entre español e inglés y agrega traducciones a tu carta.",
    body: [
      {
        type: "list",
        items: [
          "Pantalla: usa los botones de idioma del encabezado, «Español» o «Inglés». En pantallas chicas están dentro de «Abrir menú». Se recuerda en ese navegador.",
          "Carta: al editar una categoría o un producto, la sección «Traducción (en)» te deja escribir el «Nombre traducido» (y la «Descripción traducida», en los productos). Si tu carta está en inglés, será «Traducción (es)». Es opcional.",
          "Códigos QR: el enlace no depende del idioma. Cada cliente ve la carta en el idioma de su teléfono.",
        ],
      },
      {
        type: "p",
        text: "Si un texto no tiene traducción, el cliente ve el original. Las traducciones se editan solo en una carta en borrador y solo las edita un Administrador. Publica la carta para que tus clientes las vean.",
      },
      {
        type: "tip",
        text: "Cambiar el idioma de la pantalla no cambia el de tu carta ni el de lo que ven tus clientes.",
      },
    ],
    keywords: [
      "idioma",
      "inglés",
      "español",
      "traducir la carta",
      "carta en inglés",
      "cambiar idioma",
      "turistas",
      "traducción",
    ],
    related: ["admin-setup.print-table-qr"],
  },
];

export default articles;
