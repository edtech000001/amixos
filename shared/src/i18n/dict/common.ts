import { Locale } from '../locales';

export type CommonDict = {
  appMetadata: {
    title: string;
    description: string;
  };
  langSwitcher: {
    label: string;
    switchTo: string;
  };
  buttons: {
    save: string;
    saveChanges: string;
    cancel: string;
    back: string;
    next: string;
    continue: string;
    edit: string;
    delete: string;
    add: string;
    remove: string;
    close: string;
    done: string;
    clear: string;
  };
  /** Filter sheet (mobile) / filter bar (web) shared by the list screens. */
  filters: {
    button: string; title: string; reset: string;
    show: string; showOne: string; showNone: string;
    sortBy: string; groupBy: string; date: string;
    add: string; apply: string; cancel: string; any: string;
    showOnly: string; reminders: string; from: string; to: string; clearAll: string;
    tapToReverse: string; tapToClear: string;
    /** Fixed label of the web Sort & group button. */
    sortButton: string;
  };
  states: {
    loading: string;
    saving: string;
    yes: string;
    no: string;
    optional: string;
  };
  // Stale-while-revalidate UI (swrCache): freshness caption + refresh hint.
  // Empty list caused by active filters — shared FilteredEmpty component.
  filteredEmpty: {
    title: string;
    hint: string;
    clear: string;
  };
  /** Send-from-Gmail preview sheet (shared/src/lib/gmailSend.ts). */
  emailPreview: {
    title: string; to: string; cc: string; subject: string; message: string; addEmail: string;
    sendingFrom: string; send: string; sending: string; mailApp: string; sent: string;
    errNotConnected: string; errReconnect: string; errPdf: string; errSend: string; errNoTo: string;
  };
  swr: {
    updatedAgo: string;   // "{{time}}" placeholder, e.g. "hace 5 min"
    justNow: string;
    refreshing: string;
  };
  // Web-only discoverability hint: paste an image straight into a photo
  // field. "{{keys}}" is the platform shortcut (⌘V on Mac, Ctrl+V else).
  pasteImageHint: string;
  /** Same hint where the area also accepts a dragged-in photo. */
  dropOrPasteImageHint: string;
  dropImagesHere: string;
  // Shown when the app can't load the user's account/business (e.g. a
  // not-yet-run DB migration). Deliberately reassures the user nothing was
  // lost and offers a retry.
  /** Inline strip when a LIST fetch fails (jobs, clients…) — a silent catch
   *  made a broken query look like "no results". */
  listLoadFailed: string;
  /** Consent gate shown before the dashboard when a user has not accepted the
   *  current terms/privacy version (migration 239). */
  /** Shake-to-report (migration 241). Lives in common because both the shake
   *  sheet and the Settings entry point render it. */
  bugReport: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    sending: string;
    cancel: string;
    sent: string;
    errorEmpty: string;
    errorFailed: string;
    contextNote: string;
    disableHint: string;
  };
  legalConsent: {
    title: string;
    subtitleNew: string;
    subtitleUpdated: string;
    scrollHint: string;
    accept: string;
    accepting: string;
    error: string;
    signOut: string;
    docTerms: string;
    docPrivacy: string;
  };
  loadError: {
    title: string;
    body: string;
    retry: string;
    signOut: string;
  };
  validation: {
    invalidEmail: string;
  };
  unsavedChanges: {
    title: string;
    body: string;
    stay: string;
    discard: string;
  };
  duration: {
    day: string;
    days: string;
    hourAbbr: string;
    minAbbr: string;
  };
  // The update prompt (mobile). Deliberately worded as an invitation, never a
  // demand: an OTA is already downloaded and applies on the NEXT restart, so
  // there is no deadline and no reason to interrupt someone mid-form.
  appUpdate: {
    otaTitle: string;
    otaBody: string;
    restartBtn: string;
    storeTitle: string;
    storeBody: string;
    storeBtn: string;
    checkBtn: string;
    checking: string;
    upToDate: string;
    downloading: string;
    checkFailed: string;
  };
  mobileAppBanner: {
    title: string;
    subtitle: string;
    openBtn: string;
  };
  // Hover tooltips for the dashboard's icon-only buttons
  // (shared/src/ui/Tooltip.web.tsx). Kept in one block rather than scattered
  // through each screen's dict so the same action reads the same way
  // everywhere — a trash can says "Eliminar" on every screen, not "Borrar" on
  // one and "Quitar" on the next.
  tips: {
    // Generic
    edit: string;
    refresh: string;
    delete: string;
    back: string;
    close: string;
    exitSelection: string;
    send: string;
    print: string;
    shareLink: string;
    settings: string;
    dragToReorder: string;
    collapseSidebar: string;
    expandSidebar: string;
    clearFilters: string;
    clearDate: string;
    // Clients / employees
    importClients: string;
    addContact: string;
    deleteEmployee: string;
    loans: string;
    // Jobs / invoices
    autoprice: string;
    sendInvoice: string;
    resendInvoice: string;
    createInvoice: string;
    emailProposal: string;
    downloadProposal: string;
    generateSku: string;
    // Settings
    renameRole: string;
    // Assistant
    assistant: string;
    resetChat: string;
    voiceInput: string;
    voiceCall: string;
    // Modules
    uploadPhoto: string;
    openFile: string;
    resetMapView: string;
  };
};

export const common: Record<Locale, CommonDict> = {
  es: {
    appMetadata: {
      title: 'Amixos — Donde se hace la chamba.',
      description: 'Plataforma de gestión para pequeños negocios. Bilingüe. Modular. Hecha para la comunidad.',
    },
    langSwitcher: {
      label: 'Idioma',
      switchTo: 'Cambiar a',
    },
    buttons: {
      save: 'Guardar',
      saveChanges: 'Guardar cambios',
      cancel: 'Cancelar',
      back: 'Atrás',
      next: 'Siguiente',
      continue: 'Continuar',
      edit: 'Editar',
      delete: 'Eliminar',
      add: 'Agregar',
      remove: 'Quitar',
      close: 'Cerrar',
      done: 'Listo',
      clear: 'Borrar',
    },
    filters: {
      button: 'Filtros',
      title: 'Filtros',
      reset: 'Restablecer',
      show: 'Ver {{count}} resultados',
      showOne: 'Ver 1 resultado',
      showNone: 'Sin resultados',
      sortBy: 'Ordenar por',
      groupBy: 'Agrupar por',
      date: 'Fecha',
      add: 'Filtro',
      apply: 'Aplicar',
      cancel: 'Cancelar',
      any: 'Todas',
      showOnly: 'Mostrar solo',
      reminders: 'Recordatorios',
      from: 'Desde',
      to: 'Hasta',
      clearAll: 'Quitar filtros',
      sortButton: 'Ordenar',
      tapToReverse: 'Toca de nuevo para invertir',
      tapToClear: 'Toca de nuevo para quitar',
    },
    states: {
      loading: 'Cargando',
      saving: 'Guardando',
      yes: 'Sí',
      no: 'No',
      optional: 'opcional',
    },
    filteredEmpty: {
      title: 'Sin resultados.',
      hint: 'Puede que tus filtros estén ocultando resultados.',
      clear: 'Limpiar filtros',
    },
    emailPreview: {
      title: 'Enviar correo', to: 'Para', cc: 'CC', subject: 'Asunto', message: 'Mensaje', addEmail: 'Agregar correo',
      sendingFrom: 'Se envía desde {{email}} · aparece en tus Enviados de Gmail', send: 'Enviar', sending: 'Enviando…',
      mailApp: 'Usar mi app de correo', sent: 'Correo enviado',
      errNotConnected: 'Gmail no está conectado. Conéctalo en Ajustes o usa tu app de correo.',
      errReconnect: 'Vuelve a conectar Google en Ajustes para enviar desde Gmail.',
      errPdf: 'No se pudo crear el PDF. Intenta de nuevo o usa tu app de correo.',
      errSend: 'Gmail no pudo enviar el correo. Intenta de nuevo o usa tu app de correo.',
      errNoTo: 'Agrega al menos un destinatario.',
    },
    swr: {
      updatedAgo: 'Actualizado {{time}}',
      justNow: 'justo ahora',
      refreshing: 'Actualizando…',
    },
    pasteImageHint: 'También puedes pegar una foto copiada con {{keys}}',
    dropOrPasteImageHint: 'También puedes arrastrar una foto aquí o pegarla con {{keys}}',
    dropImagesHere: 'Suelta las fotos aquí',
    listLoadFailed: 'No se pudo cargar la lista.',
    bugReport: {
      title: '¿Encontraste un problema?',
      subtitle: 'Cuéntanos qué pasó. No necesitas detalles técnicos.',
      placeholder: '¿Qué estabas haciendo cuando falló?',
      send: 'Enviar reporte',
      sending: 'Enviando…',
      cancel: 'Cancelar',
      sent: '¡Gracias! Recibimos tu reporte.',
      errorEmpty: 'Escribe qué pasó antes de enviar.',
      errorFailed: 'No pudimos enviar el reporte. Intenta de nuevo.',
      contextNote: 'Adjuntamos la pantalla donde estabas y la versión de la app.',
      disableHint: 'Puedes desactivar esto en Ajustes → Soporte.',
    },
    legalConsent: {
      title: 'Antes de continuar',
      subtitleNew: 'Lee y acepta nuestros Términos de Servicio y Aviso de Privacidad.',
      subtitleUpdated: 'Actualizamos nuestros Términos y Aviso de Privacidad. Léelos y acéptalos para continuar.',
      scrollHint: 'Sigue leyendo para aceptar',
      accept: 'Acepto los Términos y el Aviso de Privacidad',
      accepting: 'Guardando…',
      error: 'No pudimos guardar tu aceptación. Intenta de nuevo.',
      signOut: 'Cerrar sesión',
      docTerms: 'Términos de Servicio',
      docPrivacy: 'Aviso de Privacidad',
    },
    loadError: {
      title: 'No pudimos cargar tu cuenta',
      body: 'Tu información sigue guardada. Esto suele pasar justo después de una actualización. Intenta de nuevo en un momento.',
      retry: 'Intentar de nuevo',
      signOut: 'Cerrar sesión',
    },
    validation: {
      invalidEmail: 'Correo electrónico no válido.',
    },
    unsavedChanges: {
      title: 'Cambios sin guardar',
      body: 'Si sales ahora, perderás lo que escribiste. ¿Quieres salir?',
      stay: 'Seguir editando',
      discard: 'Salir sin guardar',
    },
    duration: {
      day: 'día',
      days: 'días',
      hourAbbr: 'h',
      minAbbr: 'min',
    },
    appUpdate: {
      otaTitle: 'Actualización lista',
      otaBody: 'Reinicia la app cuando puedas para usar la nueva versión.',
      restartBtn: 'Reiniciar',
      storeTitle: 'Nueva versión disponible',
      storeBody: 'Actualiza desde la tienda para recibir las últimas mejoras.',
      storeBtn: 'Actualizar',
      checkBtn: 'Buscar actualización',
      checking: 'Buscando…',
      upToDate: 'Ya tienes la última versión',
      downloading: 'Descargando actualización…',
      checkFailed: 'No se pudo buscar. Revisa tu conexión.',
    },
    mobileAppBanner: {
      title: 'Amixos para iPhone',
      subtitle: 'Mejor experiencia en la app.',
      openBtn: 'Abrir',
    },
    tips: {
      edit: 'Editar',
      refresh: 'Actualizar',
      delete: 'Eliminar',
      back: 'Volver',
      close: 'Cerrar',
      exitSelection: 'Salir de la selección',
      send: 'Enviar',
      print: 'Imprimir',
      shareLink: 'Copiar un enlace para compartir',
      settings: 'Ajustes',
      dragToReorder: 'Arrastra para reordenar',
      collapseSidebar: 'Ocultar el menú',
      expandSidebar: 'Mostrar el menú',
      clearFilters: 'Quitar los filtros',
      clearDate: 'Quitar la fecha',
      importClients: 'Importar clientes desde un archivo CSV',
      addContact: 'Agregar un contacto',
      deleteEmployee: 'Eliminar este empleado',
      loans: 'Préstamos y descuentos',
      autoprice: 'Poner los precios desde tu lista de precios',
      sendInvoice: 'Enviar la factura al cliente por correo',
      resendInvoice: 'Reenviar el correo de la factura, sin cambiar la fecha de envío',
      createInvoice: 'Crear una factura con los trabajos seleccionados',
      emailProposal: 'Enviar la propuesta por correo',
      downloadProposal: 'Descargar el PDF',
      generateSku: 'Generar un SKU',
      renameRole: 'Cambiar el nombre',
      assistant: 'Ami, tu asistente',
      resetChat: 'Empezar una conversación nueva',
      voiceInput: 'Dictar con la voz',
      voiceCall: 'Hablar con Ami',
      uploadPhoto: 'Subir una foto',
      openFile: 'Abrir',
      resetMapView: 'Centrar el mapa',
    },
  },
  en: {
    appMetadata: {
      title: 'Amixos — Where the work gets done.',
      description: 'Business management platform for small businesses. Bilingual. Modular. Built for the community.',
    },
    langSwitcher: {
      label: 'Language',
      switchTo: 'Switch to',
    },
    buttons: {
      save: 'Save',
      saveChanges: 'Save changes',
      cancel: 'Cancel',
      back: 'Back',
      next: 'Next',
      continue: 'Continue',
      edit: 'Edit',
      delete: 'Delete',
      add: 'Add',
      remove: 'Remove',
      close: 'Close',
      done: 'Done',
      clear: 'Clear',
    },
    filters: {
      button: 'Filters',
      title: 'Filters',
      reset: 'Reset',
      show: 'Show {{count}} results',
      showOne: 'Show 1 result',
      showNone: 'No results',
      sortBy: 'Sort by',
      groupBy: 'Group by',
      date: 'Date',
      add: 'Filter',
      apply: 'Apply',
      cancel: 'Cancel',
      any: 'Any',
      showOnly: 'Show only',
      reminders: 'Reminders',
      from: 'From',
      to: 'To',
      clearAll: 'Clear filters',
      sortButton: 'Sort',
      tapToReverse: 'Tap again to reverse',
      tapToClear: 'Tap again to clear',
    },
    states: {
      loading: 'Loading',
      saving: 'Saving',
      yes: 'Yes',
      no: 'No',
      optional: 'optional',
    },
    filteredEmpty: {
      title: 'No results.',
      hint: 'Your filters may be hiding results.',
      clear: 'Clear filters',
    },
    emailPreview: {
      title: 'Send email', to: 'To', cc: 'CC', subject: 'Subject', message: 'Message', addEmail: 'Add email',
      sendingFrom: 'Sending from {{email}} · shows in your Gmail Sent folder', send: 'Send', sending: 'Sending…',
      mailApp: 'Use my mail app', sent: 'Email sent',
      errNotConnected: 'Gmail isn’t connected. Connect it in Settings or use your mail app.',
      errReconnect: 'Reconnect Google in Settings to send from Gmail.',
      errPdf: 'Couldn’t create the PDF. Try again or use your mail app.',
      errSend: 'Gmail couldn’t send the email. Try again or use your mail app.',
      errNoTo: 'Add at least one recipient.',
    },
    swr: {
      updatedAgo: 'Updated {{time}}',
      justNow: 'just now',
      refreshing: 'Refreshing…',
    },
    pasteImageHint: 'You can also paste a copied photo with {{keys}}',
    dropOrPasteImageHint: 'You can also drag a photo here or paste it with {{keys}}',
    dropImagesHere: 'Drop photos here',
    listLoadFailed: "Couldn't load the list.",
    bugReport: {
      title: 'Found a problem?',
      subtitle: 'Tell us what happened. No technical details needed.',
      placeholder: 'What were you doing when it broke?',
      send: 'Send report',
      sending: 'Sending…',
      cancel: 'Cancel',
      sent: 'Thanks! We got your report.',
      errorEmpty: 'Write what happened before sending.',
      errorFailed: "We couldn't send the report. Try again.",
      contextNote: 'We attach the screen you were on and the app version.',
      disableHint: 'You can turn this off in Settings → Support.',
    },
    legalConsent: {
      title: 'Before you continue',
      subtitleNew: 'Read and accept our Terms of Service and Privacy Policy.',
      subtitleUpdated: 'We updated our Terms and Privacy Policy. Please read and accept them to continue.',
      scrollHint: 'Keep reading to accept',
      accept: 'I accept the Terms and Privacy Policy',
      accepting: 'Saving…',
      error: "We couldn't save your acceptance. Try again.",
      signOut: 'Sign out',
      docTerms: 'Terms of Service',
      docPrivacy: 'Privacy Policy',
    },
    loadError: {
      title: "We couldn't load your account",
      body: 'Your data is still safe. This usually happens right after an update — try again in a moment.',
      retry: 'Try again',
      signOut: 'Sign out',
    },
    validation: {
      invalidEmail: 'Invalid email address.',
    },
    unsavedChanges: {
      title: 'Unsaved changes',
      body: 'If you leave now, you\'ll lose what you typed. Leave anyway?',
      stay: 'Keep editing',
      discard: 'Leave without saving',
    },
    duration: {
      day: 'day',
      days: 'days',
      hourAbbr: 'h',
      minAbbr: 'min',
    },
    appUpdate: {
      otaTitle: 'Update ready',
      otaBody: 'Restart the app when you get a chance to use the new version.',
      restartBtn: 'Restart',
      storeTitle: 'New version available',
      storeBody: 'Update from the store to get the latest improvements.',
      storeBtn: 'Update',
      checkBtn: 'Check for update',
      checking: 'Checking…',
      upToDate: "You're on the latest version",
      downloading: 'Downloading update…',
      checkFailed: "Couldn't check. Check your connection.",
    },
    mobileAppBanner: {
      title: 'Amixos for iPhone',
      subtitle: 'Better experience in the app.',
      openBtn: 'Open',
    },
    tips: {
      edit: 'Edit',
      refresh: 'Refresh',
      delete: 'Delete',
      back: 'Back',
      close: 'Close',
      exitSelection: 'Leave selection mode',
      send: 'Send',
      print: 'Print',
      shareLink: 'Copy a share link',
      settings: 'Settings',
      dragToReorder: 'Drag to reorder',
      collapseSidebar: 'Hide the menu',
      expandSidebar: 'Show the menu',
      clearFilters: 'Clear the filters',
      clearDate: 'Clear the date',
      importClients: 'Import clients from a CSV file',
      addContact: 'Add a contact',
      deleteEmployee: 'Delete this employee',
      loans: 'Loans and deductions',
      autoprice: 'Fill the prices from your price sheet',
      sendInvoice: 'Email the invoice to the client',
      resendInvoice: 'Re-send the invoice email, keeping the original sent date',
      createInvoice: 'Create one invoice from the selected jobs',
      emailProposal: 'Email the proposal',
      downloadProposal: 'Download the PDF',
      generateSku: 'Generate a SKU',
      renameRole: 'Rename',
      assistant: 'Ami, your assistant',
      resetChat: 'Start a new conversation',
      voiceInput: 'Dictate with your voice',
      voiceCall: 'Talk to Ami',
      uploadPhoto: 'Upload a photo',
      openFile: 'Open',
      resetMapView: 'Recenter the map',
    },
  },
};
