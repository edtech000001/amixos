import { Locale } from '../locales';

export type DashboardDict = {
  sidebar: {
    inicio: string;
    trabajos: string;
    clientes: string;
    facturas: string;
    empleados: string;
    equipo: string;
    calendario: string;
    inventario: string;
    archivos: string;
    reportes: string;
    ajustes: string;
    mas: string;
    logout: string;
    /** Section header for enabled INDUSTRY modules (registry category
     *  'industry') — each is effectively its own app inside Amixos. */
    appsSection: string;
    collapseSidebar: string;
    expandSidebar: string;
    // Short one-liners shown under each label on mobile's Más list. Keeps
    // that menu visually consistent with Ajustes (card with description).
    descriptions: {
      clientes: string;
      trabajos: string;
      facturas: string;
      empleados: string;
      equipo: string;
      calendario: string;
      inventario: string;
      archivos: string;
      reportes: string;
      tienda: string;
      ajustes: string;
    };
  };
  // Purpose-built home for the "field" role (crew). Replaces the widget grid.
  fieldHome: {
    greeting: string;
    clockIn: string;
    clockOut: string;
    clockedInSince: string;
    notClockedIn: string;
    clockError: string;
    todayTitle: string;
    upcomingTitle: string;
    empty: string;
    lead: string;
    start: string;
    complete: string;
    noClient: string;
    noDate: string;
    summaryTitle: string;
    statAssigned: string;
    statCompleted: string;
    statHoursWeek: string;
    statHoursMonth: string;
    statActiveHours: string;
    hoursToggleActive: string;
    hoursToggleWeek: string;
    hoursToggleMonth: string;
    recentCompletedTitle: string;
    logJob: string;
    logTitle: string;
    jobTitleLabel: string;
    jobTitlePlaceholder: string;
    clientLabel: string;
    clientSearch: string;
    noClientOption: string;
    dateLabel: string;
    notesLabel: string;
    titleRequired: string;
    saveError2: string;
    saved: string;
    noResults: string;
    locCapturing: string;
    locUnavailable: string;
  };
  roles: {
    title: string;
    subtitle: string;
    entry: string;
    ownerLocked: string;
    customized: string;
    reset: string;
    resetConfirm: string;
    saved: string;
    saveError: string;
    sectionData: string;
    sectionSystem: string;
    colView: string;
    colCreate: string;
    colEdit: string;
    colDelete: string;
    scopeNone: string;
    scopeAssigned: string;
    scopeAll: string;
    resourceNames: { jobs: string; clients: string; invoices: string; employees: string; calendar: string; inventory: string; equipment: string; rentals: string; reports: string };
    capNames: { manageSettings: string; manageMembers: string; viewAuditLog: string; viewAllTimesheets: string; assignWorkers: string; createEstimates: string; clockInOut: string; scheduleJobs: string; completedByDefault: string; switchLocations: string };
    newRole: string;
    newRoleTitle: string;
    roleNameLabel: string;
    roleNamePlaceholder: string;
    baseRoleLabel: string;
    createBtn: string;
    createError: string;
    customRoleDesc: string;
    customRoleBadge: string;
    renameRole: string;
    renameRoleTitle: string;
    deleteRole: string;
    deleteRoleConfirm: string;
    deleteRoleInUse: string;
    deleteRoleError: string;
  };
  home: {
    welcome: string;
    newInvoice: string;
    // Customizable widget dashboard (migration 049). `customize` is the
    // edit mode UI; `widgetNames` are the display names used both on the
    // cards and in the add-widget panel — keys match DashboardWidgetId.
    customize: {
      editBtn: string;
      doneBtn: string;
      dragHint: string;
      hideLabel: string;
      addTitle: string;
      addEmpty: string;
      saveError: string;
      // Widget size options (segmented control in edit mode). The single
      // letter shown in the control is derived from the first character.
      sizes: {
        sm: string;
        md: string;
        lg: string;
      };
    };
    widgetNames: {
      quickActions: string;
      earningsMonth: string;
      payrollPeriod: string;
      invoicesPending: string;
      clientsTotal: string;
      invoicesOverdue: string;
      clockedIn: string;
      earningsYear: string;
      jobsActive: string;
      monthlyChart: string;
      upcomingJobs: string;
      recentInvoices: string;
    };
    widgets: {
      earningsMonthLabel: string;
      payrollPeriodLabel: string;
      payrollPeriodSub: string;
      payrollPeriodEmpty: string;
      payrollPeriodWorkers: string;
      payrollPeriodVsPrev: string;
      payrollPeriodNoPrev: string;
      payrollPeriodHours: string;
      payrollPeriodWorkerCount: string;
      pendingTotalLabel: string;
      pendingDueSoon: string;
      pendingOverdueLabel: string;
      pendingNone: string;
      overdueTotalLabel: string;
      overdueOldest: string;
      overdueDaysShort: string;
      overdueNone: string;
      clientsTop: string;
      clientsRecent: string;
      clientsNoRevenue: string;
      clientsInvoiceCount: string;
      yearQuarters: string;
      yearBestMonth: string;
      yearProjected: string;
      yearNoRevenue: string;
      jobsScheduled: string;
      jobsInProgress: string;
      jobsToday: string;
      jobsUpcoming: string;
      jobsNone: string;
      earningsMonthSub: string;
      invoicesPendingLabel: string;
      invoicesPendingSub: string;
      clientsLabel: string;
      clientsSub: string;
      clientsNewThisMonth: string;
      clientsRecentHeading: string;
      invoicesOverdueLabel: string;
      invoicesOverdueSub: string;
      clockedInLabel: string;
      clockedInSub: string;
      earningsYearLabel: string;
      earningsYearSub: string;
      jobsActiveLabel: string;
      jobsActiveSub: string;
      // Extra context lines shown on md/lg sized earnings widgets.
      vsLastMonth: string;
      avgPerMonth: string;
    };
    quickActions: {
      newInvoice: string;
      newClient: string;
      newJob: string;
      calendar: string;
    };
    monthlyChart: {
      title: string;
      empty: string;
      totalLabel: string;
      avgLabel: string;
      noPrevMonth: string;
    };
    upcomingJobs: {
      title: string;
      viewAll: string;
      empty: string;
      noClient: string;
      today: string;
      tomorrow: string;
    };
    recent: {
      title: string;
      viewAll: string;
      empty: string;
      createFirst: string;
      noClient: string;
    };
  };
  invoiceStatus: {
    draft: string;
    sent: string;
    paid: string;
    overdue: string;
    cancelled: string;
    total_loss: string;
  };
  invoices: {
    title: string;
    countTotal: string;
    countFound: string;
    selectButton: string;
    selectAll: string;
    bulkDelete: string;
    confirmDeleteBulk: string;
    splitEmpty: string;
    selectedCountSingle: string;
    selectedCountPlural: string;
    newInvoice: string;
    filters: {
      all: string;
      drafts: string;
      sent: string;
      paid: string;
      overdue: string;
      totalLoss: string;
    };
    filters2: {
      button: string;
      title: string;
      company: string;
      state: string;
      allCompanies: string;
      allStates: string;
      clear: string;
    };
    group: {
      button: string;
      title: string;
      none: string;
      company: string;
      state: string;
      status: string;
    };
    searchPlaceholder: string;
    summarySingle: string;
    summaryPlural: string;
    summaryTotal: string;
    empty: string;
    createFirst: string;
    noClient: string;
    dueShort: string;
    markSent: string;
    undoSent: string;
    /** "Mark as sent" dialog: pick the date it actually went out. */
    markSentDateLabel: string;
    markSentDateHint: string;
    /** Opens the generated invoice (as the client sees it / the PDF). */
    previewBtn: string;
    markPaid: string;
    markTotalLoss: string;
    totalLossConfirm: string;
    markTotalLossConfirm: string;
    reinstateInvoice: string;
    daysOverdue: string;
    overdueAgo: string;
    sentAgo: string;
    sentToday: string;
    payments: {
      title: string;
      recordTitle: string;
      editTitle: string;
      recordBtn: string;
      amountLabel: string;
      fullAmountBtn: string;
      methodLabel: string;
      dateLabel: string;
      remaining: string;
      partialPill: string;
      paidInFullHint: string;
      deleteConfirm: string;
      undoPaid: string;
      undoPaidConfirm: string;
      otherPlaceholder: string;
      addPhoto: string;
      changePhoto: string;
      removePhoto: string;
      photoLabel: string;
      methods: { cash: string; check: string; card: string; transfer: string; zelle: string; cashapp: string; venmo: string; paypal: string; moneyOrder: string; other: string };
    };
    /** Payment-reminder log (migration 228). */
    reminders: {
      title: string;
      none: string;
      summary: string;
      summaryToday: string;
      markBtn: string;
      /** Gmail / mail-app reminder email (sendInvoice({ reminder: true })). */
      sendBtn: string;
      emailSubject: string;
      emailBody: string;
      /** Used instead once the due date has passed. */
      emailSubjectOverdue: string;
      emailBodyOverdue: string;
      methodLabel: string;
      dateLabel: string;
      noteLabel: string;
      notePlaceholder: string;
      save: string;
      cancel: string;
      deleteConfirm: string;
      deleteBtn: string;
      byUser: string;
      /** Automatic reminder emails (migration 289). */
      autoLabel: string;
      autoHint: string;
      autoBilledThrough: string;
      autoBeforeStart: string;
      autoOffHint: string;
      autoTag: string;
      listReminded: string;
      listRemindedToday: string;
      listNotReminded: string;
      showAll: string;
      showLess: string;
      methods: { email: string; text: string; call: string; in_person: string; other: string };
    };
    /** Inline strip when a list fetch fails — replaces a silent catch. */
    loadFailed: string;
    /** Caption in the date popover: the filter matches issue_date, while the
     *  rows show the DUE date, which reads like the filter is being ignored. */
    dateFilterBasis: string;
    /** Invoice list sort / quick filters / date field (migration 251). */
    listTools: {
      sortTitle: string;
      sort: { newest: string; due: string; amount: string; paid: string; updated: string };
      dir: { newest: string; oldest: string; soonest: string; latest: string; highest: string; lowest: string; tapToReverse: string };
      dateChip: string;
      dateField: string;
      fields: { issue: string; due: string; paid: string };
      quick: { recent_paid: string; recent_updated: string; reminded: string; not_reminded: string; due_soon: string; partial: string; collect: string };
    };
    sendInvoice: string;
    /** Re-send an already-sent invoice without touching its sent date. */
    resendInvoice: string;
    resendHint: string;
    emailSubject: string;
    emailBody: string;
    sendNoEmail: string;
    issueDateStaleTitle: string;
    billedThroughSendTitle: string;
    billedThroughSendMsg: string;
    billedThroughSendAnyway: string;
    issueDateStalePast: string;
    issueDateStaleFuture: string;
    issueDateDueMoves: string;
    issueDateUseToday: string;
    issueDateKeep: string;
    createdLabel: string;
    moreActionsTitle: string;
    shareLinkAction: string;
    /** Bill this invoice's lines through another company (migration 240). */
    billThrough: {
      action: string;
      // Linked state (migration 248) — shown when the invoice is already
      // billed through somewhere.
      linkedAction: string;
      linkedTitle: string;
      linkedBody: string;
      viewTarget: string;
      removeLink: string;
      removeConfirm: string;
      removeConfirmYes: string;
      removing: string;
      removed: string;
      removedDeleted: string;
      removeFailed: string;
      title: string;
      subtitle: string;
      notEnabled: string;
      stepCompany: string;
      stepClient: string;
      stepInvoice: string;
      stepLines: string;
      suggested: string;
      reasonEmail: string;
      reasonPhone: string;
      reasonName: string;
      reasonCompany: string;
      noMatch: string;
      searchPlaceholder: string;
      copyClient: string;
      copyClientHint: string;
      newInvoice: string;
      newInvoiceHint: string;
      openInvoicesHeading: string;
      noOpenInvoices: string;
      selectAll: string;
      linesSelected: string;
      linesSelectedOne: string;
      confirmBtn: string;
      working: string;
      back: string;
      change: string;
      duplicateTitle: string;
      duplicateMessage: string;
      duplicateConfirm: string;
      done: string;
      openTarget: string;
      failed: string;
      /** Detail screen. */
      fromTag: string;
      ownShare: string;
      clientPays: string;
      billedVia: string;
      /** Source invoice, once the client has paid the OTHER company's invoice
       *  (migration 250). {{company}} {{date}} {{amount}}. */
      clientPaid: string;
      /** Invoice-list badge for the same state. {{company}} */
      collectFrom: string;
      /** Under a list row whose total is (partly) billed for other companies. */
      listClientPays: string;
      /** Dashboard card: unpaid invoices whose client already paid a partner. */
      owedTitle: string;
      owedHint: string;
      /** {{invoice}} {{company}} {{date}} */
      owedLine: string;
      /** "Link existing" — pair an invoice with one ALREADY billed by hand. */
      linkAction: string;
      linkTitle: string;
      linkIntro: string;
      linkPickCompany: string;
      linkPickInvoice: string;
      linkSearch: string;
      linkEmpty: string;
      linkPickLines: string;
      linkLinesHint: string;
      linkTaken: string;
      linkConfirm: string;
      linkDone: string;
      linkFailed: string;
      linkBack: string;
      /** Ajustes toggle. */
      settingTitle: string;
      settingHint: string;
    };
    clientPrices: {
      viewBtn: string;
      title: string;
      flatWord: string;
      tierNote: string;
    };
    autonameBtn: string;
    duplicateBtn: string;
    autonameDone: string;
    autonameNone: string;
    autonameReading: string;
    autonamePreviewTitle: string;
    autonameApply: string;
    autonameFromPhoto: string;
    autonameConsent: string;
    lastEditedLabel: string;
    byUser: string;
    print: string;
    linkCopied: string;
    notFound: string;
    editTitle: string;
    deleteTitle: string;
    deleteConfirm: string;
    jobsSection: {
      title: string;
      empty: string;
      addBtn: string;
      removeBtn: string;
      moveBtn: string;
      clearPricesBtn: string;
      serviceDateLabel: string;
      excludeHint: string;
      sortByDateBtn: string;
      clearPricesConfirm: string;
      unpricedConfirm: string;
      unpricedContinue: string;
      linkBtn: string;
      linkTitle: string;
      moveTitle: string;
      moveEmpty: string;
      addTitle: string;
      addEmpty: string;
      addSearchPlaceholder: string;
      addConfirm: string;
      manualHeading: string;
      manualDescPlaceholder: string;
      manualAddBtn: string;
      jobsHeading: string;
      removeItemConfirm: string;
      editItemTitle: string;
      itemsCountOne: string;
      addonsLabel: string;
      addonsHint: string;
      itemsCountMany: string;
      viewProject: string;
      previewDescription: string;
      previewNoDescription: string;
      previewNotes: string;
    };
    deleting: string;
    errorDelete: string;
    new: {
      heading: string;
      headingEdit: string;
      subtitleNew: string;
      subtitleEdit: string;
      generalInfo: string;
      clientsLabel: string;
      selectClient: string;
      addAnotherClient: string;
      invoiceNumberLabel: string;
      issueDateLabel: string;
      dueDateLabel: string;
      languageLabel: string;
      itemsHeading: string;
      colDescription: string;
      colQty: string;
      colRate: string;
      itemPlaceholder: string;
      addItem: string;
      subtotal: string;
      taxPercent: string;
      discount: string;
      total: string;
      notesLabel: string;
      notesPlaceholder: string;
      notesUseDefault: string;
      notesCustom: string;
      internalNotesLabel: string;
      internalNotesPlaceholder: string;
      customFieldsHeading: string;
      errorAtLeastOne: string;
      errorRequiredField: string;
      errorSave: string;
      saveDraft: string;
      sendInvoice: string;
    };
    // Date formatting locale (e.g. 'es-MX', 'en-US')
    dateLocale: string;
  };
  clients: {
    title: string;
    countTotal: string;
    countFound: string;
    newClient: string;
    group: {
      button: string;
      title: string;
      name: string;
      company: string;
      state: string;
      city: string;
      noCompany: string;
      noState: string;
      noCity: string;
      noValue: string;
    };
    importBtn: string;
    /** Clients list sort / filters / row stats (migration 252). */
    listTools: {
      sortTitle: string;
      sort: { name: string; recent: string; invoiced: string; balance: string; billed: string; updated: string };
      dir: { az: string; za: string; newest: string; oldest: string; highest: string; lowest: string };
      dateField: string;
      fields: { added: string; invoiced: string };
      quick: { recent_added: string; recent_invoiced: string; owes: string; overdue: string; active_jobs: string; inactive: string; no_email: string };
      stat: { owes: string; billed: string; lastInvoiced: string; neverInvoiced: string; added: string };
    };
    dupTitle: string; dupBody: string;
    dupMerge: string; dupMergeHint: string;
    dupReplace: string; dupReplaceHint: string;
    dupSkip: string; dupSkipHint: string;
    dupMaybeTitle: string; dupMaybeBody: string;
    dupNew: string; dupNewHint: string;
    importHint: string;
    searchPlaceholder: string;
    selectButton: string;
    selectAll: string;
    selectAllShort: string;
    selectedCountSingle: string;
    selectedCountPlural: string;
    bulkDelete: string;
    emptyNoMatch: string;
    emptyAll: string;
    addFirst: string;
    confirmDeleteSingle: string;
    splitEmpty: string;
    confirmDeleteBulk: string;
    notFound: string;
    fields: {
      firstName: string;
      lastName: string;
      company: string;
      phoneCell: string;
      phoneOffice: string;
      emailOffice: string;
      emailHome: string;
      /** Per-address switch (migration 231) shown under each email field. */
      includeInEmails: string;
      addressLine1: string;
      addressLine2: string;
      city: string;
      state: string;
      zipCode: string;
      notes: string;
      placeholders: {
        firstName: string;
        lastName: string;
        company: string;
        phone: string;
        emailOffice: string;
        emailHome: string;
        address: string;
        addressLine2: string;
        city: string;
        zipCode: string;
        notes: string;
      };
    };
    sections: {
      basicInfo: string;
      phones: string;
      emails: string;
      address: string;
      customFields: string;
      notes: string;
    };
    modal: {
      addTitle: string;
      editTitle: string;
      requiredError: string;
      saveError: string;
      saveBtn: string;
    };
    detail: {
      contact: string;
      noContactInfo: string;
      contactPeople: string;
      noContacts: string;
      addContact: string;
      actionCall: string;
      actionText: string;
      actionEmail: string;
      /** Picker shown when a client has more than one email address. */
      emailPickTitle: string;
      summary: string;
      totalPaid: string;
      pending: string;
      invoicesCount: string;
      addedAt: string;
      modifiedAt: string;
      invoicesTitle: string;
      newInvoiceShort: string;
      noInvoices: string;
      createFirstInvoice: string;
      dueShort: string;
      shareTitle: string;
      sharePdfBtn: string;
      shareCsvBtn: string;
      shareDialogTitle: string;
      shareDialogBasic: string;
      shareDialogAll: string;
      pdfInvoicesHeading: string;
      pdfInvoicesTotal: string;
      pdfGeneratedOn: string;
      policy: {
        btn: string;
        dialogTitle: string;
        coi: string;
        workcomp: string;
        both: string;
        noAgentMsg: string;
        subjectCoi: string;
        subjectWorkcomp: string;
        subjectBoth: string;
        body: string;
        docsCoi: string;
        docsWorkcomp: string;
        docsBoth: string;
        nameLabel: string;
        companyLabel: string;
        addressLabel: string;
        phoneLabel: string;
        emailLabel: string;
      };
      shareError: string;
      contactModal: {
        addTitle: string;
        editTitle: string;
        nameLabel: string;
        namePlaceholder: string;
        rolePlaceholder: string;
        roleLabel: string;
        phoneLabel: string;
        emailLabel: string;
        emailPlaceholder: string;
        notesLabel: string;
        notesPlaceholder: string;
        primaryLabel: string;
        ccLabel: string;
        ccBadge: string;
        ccInvoices: string;
        ccInsurance: string;
        ccBadgeInsurance: string;
        ccAllEmails: string;
        ccBadgeInvoices: string;
        recipientLabel: string;
        recipientHint: string;
        recipientBadge: string;
        addBtn: string;
        confirmDelete: string;
      };
      commLog: {
        heading: string;
        lastContacted: string;
        neverContacted: string;
        add: string;
        empty: string;
        emptyFiltered: string;
        withContact: string;
        types: {
          call: string;
          sms: string;
          email: string;
          in_person: string;
          whatsapp: string;
          note: string;
        };
        outcomes: {
          connected: string;
          no_answer: string;
          sent: string;
          left_voicemail: string;
        };
        prompt: {
          callTitle: string;
          smsTitle: string;
          emailTitle: string;
          connected: string;
          noAnswer: string;
          sent: string;
          dontLog: string;
        };
        form: {
          addTitle: string;
          editTitle: string;
          typeLabel: string;
          outcomeLabel: string;
          outcomeNone: string;
          directionLabel: string;
          directionOutbound: string;
          directionInbound: string;
          dateLabel: string;
          noteLabel: string;
          notePlaceholder: string;
          contactLabel: string;
          contactNone: string;
          save: string;
          cancel: string;
          confirmDelete: string;
          delete: string;
          edit: string;
        };
        rel: {
          now: string;
          minute: string;
          minutes: string;
          hour: string;
          hours: string;
          day: string;
          days: string;
          week: string;
          weeks: string;
          month: string;
          months: string;
          year: string;
          years: string;
        };
      };
    };
    importModal: {
      title: string;
      colAdded: string;
      colEdited: string;
      mapTitle: string;
      previewTitle: string;
      doneTitle: string;
      uploadPrimary: string;
      uploadSecondary: string;
      templatePromptTitle: string;
      templatePromptSub: string;
      templateBtn: string;
      mapDetected: string;
      mapInstruction: string;
      customLabel: string;
      noImport: string;
      viewData: string;
      previewSummary: string;
      importNRows: string;
      importDone: string;
      importedCount: string;
      updatedCount: string;
      skippedCount: string;
      errorsCount: string;
      errorsExplanation: string;
      goToList: string;
      templateFilename: string;
      // Mobile-only entry points on the upload step
      pickFileBtn: string;
      pickFileHint: string;
      importContactsBtn: string;
      importContactsHint: string;
      contactsPermissionDenied: string;
      /** Two ways in (App Store 5.1.1(iii) prefers the picker): one contact
       *  via the system picker (no permission on iOS), or several via full
       *  access + an in-app checklist. */
      pickOneContactBtn: string;
      pickOneContactHint: string;
      pickManyContactsBtn: string;
      pickManyContactsHint: string;
      contactsListTitle: string;
      contactsSearch: string;
      contactsSelectAll: string;
      contactsClear: string;
      contactsImportSelected: string;
      contactsEmpty: string;
      contactsImportedCount: string;
    };
  };
  jobs: {
    title: string;
    countTotal: string;
    countFound: string;
    pendingValue: string;
    inProgressValue: string;
    completedValue: string;
    newDropdown: {
      trigger: string;
      jobOption: string;
      jobOptionSub: string;
      proposalOption: string;
      proposalOptionSub: string;
      quickOption: string;
      quickOptionSub: string;
    };
    quickQuote: {
      title: string;
      clientLabel: string;
      clientSearch: string;
      noResults: string;
      whatLabel: string;
      whatPlaceholder: string;
      priceLabel: string;
      notesLabel: string;
      notesPlaceholder: string;
      save: string;
      saveError: string;
    };
    /** Age of a Possible job — stale ones are easy to spot and clear. */
    possibleAgeToday: string;
    possibleAge: string;
    searchPlaceholder: string;
    clearFilters: string;
    summary: {
      button: string;
      title: string;
      subtitleFiltered: string;
      subtitleAll: string;
      subtitleSelected: string;
      scopeSelected: string;
      scopeAll: string;
      jobs: string;
      totalValue: string;
      avgPerJob: string;
      crewHours: string;
      driverHours: string;
      estPayroll: string;
      workers: string;
      byStatus: string;
      unavailable: string;
      moneyNote: string;
      payrollNote: string;
      salariedNote: string;
      empty: string;
    };
    selectButton: string;
    bulkDelete: string;
    bulkArchive: string;
    bulkUnarchive: string;
    bulkMoveClient: string;
    confirmArchiveBulk: string;
    archiveDisabledHint: string;
    archivedBadge: string;
    confirmDeleteBulk: string;
    splitEmpty: string;
    batchInvoice: {
      selectButton: string;
      cancel: string;
      createButton: string;
      creating: string;
      selectedCount: string;
      sameClientHint: string;
      multiClientHint: string;
      createdMultiple: string;
      multiConfirmTitle: string;
      multiConfirmCreate: string;
      selectAll: string;
      deselectAll: string;
    };
    // Sort + group control on the jobs list. `group.state` means the US
    // state (location), not job status — keep the labels disambiguated.
    sort: {
      button: string;
      title: string;
      sortByTitle: string;
      groupByTitle: string;
      /** Caption under the active sort: its current direction + how to flip. */
      dir: {
        newest: string;
        oldest: string;
        az: string;
        za: string;
        pipeline: string;
        pipelineReverse: string;
        urgentFirst: string;
        lowFirst: string;
        tapToReverse: string;
      };
      by: {
        recent: string;
        status: string;
        startDate: string;
        priority: string;
        updated: string;
        title: string;
        endDate: string;
        client: string;
        lead: string;
      };
      group: {
        none: string;
        client: string;
        lead: string;
        company: string;
        state: string;
      };
      noClient: string;
      noLead: string;
      noCompany: string;
      noState: string;
    };
    /** Field filters (migration 253): pick a field, check its values. */
    fieldFilters: {
      lead: string; crew: string; client: string; priority: string; state: string; city: string;
      empty: string; loading: string; none: string; search: string;
    };
    dateFilter: {
      button: string;
      title: string;
      from: string;
      to: string;
      today: string;
      yesterday: string;
      last2Days: string;
      last5Days: string;
      apply: string;
      clear: string;
      summary: string;
    };
    tabs: {
      all: string;
      proposals: string;
      posible: string;
      scheduled: string;
      in_progress: string;
      paused: string;
      completed: string;
      invoiced: string;
      cancelled: string;
      archived: string;
    };
    /** Pause / on-hold sheet — see migration 246. */
    pause: {
      action: string;
      resumeAction: string;
      sheetTitle: string;
      sheetBody: string;
      reasonLabel: string;
      reasonPlaceholder: string;
      recentLabel: string;
      noteLabel: string;
      notePlaceholder: string;
      confirm: string;
      /** Banner on a paused job. {{reason}} is the recorded reason. */
      bannerTitle: string;
      bannerSince: string;
      saveError: string;
      /** History line: "3 times · 12 days" (migration 247). */
      historyTimes: string;
      historyTimesOne: string;
      historyDays: string;
      historyHours: string;
      historyHeading: string;
      historySubtitle: string;
      historyOpen: string;
      durDays: string;
      durHours: string;
    };
    statuses: {
      proposal: string;
      sent: string;
      accepted: string;
      declined: string;
      posible: string;
      scheduled: string;
      in_progress: string;
      paused: string;
      completed: string;
      cancelled: string;
      invoiced: string;
    };
    priorities: {
      low: string;
      normal: string;
      high: string;
      urgent: string;
    };
    expired: string;
    leadPrefix: string;
    emptyNoMatch: string;
    emptyAll: string;
    createFirst: string;
    dueShort: string;
    alertChip: {
      today: string;
      tomorrow: string;
      inDays: string;
    };
    actions: {
      markSent: string;
      markAccepted: string;
      markDeclined: string;
      schedule: string;
      generateInvoice: string;
      startWork: string;
      markCompleted: string;
      viewInvoice: string;
      cancel: string;
    };
    notFound: string;
    detail: {
      // Header tooltips and small UI
      shareTooltip: string;
      shareCopied: string;
      printTooltip: string;
      editTooltip: string;
      duplicateTooltip: string;
      duplicateAskTitle: string;
      duplicateFullOption: string;
      duplicateTeamOption: string;
      deleteTooltip: string;
      sendAction: string;
      sendActionMessage: string;
      markOnly: string;
      shareError: string;
      statusUpdateError: string;
      generateInvoiceBtn: string;
      viewInvoiceBtn: string;
      unInvoiceBtn: string;
      unInvoiceConfirm: string;
      unInvoiceSentWarning: string;
      unInvoiceDeleteEmpty: string;
      editItemsBtn: string;
      addItemsBtn: string;
      // Estimated labor cost card (completed jobs; Employees-permission gated)
      laborCost: {
        title: string;
        totalLabel: string;
        hoursShort: string;
        salariedNote: string;
        hint: string;
        showBreakdown: string;
        hideBreakdown: string;
      };
      // Pipeline action buttons (detail-specific phrasing)
      scheduleWork: string;
      invoiceDirectly: string;
      // Cancelled / declined banner
      cancelledBanner: string;
      declinedBanner: string;
      declinedByClientBanner: string;
      cancelledOn: string;
      declinedOn: string;
      reinstate: string;
      // Email estimate + client approval proof
      emailAction: string;
      emailTooltip: string;
      sendNoEmail: string;
      emailSubject: string;
      emailBody: string;
      approvalTitle: string;
      signedByLine: string;
      cancelSignedConfirm: string;
      backStepSignedConfirm: string;
      signOnSite: string;
      signOnSiteHint: string;
      schedulePromptHint: string;
      // Job documents
      documentsHeading: string;
      addDocumentBtn: string;
      noDocuments: string;
      docTooBig: string;
      docLimitReached: string;
      docStorageFull: string;
      deleteDocConfirm: string;
      docUploadError: string;
      docImageWarn: string;
      docImageAttachAnyway: string;
      // Cards
      proposalHeading: string;
      issuedAt: string;
      validUntil: string;
      detailsHeading: string;
      scheduledDate: string;
      location: string;
      callClient: string;
      description: string;
      copied: string;
      clientNote: string;
      internalNote: string;
      createdOn: string;
      lastEditedOn: string;
      byUser: string;
      clientModalTitle: string;
      locationModalTitle: string;
      openInMaps: string;
      noCustomFields: string;
      coordinates: string;
      shareLocation: string;
      sendToCrew: string;
      crewTextClient: string;
      crewTextDate: string;
      workersHeading: string;
      // Line items
      itemsHeadingProposal: string;
      itemsHeadingJob: string;
      noItems: string;
      colUnitPriceShort: string;
      autopriceBtn: string;
      autopriceVerify: string;
      autopriceNoMatch: string;
      autopriceAlreadyPriced: string;
      autopricePickTitle: string;
      autopricePickSubtitle: string;
      autopricePickApply: string;
      autopricePickSkip: string;
      measuredNote: string;
      tax: string;
      discount: string;
      totalEstimated: string;
      convertToInvoice: string;
      // Generate invoice modal
      genInvoiceTitle: string;
      summary: string;
      clientPrefix: string;
      itemsCountSingle: string;
      itemsCountPlural: string;
      draftStatusNote: string;
      createInvoiceBtn: string;
      draftExistsTitle: string;
      draftExistsHint: string;
      draftOption: string;
      draftMetaSingle: string;
      draftMetaPlural: string;
      newInvoiceOption: string;
      newInvoiceMeta: string;
      addToDraftBtn: string;
      addToDraftNote: string;
      // Delete confirmation modal
      deleteJobTitle: string;
      deleteJobConfirm: string;
      cancelJobBtn: string;
      archiveBtn: string;
      unarchiveBtn: string;
      cancelJobConfirm: string;
      deleteInvoiceWarning: string;
      deleting: string;
      deleteBtn: string;
      // Job photos (migration 051)
      photos: {
        heading: string;
        countLabel: string;
        addBtn: string;
        takePhoto: string;
        chooseFromLibrary: string;
        pastePhoto: string;
        pasteEmpty: string;
        empty: string;
        uploading: string;
        uploadError: string;
        deleteError: string;
        limitHit: string;
        deleteConfirm: string;
        viewerClose: string;
        // Create form: staged photos upload once the job is saved.
        pendingHint: string;
      };
    };
    new: {
      headingNewJob: string;
      headingNewProposal: string;
      headingEditJob: string;
      headingEditProposal: string;
      subtitleNewJob: string;
      subtitleNewProposal: string;
      subtitleEdit: string;
      generalInfo: string;
      titleLabelJob: string;
      titleLabelProposal: string;
      titlePlaceholder: string;
      clientLabel: string;
      clientPlaceholder: string;
      clientSearchPlaceholder: string;
      clientNoResults: string;
      clientNone: string;
      // Crew visibility toggle (migration 044). When OFF the job stays
      // private to office staff — used as the owner's scheduler so crew
      // doesn't see the full plan when work is split across teams.
      publishedToCrewLabel: string;
      publishedToCrewHint: string;
      privateBadge: string;
      publicBadge: string;
      issueDateLabel: string;
      expiryDateLabel: string;
      projectStartLabel: string;
      statusLabel: string;
      priorityLabel: string;
      descriptionLabel: string;
      descriptionPlaceholder: string;
      locationHeading: string;
      mapLinkLabel: string;
      mapLinkPlaceholder: string;
      mapLinkHint: string;
      coordinatesLabel: string;
      coordinatesPlaceholder: string;
      coordinatesInvalid: string;
      useMyLocation: string;
      gettingLocation: string;
      locationDenied: string;
      locationError: string;
      addressLabel: string;
      addressPlaceholder: string;
      cityLabel: string;
      cityPlaceholder: string;
      stateLabel: string;
      stateNone: string;
      scheduleHeading: string;
      allDayLabel: string;
      dateLabel: string;
      endDateLabel: string;
      endDateHint: string;
      dateFieldLabel: string;
      timeFieldLabel: string;
      estimatedHoursLabel: string;
      estimatedHoursPlaceholder: string;
      timeStartLabel: string;
      timeEndLabel: string;
      totalTimeLabel: string;
      totalHoursLabel: string;
      totalHoursAutoHint: string;
      totalHoursHint: string;
      outOfHoursNote: string;
      outOfHoursClosedNote: string;
      workersHeading: string;
      additionalWorkersLabel: string;
      workerNumberPlaceholder: string;
      addWorker: string;
      leadBadge: string;
      markAsLead: string;
      leadLabel: string;
      leadUnpaidHint: string;
      unpaidWorkersTitle: string;
      unpaidWorkersBody: string;
      unpaidAddBtn: string;
      unpaidLinkBtn: string;
      linkWorkerTitle: string;
      noHoursBadge: string;
      leadNone: string;
      crewLabel: string;
      driverLabel: string;
      driverNone: string;
      driverHoursLabel: string;
      driverHoursHint: string;
      workerSearchPlaceholder: string;
      workerNoResults: string;
      crewPlaceholder: string;
      crewSelectedCount: string;
      crewDoneBtn: string;
      itemsHeadingProposal: string;
      itemsHeadingJob: string;
      colType: string;
      colDescription: string;
      colQty: string;
      colUnitPrice: string;
      colTotal: string;
      itemTypeLabor: string;
      itemTypeMaterial: string;
      itemTypeEquipment: string;
      itemTypeOther: string;
      itemDescriptionPlaceholderProposal: string;
      itemDescriptionPlaceholderJob: string;
      subtotal: string;
      taxPercent: string;
      discountAmount: string;
      total: string;
      totalEstimated: string;
      notesHeading: string;
      clientNoteLabel: string;
      clientNotePlaceholder: string;
      internalNoteLabelProposal: string;
      internalNoteLabelJob: string;
      internalNotePlaceholderProposal: string;
      internalNotePlaceholderJob: string;
      workerNoteLabel: string;
      workerNotePlaceholder: string;
      errorTitleRequiredJob: string;
      errorTitleRequiredProposal: string;
      errorAtLeastOneItem: string;
      errorSaveGeneric: string;
      conflictTitle: string;
      conflictSoftHeading: string;
      conflictAllDay: string;
      conflictUntitled: string;
      conflictConfirmMessage: string;
      conflictSaveAnyway: string;
      conflictGoBack: string;
      submitCreateJob: string;
      submitCreateProposal: string;
    };
    actuals: {
      heading: string;
      subtitle: string;
      hoursWorkedLabel: string;
      hoursWorkedPlaceholder: string;
      saveBtn: string;
      markCompleteBtn: string;
      saveSuccess: string;
      saveError: string;
    };
    myJobs: {
      title: string;
      subtitle: string;
      emptyAll: string;
    };
  };
  employees: {
    title: string;
    summary: string;
    logHours: string;
    hoursLogged: string;
    addHours: string;
    hoursSearchPlaceholder: string;
    hoursNoResults: string;
    hoursThisPeriod: string;
    emptyHourTotals: string;
    deleteHoursConfirm: string;
    teamSearchPlaceholder: string;
    splitEmpty: string;
    viewActive: string;
    viewInactive: string;
    resultsCount: string;
    selectAllShort: string;
    selectedCountSingle: string;
    selectedCountPlural: string;
    bulkDelete: string;
    confirmDeleteBulk: string;
    filter: {
      button: string;
      status: string;
      active: string;
      inactive: string;
      access: string;
      accessYes: string;
      accessInvited: string;
      accessNo: string;
      overtime: string;
      yes: string;
      no: string;
      payType: string;
      role: string;
      city: string;
      state: string;
      empty: string;
      searchValue: string;
      clear: string;
    };
    /** Team list sort / group (Filters sheet + web filter bar). */
    view: {
      sort: { name: string; recent: string; payRate: string };
      dir: { az: string; za: string; newest: string; oldest: string; highest: string; lowest: string };
      group: { none: string; role: string; payType: string };
      more: string;
    };
    addBtn: string;
    deleteBtn: string;
    deleteConfirm: string;
    deactivateBtn: string;
    rosterRemoveBtn: string;
    createdOnLine: string;
    lastEditedOnLine: string;
    transferOwnershipBtn: string;
    transferOwnershipConfirm: string;
    transferOwnershipError: string;
    rosterAddBtn: string;
    rosterHint: string;
    reactivateBtn: string;
    tabs: {
      empleados: string;
      horas: string;
      historial: string;
      nomina: string;
    };
    inactiveBadge: string;
    roles: {
      owner: string;
      manager: string;
      worker: string;
    };
    payTypes: {
      hourly: string;
      salary: string;
      daily: string;
    };
    payRateUnit: {
      hourly: string;
      salary: string;
      daily: string;
    };
    payRateUnitShort: {
      hourly: string;
      salary: string;
      daily: string;
    };
    emptyEmployees: string;
    addFirst: string;
    emptyTimesheets: string;
    emptyPayroll: string;
    timesheetCols: {
      worker: string;
      date: string;
      hours: string;
      work: string;
    };
    payroll: {
      summaryHeading: string;
      colEmployee: string;
      colHours: string;
      colRate: string;
      colTotal: string;
      monthlyTotal: string;
      unknownWorker: string;
    };
    modal: {
      addTitle: string;
      editTitle: string;
      firstNameLabel: string;
      firstNamePlaceholder: string;
      lastNameLabel: string;
      lastNamePlaceholder: string;
      checkNameLabel: string;
      checkNamePlaceholder: string;
      checkNameHint: string;
      phoneLabel: string;
      phonePlaceholder: string;
      roleLabel: string;
      payTypeLabel: string;
      payRateLabel: string;
      overtimeLabel: string;
      overtimeThresholdLabel: string;
      overtimeMultiplierLabel: string;
      overtimeDefaultPlaceholder: string;
      /** One-line explainer above the two overtime boxes. {{hours}}/{{mult}} =
       *  the business defaults used when a box is left blank. */
      overtimeHint: string;
      /** Box placeholders showing the actual default: {{n}}. */
      overtimeHoursDefault: string;
      overtimeMultDefault: string;
      errorFirstNameRequired: string;
      requiredError: string;
      // New standard fields
      emailLabel: string;
      emailPlaceholder: string;
      birthdayLabel: string;
      hireDateLabel: string;
      addressLabel: string;
      addressPlaceholder: string;
      cityLabel: string;
      cityPlaceholder: string;
      stateLabel: string;
      stateNone: string;
      zipLabel: string;
      zipPlaceholder: string;
      emergencyContactHeading: string;
      emergencyNameLabel: string;
      emergencyNamePlaceholder: string;
      emergencyPhoneLabel: string;
      emergencyPhonePlaceholder: string;
      // Custom fields
      customFieldsHeading: string;
      noCustomFields: string;
      // Section headings inside the form
      basicInfoHeading: string;
      personalHeading: string;
      employmentHeading: string;
      // App access (login + role) managed from the person record
      appAccessHeading: string;
      appAccessNoneHint: string;
      appAccessEmailRequired: string;
      appAccessNoManage: string;
    };
    timesheetModal: {
      title: string;
      editTitle: string;
      employeeLabel: string;
      employeeManualOption: string;
      workerNameLabel: string;
      workerNamePlaceholder: string;
      dateLabel: string;
      hoursLabel: string;
      hoursPlaceholder: string;
      jobDescriptionLabel: string;
      jobDescriptionPlaceholder: string;
      errorHoursRequired: string;
      selectEmployee: string;
      errorEmployeeRequired: string;
    };
    history: {
      title: string;
      openBtn: string;
      empty: string;
      events: {
        hired: string;
        payChange: string;       // "Cambio de pago"
        roleChange: string;      // "Cambio de rol"
        terminated: string;
        rehired: string;
        note: string;
      };
      // Summaries — use {{from}}, {{to}}, etc. placeholders.
      payChangeSummary: string;          // "{{from}} → {{to}}"
      payChangeTypeSummary: string;      // "{{fromType}} → {{toType}}"
      roleChangeSummary: string;
      hiredSummary: string;              // "Iniciado como {{role}} · {{rate}}"
    };
  };
  inventory: {
    title: string;
    summary: string;
    summaryLowStock: string;
    addItem: string;
    lowStockBannerSingle: string;
    lowStockBannerPlural: string;
    lowStockBannerSuffix: string;
    lowStockBannerCta: string;
    filters: {
      all: string;
      lowStock: string;
    };
    searchPlaceholder: string;
    emptyNoMatch: string;
    emptyAll: string;
    addFirst: string;
    cols: {
      item: string;
      stock: string;
      unit: string;
      unitCost: string;
      actions: string;
    };
    itemMeta: {
      skuPrefix: string;
      minPrefix: string;
    };
    actions: {
      adjustStock: string;
    };
    confirmDelete: string;
    splitEmpty: string;
    scanFind: string;
    scanNotFound: string;
    detail: { stock: string; totalValue: string; minStock: string; lowStock: string; location: string };
    units: {
      unidad: string;
      pieza: string;
      kg: string;
      lb: string;
      metro: string;
      pie: string;
      litro: string;
      galon: string;
      caja: string;
      rollo: string;
      bolsa: string;
    };
    modal: {
      addTitle: string;
      editTitle: string;
      nameLabel: string;
      namePlaceholder: string;
      skuLabel: string;
      skuPlaceholder: string;
      categoryLabel: string;
      categoryPlaceholder: string;
      quantityLabel: string;
      unitLabel: string;
      unitCostLabel: string;
      lowStockThresholdLabel: string;
      errorNameRequired: string;
      errorSave: string;
      scanHint: string;
      cameraDenied: string;
      scanSku: string;
      generateSku: string;
    };
    adjustModal: {
      title: string;
      currentStock: string;
      addOption: string;
      removeOption: string;
      quantityLabel: string;
      quantityPlaceholder: string;
      errorInvalidQty: string;
    };
  };
  calendar: {
    title: string;
    newEvent: string;
    moreCount: string;
    /** Job bars at a glance: delayed status, same-lead overlap marker. */
    glance: { delayed: string; overlap: string; overlapsWith: string };
    noClient: string;
    today: string;
    views: {
      month: string;
      week: string;
      day: string;
    };
    agenda: {
      empty: string;
      emptyAdd: string;
      allDay: string;
      count: string;
    };
    availability: {
      button: string;
      title: string;
      hint: string;
      available: string;
      busy: string;
      noTeam: string;
    };
    eventTypes: {
      job: string;
      meeting: string;
      delivery: string;
      reminder: string;
      follow_up: string;
      other: string;
    };
    modal: {
      newEventTitle: string;
      editTitle: string;
      titleLabel: string;
      titlePlaceholder: string;
      typeLabel: string;
      allDayLabel: string;
      dateLabel: string;
      endDateLabel: string;
      timeStartLabel: string;
      timeEndLabel: string;
      locationLabel: string;
      locationPlaceholder: string;
      clientLabel: string;
      noClientOption: string;
      notesLabel: string;
      notesPlaceholder: string;
      saveBtn: string;
      closeBtn: string;
    };
  };
  workspaces: {
    switcherLabel: string;
    reorderHint: string;
    createBusiness: string;
    switchedToast: string;
    delegateBtn: string;
    delegateModalTitle: string;
    delegateChooseTarget: string;
    delegateConfirm: string;
    delegatedBadge: string;
    delegateSuccess: string;
    delegateError: string;
    delegateAlreadyDone: string;
    switchToTarget: string;
    delegatedFilterTab: string;
  };
  commissions: {
    title: string;
    subtitle: string;
    settingHeading: string;
    settingSubtitle: string;
    settingToggle: string;
    saveSuccess: string;
    saveError: string;
    itemLabel: string;
    itemHint: string;
    perUnit: string;
    flat: string;
    flatWord: string;
    commissionTo: string;
    nobody: string;
    breakdownEmpty: string;
    fixedAmountNote: string;
    override: string;
    overrideHint: string;
    waiting: string;
    owed: string;
    paid: string;
    totalsOwed: string;
    totalsWaiting: string;
    totalsPaidYear: string;
    totalsPaidIn: string;
    allTime: string;
    totalsPaidAll: string;
    filterAll: string;
    allCompanies: string;
    markPaid: string;
    markAllPaid: string;
    paidOnLabel: string;
    markPaidTitle: string;
    totalsUnpaid: string;
    viewByJob: string;
    viewByInvoice: string;
    notInvoiced: string;
    jobsCount: string;
    jobsCountOne: string;
    undoAll: string;
    undoAllConfirm: string;
    undoPaid: string;
    undoConfirm: string;
    paidOn: string;
    clientPaidOn: string;
    empty: string;
    emptyHint: string;
    actionError: string;
  };
  settings: {
    title: string;
    /** Personal display preferences (split view). */
    /** Ajustes → Correos: custom subject/body for every email the app writes. */
    emails: {
      title: string; subtitle: string;
      kinds: Record<'invoice' | 'reminder' | 'reminder_overdue' | 'proposal' | 'price_sheet' | 'policy', { name: string; hint: string }>;
      subjectLabel: string; bodyLabel: string; varsHint: string; policySubjectHint: string;
      custom: string; standard: string; reset: string; save: string; saved: string; saveError: string;
      /** "Send me a test": the draft with sample values, to the user's own Gmail. */
      testBtn: string; testSent: string; testNeedGmail: string; testFailed: string; testHint: string;
      /** Automatic payment-reminder emails (migration 289). */
      auto: {
        title: string; subtitle: string; enable: string;
        firstLabel: string; everyLabel: string; maxLabel: string; daysUnit: string; everyUnit: string;
        sendingFrom: string; needGmail: string; onlyNew: string;
        errGmail: string; errOther: string;
      };
    };
    display: { heading: string; splitView: string; splitViewHint: string; expand: string; backToSplit: string; fullPage: string };
    importHub: {
      subtitle: string;
      orderHint: string;
      step1Title: string;
      step1Desc: string;
      step2Title: string;
      step2Desc: string;
      step3Title: string;
      step3Desc: string;
      step4Title: string;
      step4Desc: string;
      step5Title: string;
      step5Desc: string;
      step6Title: string;
      step6Desc: string;
      step7Title: string;
      step7Desc: string;
      step8Title: string;
      step8Desc: string;
      recentTitle: string;
      recentEmpty: string;
      recNew: string;
      recUpdated: string;
      recExisted: string;
      recFailed: string;
      photos: {
        title: string;
        intro: string;
        pendingSummary: string;
        pendingByRef: string;
        noPending: string;
        chooseBtn: string;
        dropHint: string;
        matchedSummary: string;
        unmatchedTitle: string;
        unmatchedHint: string;
        uploadBtn: string;
        uploading: string;
        doneMsg: string;
        failedMsg: string;
        alreadyMsg: string;
        retryBtn: string;
        limitSkipped: string;
        clearBtn: string;
      };
    };
    tabs: {
      negocio: string;
      trabajos: string;
      clientes: string;
      empleados: string;
      precios: string;
      importar: string;
      facturas: string;
      facturaTema: string;
      cuenta: string;
      conexiones: string;
      equipo: string;
      actividad: string;
      tienda: string;
      navegacion: string;
      ubicaciones: string;
      correos: string;
    };
    priceSheet: {
      title: string;
      subtitle: string;
      addBtn: string;
      empty: string;
      nameLabel: string;
      namePlaceholder: string;
      categoryLabel: string;
      categoryPlaceholder: string;
      uncategorized: string;
      modeLabel: string;
      modePerUnit: string;
      modeFlat: string;
      unitLabel: string;
      unitPlaceholder: string;
      rateLabel: string;
      flatWord: string;
      stateRatesLabel: string;
      stateRatesHint: string;
      clientRatesLabel: string;
      clientRatesHint: string;
      addClientRate: string;
      clientPickPlaceholder: string;
      addStateRate: string;
      addAllStates: string;
      statePlaceholder: string;
      selectStatePlaceholder: string;
      searchPlaceholder: string;
      unitHint: string;
      noResults: string;
      inactiveBadge: string;
      deactivate: string;
      activate: string;
      duplicate: string;
      copySuffix: string;
      deleteConfirm: string;
      saveBtn: string;
      tiersTitle: string;
      tiersHint: string;
      addTier: string;
      tierNamePlaceholder: string;
      deleteTierConfirm: string;
      tierRatesLabel: string;
      matchTermsLabel: string;
      matchTermsHint: string;
      matchTermsPlaceholder: string;
      addonLabel: string;
      addonHint: string;
      addonBadge: string;
      addonInlineLabel: string;
      addonInlineHint: string;
      clientTierLabel: string;
      clientTierNone: string;
      generateBtn: string;
      /** Item detail view + price history (migration 258). */
      detail: {
        added: string;
        lastChanged: string;
        unchangedSinceAdded: string;
        noChangesSinceTracking: string;
        historyTitle: string;
        historyLoading: string;
        historyAdded: string;
        historyBaseline: string;
        historyChanged: string;
        by: string;
        none: string;
        editBtn: string;
        showAll: string;
        showLess: string;
      };
      /** Copy this price sheet to the user's other businesses (migration 242). */
      sync: {
        btn: string;
        title: string;
        subtitle: string;
        pickTargets: string;
        previewBtn: string;
        previewing: string;
        summary: string;
        clientCopied: string;
        clientSkipped: string;
        skippedHeading: string;
        skippedNone: string;
        skippedAmbiguous: string;
        skippedHint: string;
        /** Auto-sync (migration 259). */
        autoLabel: string;
        autoHint: string;
        autoSyncsFrom: string;
        autoIsSource: string;
        autoDone: string;
        autoOffFailed: string;
        autoPendingHint: string;
        previewAutoBtn: string;
        confirmAutoBtn: string;
        autoInSync: string;
        autoTurnedOff: string;
        syncedBanner: string;
        syncedBannerUnknown: string;
        stopSync: string;
        stopConfirm: string;
        matchedBy: string;
        howEmail: string;
        howPhone: string;
        howName: string;
        howCompany: string;
        showMatches: string;
        warning: string;
        confirmBtn: string;
        running: string;
        done: string;
        failed: string;
        back: string;
      };
      generateTitle: string;
      /** Price sheet PDF failed / timed out on mobile. */
      generateError: string;
      forClient: string;
      forState: string;
      selectClientPlaceholder: string;
      searchClientPlaceholder: string;
      noClientMatches: string;
      emailBtn: string;
      viewBtn: string;
      /** Heading of the "who gets this?" sheet, shown when emailing a
       *  state-mode sheet that has no client attached. */
      emailPickTitle: string;
      emailSubject: string;
      emailBody: string;
      /** Web: after the print dialog, a second click opens the email draft
       *  (browsers block opening Outlook/Mail without a fresh click). */
      emailDraftTitle: string;
      emailDraftBody: string;
      emailDraftOpen: string;
      emailDraftClose: string;
      generateForClientBtn: string;
      preparedFor: string;
      sheetTitle: string;
      additionalCharges: string;
      printBtn: string;
      generatedOn: string;
      allStatesLabel: string;
      genericSheet: string;
      customizeBtn: string;
      customizeTitle: string;
      accentColorLabel: string;
      designLabel: string;
      layoutHint: string;
      matchInvoice: string;
      accentLabel: string;
      accentReset: string;
      accentFromLayout: string;
      accentInvoiceNote: string;
      showLabel: string;
      showCompany: string;
      showContact: string;
      showDate: string;
      validEnable: string;
      validFor: string;
      validDaysUnit: string;
      footerNoteLabel: string;
      footerNotePlaceholder: string;
      sectionOrderLabel: string;
      sectionOrderHint: string;
      reorderSections: string; reorderHint: string; savingOrder: string;
      excludeSection: string; includeSection: string; sectionEmpty: string;
    };
    navigation: {
      subtitle: string;
      title: string;
      intro: string;
      inBarLabel: string;
      availableLabel: string;
      reorderHint: string;
      inicioLabel: string;
      masLabel: string;
      fixedBadge: string;
      maxNote: string;
      maxReached: string;
      minReached: string;
      savedError: string;
    };
    employeesSection: {
      title: string;
      subtitle: string;
      customFieldsSubtitle: string;
    };
    jobsSection: {
      title: string;
      subtitle: string;
    };
    invoicesSection: {
      title: string;
      subtitle: string;
    };
    crewMode: {
      heading: string;
      subtitle: string;
      saveBtn: string;
      saveSuccess: string;
      saveError: string;
    };
    itemTypes: {
      heading: string;
      subtitle: string;
      toggleLabel: string;
      saveSuccess: string;
      saveError: string;
    };
    crewFinderToggle: {
      heading: string;
      subtitle: string;
      toggleLabel: string;
      saveSuccess: string;
      saveError: string;
    };
    privateOnInvoice: {
      heading: string;
      subtitle: string;
      toggleLabel: string;
    };
    jobAlerts: {
      heading: string;
      subtitle: string;
      enabledLabel: string;
      enabledHint: string;
      levelsHeading: string;
      levelsEmpty: string;
      daysLabel: string;
      colorLabel: string;
      daysSuffixOne: string;
      daysSuffixMany: string;
      addLevelBtn: string;
      removeLevelLabel: string;
      overdueHeading: string;
      overdueSubtitle: string;
      overdueBadge: string;
      colors: {
        red: string;
        orange: string;
        yellow: string;
        blue: string;
        purple: string;
      };
      saveBtn: string;
      saveSuccess: string;
      saveError: string;
    };
    assignmentFieldsSection: {
      title: string;
      subtitle: string;
    };
    contactsStats: {
      heading: string;
      clientsLabel: string;
      contactsLabel: string;
      totalLabel: string;
      googleHint: string;
    };
    unsavedChangesTitle: string;
    unsavedChangesMessage: string;
    discardBtn: string;
    fieldTypes: {
      text: string;
      note: string;
      number: string;
      date: string;
      boolean: string;
      select: string;
    };
    pipelineSteps: {
      proposal: { label: string; description: string };
      sent: { label: string; description: string };
      accepted: { label: string; description: string };
      scheduled: { label: string; description: string };
      in_progress: { label: string; description: string };
      completed: { label: string; description: string };
      invoiced: { label: string; description: string };
    };
    business: {
      heading: string;
      subtitle: string;
      nameLabel: string;
      logoLabel: string;
      logoUploadBtn: string;
      logoChangeBtn: string;
      logoRemoveBtn: string;
      logoRemoveConfirm: string;
      logoUploading: string;
      logoError: string;
      logoSizeError: string;
      cropper: {
        title: string;
        hint: string;
        zoomLabel: string;
        autoFitBtn: string;
        resetBtn: string;
        applyBtn: string;
      };
      contactHeading: string;
      emailLabel: string;
      phoneLabel: string;
      websiteLabel: string;
      addressHeading: string;
      addressLabel: string;
      cityLabel: string;
      stateLabel: string;
      zipLabel: string;
      legalHeading: string;
      policyAgentsHeading: string;
      policyAgentsHint: string;
      coiAgentLabel: string;
      workcompAgentLabel: string;
      agentNameLabel: string;
      agentEmailLabel: string;
      workcompFallbackHint: string;
      taxIdLabel: string;
      licenseLabel: string;
      invoiceHeading: string;
      invoiceNotesLabel: string;
      invoiceNotesPlaceholder: string;
      operatingHoursHeading: string;
      operatingHoursSub: string;
      closedLabel: string;
      openTimeLabel: string;
      closeTimeLabel: string;
      days: {
        mon: string;
        tue: string;
        wed: string;
        thu: string;
        fri: string;
        sat: string;
        sun: string;
      };
      saveError: string;
      saveSuccess: string;
    };
    pipeline: {
      heading: string;
      subtitle: string;
      saveBtn: string;
      saveError: string;
      saveSuccess: string;
    };
    requiredFields: {
      heading: string;
      subtitle: string;
      saveBtn: string;
      saveError: string;
      saveSuccess: string;
    };
    invoices: {
      heading: string;
      subtitle: string;
      defaultLanguageLabel: string;
      defaultLanguageHint: string;
      emailDeliveryLabel: string;
      emailDeliveryHint: string;
      emailDeliveryPdf: string;
      emailDeliveryLink: string;
      emailDeliveryBoth: string;
      emailLinkMissingWarning: string;
      emailLinkUnusedWarning: string;
      dueDaysLabel: string;
      dueDaysHint: string;
      taxRateLabel: string;
      taxRateHint: string;
      qtyFieldLabel: string;
      qtyFieldHint: string;
      qtyFieldNone: string;
      startNumberLabel: string;
      startNumberHint: string;
      notesLabel: string;
      notesPlaceholder: string;
      emailHeading: string;
      emailSubtitle: string;
      emailSubjectLabel: string;
      emailBodyLabel: string;
      emailVarsHint: string;
      saveError: string;
      saveSuccess: string;
      confirmDeleteField: string;
      design: {
        title: string;
        subtitle: string;
        defaultLanguage: string;
        defaultLanguageHint: string;
        layout: string;
        layoutModes: { structured: string; freeform: string };
        builderHint: string;
        builderMobileHint: string;
        preset: string;
        presets: Record<string, string>;
        presetGroups: Record<string, string>;
        browseThemes: string;
        themesTitle: string;
        useTheme: string;
        currentTheme: string;
        archetype: string;
        archetypeHint: string;
        archetypes: Record<string, string>;
        accent: string;
        font: string;
        fonts: Record<string, string>;
        density: string;
        densities: { comfortable: string; compact: string };
        showLogo: string;
        logoSize: string;
        logoSizes: { sm: string; md: string; lg: string };
        sections: string;
        sectionNames: {
          header: string; billTo: string; lineItems: string; totals: string;
          customFields: string; notes: string; paymentInstructions: string; footer: string;
        };
        columns: string;
        columnNames: { qty: string; rate: string; total: string };
        textBlocks: string;
        headerNote: string;
        paymentInstructionsField: string;
        footerField: string;
        preview: string;
        elements: {
          addText: string;
          addField: string;
          addLogo: string;
          addShape: string;
          addIcon: string;
          shapeKinds: { rectangle: string; ellipse: string };
          fillColor: string;
          opacity: string;
          cornerRadius: string;
          selectField: string;
          textContent: string;
          fontSize: string;
          color: string;
          align: string;
          deleteEl: string;
          empty: string;
        };
        decoration: string;
        decorations: { none: string; corners: string; wave: string; arc: string };
        pageTint: string;
        fields: {
          businessName: string; businessContact: string; invoiceTitle: string;
          invoiceNumber: string; status: string; issueDate: string; dueDate: string;
          billToLabel: string; billToName: string; billToContact: string; lineItems: string;
          subtotal: string; tax: string; total: string; notes: string; paymentInstructions: string;
          headerNote: string; footer: string;
        };
        elementFont: string;
        undo: string;
        redo: string;
        copyTheme: string;
        copyThemeTitle: string;
        blankTheme: string;
      };
    };
    customFields: {
      heading: string;
      subtitle: string;
      addBtn: string;
      emptyState: string;
      requiredBadge: string;
      addModalTitle: string;
      editModalTitle: string;
      fieldNameLabel: string;
      fieldNamePlaceholder: string;
      fieldNameLabelEs: string;
      fieldNameLabelEn: string;
      translationHint: string;
      keyLabel: string;
      fieldTypeLabel: string;
      optionsLabel: string;
      optionsHint: string;
      optionsPlaceholder: string;
      requiredToggleLabel: string;
      integerOnlyToggleLabel: string;
      integerOnlyHint: string;
      thousandsToggleLabel: string;
      thousandsHint: string;
      multiToggleLabel: string;
      multiHint: string;
      addFieldBtn: string;
      updateFieldBtn: string;
      errorNameRequired: string;
      errorDuplicate: string;
      errorSave: string;
      confirmDelete: string;
    };
    account: {
      /** In-app account + business deletion (App Store 5.1.1(v), migration 230). */
      danger: {
        heading: string;
        deleteAccount: string;
        deleteAccountBody: string;
        deleteBusiness: string;
        deleteBusinessBody: string;
        blockedTitle: string;
        blockedBody: string;
        blockedMember: string;
        /** Dismiss on the BLOCKED panel — nothing was started, so not "cancel". */
        blockedDismiss: string;
        confirmTitle: string;
        confirmBody: string;
        confirmBusinessBody: string;
        typeToConfirm: string;
        confirmWord: string;
        confirmBtn: string;
        cancelBtn: string;
        scheduled: string;
        scheduledBusiness: string;
        failed: string;
        pendingTitle: string;
        pendingBody: string;
        pendingBusinessBanner: string;
        /** Owner-only action on that banner — the only way to cancel a
         *  scheduled business deletion from inside the app. */
        restoreBusinessBtn: string;
        restoreBusinessFailed: string;
        restoreBtn: string;
        restoreNote: string;
        signOutBtn: string;
        /** Escape hatch on the paywall: a user who declines to pay must still
         *  be able to delete their data without buying a plan first. */
        paywallLink: string;
        paywallHint: string;
      };
      heading: string;
      subtitle: string;
      emailLabel: string;
      roleLabel: string;
      firstNameLabel: string;
      lastNameLabel: string;
      saveNameBtn: string;
      nameSaveSuccess: string;
      nameSaveError: string;
      businessesHeading: string;
      businessesSubtitle: string;
      businessesEmpty: string;
      logoutConfirm: string;
    };
    language: {
      heading: string;
      subtitle: string;
      label: string;
      savedNote: string;
      /** "Follow the phone's language" option — see LanguageSection. */
      autoOption: string;
      autoHint: string;
    };
    password: {
      heading: string;
      subtitle: string;
      currentPasswordLabel: string;
      currentPasswordPlaceholder: string;
      newPasswordLabel: string;
      newPasswordPlaceholder: string;
      showPassword: string;
      hidePassword: string;
      saveBtn: string;
      errorMinLength: string;
      errorWeak: string;
      errorPwned: string;
      errorSamePassword: string;
      errorCurrentRequired: string;
      errorCurrentWrong: string;
      errorPrefix: string;
      requirementsHint: string;
      successMsg: string;
    };
    support: {
      heading: string;
      subtitle: string;
      contactBtn: string;
      /** Shake-to-report (241): manual entry point + the opt-out. */
      bugHeading: string;
      bugBody: string;
      bugBtn: string;
      shakeToggle: string;
      shakeToggleHint: string;
      emailSubject: string;
      noMailApp: string;
      /** Legal links, shown with support so there is one place to find them
       *  from inside the app (App Review looks for exactly this). */
      legalHeading: string;
      privacy: string;
      terms: string;
      accessibility: string;
      legalHint: string;
    };
    google: {
      heading: string;
      subtitle: string;
      // The connection is PER BUSINESS (migration 031) — this line shows
      // which business the card is checking so "disconnected" on one device
      // vs "connected" on another is explainable (different active business).
      scopeNote: string;
      // Shown when the status check itself failed (missing API config or
      // network error) — distinct from a real "disconnected" answer.
      statusCheckError: string;
      connectBtn: string;
      reconnectBtn: string;
      /** Send-from-Gmail row (migration 286). */
      gmailTitle: string;
      gmailHint: string;
      gmailSendingFrom: string;
      gmailConnectBtn: string;
      /** Business sending account (migration 287). */
      gmailBusinessToggle: string;
      gmailBusinessToggleHint: string;
      gmailBusinessActive: string;
      gmailBusinessReconnect: string;
      contactsSyncLabel: string;
      contactsSyncHint: string;
      contactsConnectBtn: string;
      connectBothBtn: string;
      onlyContactsBtn: string;
      onlyGmailBtn: string;
      contactsOff: string;
      turnOffBtn: string;
      disconnectAllBtn: string;
      disconnectAllHint: string;
      disconnectBtn: string;
      forceSyncBtn: string;
      connected: string;
      disconnected: string;
      reconnectNeeded: string;
      contactGroupLabel: string;
      contactGroupNoneOption: string;
      lastSyncedAt: string;
      lastSyncError: string;
      connectError: string;
      cancelled: string;
      disconnectTitle: string;
      disconnectBody: string;
      disconnectCountGeneric: string;
      disconnectCountWithNumber: string;
      disconnectKeepBtn: string;
      disconnectDeleteBtn: string;
      backfillTitle: string;
      backfillBody: string;
      backfillSyncBtn: string;
      backfillSkipBtn: string;
      backfillProgress: string;
      backfillDoneTitle: string;
      backfillDoneBody: string;
      backfillFailedToast: string;
      templateTitle: string;
      templateHint: string;
      templatePlaceholder: string;
      templateAvailable: string;
      templateSaveBtn: string;
      templateSaving: string;
      templateSaved: string;
      templateSaveError: string;
      templateReapplyBtn: string;
      templateReapplyEmpty: string;
      templateReapplyConfirmTitle: string;
      templateReapplyConfirmBody: string;
      templateReapplyConfirmBtn: string;
    };
    team: {
      heading: string;
      subtitle: string;
      membersHeading: string;
      invitesHeading: string;
      inviteBtn: string;
      inviteModalTitle: string;
      emailLabel: string;
      emailPlaceholder: string;
      roleLabel: string;
      sendInviteBtn: string;
      sending: string;
      copyLinkBtn: string;
      linkCopied: string;
      pendingBadge: string;
      expiredBadge: string;
      acceptedBadge: string;
      revokeBtn: string;
      removeBtn: string;
      verComoBtn: string;
      verComoNotAllowed: string;
      verComoNotMember: string;
      verComoOtherBusiness: string;
      verComoFailed: string;
      changeRoleBtn: string;
      youSuffix: string;
      ownerSuffix: string;
      noMembersYet: string;
      noPendingInvites: string;
      inviteSentToast: string;
      inviteFailedToast: string;
      /** The invite row was created but the EMAIL did not go out. Delivery is
       *  non-fatal in the API, so without this the admin cannot tell a sent
       *  invite from a silently undelivered one. */
      inviteEmailFailed: string;
      confirmRemove: string;
      confirmRevoke: string;
      errorInviteSelf: string;
      errorAlreadyMember: string;
      errorSeatLimit: string;
      errorAlreadyInvited: string;
    };
    activity: {
      heading: string;
      subtitle: string;
      emptyState: string;
      loadMore: string;
      unknownUser: string;
      searchPlaceholder: string;
      noResults: string;
      timeJustNow: string;
      timeMinutesAgo: string;
      timeHoursAgo: string;
      timeDaysAgo: string;
    };
    store: {
      heading: string;
      subtitle: string;
      statusAvailable: string;
      statusComingSoon: string;
      enabledBadge: string;
      enable: string;
      disable: string;
      // Confirmation dialog when toggling. {{name}} is replaced with the
      // localized module name.
      enableConfirmTitle: string;
      enableConfirmBody: string;
      disableConfirmTitle: string;
      disableConfirmBody: string;
      searchPlaceholder: string;
      categoryAll: string;
      categoryTools: string;
      categoryIndustry: string;
      noResults: string;
      /** Single placeholder card shown in place of the individual
       *  coming-soon modules (see AddonStoreScreen). Naming unbuilt
       *  modules promises things we may never ship. */
      moreComingTitle: string;
      moreComingBody: string;
    };
  };
  modules: {
    placeholder: {
      heading: string;
      body: string;
    };
    /** Shown when a module's own screen crashes — the rest of the app is fine. */
    crash: {
      title: string;
      body: string;
      retry: string;
      details: string;
    };
    list: {
      map: { name: string; description: string };
      mechanic: { name: string; description: string };
      salon: { name: string; description: string };
      landscaping: { name: string; description: string };
      restaurant: { name: string; description: string };
      cleaning: { name: string; description: string };
      construction: { name: string; description: string };
      rentals: { name: string; description: string };
      loyalty: { name: string; description: string };
      trainer: { name: string; description: string };
      files: { name: string; description: string };
      fundraising: { name: string; description: string };
      equipment: { name: string; description: string };
      inventory: { name: string; description: string };
      wedding: { name: string; description: string };
      dealership: { name: string; description: string };
      messaging: { name: string; description: string };
    };
    // Messaging (SMS) module UI strings.
    messaging: {
      title: string;
      subtitle: string;
      connectTitle: string;
      providerLabel: string;
      providerHint: string;
      twilio: string;
      clicksend: string;
      accountSidLabel: string;
      authTokenLabel: string;
      usernameLabel: string;
      apiKeyLabel: string;
      fromNumberLabel: string;
      fromNumberHint: string;
      saveBtn: string;
      verifying: string;
      connected: string;
      connectedVia: string;
      fromShown: string;
      change: string;
      disconnect: string;
      composeTitle: string;
      clientLabel: string;
      selectClient: string;
      manualNumber: string;
      toLabel: string;
      toPlaceholder: string;
      messageLabel: string;
      messagePlaceholder: string;
      sendBtn: string;
      sending: string;
      sentToast: string;
      onlyWriters: string;
      notConfigured: string;
      errors: {
        invalid_credentials: string;
        missing_credentials: string;
        not_configured: string;
        network_error: string;
        generic: string;
      };
    };
    // Map-specific UI strings — layer toggles, pin popups, geocoding
    // progress. Lives under `modules` because it's owned by the map
    // module, not core settings.
    map: {
      /** Shown in place of the map when Google Maps can't load (web). */
      loadError: {
        title: string;
        keyRejected: string;
        scriptFailed: string;
      };
      layers: {
        clients: string;
        jobs: string;
        employees: string;
      };
      // Search + layer-toggle hint
      searchPlaceholder: string;
      searchNoResults: string;
      searchResultsCount: string;
      placeNoPins: string;
      placeSearching: string;
      layerToggleHint: string;
      resetView: string;
      // Status footer / empty states
      noPinsYet: string;
      geocodeMissing: string;
      geocodeRunning: string;
      geocodeDone: string;
      geocodeProgress: string;
      geocodeBreakdown: string;
      geocodeBreakdownNoAddress: string;
      geocodeBreakdownUnresolved: string;
      geocodeBreakdownPending: string;
      geocodeNoneLeft: string;
      // Unresolved-clients list modal (opened from the banner)
      geocodeListTitle: string;
      geocodeListSectionNoAddress: string;
      geocodeListSectionUnresolved: string;
      geocodeListSectionPending: string;
      geocodeListEmpty: string;
      geocodeListNoAddressHint: string;
      geocodeListUnresolvedHint: string;
      geocodeListRetryBtn: string;
      geocodeListOpenClient: string;
      geocodeListUnnamed: string;
      geocodeIgnoreBtn: string;
      geocodeRestoreBtn: string;
      ignoredSectionTitle: string;
      ignoredSectionSubtitle: string;
      // Outreach mode — dims + ✓ clients contacted within outreachDays.
      outreachModeOn: string;       // toggle label when off (tap to enable)
      outreachModeOff: string;      // toggle label when on (tap to disable)
      outreachModeBadge: string;    // banner shown on the map when on ({{days}})
      outreachDaysLabel: string;    // settings row title
      outreachDaysSubtitle: string; // settings row subtitle
      outreachDaysValue: string;    // stepper value label ({{days}})
      // Settings sheet
      settingsTitle: string;
      mapTypeLabel: string;
      mapTypeStandard: string;
      mapTypeSatellite: string;
      mapTypeHybrid: string;
      mapTypeTerrain: string;
      clusteringLabel: string;
      clusteringSubtitle: string;
      pinSizeLabel: string;
      pinSizeSmall: string;
      pinSizeMedium: string;
      pinSizeLarge: string;
      pinRulesHeading: string;
      pinRulesSubtitle: string;
      pinLayerClients: string;
      pinLayerJobs: string;
      pinLayerEmployees: string;
      defaultStyleLabel: string;
      colorByFieldLabel: string;
      noFieldOption: string;
      addRuleBtn: string;
      rulesEmpty: string;
      ruleValueLabel: string;
      ruleValuePlaceholder: string;
      // (Legacy shape names — kept for callers still importing them.)
      pinShapePin: string;
      pinShapeCircle: string;
      pinShapeSquare: string;
      pinShapeTriangle: string;
      pinShapeStar: string;
      // New picker UI
      modeLabel: string;
      modeNoRule: string;
      modeCustom: string;
      applyRuleToLabel: string;
      ruleFieldPlaceholder: string;
      editStylePinHint: string;
      stylePickerTitle: string;
      colorLabel: string;
      iconColorLabel: string;
      iconLabel: string;
      iconCategories: {
        location: string;
        buildings: string;
        agriculture: string;
        weather: string;
        tools: string;
        vehicles: string;
        people: string;
        status: string;
        commerce: string;
        tech: string;
      };
      iconSearchPlaceholder: string;
      iconSearchNoResults: string;
      // Rule match-count chip (shown above each rule row)
      ruleMatchCount: string;
      ruleMatchCountSingle: string;
      ruleMatchCountZero: string;
      // Rule operator picker labels
      operatorEquals: string;
      operatorNotEquals: string;
      operatorHasValue: string;
      operatorContains: string;
      operatorGt: string;
      operatorGte: string;
      operatorLt: string;
      operatorLte: string;
      anyValuePlaceholder: string;
      // Hide-pins toggle
      ruleHideTooltip: string;
      ruleHiddenCount: string;
      ruleHiddenCountSingle: string;
      ruleOrderNote: string;
      saveBtn: string;
      saveSuccess: string;
      saveError: string;
      // Pin popup
      openRecord: string;
      noClient: string;
      noAddress: string;
      assignedToJob: string;
      // Weather (alpha — gated by business id)
      weather: {
        sectionTitle: string;
        sectionSubtitle: string;
        enabledLabel: string;
        enabledSubtitle: string;
        retentionLabel: string;
        retentionSubtitle: string;
        proximityRadiusLabel: string;
        proximityRadiusSubtitle: string;
        focusModeOn: string;     // toggle label when off (tap to enable)
        focusModeOff: string;    // toggle label when on (tap to disable)
        focusModeBadge: string;  // pill shown on the map when focus is on
        excludedStatesLabel: string;
        excludedStatesPlaceholder: string;
        eventsHeading: string;
        eventsSubtitle: string;
        addEventBtn: string;
        eventsEmpty: string;
        eventNameLabel: string;
        eventNamePlaceholder: string;
        eventPickerTitle: string;
        eventPickerSearchPlaceholder: string;
        eventPickerNoResults: string;
        eventCategories: {
          severe: string;
          wind: string;
          flood: string;
          winter: string;
          temperature: string;
          tropical: string;
          fire: string;
          tsunami: string;
          general: string;
        };
        minWindLabel: string;
        minWindHint: string;
        layerName: string;
        layerToggleHint: string;
        refreshingNow: string;
        refreshLastAt: string;
        refreshError: string;
        alertCount: string;
        alertCountSingle: string;
        alertCountZero: string;
        pinPopupExpires: string;
        pinPopupArea: string;
        pinPopupSeverity: string;
        pinPopupOpenNws: string;
        // Per-field labels in the alert detail popup
        pinPopupHeadline: string;
        pinPopupEvent: string;
        pinPopupCity: string;
        pinPopupState: string;
        pinPopupStarts: string;
        pinPopupEnds: string;
        pinPopupSent: string;
        pinPopupAdded: string;
        pinPopupDescription: string;
        // List of other alerts at the same location (shown when a county
        // has multiple alerts cached). Tapping one swaps the popup detail.
        pinPopupOtherAlerts: string;
        saveBtn: string;
        saveSuccess: string;
        saveError: string;
      };
    };
    // Equipment module — list, detail/edit form, photo gallery.
    equipment: {
      title: string;
      subtitle: string;
      countTotal: string;
      addBtn: string;
      searchPlaceholder: string;
      emptyTitle: string;
      emptyHint: string;
      unassignedBadge: string;
      paidOffBadge: string;
      loanBadge: string;
      plateExpiresSoon: string;
      splitEmpty: string;
      plateExpired: string;
      mileageUnit: string;
      addTitle: string;
      editTitle: string;
      basicInfoHeading: string;
      registrationHeading: string;
      ownershipHeading: string;
      assignmentHeading: string;
      photosHeading: string;
      nameLabel: string;
      namePlaceholder: string;
      typeLabel: string;
      typePlaceholder: string;
      typeSuggestions: {
        truck: string;
        car: string;
        van: string;
        semi: string;
        trailer: string;
        skidLoader: string;
        tractor: string;
        generator: string;
        other: string;
      };
      makeLabel: string;
      makePlaceholder: string;
      modelLabel: string;
      modelPlaceholder: string;
      yearLabel: string;
      yearPlaceholder: string;
      colorLabel: string;
      colorPlaceholder: string;
      vinLabel: string;
      vinPlaceholder: string;
      mileageLabel: string;
      mileagePlaceholder: string;
      plateNumberLabel: string;
      plateNumberPlaceholder: string;
      plateExpirationLabel: string;
      paidOffLabel: string;
      loanLenderLabel: string;
      loanLenderPlaceholder: string;
      assignedToLabel: string;
      assignedToNone: string;
      notesLabel: string;
      notesPlaceholder: string;
      photoEmpty: string;
      photoAddBtn: string;
      photoTakeBtn: string;
      photoLibraryBtn: string;
      photoUploading: string;
      photoUploadError: string;
      photoDeleteConfirm: string;
      photoLimitHit: string;
      saveSuccess: string;
      saveError: string;
      deleteBtn: string;
      deleteConfirmTitle: string;
      deleteConfirmMsg: string;
      renewBtn: string;
      renewSaveError: string;
      nameRequiredError: string;
      assignedToSearch: string;
      selectNoResults: string;
      scanVinHint: string;
      scanPermissionDenied: string;
      valueLabel: string;
      valuePlaceholder: string;
      loanAmountLabel: string;
      loanAmountPlaceholder: string;
      detailTitle: string;
      editBtn: string;
      createdLabel: string;
      updatedLabel: string;
      setCoverBtn: string;
      coverBadge: string;
      viewAllPhotos: string;
      serialNumberLabel: string;
      serialNumberPlaceholder: string;
      insuranceHeading: string;
      insuranceCarrierLabel: string;
      insuranceCarrierPlaceholder: string;
      insurancePolicyLabel: string;
      insurancePolicyPlaceholder: string;
      insuranceAgentLabel: string;
      insuranceAgentPlaceholder: string;
      insuranceAgentPhoneLabel: string;
      insuranceAgentPhonePlaceholder: string;
      insuranceExpirationLabel: string;
      insuranceExpired: string;
      insuranceExpiresSoon: string;
      purchaseDateLabel: string;
      warrantyExpirationLabel: string;
      locationLabel: string;
      locationPlaceholder: string;
      groups: {
        button: string;
        title: string;
        none: string;
        lead: string;
        type: string;
        property: string;
        expiration: string;
        unassigned: string;
        noType: string;
        paid: string;
        financed: string;
        expired: string;
        expiringSoon: string;
        valid: string;
        noPlate: string;
      };
      filters: {
        title: string;
        all: string;
        plateExpired: string;
        plateExpiring: string;
        policyExpired: string;
        policyExpiring: string;
      };
      /** Sort / assignment / expiration section (Filters sheet + web bar). */
      view: {
        sort: { name: string; recent: string; plate: string; policy: string };
        dir: { az: string; za: string; newest: string; oldest: string; soonest: string; latest: string };
        expirations: string;
        assignment: string;
        assigned: { any: string; assigned: string; unassigned: string };
      };
    };
    rentals: {
      title: string;
      subtitle: string;
      saveError: string;
      tabs: { overview: string; properties: string; tenants: string };
      propertiesCount: string;
      searchPlaceholder: string;
      addProperty: string;
      editProperty: string;
      deleteConfirmTitle: string;
      deleteConfirmBody: string;
      emptyTitle: string;
      emptyHint: string;
      propertyForm: {
        nameLabel: string;
        namePlaceholder: string;
        addressLabel: string;
        cityLabel: string;
        stateLabel: string;
        zipLabel: string;
        typeLabel: string;
        unitCountLabel: string;
        unitCountHint: string;
        purchaseDateLabel: string;
        purchasePriceLabel: string;
        notesLabel: string;
        statusLabel: string;
        branchLabel: string;
      };
      propertyTypes: { house: string; duplex: string; apartment: string; commercial: string; land: string; other: string };
      propertyStatus: { active: string; inactive: string };
      photos: {
        heading: string;
        addBtn: string;
        takePhoto: string;
        chooseFromLibrary: string;
        pastePhoto: string;
        pasteEmpty: string;
        uploading: string;
        limitHit: string;
        uploadError: string;
        deleteConfirm: string;
        setCoverBtn: string;
        coverBadge: string;
        categoryLabel: string;
        catGeneral: string;
        catBefore: string;
        catAfter: string;
      };
      detailTabs: { overview: string; leases: string; ledger: string; expenses: string; maintenance: string; photos: string };
      tenants: {
        title: string;
        addBtn: string;
        editTitle: string;
        empty: string;
        deleteConfirmTitle: string;
        deleteConfirmBody: string;
        copyFromClient: string;
        activeLease: string;
        detail: {
          contactHeading: string;
          emergencyHeading: string;
          notesHeading: string;
          leasesHeading: string;
          noLeases: string;
          statLeases: string;
          statTotalPaid: string;
          statBalance: string;
          addedOn: string;
          editedOn: string;
        };
        form: {
          firstNameLabel: string;
          lastNameLabel: string;
          phoneLabel: string;
          emailLabel: string;
          emergencyNameLabel: string;
          emergencyPhoneLabel: string;
          emergencyRelationLabel: string;
          emergencyRelationPlaceholder: string;
          notesLabel: string;
        };
      };
      leases: {
        title: string;
        addBtn: string;
        editTitle: string;
        empty: string;
        endBtn: string;
        renewBtn: string;
        renewTitle: string;
        endConfirmTitle: string;
        endConfirmBody: string;
        deleteConfirmTitle: string;
        deleteConfirmBody: string;
        monthToMonth: string;
        endsInDays: string;
        endedBadge: string;
        depositHeading: string;
        depositHeld: string;
        depositReturned: string;
        depositWithheldLabel: string;
        depositNoteLabel: string;
        depositNotePlaceholder: string;
        returnDepositBtn: string;
        returnDepositTitle: string;
        returnDateLabel: string;
        undoReturnBtn: string;
        signHeading: string;
        signedBadge: string;
        unsignedBadge: string;
        signLinkBtn: string;
        copyLinkBtn: string;
        linkCopied: string;
        signInPersonBtn: string;
        viewSignatureBtn: string;
        signedBy: string;
        signPadHint: string;
        signerNameLabel: string;
        signSubmitBtn: string;
        expiredBadge: string;
        form: {
          tenantLabel: string;
          tenantPlaceholder: string;
          unitLabel: string;
          unitPlaceholder: string;
          startLabel: string;
          endLabel: string;
          endHint: string;
          rentLabel: string;
          dueDayLabel: string;
          dueDayHint: string;
          lateFeeHeading: string;
          lateFeeAmountLabel: string;
          lateFeeGraceLabel: string;
          lateFeeGraceHint: string;
          lateFeeSinceHint: string;
          prorateLabel: string;
          prorateHint: string;
          depositLabel: string;
          notesLabel: string;
        };
        docs: {
          heading: string;
          addBtn: string;
          empty: string;
          uploading: string;
          tooLarge: string;
          limitHit: string;
          deleteConfirm: string;
        };
      };
      ledger: {
        title: string;
        balanceLabel: string;
        markAllPaidBtn: string;
        markAllConfirmTitle: string;
        markAllConfirmBody: string;
        unmarkAllPaidBtn: string;
        unmarkAllConfirmTitle: string;
        unmarkAllConfirmBody: string;
        depositLabel: string;
        statusPaid: string;
        statusPartial: string;
        statusUnpaid: string;
        statusLate: string;
        daysLate: string;
        recordPaymentBtn: string;
        editChargeTitle: string;
        chargeAmountLabel: string;
        noCharges: string;
        paidOfAmount: string;
        kindRent: string;
        kindLateFee: string;
        kindOther: string;
        addChargeBtn: string;
        addChargeTitle: string;
        chargeKindLabel: string;
        chargeDueLabel: string;
        chargeNoteLabel: string;
        chargeNotePlaceholder: string;
        waiveBtn: string;
        waiveConfirmTitle: string;
        waiveConfirmBody: string;
        waivedBadge: string;
        deleteChargeConfirmTitle: string;
        deleteChargeConfirmBody: string;
        autoLateFeeNote: string;
      };
      payments: {
        recordTitle: string;
        editTitle: string;
        amountLabel: string;
        fullAmountBtn: string;
        methodLabel: string;
        methodPlaceholder: string;
        dateLabel: string;
        photoLabel: string;
        addPhoto: string;
        changePhoto: string;
        removePhoto: string;
        noteLabel: string;
        recordBtn: string;
        deleteConfirmTitle: string;
        deleteConfirmBody: string;
      };
      expenses: {
        title: string;
        addBtn: string;
        editTitle: string;
        empty: string;
        totalLabel: string;
        deleteConfirmTitle: string;
        deleteConfirmBody: string;
        fromMaintenance: string;
        form: {
          dateLabel: string;
          amountLabel: string;
          categoryLabel: string;
          vendorLabel: string;
          vendorPlaceholder: string;
          noteLabel: string;
          receiptLabel: string;
          addReceipt: string;
          changeReceipt: string;
          removeReceipt: string;
        };
        categories: {
          repairs: string;
          utilities: string;
          property_tax: string;
          insurance: string;
          mortgage: string;
          hoa: string;
          management: string;
          other: string;
        };
      };
      maintenance: {
        title: string;
        addBtn: string;
        editTitle: string;
        empty: string;
        deleteConfirmTitle: string;
        deleteConfirmBody: string;
        statusOpen: string;
        statusInProgress: string;
        statusDone: string;
        createExpenseToggle: string;
        createExpenseHint: string;
        form: {
          titleLabel: string;
          titlePlaceholder: string;
          descriptionLabel: string;
          statusLabel: string;
          reportedLabel: string;
          completedLabel: string;
          costLabel: string;
          fixedByLabel: string;
          fixedByPlaceholder: string;
          employeeLabel: string;
        };
      };
      overview: {
        monthTitle: string;
        collectedLabel: string;
        outstandingLabel: string;
        overdueLabel: string;
        occupancyLabel: string;
        occupiedOf: string;
        incomeLabel: string;
        expensesLabel: string;
        netLabel: string;
        noLeases: string;
        propertyColumn: string;
        tenantColumn: string;
        rentColumn: string;
        statusColumn: string;
        todayBtn: string;
        billedLabel: string;
        overdueAmountLabel: string;
        depositsHeldLabel: string;
        ytdHeading: string;
        ytdIncomeLabel: string;
        ytdExpensesLabel: string;
        ytdNetLabel: string;
        trendHeading: string;
        trendHint: string;
        agingHeading: string;
        agingCurrent: string;
        aging1_30: string;
        aging31_60: string;
        aging60plus: string;
        agingTotal: string;
        agingEmpty: string;
        attentionHeading: string;
        expiringSoon: string;
        vacantUnits: string;
        monthToMonth: string;
        allGood: string;
        propertiesHeading: string;
        unitsColumn: string;
        rentRollColumn: string;
        collectedColumn: string;
        outstandingColumn: string;
        ytdNetColumn: string;
        exportCsvBtn: string;
        statementBtn: string;
        statementTitle: string;
        statementIncomeHeading: string;
        statementExpensesHeading: string;
        statementCategoryColumn: string;
        statementAmountColumn: string;
        statementTotalIncome: string;
        statementTotalExpenses: string;
        statementNet: string;
        statementGeneratedOn: string;
      };
    };
  };
  assistant: {
    title: string;
    subtitle: string;
    /** Explicit consent before Ami sends data to third-party AI (5.1.2(i)). */
    consent: {
      title: string;
      intro: string;
      sends: string;
      providers: string;
      notTraining: string;
      changeLater: string;
      allow: string;
      decline: string;
      settingTitle: string;
      settingHint: string;
      settingOn: string;
      settingOff: string;
      settingUnasked: string;
    };
    placeholder: string;
    send: string;
    listening: string;
    micUnavailable: string;
    thinking: string;
    editingHint: string;
    emptyTitle: string;
    emptyState: string;
    suggestion1: string;
    suggestion2: string;
    suggestion3: string;
    draftTitle: string;
    updateTitle: string;
    updated: string;
    invoiceUpdateTitle: string;
    actionTitle: string;
    done: string;
    viewClient: string;
    undone: string;
    nothingToUndo: string;
    invoiceUpdated: string;
    viewInvoice: string;
    timeLabel: string;
    allDayLabel: string;
    confirm: string;
    confirming: string;
    created: string;
    viewJob: string;
    unresolvedClient: string;
    errorMsg: string;
    clientLabel: string;
    dateLabel: string;
    hoursLabel: string;
    crewLabel: string;
    leadBadge: string;
    driverLabel: string;
    notesLabel: string;
    newChat: string;
    callButton: string;
    callListening: string;
    callThinking: string;
    callSpeaking: string;
    callInterrupt: string;
    callThinkingHint: string;
    callConnecting: string;
    callEnd: string;
    callHint: string;
    callMinimize: string;
    callExpand: string;
    callMute: string;
    liveMute: string;
    widgetToday: string;
    widgetJobs: string;
    widgetDone: string;
    widgetNext: string;
    widgetNoJobs: string;
    widgetUnassigned: string;
    widgetOverdue: string;
    widgetTalk: string;
    widgetMoney: string;
    widgetPaidMonth: string;
    widgetOwed: string;
    widgetNoAccess: string;
    widgetOpenApp: string;
    liveUnmute: string;
    liveMuted: string;
    callUnmute: string;
    callMuted: string;
    callDraftHint: string;
    statusLabel: string;
    archivedLabel: string;
    archivedYes: string;
    archivedNo: string;
    jobStatus: { scheduled: string; in_progress: string; completed: string; cancelled: string; other: string };
    callMicDenied: string;
  };
  crewFinder: {
    openButton: string;
    title: string;
    subtitle: string;
    distanceMi: string;
    noLocation: string;
    basisCurrentJob: string;
    basisJob: string;
    basisHome: string;
    freeOnDate: string;
    busyNextFree: string;
    busyNoFree: string;
    nearbyNote: string;
    add: string;
    added: string;
    scheduleThatDay: string;
    geocoding: string;
    needsAddresses: string;
    targetNoCoords: string;
    empty: string;
    offline: string;
    close: string;
  };
  reports: {
    payroll: {
      title: string;
      subtitle: string;
      entry: string;
      prevPeriod: string;
      pickPeriod: string;
      currentPeriod: string;
      olderPeriods: string;
      nextPeriod: string;
      freqLabel: string;
      freqWeekly: string;
      freqCustom: string;
      customDaysLabel: string;
      settingsTitle: string;
      componentsHeading: string;
      otEnable: string;
      otThresholdLabel: string;
      otMultiplierLabel: string;
      otEligibleHeading: string;
      otEligibleHint: string;
      driverHeading: string;
      driverSame: string;
      driverRate: string;
      driverFlat: string;
      driverRateLabel: string;
      driverFlatLabel: string;
      formulaHeading: string;
      formulaStandardHint: string;
      formulaCreate: string;
      formulaRemove: string;
      formulaBuildHint: string;
      formulaEmpty: string;
      formulaInvalid: string;
      formulaVarsHeading: string;
      formulaEmpFieldsHeading: string;
      formulaJobFieldsHeading: string;
      formulaJobFieldHint: string;
      formulaNumberPlaceholder: string;
      formulaAddNumber: string;
      formulaClear: string;
      formulaVarNames: {
        pay_rate: string;
        worked_hours: string;
        driven_hours: string;
        total_hours: string;
        normal_hours: string;
        overtime_hours: string;
        normal_pay: string;
        overtime_pay: string;
        driver_pay: string;
        standard_pay: string;
      };
      formulaVarDescs: {
        pay_rate: string;
        worked_hours: string;
        driven_hours: string;
        total_hours: string;
        normal_hours: string;
        overtime_hours: string;
        normal_pay: string;
        overtime_pay: string;
        driver_pay: string;
        standard_pay: string;
      };
      formulaEcfDesc: string;
      formulaJcfDesc: string;
      formulaEcfMatchDesc: string;
      formulaJcfCountDesc: string;
      historyTitle: string;
      historyEmpty: string;
      historyBonus: string;
      historySearchPlaceholder: string;
      historyNoResults: string;
      historyFrom: string;
      historyTo: string;
      historySelect: string;
      historyCancelSelect: string;
      historySelectedCount: string;
      historyDeleteBtn: string;
      historyDeleteConfirm: string;
      historyTotalLabel: string;
      historyPaymentsCount: string;
      compare: { btn: string; list: string; all: string; monthly: string; yearly: string; vsPrevMonth: string; vsPrevYear: string; yearTotal: string; empty: string; searchWorker: string; noMatch: string; byPeriod: string; vsPrevPeriod: string; difference: string; workers: string; maxWorkers: string; done: string; mismatch: string; total: string; diffHint: string };
      historyPresets: {
        thisPeriod: string;
        lastPeriod: string;
        thisWeek: string;
        lastWeek: string;
        last2Weeks: string;
        thisMonth: string;
        lastMonth: string;
        thisYear: string;
        lastYear: string;
      };
      amountLabel: string;
      partialLabel: string;
      hoursCoveredLabel: string;
      alreadyPaidLabel: string;
      paidSoFarLabel: string;
      paidTag: string;
      paidDiffersNote: string;
      manualPayBtn: string;
      manualWorkerLabel: string;
      manualSelectWorker: string;
      manualPeriodLabel: string;
      /** "Paid on" date in the payment sheets (defaults to today). */
      paidOnLabel: string;
      /** Closed period with earned pay but no payment recorded. {{period}}, {{count}}. */
      unpaidBannerOne: string;
      unpaidBannerMany: string;
      unpaidReview: string;
      unpaidMore: string;
      /** Collapsed banner: {{count}} closed periods with unrecorded pay. */
      unpaidSummaryOne: string;
      unpaidSummaryMany: string;
      clearPaymentsLabel: string;
      clearPaymentsConfirm: string;
      totalPending: string;
      ofTotal: string;
      bonusLabel: string;
      loanTitle: string;
      loanOwed: string;
      loanDeductLabel: string;
      loanNetToPay: string;
      deductBtn: string;
      deductAmountLabel: string;
      deductReasonPlaceholder: string;
      deductReasonDefault: string;
      addBtn: string;
      addAmountLabel: string;
      addReasonPlaceholder: string;
      adjustDeducted: string;
      adjustAdded: string;
      loanNoteFromCheckNum: string;
      loanNoteFromCheck: string;
      loanNoteFromWire: string;
      loanNoteFromCash: string;
      addLoanBtn: string;
      loanAmountPlaceholder: string;
      loanNotePlaceholder: string;
      loanViewBtn: string;
      loanHistoryTitle: string;
      loanDateLabel: string;
      loanGivenLabel: string;
      loanPaymentLabel: string;
      loanEmpty: string;
      loanDeleteConfirm: string;
      loanNewTitle: string;
      loanEditTitle: string;
      loanSaveBtn: string;
      loanSearchPlaceholder: string;
      loanNoWorkerFound: string;
      loanPickHint: string;
      recordPaymentBtn: string;
      loanPaymentNewTitle: string;
      loanPickTitle: string;
      otShort: string;
      driveShort: string;
      freqBiweekly: string;
      freqMonthly: string;
      anchorLabel: string;
      anchorHint: string;
      colWorker: string;
      colHours: string;
      colPay: string;
      totalHours: string;
      totalPay: string;
      paidSummary: string;
      markPaid: string;
      paidBadge: string;
      undo: string;
      methodHeading: string;
      methodCash: string;
      methodCheck: string;
      methodWire: string;
      checkNumberLabel: string;
      checkNumberPlaceholder: string;
      confirmBtn: string;
      saveBtn: string;
      removePayment: string;
      voidPayment: string;
      voidConfirm: string;
      voidedTag: string;
      voidedOn: string;
      checkPrefix: string;
      empty: string;
      // Worker hours breakdown
      breakdownHours: string;
      hoursWorked: string;
      hoursDriven: string;
      hoursLogged: string;
      projectsHeading: string;
      untitledJob: string;
      noBreakdown: string;
    };
    title: string;
    subtitle: string;
    ranges: {
      month: string;
      last_month: string;
      quarter: string;
      half: string;
      year: string;
      last_year: string;
      all: string;
    };
    customRange: string;
    kpis: {
      revenueCollected: string;
      pendingToCollect: string;
      avgJobValue: string;
      hoursLogged: string;
      paidInvoicesCountSingle: string;
      paidInvoicesCountPlural: string;
      noPaidInvoices: string;
      overdueSuffix: string;
      completedJobsCount: string;
      estPayrollSub: string;
      payroll: string;
      payrollWorkersSub: string;
      grossMargin: string;
      grossMarginSub: string;
    };
    sections: {
      revenueByMonth: string;
      invoiceStatus: string;
      jobsByStatus: string;
      hoursByEmployee: string;
      newClients: string;
      financialSummary: string;
      inventory: string;
    };
    chart: {
      revenueSeries: string;
      jobsSeries: string;
    };
    empty: {
      revenue: string;
      invoices: string;
      jobs: string;
      hours: string;
    };
    pieStatuses: {
      paid: string;
      sent: string;
      draft: string;
      overdue: string;
      cancelled: string;
    };
    invoicePie: {
      total: string;
    };
    jobsBreakdown: {
      seriesName: string;
      totalJobs: string;
      completionRate: string;
    };
    employees: {
      hoursSuffix: string;
      totalEstimatedPayroll: string;
      manualWorker: string;
    };
    byLocation: {
      title: string;
      jobs: string;
      unassigned: string;
    };
    newClientsBlock: {
      newCount: string;
      totalAccumulated: string;
    };
    financial: {
      revenueCollected: string;
      pending: string;
      overdue: string;
      estPayroll: string;
      grossMarginEst: string;
    };
    inventoryBlock: {
      totalValueLabel: string;
      totalItems: string;
      lowStock: string;
      outOfStock: string;
    };
  };
  files: {
    title: string; subtitle: string;
    empty: string; emptyHint: string;
    newCategory: string; newSection: string; addEntry: string;
    categoryNameLabel: string; categoryNamePlaceholder: string;
    sectionNameLabel: string; sectionNamePlaceholder: string;
    entryTitleLabel: string; entryTitlePlaceholder: string;
    crewVisibleLabel: string; crewVisibleHint: string;
    officeOnlyBadge: string; crewBadge: string;
    kindFile: string; kindLink: string;
    uploadBtn: string; uploading: string; chooseFile: string;
    linkUrlLabel: string; linkUrlPlaceholder: string; linkBadge: string;
    listView: string; gridView: string;
    coverLabel: string; coverAdd: string; coverChange: string; coverRemove: string;
    coverLinkNote: string; coverFileNote: string; coverUploading: string;
    coverPaste: string;
    selectButton: string; folderCoverNote: string; coverDragHint: string;
    openBtn: string;
    noSections: string; noEntries: string;
    deleteCategoryConfirm: string; deleteSectionConfirm: string; deleteEntryConfirm: string;
    tooBig: string;
    sectionsCount: string; filesCount: string;
    selectedCount: string; moveBtn: string; moveTitle: string; moveHere: string; moveFolderTitle: string; moveHint: string;
    itemsOne: string; itemsMany: string; itemsEmpty: string; selectPrompt: string;
    newFolder: string; folderNameLabel: string; folderNamePlaceholder: string;
    deleteFolderConfirm: string; emptyFolder: string;
    visibilityLabel: string; visInherit: string;
    clearSelectionBtn: string; goUpBtn: string;
  };
  // Date locale for short month formatting in lists
  dateLocale: string;
};

export const dashboard: Record<Locale, DashboardDict> = {
  es: {
    sidebar: {
      inicio: 'Inicio',
      trabajos: 'Trabajos',
      clientes: 'Clientes',
      facturas: 'Facturas',
      empleados: 'Equipo',
      equipo: 'Equipo',
      calendario: 'Calendario',
      inventario: 'Inventario',
      archivos: 'Archivos',
      reportes: 'Reportes',
      ajustes: 'Ajustes',
      mas: 'Más',
      logout: 'Cerrar sesión',
      appsSection: 'Apps',
      collapseSidebar: 'Contraer menú',
      expandSidebar: 'Expandir menú',
      descriptions: {
        clientes: 'Tu lista de clientes y contactos.',
        trabajos: 'Trabajos, cotizaciones y su progreso.',
        facturas: 'Crea y envía facturas a tus clientes.',
        empleados: 'Gestiona tu equipo, accesos, horarios y pagos.',
        equipo: 'Invita usuarios y gestiona roles de acceso.',
        calendario: 'Citas, trabajos programados y horarios.',
        inventario: 'Productos, partes y materiales.',
        archivos: 'Manuales y documentos para tu equipo.',
        reportes: 'Ingresos, trabajos, horas y más.',
        tienda: 'Activa o desactiva módulos para tu negocio.',
        ajustes: 'Configura tu negocio, equipo y conexiones.',
      },
    },
    fieldHome: {
      greeting: 'Hola 👋',
      clockIn: 'Marcar entrada',
      clockOut: 'Marcar salida',
      clockedInSince: 'Trabajando desde {{time}}',
      notClockedIn: 'No has marcado entrada',
      clockError: 'No se pudo guardar. Intenta de nuevo.',
      todayTitle: 'Mis trabajos de hoy',
      upcomingTitle: 'Próximos trabajos',
      empty: 'No tienes trabajos asignados.',
      lead: 'Líder',
      start: 'Comenzar',
      complete: 'Completar',
      noClient: 'Sin cliente',
      noDate: 'Sin fecha',
      summaryTitle: 'Mi resumen',
      statAssigned: 'Asignados',
      statCompleted: 'Completados (mes)',
      statHoursWeek: 'Horas (semana)',
      statHoursMonth: 'Horas (mes)',
      statActiveHours: 'Horas activas',
      hoursToggleActive: 'Activas',
      hoursToggleWeek: 'Semana',
      hoursToggleMonth: 'Mes',
      recentCompletedTitle: 'Completados recientes',
      logJob: 'Registrar trabajo',
      logTitle: 'Registrar trabajo',
      jobTitleLabel: 'Título del trabajo',
      jobTitlePlaceholder: '¿Qué hiciste?',
      clientLabel: 'Cliente (opcional)',
      clientSearch: 'Buscar cliente...',
      noClientOption: '— Sin cliente —',
      dateLabel: 'Fecha',
      notesLabel: 'Notas (opcional)',
      titleRequired: 'Escribe un título',
      saveError2: 'No se pudo registrar. Intenta de nuevo.',
      saved: 'Trabajo registrado',
      noResults: 'Sin resultados',
      locCapturing: 'Capturando ubicación…',
      locUnavailable: 'Ubicación no disponible',
    },
    roles: {
      title: 'Roles y permisos',
      subtitle: 'Personaliza lo que cada rol puede ver y hacer.',
      entry: 'Roles y permisos',
      ownerLocked: 'El propietario siempre tiene control total.',
      customized: 'Personalizado',
      reset: 'Restablecer',
      resetConfirm: '¿Restablecer este rol a los permisos predeterminados?',
      saved: 'Cambios guardados',
      saveError: 'No se pudo guardar. Intenta de nuevo.',
      sectionData: 'Acceso a datos',
      sectionSystem: 'Administración',
      colView: 'Ver',
      colCreate: 'Crear',
      colEdit: 'Editar',
      colDelete: 'Eliminar',
      scopeNone: 'No',
      scopeAssigned: 'Asignados',
      scopeAll: 'Todos',
      resourceNames: { jobs: 'Trabajos', clients: 'Clientes', invoices: 'Facturas', employees: 'Empleados', calendar: 'Calendario', inventory: 'Inventario', equipment: 'Equipos', rentals: 'Propiedades en renta', reports: 'Reportes' },
      capNames: { manageSettings: 'Ajustes del negocio', manageMembers: 'Gestionar equipo y roles', viewAuditLog: 'Ver actividad', viewAllTimesheets: 'Ver todas las horas', assignWorkers: 'Asignar trabajadores a cualquier trabajo', createEstimates: 'Permitir estimados', clockInOut: 'Marcar entrada/salida', scheduleJobs: 'Programar trabajos (no solo completados)', completedByDefault: 'Marcar trabajos como completados por defecto', switchLocations: 'Cambiar entre sucursales (si no, se limita a la suya)' },
      newRole: 'Nuevo rol',
      newRoleTitle: 'Crear rol personalizado',
      roleNameLabel: 'Nombre del rol',
      roleNamePlaceholder: 'p. ej. Mecánico',
      baseRoleLabel: 'Empezar con los permisos de',
      createBtn: 'Crear rol',
      createError: 'No se pudo crear el rol. ¿Ya existe uno con ese nombre?',
      customRoleDesc: 'Rol personalizado de tu negocio.',
      customRoleBadge: 'Rol propio',
      renameRole: 'Renombrar',
      renameRoleTitle: 'Renombrar rol',
      deleteRole: 'Eliminar rol',
      deleteRoleConfirm: '¿Eliminar este rol? Esta acción no se puede deshacer.',
      deleteRoleInUse: 'Hay miembros o invitaciones con este rol. Asígnales otro rol primero.',
      deleteRoleError: 'No se pudo eliminar el rol.',
    },
    home: {
      welcome: 'Bienvenido 👋',
      newInvoice: 'Nueva factura',
      customize: {
        editBtn: 'Personalizar',
        doneBtn: 'Listo',
        dragHint: 'Arrastra para reordenar tus widgets',
        hideLabel: 'Ocultar widget',
        addTitle: 'Agregar widgets',
        addEmpty: 'Ya estás mostrando todos los widgets.',
        saveError: 'No se pudo guardar tu diseño. Intenta de nuevo.',
        sizes: {
          sm: 'Pequeño',
          md: 'Mediano',
          lg: 'Grande',
        },
      },
      widgetNames: {
        quickActions: 'Acciones rápidas',
        earningsMonth: 'Ganancias del mes',
        payrollPeriod: 'Nómina del período',
        invoicesPending: 'Facturas pendientes',
        clientsTotal: 'Clientes',
        invoicesOverdue: 'Facturas vencidas',
        clockedIn: 'Activos ahora',
        earningsYear: 'Ganancias del año',
        jobsActive: 'Trabajos activos',
        monthlyChart: 'Ingresos por mes',
        upcomingJobs: 'Próximos trabajos',
        recentInvoices: 'Facturas recientes',
      },
      widgets: {
        earningsMonthLabel: 'Ganancias del mes',
        payrollPeriodLabel: 'Nómina del período',
        payrollPeriodSub: '{{hours}} h · {{count}} trabajadores',
        payrollPeriodEmpty: 'Sin horas este período',
        payrollPeriodWorkers: 'Por trabajador',
        payrollPeriodVsPrev: 'vs período anterior',
        payrollPeriodNoPrev: 'Sin período anterior',
        payrollPeriodHours: 'Horas',
        payrollPeriodWorkerCount: 'Trabajadores',
        pendingTotalLabel: 'Total por cobrar',
        pendingDueSoon: 'Vencen primero',
        pendingOverdueLabel: 'Vencidas',
        pendingNone: 'Nada pendiente',
        overdueTotalLabel: 'Total vencido',
        overdueOldest: 'Más atrasada',
        overdueDaysShort: '{{count}} d',
        overdueNone: 'Nada vencido',
        clientsTop: 'Mejores clientes',
        clientsRecent: 'Agregados',
        clientsNoRevenue: 'Sin pagos este año',
        clientsInvoiceCount: '{{count}} fact.',
        yearQuarters: 'Por trimestre',
        yearBestMonth: 'Mejor mes',
        yearProjected: 'Proyección anual',
        yearNoRevenue: 'Sin ingresos este año',
        jobsScheduled: 'Programados',
        jobsInProgress: 'En progreso',
        jobsToday: 'Hoy',
        jobsUpcoming: 'Próximos',
        jobsNone: 'Sin trabajos activos',
        earningsMonthSub: '{{amount}} este año',
        invoicesPendingLabel: 'Facturas pendientes',
        invoicesPendingSub: 'esperando pago',
        clientsLabel: 'Clientes',
        clientsSub: 'en tu lista',
        clientsNewThisMonth: '+{{count}} este mes',
        clientsRecentHeading: 'Agregados recientemente',
        invoicesOverdueLabel: 'Facturas vencidas',
        invoicesOverdueSub: 'requieren atención',
        clockedInLabel: 'Activos ahora',
        clockedInSub: 'empleados trabajando',
        earningsYearLabel: 'Ganancias del año',
        earningsYearSub: 'desde ene {{year}}',
        jobsActiveLabel: 'Trabajos activos',
        jobsActiveSub: 'programados o en progreso',
        vsLastMonth: '{{pct}} vs mes anterior',
        avgPerMonth: 'Promedio {{amount}}/mes',
      },
      quickActions: {
        newInvoice: 'Nueva factura',
        newClient: 'Nuevo cliente',
        newJob: 'Nuevo trabajo',
        calendar: 'Calendario',
      },
      monthlyChart: {
        title: 'Ingresos por mes',
        empty: 'Aún no hay pagos este año.',
        totalLabel: 'Total {{year}}',
        avgLabel: 'Promedio mensual',
        noPrevMonth: 'primer mes',
      },
      upcomingJobs: {
        title: 'Próximos trabajos',
        viewAll: 'Ver todos',
        empty: 'No tienes trabajos programados.',
        noClient: 'Sin cliente',
        today: 'Hoy',
        tomorrow: 'Mañana',
      },
      recent: {
        title: 'Facturas recientes',
        viewAll: 'Ver todas',
        empty: 'Aún no tienes facturas.',
        createFirst: 'Crea tu primera factura →',
        noClient: 'Sin cliente',
      },
    },
    invoiceStatus: {
      draft: 'Borrador',
      sent: 'Enviada',
      paid: 'Pagada',
      overdue: 'Vencida',
      cancelled: 'Cancelada',
      total_loss: 'Pérdida total',
    },
    invoices: {
      title: 'Facturas',
      countTotal: '{{count}} en total',
      countFound: '{{count}} encontradas',
      selectButton: 'Seleccionar',
      selectAll: 'Todas',
      bulkDelete: 'Eliminar',
      confirmDeleteBulk: '¿Eliminar {{count}} factura(s) permanentemente? Los trabajos enlazados vuelven a Completado y pueden refacturarse.',
      splitEmpty: 'Selecciona una factura',
      selectedCountSingle: '{{count}} seleccionada',
      selectedCountPlural: '{{count}} seleccionadas',
      newInvoice: 'Nueva factura',
      filters: {
        all: 'Todas',
        drafts: 'Borradores',
        sent: 'Enviadas',
        paid: 'Pagadas',
        overdue: 'Vencidas',
        totalLoss: 'Pérdida total',
      },
      filters2: {
        button: 'Filtros',
        title: 'Filtrar',
        company: 'Empresa',
        state: 'Estado',
        allCompanies: 'Todas las empresas',
        allStates: 'Todos los estados',
        clear: 'Borrar filtros',
      },
      group: {
        button: 'Agrupar',
        title: 'Agrupar por',
        none: 'Ninguno',
        company: 'Empresa',
        state: 'Estado',
        status: 'Estado de pago',
      },
      searchPlaceholder: 'Buscar por número, cliente, trabajo o monto...',
      summarySingle: '{{count}} factura',
      summaryPlural: '{{count}} facturas',
      summaryTotal: 'Total',
      empty: 'Sin facturas.',
      createFirst: 'Crea la primera →',
      noClient: 'Sin cliente',
      dueShort: 'Vence {{date}}',
      markSent: 'Marcar enviada',
      undoSent: 'Marcar como no enviada',
      markSentDateLabel: 'Fecha de envío',
      markSentDateHint: '¿Cuándo le enviaste esta factura al cliente?',
      previewBtn: 'Ver factura',
      markPaid: 'Marcar pagada',
      markTotalLoss: 'Marcar pérdida total',
      totalLossConfirm: '¿Marcar la factura {{number}} como pérdida total? Ya no contará como pendiente ni vencida. Puedes restablecerla después.',
      markTotalLossConfirm: '¿Marcar esta factura como pérdida total? Saldrá de vencidas y no contará en tus ingresos.',
      reinstateInvoice: 'Reactivar factura',
      daysOverdue: 'por {{n}} días',
      overdueAgo: 'vencida hace {{n}} d',
      sentAgo: 'enviada hace {{n}} d',
      sentToday: 'enviada hoy',
      payments: {
        title: 'Pagos',
        recordTitle: 'Registrar pago',
        editTitle: 'Editar pago',
        recordBtn: 'Registrar pago',
        amountLabel: 'Monto',
        fullAmountBtn: 'Monto completo',
        methodLabel: 'Método de pago',
        dateLabel: 'Fecha de pago',
        remaining: 'Saldo pendiente',
        partialPill: 'Pago parcial',
        paidInFullHint: 'Con este pago la factura queda pagada.',
        deleteConfirm: '¿Eliminar este pago?',
        undoPaid: 'Marcar no pagada',
        undoPaidConfirm: 'La factura volverá a enviada y se eliminarán los pagos registrados.',
        otherPlaceholder: 'Especificar…',
        addPhoto: 'Agregar foto (ej. cheque)',
        changePhoto: 'Cambiar foto',
        removePhoto: 'Quitar foto',
        photoLabel: 'Foto del pago',
        methods: { cash: 'Efectivo', check: 'Cheque', card: 'Tarjeta', transfer: 'Transferencia', zelle: 'Zelle', cashapp: 'Cash App', venmo: 'Venmo', paypal: 'PayPal', moneyOrder: 'Giro postal (money order)', other: 'Otro' },
      },
      reminders: {
        title: 'Recordatorios de pago',
        none: 'Aún no le has recordado al cliente.',
        summary: 'Recordado {{count}}× · último hace {{n}} d',
        summaryToday: 'Recordado {{count}}× · último hoy',
        markBtn: 'Marcar como recordado',
        sendBtn: 'Enviar recordatorio por correo',
        emailSubject: 'Recordatorio: factura {{numero}}',
        emailBody: 'Hola {{nombre}},\n\nLe recordamos que la factura {{numero}} por {{total}} vence el {{vencimiento}}.\n\nPuede verla aquí: {{enlace}}\n\nGracias,\n{{negocio}}',
        emailSubjectOverdue: 'Factura vencida: {{numero}}',
        emailBodyOverdue: 'Hola {{nombre}},\n\nLe recordamos que la factura {{numero}} por {{total}} venció el {{vencimiento}} y aún está pendiente de pago.\n\nPuede verla aquí: {{enlace}}\n\nSi ya realizó el pago, por favor ignore este mensaje.\n\nGracias,\n{{negocio}}',
        methodLabel: '¿Cómo le recordaste?',
        dateLabel: 'Fecha',
        noteLabel: 'Nota (opcional)',
        notePlaceholder: 'Ej. Dijo que paga el viernes',
        save: 'Guardar recordatorio',
        cancel: 'Cancelar',
        deleteConfirm: '¿Eliminar este recordatorio?',
        deleteBtn: 'Eliminar',
        byUser: 'por {{name}}',
        autoLabel: 'Recordatorios automáticos por correo',
        autoHint: '{{first}} días después del vencimiento, luego cada {{every}} días (máx. {{max}}).',
        autoBilledThrough: 'Facturada a través de {{company}} — sin recordatorios automáticos.',
        autoBeforeStart: 'Venció antes de activar los recordatorios automáticos. Actívalo para incluirla.',
        autoOffHint: 'Apagado para esta factura.',
        autoTag: 'Automático',
        listReminded: 'Recordado hace {{n}} d',
        listRemindedToday: 'Recordado hoy',
        listNotReminded: 'Sin recordatorio',
        showAll: 'Ver todos ({{n}})',
        showLess: 'Ver menos',
        methods: { email: 'Correo', text: 'Mensaje', call: 'Llamada', in_person: 'En persona', other: 'Otro' },
      },
      loadFailed: 'No se pudieron cargar las facturas.',
      dateFilterBasis: 'Filtra por fecha de emisión (las filas muestran el vencimiento).',
      listTools: {
        sortTitle: 'Ordenar facturas',
        sort: { newest: 'Más recientes', due: 'Fecha de vencimiento', amount: 'Monto', paid: 'Fecha de pago', updated: 'Editadas recientemente' },
        dir: { newest: 'Más recientes primero', oldest: 'Más antiguas primero', soonest: 'Vencen antes primero', latest: 'Vencen después primero', highest: 'Mayor monto primero', lowest: 'Menor monto primero', tapToReverse: 'Toca de nuevo para invertir' },
        dateChip: 'Fecha',
        dateField: '¿Qué fecha?',
        fields: { issue: 'Emitida', due: 'Vence', paid: 'Pagada' },
        quick: { recent_paid: 'Pagadas recientemente', recent_updated: 'Editadas recientemente', reminded: 'Recordadas', not_reminded: 'Sin recordatorio', due_soon: 'Vencen pronto', partial: 'Pago parcial', collect: 'Cobrar a otra empresa' },
      },
      sendInvoice: 'Enviar factura',
      resendInvoice: 'Reenviar por correo',
      resendHint: 'Vuelve a enviar el correo sin cambiar la fecha de envío.',
      emailSubject: 'Factura {{number}}',
      emailBody: 'Hola,\n\nAdjunto encontrarás tu factura.\nPuedes verla aquí: {{link}}\n\nGracias por tu preferencia.',
      sendNoEmail: 'Este cliente no tiene un correo guardado.',
      issueDateStaleTitle: '¿Usar la fecha de hoy?',
      billedThroughSendTitle: 'Se facturó a través de {{company}}',
      billedThroughSendMsg: 'Esta factura ya se le cobró al cliente en la factura {{number}} de {{company}}. Si se la mandas también, podría pagar dos veces. Manda el recordatorio desde {{company}}.',
      billedThroughSendAnyway: 'Mandar de todos modos',
      issueDateStalePast: 'La fecha de emisión de esta factura es {{date}} (hace {{days}} días).',
      issueDateStaleFuture: 'La fecha de emisión de esta factura es {{date}} (en {{days}} días).',
      issueDateDueMoves: 'Cambiarla a hoy ({{today}}) mueve el vencimiento al {{due}}.',
      issueDateUseToday: 'Usar hoy',
      issueDateKeep: 'Dejar {{date}}',
      createdLabel: 'Creada',
      moreActionsTitle: 'Más acciones',
      shareLinkAction: 'Compartir enlace',
      billThrough: {
        action: 'Facturar por otra empresa',
        linkedAction: 'Facturada por otra empresa',
        linkedTitle: 'Facturada por otra empresa',
        linkedBody: 'Las líneas de esta factura están en {{invoice}} de {{company}}. Esta factura se queda sin pagar hasta que esa empresa te pague.',
        viewTarget: 'Ver factura',
        removeLink: 'Quitar de esa factura',
        removeConfirm: '¿Quitar estas líneas de {{invoice}}? La factura de {{company}} se actualiza sola.',
        removeConfirmYes: 'Sí, quitar',
        removing: 'Quitando…',
        removed: 'Listo. Las líneas se quitaron de {{invoice}}.',
        removedDeleted: 'Listo. {{invoice}} se quedó sin líneas y se borró.',
        removeFailed: 'No se pudo quitar. Revisa que sigas teniendo acceso a esa empresa.',
        title: 'Facturar por otra empresa',
        subtitle: 'Copia estas líneas a una factura de tu otra empresa. Esta factura se queda igual (sin pagar) hasta que la otra empresa te pague.',
        notEnabled: 'Esta empresa no permite facturar sus facturas por otras empresas. Un administrador lo puede activar en Ajustes → Facturas.',
        stepCompany: 'Empresa',
        stepClient: 'Cliente',
        stepInvoice: 'Factura',
        stepLines: 'Líneas a copiar',
        suggested: 'Sugerido',
        reasonEmail: 'mismo correo',
        reasonPhone: 'mismo teléfono',
        reasonName: 'mismo nombre',
        reasonCompany: 'misma compañía',
        noMatch: 'No encontramos este cliente en {{company}}. Búscalo o cópialo.',
        searchPlaceholder: 'Buscar cliente…',
        copyClient: 'Copiar este cliente a {{company}}',
        copyClientHint: 'Crea un cliente nuevo con los mismos datos.',
        newInvoice: 'Nueva factura',
        newInvoiceHint: 'Crea un borrador con estas líneas.',
        openInvoicesHeading: 'Facturas abiertas de este cliente',
        noOpenInvoices: 'Este cliente no tiene facturas abiertas.',
        selectAll: 'Seleccionar todo',
        linesSelected: '{{count}} líneas · {{amount}}',
        linesSelectedOne: '1 línea · {{amount}}',
        confirmBtn: 'Copiar a {{company}}',
        working: 'Copiando…',
        back: 'Atrás',
        change: 'Cambiar',
        duplicateTitle: '¿Copiar otra vez?',
        duplicateMessage: 'Esa factura ya tiene líneas de {{invoice}}. Copiarlas de nuevo cobraría dos veces.',
        duplicateConfirm: 'Copiar de todos modos',
        done: 'Listo — agregado a {{invoice}} de {{company}}.',
        openTarget: 'Ver factura',
        failed: 'No se pudo copiar: {{error}}',
        fromTag: 'De {{company}} · {{invoice}}',
        ownShare: 'Total de {{company}}',
        clientPays: 'El cliente paga {{total}} · incluye {{amount}} de otras empresas',
        billedVia: 'Facturado por {{company}} · {{invoice}}',
        clientPaid: 'El cliente ya le pagó a {{company}} el {{date}}. Cóbrale tu parte: {{amount}}',
        collectFrom: 'Cobrar a {{company}}',
        listClientPays: 'Cliente paga {{total}}',
        owedTitle: 'Te deben tus otras empresas',
        owedHint: 'El cliente ya pagó la factura de la otra empresa. Pídele tu parte.',
        owedLine: '{{invoice}} · pagado a {{company}} el {{date}}',
        linkAction: 'Vincular a una factura ya enviada',
        linkTitle: 'Vincular factura existente',
        linkIntro: 'Para facturas que ya cobró otra empresa copiando las líneas a mano. No se copia nada: solo se marcan esas líneas como tuyas.',
        linkPickCompany: '¿Qué empresa le facturó al cliente?',
        linkPickInvoice: 'Elige su factura',
        linkSearch: 'Buscar número de factura…',
        linkEmpty: 'No hay facturas que coincidan.',
        linkPickLines: 'Líneas que son tuyas',
        linkLinesHint: 'Marcamos las que coinciden con esta factura. Revisa y ajusta.',
        linkTaken: 'Ya es de otra factura',
        linkConfirm: 'Vincular',
        linkDone: 'Facturas vinculadas.',
        linkFailed: 'No se pudo vincular. Revisa que tengas permiso en la otra empresa.',
        linkBack: 'Atrás',
        settingTitle: 'Facturar por otra empresa',
        settingHint: 'Permite copiar las líneas de las facturas de esta empresa a una factura de tus otras empresas. Las líneas copiadas no cuentan como ingreso de la otra empresa.',
      },
      clientPrices: {
        viewBtn: 'Ver precios',
        title: 'Precios para este cliente',
        flatWord: 'fijo',
        tierNote: 'Precio especial de este cliente',
      },
      autonameBtn: 'Autonombre',
      duplicateBtn: 'Duplicar factura',
      autonameDone: '{{count}} nombre(s) de trabajo actualizados.',
      autonameNone: 'Los nombres ya están correctos.',
      autonameReading: 'Leyendo fotos de los trabajos…',
      autonamePreviewTitle: 'Nuevos nombres',
      autonameApply: 'Aplicar ({{count}})',
      autonameFromPhoto: 'De la hoja en las fotos',
      autonameConsent: 'Activa el asistente de IA (Ajustes) para leer las hojas en las fotos. Se usaron solo las reglas de texto.',
      lastEditedLabel: 'Última edición',
      byUser: 'por {{name}}',
      print: 'Imprimir / PDF',
      linkCopied: 'Enlace de la factura copiado',
      notFound: 'Factura no encontrada.',
      editTitle: 'Editar factura',
      jobsSection: {
        title: 'Trabajos en esta factura',
        empty: 'No hay trabajos vinculados.',
        addBtn: 'Agregar trabajo',
        removeBtn: 'Quitar',
        moveBtn: 'Mover',
        clearPricesBtn: 'Borrar precios',
        serviceDateLabel: 'Fecha del trabajo (opcional)',
        excludeHint: 'Excluir de la factura (temporal — los totales y el documento la omiten)',
        sortByDateBtn: 'Ordenar por fecha',
        clearPricesConfirm: '¿Borrar todos los precios de esta factura? Las líneas vuelven a $0 para que puedas volver a usar Autoprecio.',
        unpricedConfirm: '{{n}} línea(s) no tienen precio ($0). ¿Continuar de todas formas?',
        unpricedContinue: 'Continuar',
        linkBtn: 'Vincular',
        linkTitle: 'Vincular a un trabajo',
        moveTitle: 'Mover a otra factura',
        moveEmpty: 'No hay otras facturas en borrador para este cliente.',
        addTitle: 'Agregar a la factura',
        addEmpty: 'No hay trabajos completados sin facturar. Busca para ver los de otros clientes.',
        addSearchPlaceholder: 'Buscar trabajo (cualquier cliente)…',
        addConfirm: 'Agregar',
        manualHeading: 'Concepto manual',
        manualDescPlaceholder: 'Descripción (ej. Viaje)',
        manualAddBtn: 'Agregar concepto',
        jobsHeading: 'Trabajos completados',
        removeItemConfirm: '¿Quitar este concepto de la factura?',
        editItemTitle: 'Editar concepto',
        itemsCountOne: '1 concepto',
        addonsLabel: 'Recargos',
        addonsHint: 'Se agregan a esta línea sin cambiar su precio base.',
        itemsCountMany: '{{count}} conceptos',
        viewProject: 'Ir al trabajo',
        previewDescription: 'Descripción',
        previewNoDescription: 'Sin descripción',
        previewNotes: 'Notas',
      },
      deleteTitle: 'Eliminar factura',
      deleteConfirm: '¿Eliminar la factura <strong>{{number}}</strong>? Esta acción no se puede deshacer.',
      deleting: 'Eliminando...',
      errorDelete: 'No se pudo eliminar la factura.',
      new: {
        heading: 'Nueva factura',
        headingEdit: 'Editar factura',
        subtitleNew: 'Completa los detalles de la factura',
        subtitleEdit: 'Actualiza los detalles de la factura',
        generalInfo: 'Información general',
        clientsLabel: 'Clientes',
        selectClient: 'Seleccionar cliente...',
        addAnotherClient: 'Agregar otro cliente...',
        invoiceNumberLabel: 'Número de factura',
        issueDateLabel: 'Fecha de emisión',
        dueDateLabel: 'Fecha de vencimiento',
        languageLabel: 'Idioma de la factura',
        itemsHeading: 'Conceptos',
        colDescription: 'Descripción',
        colQty: 'Cant.',
        colRate: 'Precio',
        itemPlaceholder: 'Descripción del servicio o producto',
        addItem: 'Agregar concepto',
        subtotal: 'Subtotal',
        taxPercent: 'Impuesto (%)',
        discount: 'Descuento',
        total: 'Total',
        notesLabel: 'Notas (opcional)',
        notesPlaceholder: 'Términos de pago, instrucciones de transferencia, etc.',
        notesUseDefault: 'Usar predeterminada',
        notesCustom: 'Personalizada',
        internalNotesLabel: 'Notas internas (solo para ti)',
        internalNotesPlaceholder: 'Recordatorios privados — no aparecen en la factura...',
        customFieldsHeading: 'Campos personalizados',
        errorAtLeastOne: 'Agrega al menos un concepto',
        errorRequiredField: 'El campo "{{field}}" es requerido',
        errorSave: 'Error al guardar. Intenta de nuevo.',
        saveDraft: 'Guardar borrador',
        sendInvoice: 'Crear',
      },
      dateLocale: 'es-MX',
    },
    clients: {
      title: 'Clientes',
      countTotal: '{{count}} en total',
      countFound: '{{count}} encontrados',
      newClient: 'Nuevo cliente',
      group: {
        button: 'Agrupar',
        title: 'Agrupar por',
        name: 'Nombre (A–Z)',
        company: 'Empresa',
        state: 'Estado',
        city: 'Ciudad',
        noCompany: 'Sin empresa',
        noState: 'Sin estado',
        noCity: 'Sin ciudad',
        noValue: 'Sin valor',
      },
      importBtn: 'Importar clientes desde CSV',
      listTools: {
        sortTitle: 'Ordenar clientes',
        sort: { name: 'Nombre', recent: 'Agregados recientemente', invoiced: 'Última factura', balance: 'Saldo pendiente', billed: 'Total facturado', updated: 'Editados recientemente' },
        dir: { az: 'A → Z', za: 'Z → A', newest: 'Más recientes primero', oldest: 'Más antiguos primero', highest: 'Mayor primero', lowest: 'Menor primero' },
        dateField: '¿Qué fecha?',
        fields: { added: 'Agregado', invoiced: 'Última factura' },
        quick: { recent_added: 'Agregados recientemente', recent_invoiced: 'Facturados recientemente', owes: 'Con saldo pendiente', overdue: 'Facturas vencidas', active_jobs: 'Trabajos activos', inactive: 'Inactivos (6+ meses)', no_email: 'Sin correo' },
        stat: { owes: 'Debe {{amount}}', billed: 'Facturado {{amount}}', lastInvoiced: 'Últ. factura {{date}}', neverInvoiced: 'Sin facturas', added: 'Agregado {{date}}' },
      },
      dupTitle: 'Algunos clientes ya existen',
      dupBody: '{{count}} de {{total}} ya están en este negocio. ¿Qué hacemos con esos?',
      dupMerge: 'Completar lo que falta',
      dupMergeHint: 'Solo llena campos vacíos y agrega contactos nuevos. No cambia nada de lo que ya tienes.',
      dupReplace: 'Reemplazar con el archivo',
      dupReplaceHint: 'El archivo manda. Reemplaza los datos y contactos, y borra lo que el archivo no tenga.',
      dupSkip: 'Dejarlos como están',
      dupSkipHint: 'Solo importa los clientes nuevos.',
      dupMaybeTitle: 'Algunos clientes podrían ya existir',
      dupMaybeBody: '{{count}} de {{total}} coinciden con un cliente existente, pero al archivo le falta el nombre o la empresa para confirmarlo. ¿Qué hacemos con esos?',
      dupNew: 'Crear como clientes nuevos',
      dupNewHint: 'Se agregan como clientes aparte. Útil para usar uno como plantilla y luego cambiarle el nombre.',
      importHint: 'Sube un archivo CSV o usa tus contactos del teléfono. Útil al migrar desde otra app.',
      searchPlaceholder: 'Buscar clientes...',
      selectButton: 'Seleccionar',
      selectAll: 'Seleccionar todos',
      selectAllShort: 'Todos',
      selectedCountSingle: '{{count}} seleccionado',
      selectedCountPlural: '{{count}} seleccionados',
      bulkDelete: 'Eliminar',
      emptyNoMatch: 'Sin resultados.',
      emptyAll: 'Aún no tienes clientes.',
      addFirst: 'Agrega el primero →',
      confirmDeleteSingle: '¿Eliminar este cliente permanentemente?',
      splitEmpty: 'Selecciona un cliente',
      confirmDeleteBulk: '¿Eliminar {{count}} cliente(s) permanentemente?',
      notFound: 'Cliente no encontrado.',
      fields: {
        firstName: 'Nombre',
        lastName: 'Apellido',
        company: 'Empresa',
        phoneCell: 'Celular',
        phoneOffice: 'Teléfono oficina',
        emailOffice: 'Correo oficina',
        emailHome: 'Correo personal',
        includeInEmails: 'Incluir en correos',
        addressLine1: 'Calle y número',
        addressLine2: 'Apartamento / Suite',
        city: 'Ciudad',
        state: 'Estado',
        zipCode: 'Código postal',
        notes: 'Notas',
        placeholders: {
          firstName: 'Juan',
          lastName: 'Pérez',
          company: 'Construcciones Ramírez',
          phone: '(555) 000-0000',
          emailOffice: 'oficina@empresa.com',
          emailHome: 'juan@personal.com',
          address: '123 Main St',
          addressLine2: 'Apt 4B',
          city: 'Omaha',
          zipCode: '68102',
          notes: 'Notas internas sobre este cliente...',
        },
      },
      sections: {
        basicInfo: 'Información básica',
        phones: 'Teléfonos',
        emails: 'Correos electrónicos',
        address: 'Dirección',
        customFields: 'Campos personalizados',
        notes: 'Notas',
      },
      modal: {
        addTitle: 'Nuevo cliente',
        editTitle: 'Editar cliente',
        requiredError: 'Campos requeridos: {{fields}}',
        saveError: 'Error al guardar.',
        saveBtn: 'Guardar cliente',
      },
      detail: {
        contact: 'Contacto',
        noContactInfo: 'Sin datos de contacto.',
        contactPeople: 'Personas de contacto',
        noContacts: 'Sin contactos agregados.',
        addContact: '+ Agregar contacto',
        actionCall: 'Llamar',
        actionText: 'Mensaje',
        actionEmail: 'Correo',
        emailPickTitle: '¿A cuál correo?',
        summary: 'Resumen',
        totalPaid: 'Total pagado',
        pending: 'Pendiente',
        invoicesCount: 'Facturas',
        addedAt: 'Agregado',
        modifiedAt: 'Modificado',
        invoicesTitle: 'Facturas',
        newInvoiceShort: 'Nueva',
        noInvoices: 'Sin facturas aún.',
        createFirstInvoice: 'Crear primera factura →',
        dueShort: 'Vence {{date}}',
        shareTitle: 'Compartir',
        sharePdfBtn: 'Imprimir / PDF',
        shareCsvBtn: 'Compartir como CSV',
        shareDialogTitle: '¿Qué incluir?',
        shareDialogBasic: 'Solo datos de contacto',
        shareDialogAll: 'Todo + facturas',
        pdfInvoicesHeading: 'Facturas',
        pdfInvoicesTotal: 'Total facturado',
        pdfGeneratedOn: 'Generado el {{date}}',
        policy: {
          btn: 'Enviar póliza',
          dialogTitle: '¿Qué documento pedir al agente?',
          coi: 'COI (certificado de seguro)',
          workcomp: 'Workers comp',
          both: 'Ambos',
          noAgentMsg: 'Primero agrega el nombre y correo de tu agente en Ajustes → Negocio → Agente de seguros.',
          subjectCoi: 'Enviar seguro | {{business}}',
          subjectWorkcomp: 'Enviar WorkComp | {{business}}',
          subjectBoth: 'Enviar póliza | {{business}}',
          body: 'Hola {{agent}}, ¡espero que tengas un excelente día! ¿Podrías enviar {{docs}} a:\n\n{{details}}\n\nSaludos,\n{{business}}',
          docsCoi: 'nuestro COI',
          docsWorkcomp: 'nuestro workers comp',
          docsBoth: 'nuestro COI y workers comp',
          nameLabel: 'Nombre',
          companyLabel: 'Compañía',
          addressLabel: 'Dirección',
          phoneLabel: 'Teléfono',
          emailLabel: 'Correo',
        },
        shareError: 'No se pudo compartir. Intenta de nuevo.',
        contactModal: {
          addTitle: 'Nuevo contacto',
          editTitle: 'Editar contacto',
          nameLabel: 'Nombre *',
          namePlaceholder: 'María López',
          roleLabel: 'Cargo / Rol',
          rolePlaceholder: 'Dueño, Asistente, Encargado...',
          phoneLabel: 'Teléfono',
          emailLabel: 'Correo',
          emailPlaceholder: 'maria@empresa.com',
          notesLabel: 'Notas',
          notesPlaceholder: 'Ej. Disponible solo por las mañanas...',
          primaryLabel: 'Contacto principal',
          ccLabel: 'Copiar (CC) en',
          ccBadge: 'CC',
          ccInvoices: 'Facturas',
          ccInsurance: 'Seguro',
          ccBadgeInsurance: 'CC seguro',
          ccAllEmails: 'Todos los correos',
          ccBadgeInvoices: 'CC facturas',
          recipientLabel: 'Enviar correos aquí',
          recipientHint: 'Los correos van a esta persona en vez del cliente.',
          recipientBadge: 'Correo',
          addBtn: 'Agregar contacto',
          confirmDelete: '¿Eliminar este contacto?',
        },
        commLog: {
          heading: 'Comunicaciones',
          lastContacted: 'Último contacto: {{rel}}',
          neverContacted: 'Sin contacto',
          add: 'Registrar contacto',
          empty: 'Aún no has contactado a este cliente.',
          emptyFiltered: 'Ningún contacto coincide con los filtros.',
          withContact: 'con {{name}}',
          types: {
            call: 'Llamada',
            sms: 'Mensaje',
            email: 'Correo',
            in_person: 'En persona',
            whatsapp: 'WhatsApp',
            note: 'Nota',
          },
          outcomes: {
            connected: 'Contestó',
            no_answer: 'No contestó',
            sent: 'Enviado',
            left_voicemail: 'Buzón de voz',
          },
          prompt: {
            callTitle: '¿Lograste contactar?',
            smsTitle: '¿Enviaste el mensaje?',
            emailTitle: '¿Enviaste el correo?',
            connected: 'Contestó',
            noAnswer: 'No contestó',
            sent: 'Enviado',
            dontLog: 'No registrar',
          },
          form: {
            addTitle: 'Registrar contacto',
            editTitle: 'Editar registro',
            typeLabel: 'Tipo',
            outcomeLabel: 'Resultado',
            outcomeNone: 'Sin resultado',
            directionLabel: 'Dirección',
            directionOutbound: 'Saliente',
            directionInbound: 'Entrante',
            dateLabel: 'Fecha',
            noteLabel: 'Nota',
            notePlaceholder: 'Detalles de la comunicación…',
            contactLabel: 'Persona de contacto',
            contactNone: 'Cliente (general)',
            save: 'Guardar',
            cancel: 'Cancelar',
            confirmDelete: '¿Eliminar este registro?',
            delete: 'Eliminar',
            edit: 'Editar',
          },
          rel: {
            now: 'ahora mismo',
            minute: 'hace {{n}} minuto',
            minutes: 'hace {{n}} minutos',
            hour: 'hace {{n}} hora',
            hours: 'hace {{n}} horas',
            day: 'hace {{n}} día',
            days: 'hace {{n}} días',
            week: 'hace {{n}} semana',
            weeks: 'hace {{n}} semanas',
            month: 'hace {{n}} mes',
            months: 'hace {{n}} meses',
            year: 'hace {{n}} año',
            years: 'hace {{n}} años',
          },
        },
      },
      importModal: {
        title: 'Importar clientes',
        colAdded: 'Agregado (fecha/hora)',
        colEdited: 'Última edición (fecha/hora)',
        mapTitle: 'Mapear columnas',
        previewTitle: 'Vista previa',
        doneTitle: '¡Importación completa!',
        uploadPrimary: 'Haz clic para seleccionar un archivo CSV',
        uploadSecondary: 'O arrastra y suelta aquí',
        templatePromptTitle: '¿Tienes el formato correcto?',
        templatePromptSub: 'Descarga la plantilla de ejemplo',
        templateBtn: 'Ejemplo CSV',
        mapDetected: '{{count}} filas detectadas',
        mapInstruction: 'Asigna cada campo de Amixos a la columna de tu archivo.',
        customLabel: 'personalizado',
        noImport: '— No importar —',
        viewData: 'Ver datos',
        previewSummary: 'Mostrando las primeras {{shown}} de {{total}} filas.',
        importNRows: 'Importar {{count}} cliente(s)',
        importDone: 'Importación terminada',
        importedCount: '{{count}} importados',
        updatedCount: '{{count}} actualizados',
        skippedCount: '{{count}} omitidos (ya existían)',
        errorsCount: '{{count}} con error',
        errorsExplanation: 'Las filas con error no tenían "Nombre" o fallaron al guardar.',
        goToList: 'Ver clientes',
        templateFilename: 'plantilla_clientes.csv',
        pickFileBtn: 'Seleccionar archivo CSV',
        pickFileHint: 'Sube un .csv con encabezados',
        importContactsBtn: 'Importar desde contactos',
        importContactsHint: 'Elige contactos del teléfono',
        contactsPermissionDenied: 'Permiso denegado. Activa el acceso a contactos en Ajustes para usar esta función.',
        pickOneContactBtn: 'Elegir un contacto',
        pickOneContactHint: 'Sin dar acceso a todos tus contactos',
        pickManyContactsBtn: 'Importar varios contactos',
        pickManyContactsHint: 'Pide acceso a tus contactos para elegir varios',
        contactsListTitle: 'Elige los contactos',
        contactsSearch: 'Buscar contacto…',
        contactsSelectAll: 'Seleccionar todos',
        contactsClear: 'Quitar selección',
        contactsImportSelected: 'Importar {{count}}',
        contactsEmpty: 'No hay contactos que coincidan.',
        contactsImportedCount: '{{count}} contacto(s) importado(s)',
      },
    },
    jobs: {
      title: 'Trabajos',
      countTotal: '{{count}} en total',
      countFound: '{{count}} encontrados',
      pendingValue: '{{amount}} pendiente',
      inProgressValue: '{{amount}} en progreso',
      completedValue: '{{amount}} completado',
      newDropdown: {
        trigger: 'Nuevo',
        jobOption: 'Nuevo trabajo',
        jobOptionSub: 'Programar trabajo directamente',
        proposalOption: 'Nueva cotización',
        proposalOptionSub: 'Cotizar antes de trabajar',
        quickOption: 'Cotización rápida',
        quickOptionSub: 'Anota un posible trabajo y su precio',
      },
      quickQuote: {
        title: 'Cotización rápida',
        clientLabel: 'Cliente',
        clientSearch: 'Buscar cliente…',
        noResults: 'Sin resultados.',
        whatLabel: 'Trabajo',
        whatPlaceholder: 'Ej. Reparación',
        priceLabel: 'Precio (opcional)',
        notesLabel: 'Notas (opcional)',
        notesPlaceholder: 'Solo para ti',
        save: 'Guardar como posible',
        saveError: 'No se pudo guardar. Inténtalo de nuevo.',
      },
      possibleAgeToday: 'Agregado hoy',
      possibleAge: 'Hace {{n}} días',
      searchPlaceholder: 'Buscar por nombre, cliente, número, ciudad...',
      clearFilters: 'Limpiar filtros',
      summary: {
        button: 'Resumen',
        title: 'Resumen de trabajos',
        subtitleFiltered: 'Totales de los trabajos que coinciden con tus filtros.',
        subtitleAll: 'Totales de todos tus trabajos.',
        subtitleSelected: 'Totales de los trabajos que seleccionaste.',
        scopeSelected: 'Seleccionados ({{count}})',
        scopeAll: 'Todos',
        jobs: 'Trabajos',
        totalValue: 'Valor total',
        avgPerJob: 'Promedio por trabajo',
        crewHours: 'Horas de cuadrilla',
        driverHours: 'Horas de manejo',
        estPayroll: 'Nómina estimada',
        workers: 'Trabajadores',
        byStatus: 'Por estado',
        unavailable: 'El resumen no está disponible con esta combinación de pestañas. Selecciona una sola pestaña.',
        moneyNote: 'Solo cuenta los montos guardados en el trabajo. Si cobras desde la factura, este total se verá bajo.',
        payrollNote: 'Estimado. No incluye horas registradas fuera de estos trabajos ni tiempo extra.',
        salariedNote: '{{count}} de tu equipo son asalariados — su costo no se reparte por trabajo.',
        empty: 'Ningún trabajo coincide con estos filtros.',
      },
      selectButton: 'Seleccionar',
      bulkDelete: 'Eliminar',
      bulkArchive: 'Archivar',
      bulkUnarchive: 'Desarchivar',
      bulkMoveClient: 'Mover a cliente',
      confirmArchiveBulk: '¿Archivar {{count}} trabajo(s)? Se ocultan de las listas pero siguen contando en reportes y horas.',
      archiveDisabledHint: 'Solo se archivan trabajos cerrados (completados, facturados, cancelados) que no estén ya archivados. Quita los demás de la selección.',
      archivedBadge: 'Archivado',
      confirmDeleteBulk: '¿Eliminar {{count}} trabajo(s) permanentemente? Se borrarán también sus fotos, líneas y asignaciones.',
      splitEmpty: 'Selecciona un trabajo',
      batchInvoice: {
        selectButton: 'Facturar',
        cancel: 'Cancelar',
        createButton: 'Crear factura',
        creating: 'Creando...',
        selectedCount: '{{count}} seleccionado(s)',
        sameClientHint: 'Solo trabajos del mismo cliente',
        multiClientHint: 'Se crearán {{count}} facturas (una por cliente)',
        createdMultiple: 'Se crearon {{count}} facturas, una por cliente.',
        multiConfirmTitle: 'Crear varias facturas',
        multiConfirmCreate: 'Crear {{count}} facturas',
        selectAll: 'Seleccionar todo',
        deselectAll: 'Quitar todo',
      },
      sort: {
        button: 'Ordenar',
        title: 'Ordenar y agrupar',
        sortByTitle: 'Ordenar por',
        dir: {
          newest: 'Más recientes primero',
          oldest: 'Más antiguos primero',
          az: 'A–Z',
          za: 'Z–A',
          pipeline: 'Orden del proceso',
          pipelineReverse: 'Orden inverso',
          urgentFirst: 'Más urgentes primero',
          lowFirst: 'Menos urgentes primero',
          tapToReverse: 'Toca de nuevo para invertir',
        },
        groupByTitle: 'Agrupar por',
        by: {
          // "Agregados" not "Más recientes": this sorts by created_at (when the
          // job was entered), while the card shows scheduled_date. The old name
          // implied the visible date, so a list ordered correctly looked broken.
          recent: 'Agregados recientemente',
          status: 'Estado del trabajo',
          startDate: 'Fecha de inicio (programada)',
          priority: 'Prioridad',
          updated: 'Actualizados recientemente',
          title: 'Nombre del trabajo (A–Z)',
          endDate: 'Fecha de fin (terminación)',
          client: 'Cliente',
          lead: 'Líder de equipo',
        },
        group: {
          none: 'Sin agrupar',
          client: 'Cliente',
          lead: 'Líder de equipo',
          company: 'Empresa',
          state: 'Estado (ubicación)',
        },
        noClient: 'Sin cliente',
        noLead: 'Sin líder',
        noCompany: 'Sin empresa',
        noState: 'Sin estado',
      },
      fieldFilters: {
        lead: 'Líder', crew: 'Miembro de cuadrilla', client: 'Cliente', priority: 'Prioridad', state: 'Estado', city: 'Ciudad',
        empty: '(Vacío)', loading: 'Cargando…', none: 'Sin valores todavía', search: 'Buscar…',
      },
      dateFilter: {
        button: 'Filtrar por fecha',
        title: 'Filtrar por fecha',
        from: 'Desde',
        to: 'Hasta',
        today: 'Hoy',
        yesterday: 'Ayer',
        last2Days: 'Últimos 2 días',
        last5Days: 'Últimos 5 días',
        apply: 'Aplicar filtro',
        clear: 'Borrar fechas',
        summary: '{{from}} — {{to}}',
      },
      tabs: {
        all: 'Todos',
        proposals: 'Cotizaciones',
        posible: 'Posibles',
        scheduled: 'Programados',
        in_progress: 'En progreso',
        paused: 'En espera',
        completed: 'Completados',
        invoiced: 'Facturados',
        cancelled: 'Cancelados',
        archived: 'Archivados',
      },
      pause: {
        action: 'Poner en espera',
        resumeAction: 'Reanudar trabajo',
        sheetTitle: 'Poner en espera',
        sheetBody: 'El equipo queda libre para otros trabajos. La fecha programada se conserva.',
        reasonLabel: 'Motivo',
        reasonPlaceholder: 'Material, clima, cliente...',
        recentLabel: 'Usados antes',
        noteLabel: 'Nota (opcional)',
        notePlaceholder: 'Detalles para el equipo',
        confirm: 'Poner en espera',
        bannerTitle: 'En espera · {{reason}}',
        bannerSince: 'Desde {{date}}',
        saveError: 'No se pudo guardar.',
        historyTimes: '{{count}} veces en espera',
        historyTimesOne: '1 vez en espera',
        historyDays: '{{count}} días en total',
        historyHours: '{{count}} h en total',
        historyHeading: 'Historial de esperas',
        historySubtitle: 'Cada vez que este trabajo se detuvo.',
        historyOpen: 'En espera ahora',
        durDays: '{{count}} d',
        durHours: '{{count}} h',
      },
      statuses: {
        proposal: 'Cotización',
        sent: 'Enviada',
        accepted: 'Aceptada',
        declined: 'Rechazada',
        posible: 'Posible',
        scheduled: 'Programado',
        in_progress: 'En progreso',
        paused: 'En espera',
        completed: 'Completado',
        cancelled: 'Cancelado',
        invoiced: 'Facturado',
      },
      priorities: {
        low: 'Baja',
        normal: 'Normal',
        high: 'Alta',
        urgent: 'Urgente',
      },
      expired: '⚠ Vencida',
      leadPrefix: 'Líder',
      emptyNoMatch: 'Sin resultados.',
      emptyAll: 'No tienes trabajos aún.',
      createFirst: 'Crear el primero →',
      dueShort: 'Vence {{date}}',
      alertChip: {
        today: 'Hoy',
        tomorrow: 'Mañana',
        inDays: 'En {{count}} días',
      },
      actions: {
        markSent: 'Marcar enviada',
        markAccepted: 'Aceptada',
        markDeclined: 'Rechazada',
        schedule: 'Programar',
        generateInvoice: 'Facturar',
        startWork: '▶ Iniciar trabajo',
        markCompleted: '✓ Marcar completado',
        viewInvoice: 'Ver factura',
        cancel: 'Cancelar',
      },
      notFound: 'Trabajo no encontrado.',
      detail: {
        shareTooltip: 'Copiar enlace para compartir',
        shareCopied: 'Enlace copiado',
        sendAction: 'Enviar cotización',
        sendActionMessage: 'Envíala por correo con el enlace para aceptar y firmar, o solo márcala como enviada.',
        markOnly: 'Solo marcar enviada',
        shareError: 'No se pudo compartir',
        statusUpdateError: 'No se pudo actualizar el estado. Intenta de nuevo.',
        printTooltip: 'Descargar PDF',
        editTooltip: 'Editar trabajo',
        duplicateTooltip: 'Duplicar trabajo',
        duplicateAskTitle: '¿Qué quieres copiar?',
        duplicateFullOption: 'Copiar todo',
        duplicateTeamOption: 'Solo cliente y equipo',
        deleteTooltip: 'Eliminar trabajo',
        generateInvoiceBtn: 'Generar factura',
        viewInvoiceBtn: 'Ver factura',
        unInvoiceBtn: 'Quitar de factura',
        unInvoiceConfirm: '¿Quitar este trabajo de la factura? Volverá a "Completado".',
        unInvoiceSentWarning: 'Esta factura ya fue enviada o pagada. Quitar el trabajo modificará una factura existente. ¿Continuar?',
        unInvoiceDeleteEmpty: 'La factura {{number}} quedó sin trabajos. ¿Eliminarla?',
        editItemsBtn: 'Editar',
        addItemsBtn: 'Agregar ítems',
        laborCost: {
          title: 'Nómina estimada',
          totalLabel: 'Total',
          hoursShort: 'h',
          salariedNote: '{{count}} con salario fijo no incluido(s)',
          hint: 'Horas del trabajo × tarifa de cada trabajador, más pago de chofer y tu fórmula de pago si aplica. No incluye horas extra.',
          showBreakdown: 'Ver desglose ({{count}})',
          hideBreakdown: 'Ocultar desglose',
        },
        scheduleWork: 'Programar trabajo',
        invoiceDirectly: 'Facturar directamente',
        cancelledBanner: 'Este trabajo fue cancelado.',
        declinedBanner: 'Esta cotización fue rechazada.',
        declinedByClientBanner: 'El cliente rechazó esta cotización.',
        cancelledOn: 'Cancelado el {{date}}',
        declinedOn: 'Rechazada el {{date}}',
        reinstate: 'Reactivar',
        emailAction: 'Enviar por correo',
        emailTooltip: 'Enviar por correo',
        sendNoEmail: 'Este cliente no tiene correo guardado. Agrégalo en su ficha para enviar la cotización.',
        emailSubject: 'Cotización {{numero}} | {{negocio}}',
        emailBody: 'Hola {{nombre}},\n\nLe compartimos la cotización {{numero}} por {{total}}.\n\nPuede verla, aceptarla y firmarla en línea aquí:\n{{enlace}}\n\nGracias,\n{{negocio}}',
        approvalTitle: 'Aprobación del cliente',
        signedByLine: 'Firmado por {{name}} el {{date}}',
        cancelSignedConfirm: 'Esta cotización fue firmada por el cliente. Si la cancelas y luego la reactivas, la aprobación firmada se eliminará y el cliente tendrá que aprobar y firmar de nuevo. ¿Cancelar el trabajo?',
        backStepSignedConfirm: 'Esta cotización fue firmada por el cliente. Al regresarla, la aprobación firmada se eliminará y el cliente tendrá que aceptar y firmar de nuevo. ¿Continuar?',
        signOnSite: 'Firmar en persona',
        signOnSiteHint: 'Entrega el dispositivo a tu cliente para que escriba su nombre y firme la cotización.',
        schedulePromptHint: 'Elige la fecha del trabajo para programarlo. Podrás ajustar horarios y más detalles editando el trabajo.',
        documentsHeading: 'Documentos',
        addDocumentBtn: 'Agregar documento',
        noDocuments: 'Sin documentos adjuntos.',
        docTooBig: 'El archivo supera el límite de 50 MB.',
        docLimitReached: 'Este trabajo ya tiene el máximo de {{max}} documentos.',
        docStorageFull: 'Tu negocio alcanzó el límite de almacenamiento de tu plan. Mejora tu plan o libera espacio.',
        deleteDocConfirm: '¿Eliminar este documento?',
        docUploadError: 'No se pudo subir el documento. Intenta de nuevo.',
        docImageWarn: 'Este archivo es una imagen. Las fotos del trabajo van en la sección Fotos. ¿Adjuntarla como documento de todos modos (por ejemplo, un contrato escaneado)?',
        docImageAttachAnyway: 'Adjuntar de todos modos',
        proposalHeading: 'Cotización',
        issuedAt: 'Emitida',
        validUntil: 'Válida hasta',
        detailsHeading: 'Detalles',
        scheduledDate: 'Fecha programada',
        location: 'Ubicación',
        callClient: '📞 Llamar a cliente',
        description: 'Descripción',
        copied: 'Copiado ✓',
        clientNote: 'Nota para cliente',
        internalNote: '📝 Nota interna',
        createdOn: 'Creado el {{date}}',
        lastEditedOn: 'Última edición {{date}}',
        byUser: 'por {{name}}',
        clientModalTitle: 'Cliente',
        locationModalTitle: 'Ubicación',
        openInMaps: 'Abrir en Mapas',
        noCustomFields: 'Sin campos personalizados.',
        coordinates: 'Coordenadas',
        shareLocation: 'Compartir ubicación',
        sendToCrew: 'Enviar a cuadrilla',
        crewTextClient: 'Cliente',
        crewTextDate: 'Fecha',
        workersHeading: 'Trabajadores',
        itemsHeadingProposal: 'Detalle de servicios',
        itemsHeadingJob: 'Materiales y mano de obra',
        noItems: 'Sin ítems registrados.',
        colUnitPriceShort: 'P/u',
        autopriceBtn: 'Autoprecio',
        autopriceVerify: 'Precios calculados automáticamente — por favor verifica cada línea, no siempre es exacto.',
        autopriceNoMatch: 'Ninguna línea coincidió con un precio. Agrega términos de coincidencia (ej. "torre", "reparación") a los precios en la Lista de precios.',
        autopriceAlreadyPriced: 'Las líneas que ya tienen un precio no se cambian con Autoprecio. Borra el precio de una línea si quieres recalcularla.',
        autopricePickTitle: 'Elige un precio',
        autopricePickSubtitle: 'Estas líneas coinciden con más de un precio. Elige el correcto para cada una.',
        autopricePickApply: 'Aplicar precios',
        autopricePickSkip: 'Dejar sin precio',
        measuredNote: 'medido {{qty}}',
        tax: 'Impuesto ({{rate}}%)',
        discount: 'Descuento',
        totalEstimated: 'Total estimado',
        convertToInvoice: 'Convertir en factura',
        genInvoiceTitle: 'Generar factura',
        summary: 'Resumen',
        clientPrefix: 'Cliente: {{name}}',
        itemsCountSingle: '{{count}} ítem',
        itemsCountPlural: '{{count}} ítems',
        draftStatusNote: 'La factura se creará en estado <strong>Borrador</strong>. Puedes editarla antes de enviarla.',
        createInvoiceBtn: 'Crear factura →',
        draftExistsTitle: 'Este cliente ya tiene una factura en borrador',
        draftExistsHint: '¿Agregas este trabajo a esa factura o creas una nueva?',
        draftOption: 'Agregar a {{number}}',
        draftMetaSingle: '{{count}} trabajo · {{total}}',
        draftMetaPlural: '{{count}} trabajos · {{total}}',
        newInvoiceOption: 'Crear factura nueva',
        newInvoiceMeta: 'Una factura aparte, solo para este trabajo',
        addToDraftBtn: 'Agregar a {{number}} →',
        addToDraftNote: 'El trabajo se agrega como líneas nuevas a la factura en borrador. Los impuestos y el descuento de esa factura se mantienen.',
        deleteJobTitle: 'Eliminar trabajo',
        deleteJobConfirm: '¿Estás seguro de que deseas eliminar este trabajo? Esta acción no se puede deshacer.',
        cancelJobBtn: 'Cancelar trabajo',
        archiveBtn: 'Archivar trabajo',
        unarchiveBtn: 'Desarchivar trabajo',
        cancelJobConfirm: '¿Cancelar este trabajo?',
        deleteInvoiceWarning: 'Este trabajo tiene una factura vinculada — permanecerá en Facturas.',
        deleting: 'Eliminando...',
        deleteBtn: 'Eliminar',
        photos: {
          heading: 'Fotos',
          countLabel: '{{count}} de {{max}}',
          addBtn: 'Agregar foto',
          takePhoto: 'Tomar foto',
          chooseFromLibrary: 'Elegir de la galería',
          pastePhoto: 'Pegar foto copiada',
          pasteEmpty: 'No hay ninguna foto copiada.',
          empty: 'Aún no hay fotos de este trabajo.',
          uploading: 'Subiendo...',
          uploadError: 'No se pudo subir la foto. Intenta de nuevo.',
          deleteError: 'No se pudo eliminar la foto. Intenta de nuevo.',
          limitHit: 'Máximo {{max}} fotos por trabajo.',
          deleteConfirm: '¿Eliminar esta foto?',
          viewerClose: 'Cerrar',
          pendingHint: 'Las fotos se subirán al guardar el trabajo.',
        },
      },
      new: {
        headingNewJob: 'Nuevo trabajo',
        headingNewProposal: 'Nueva cotización',
        headingEditJob: 'Editar trabajo',
        headingEditProposal: 'Editar cotización',
        subtitleNewJob: 'Completa los detalles del trabajo',
        subtitleNewProposal: 'Crea una cotización de precio para tu cliente',
        subtitleEdit: 'Modifica los detalles',
        generalInfo: 'Información general',
        titleLabelJob: 'Título del trabajo *',
        titleLabelProposal: 'Título *',
        titlePlaceholder: 'ej. Instalación de pivote — Rancho García',
        clientLabel: 'Cliente',
        clientPlaceholder: '— Sin cliente —',
        clientSearchPlaceholder: 'Buscar cliente...',
        clientNoResults: 'Sin resultados',
        clientNone: '— Sin cliente —',
        publishedToCrewLabel: 'Visible para la cuadrilla',
        publishedToCrewHint: 'Cuando esté apagado, solo tú y la oficina pueden ver este trabajo. La cuadrilla asignada no lo verá.',
        privateBadge: 'Privado',
        publicBadge: 'Pública',
        issueDateLabel: 'Fecha de emisión',
        expiryDateLabel: 'Válida hasta',
        projectStartLabel: 'Inicio del trabajo',
        statusLabel: 'Estado',
        priorityLabel: 'Prioridad',
        descriptionLabel: 'Descripción',
        descriptionPlaceholder: 'Detalle del trabajo a realizar...',
        locationHeading: 'Ubicación del trabajo',
        mapLinkLabel: 'Pegar enlace de mapa',
        mapLinkPlaceholder: 'https://maps.google.com/... o https://maps.apple.com/...',
        mapLinkHint: 'Pega un enlace de Google Maps o Apple Maps para capturar las coordenadas',
        coordinatesLabel: 'Coordenadas (lat, lng)',
        coordinatesPlaceholder: 'ej. 40.7128, -74.0060',
        coordinatesInvalid: 'Formato inválido. Usa "lat, lng" — ej. 40.7128, -74.0060',
        useMyLocation: 'Usar mi ubicación',
        gettingLocation: 'Obteniendo ubicación…',
        locationDenied: 'Permiso de ubicación denegado. Actívalo en Ajustes.',
        locationError: 'No se pudo obtener tu ubicación. Inténtalo de nuevo.',
        addressLabel: 'Dirección',
        addressPlaceholder: '123 County Road',
        cityLabel: 'Ciudad',
        cityPlaceholder: 'Omaha',
        stateLabel: 'Estado',
        stateNone: '—',
        scheduleHeading: 'Fecha y hora',
        allDayLabel: 'Todo el día',
        dateLabel: 'Fecha de inicio',
        endDateLabel: 'Fecha de fin',
        endDateHint: 'Ocúltala para usar una sola fecha (trabajos de un día).',
        dateFieldLabel: 'Fecha',
        timeFieldLabel: 'Hora',
        estimatedHoursLabel: 'Horas estimadas',
        estimatedHoursPlaceholder: 'ej. 52',
        timeStartLabel: 'Hora inicio',
        timeEndLabel: 'Hora fin',
        totalTimeLabel: 'Tiempo total',
        totalHoursLabel: 'Horas totales',
        totalHoursAutoHint: 'Calculado de las horas',
        totalHoursHint: 'Cuenta para las horas del trabajador',
        outOfHoursNote: 'Fuera del horario de atención',
        outOfHoursClosedNote: 'Este día está marcado como cerrado',
        workersHeading: 'Trabajadores asignados',
        additionalWorkersLabel: 'Trabajadores adicionales (manual)',
        workerNumberPlaceholder: 'Trabajador {{count}}',
        addWorker: '+ Agregar trabajador',
        leadBadge: 'Líder',
        markAsLead: 'Marcar como líder',
        leadLabel: 'Líder del trabajo',
        leadUnpaidHint: 'No cuenta horas de trabajo. Agrégalo a Trabajadores para pagarle.',
        unpaidWorkersTitle: 'No cuentan horas',
        unpaidWorkersBody: 'Aparecen en el trabajo pero no se les pagan horas. Agrégalos a Trabajadores, o vincúlalos con un empleado si solo se guardó el nombre.',
        unpaidAddBtn: 'Agregar',
        unpaidLinkBtn: 'Vincular',
        linkWorkerTitle: 'Vincular a {{name}}',
        noHoursBadge: 'Sin horas',
        leadNone: 'Sin líder',
        crewLabel: 'Trabajadores',
        driverLabel: 'Conductor',
        driverNone: 'Sin conductor',
        driverHoursLabel: 'Horas de conductor',
        driverHoursHint: 'Horas extra pagadas solo al conductor',
        workerSearchPlaceholder: 'Buscar trabajador...',
        workerNoResults: 'Sin resultados',
        crewPlaceholder: 'Selecciona los trabajadores',
        crewSelectedCount: '{{count}} seleccionados',
        crewDoneBtn: 'Listo',
        itemsHeadingProposal: 'Servicios',
        itemsHeadingJob: 'Materiales y mano de obra',
        colType: 'Tipo',
        colDescription: 'Descripción',
        colQty: 'Cant.',
        colUnitPrice: 'Precio/u',
        colTotal: 'Total',
        itemTypeLabor: 'Mano de obra',
        itemTypeMaterial: 'Material',
        itemTypeEquipment: 'Equipo',
        itemTypeOther: 'Otro',
        itemDescriptionPlaceholderProposal: 'Descripción del servicio o material',
        itemDescriptionPlaceholderJob: 'Descripción',
        subtotal: 'Subtotal',
        taxPercent: 'Impuesto (%)',
        discountAmount: 'Descuento ($)',
        total: 'Total',
        totalEstimated: 'Total estimado',
        notesHeading: 'Notas',
        clientNoteLabel: 'Nota para el cliente',
        clientNotePlaceholder: 'Términos, condiciones, detalles adicionales para el cliente...',
        internalNoteLabelProposal: 'Nota interna',
        internalNoteLabelJob: 'Notas internas',
        internalNotePlaceholderProposal: 'Notas privadas (no visibles para el cliente)...',
        internalNotePlaceholderJob: 'Instrucciones especiales, detalles del sitio, acceso...',
        workerNoteLabel: 'Notas para el trabajador',
        workerNotePlaceholder: 'Instrucciones específicas para el equipo asignado...',
        errorTitleRequiredJob: 'El título del trabajo es requerido',
        errorTitleRequiredProposal: 'El título es requerido',
        errorAtLeastOneItem: 'Agrega al menos un ítem',
        errorSaveGeneric: 'Error al guardar',
        conflictTitle: 'Conflicto de horario',
        conflictSoftHeading: 'También agendado ese día',
        conflictAllDay: 'todo el día',
        conflictUntitled: 'Trabajo sin título',
        conflictConfirmMessage: 'Algunas personas asignadas ya están ocupadas en ese horario. ¿Guardar de todos modos?',
        conflictSaveAnyway: 'Guardar de todos modos',
        conflictGoBack: 'Volver',
        submitCreateJob: 'Crear trabajo',
        submitCreateProposal: 'Crear cotización',
      },
      actuals: {
        heading: 'Registrar trabajo',
        subtitle: 'Horas y datos por trabajador.',
        hoursWorkedLabel: 'Horas trabajadas',
        hoursWorkedPlaceholder: '0.0',
        saveBtn: 'Guardar registro',
        markCompleteBtn: 'Marcar como completado',
        saveSuccess: 'Registro guardado.',
        saveError: 'No se pudo guardar el registro.',
      },
      myJobs: {
        title: 'Mis Trabajos',
        subtitle: 'Trabajos donde eres líder.',
        emptyAll: 'No tienes trabajos asignados como líder.',
      },
    },
    employees: {
      title: 'Equipo',
      summary: '{{active}} activos · {{hours}}h este periodo',
      logHours: 'Registrar horas',
      hoursLogged: 'Horas registradas',
      addHours: 'Agregar',
      hoursSearchPlaceholder: 'Buscar por empleado o trabajo...',
      hoursNoResults: 'No se encontraron registros.',
      hoursThisPeriod: 'Periodo de pago: {{period}}',
      emptyHourTotals: 'Sin horas en este periodo de pago.',
      deleteHoursConfirm: '¿Eliminar este registro de horas?',
      teamSearchPlaceholder: 'Buscar por nombre, teléfono o campo…',
      splitEmpty: 'Selecciona un empleado',
      viewActive: 'Activos',
      viewInactive: 'Inactivos',
      resultsCount: '{{count}} resultados',
      selectAllShort: 'Todos',
      selectedCountSingle: '{{count}} seleccionado',
      selectedCountPlural: '{{count}} seleccionados',
      bulkDelete: 'Eliminar',
      confirmDeleteBulk: '¿Eliminar {{count}} empleados? Esta acción no se puede deshacer y borra su historial.',
      filter: {
        button: 'Filtrar',
        status: 'Estado',
        active: 'Activo',
        inactive: 'Inactivo',
        access: 'Acceso a la app',
        accessYes: 'Con acceso',
        accessInvited: 'Invitado',
        accessNo: 'Sin acceso',
        overtime: 'Horas extra',
        yes: 'Sí',
        no: 'No',
        payType: 'Tipo de pago',
        role: 'Rol',
        city: 'Ciudad',
        state: 'Estado (dirección)',
        empty: '(Vacío)',
        searchValue: 'Buscar valor…',
        clear: 'Limpiar filtros',
      },
      view: {
        sort: { name: 'Nombre', recent: 'Agregados recientemente', payRate: 'Tarifa de pago' },
        dir: { az: 'A → Z', za: 'Z → A', newest: 'Más recientes primero', oldest: 'Más antiguos primero', highest: 'Mayor primero', lowest: 'Menor primero' },
        group: { none: 'Ninguno', role: 'Rol', payType: 'Tipo de pago' },
        more: '+{{count}} más',
      },
      addBtn: 'Agregar',
      deleteBtn: 'Eliminar empleado',
      deleteConfirm: '¿Eliminar a {{name}}? Esta acción no se puede deshacer y borra su historial.',
      deactivateBtn: 'Desactivar empleado',
      rosterRemoveBtn: 'Quitar de cuadrillas',
      createdOnLine: 'Agregado el {{date}}',
      lastEditedOnLine: 'Última edición {{date}}',
      transferOwnershipBtn: 'Transferir propiedad',
      transferOwnershipConfirm: '¿Transferir la propiedad del negocio a {{name}}? Esa persona pasará a ser la dueña (control total, incluida la facturación) y tu rol cambiará a Administrador. Esta acción solo la puede revertir el nuevo dueño.',
      transferOwnershipError: 'No se pudo transferir la propiedad. Intenta de nuevo.',
      rosterAddBtn: 'Incluir en cuadrillas',
      rosterHint: 'No aparecerá al elegir líder, trabajadores o manejadores en un trabajo. Sigue activo para nómina y acceso.',
      reactivateBtn: 'Reactivar empleado',
      tabs: {
        empleados: 'Equipo',
        horas: 'Horas',
        historial: 'Historial',
        nomina: 'Nómina',
      },
      inactiveBadge: 'Inactivo',
      roles: {
        owner: 'Dueño',
        manager: 'Gerente',
        worker: 'Trabajador',
      },
      payTypes: {
        hourly: 'Por hora',
        salary: 'Salario',
        daily: 'Por día',
      },
      payRateUnit: {
        hourly: '$/hr',
        salary: '$/mes',
        daily: '$/día',
      },
      payRateUnitShort: {
        hourly: 'hr',
        salary: 'mes',
        daily: 'día',
      },
      emptyEmployees: 'Aún no tienes empleados.',
      addFirst: 'Agrega el primero →',
      emptyTimesheets: 'Sin registros de horas.',
      emptyPayroll: 'Sin registros de horas este mes.',
      timesheetCols: {
        worker: 'Trabajador',
        date: 'Fecha',
        hours: 'Horas',
        work: 'Trabajo',
      },
      payroll: {
        summaryHeading: 'Resumen de nómina — {{month}}',
        colEmployee: 'Empleado',
        colHours: 'Horas',
        colRate: 'Tarifa',
        colTotal: 'Total',
        monthlyTotal: 'Total estimado del mes',
        unknownWorker: 'Desconocido',
      },
      modal: {
        addTitle: 'Nuevo empleado',
        editTitle: 'Editar empleado',
        firstNameLabel: 'Nombre *',
        firstNamePlaceholder: 'Juan',
        lastNameLabel: 'Apellido',
        lastNamePlaceholder: 'Pérez',
        checkNameLabel: 'Nombre para el cheque',
        checkNamePlaceholder: 'Nombre legal completo',
        checkNameHint: 'Déjalo en blanco si es igual al nombre y apellido.',
        phoneLabel: 'Teléfono',
        phonePlaceholder: '+1 (555) 000-0000',
        roleLabel: 'Puesto',
        payTypeLabel: 'Tipo de pago',
        payRateLabel: 'Tarifa ({{unit}})',
        overtimeLabel: 'Recibe horas extra',
        overtimeThresholdLabel: 'Horas regulares/semana',
        overtimeMultiplierLabel: 'Multiplicador',
        overtimeDefaultPlaceholder: 'Predeterminado',
        overtimeHint: 'Las horas por encima de este límite en una semana se pagan con el multiplicador (1.5 = tiempo y medio). Déjalo vacío para usar el valor de tu negocio: {{hours}} h · {{mult}}×.',
        overtimeHoursDefault: '{{n}} (predeterminado)',
        overtimeMultDefault: '{{n}}× (predeterminado)',
        errorFirstNameRequired: 'El nombre es requerido',
        requiredError: 'Campos requeridos: {{fields}}',
        emailLabel: 'Correo personal',
        emailPlaceholder: 'juan@ejemplo.com',
        birthdayLabel: 'Fecha de nacimiento',
        hireDateLabel: 'Fecha de contratación',
        addressLabel: 'Dirección',
        addressPlaceholder: '123 Main St',
        cityLabel: 'Ciudad',
        cityPlaceholder: 'Omaha',
        stateLabel: 'Estado',
        stateNone: '—',
        zipLabel: 'Código postal',
        zipPlaceholder: '68102',
        emergencyContactHeading: 'Contacto de emergencia',
        emergencyNameLabel: 'Nombre',
        emergencyNamePlaceholder: 'María Pérez',
        emergencyPhoneLabel: 'Teléfono',
        emergencyPhonePlaceholder: '+1 (555) 000-0000',
        customFieldsHeading: 'Campos personalizados',
        noCustomFields: 'No hay campos personalizados. Configúralos en Ajustes → Empleados.',
        basicInfoHeading: 'Información básica',
        personalHeading: 'Información personal',
        employmentHeading: 'Empleo y pago',
        appAccessHeading: 'Acceso a la app',
        appAccessNoneHint: 'Invita a esta persona a iniciar sesión en la app con un rol.',
        appAccessEmailRequired: 'Agrega un correo para poder invitar.',
        appAccessNoManage: 'No tienes permiso para administrar el acceso.',
      },
      timesheetModal: {
        title: 'Registrar horas',
        editTitle: 'Editar horas',
        employeeLabel: 'Empleado',
        employeeManualOption: 'Escribir nombre manualmente',
        workerNameLabel: 'Nombre del trabajador',
        workerNamePlaceholder: 'Juan Pérez',
        dateLabel: 'Fecha',
        hoursLabel: 'Horas trabajadas',
        hoursPlaceholder: '8',
        jobDescriptionLabel: 'Descripción del trabajo',
        jobDescriptionPlaceholder: 'Instalación de pivote, Sección Norte',
        errorHoursRequired: 'Las horas son requeridas',
        selectEmployee: 'Seleccionar empleado',
        errorEmployeeRequired: 'Selecciona un empleado',
      },
      history: {
        title: 'Historial',
        openBtn: 'Ver historial',
        empty: 'Sin cambios registrados todavía.',
        events: {
          hired: 'Contratado',
          payChange: 'Cambio de pago',
          roleChange: 'Cambio de puesto',
          terminated: 'Inactivado',
          rehired: 'Reactivado',
          note: 'Nota',
        },
        payChangeSummary: '{{from}} → {{to}}',
        payChangeTypeSummary: '{{fromType}} → {{toType}}',
        roleChangeSummary: '{{from}} → {{to}}',
        hiredSummary: 'Iniciado como {{role}} · {{rate}}',
      },
    },
    inventory: {
      title: 'Inventario',
      summary: '{{count}} artículos · Valor: {{value}}',
      summaryLowStock: '{{count}} bajo stock',
      addItem: 'Agregar artículo',
      lowStockBannerSingle: '{{count}} artículo',
      lowStockBannerPlural: '{{count}} artículos',
      lowStockBannerSuffix: 'por debajo del nivel mínimo.',
      lowStockBannerCta: 'Ver ahora',
      filters: {
        all: 'Todos',
        lowStock: '⚠️ Bajo stock',
      },
      searchPlaceholder: 'Buscar por nombre, SKU o categoría...',
      emptyNoMatch: 'Sin resultados.',
      emptyAll: 'Tu inventario está vacío.',
      addFirst: 'Agrega el primer artículo →',
      cols: {
        item: 'Artículo',
        stock: 'Stock',
        unit: 'Unidad',
        unitCost: 'Costo/u',
        actions: 'Acciones',
      },
      itemMeta: {
        skuPrefix: 'SKU: {{sku}}',
        minPrefix: 'Mín: {{min}}',
      },
      actions: {
        adjustStock: 'Ajustar stock',
      },
      confirmDelete: '¿Eliminar este artículo?',
      splitEmpty: 'Selecciona un artículo',
      scanFind: 'Escanear código',
      scanNotFound: 'Ningún artículo tiene el código {{code}}.',
      detail: { stock: 'En existencia', totalValue: 'Valor total', minStock: 'Nivel mínimo', lowStock: 'Bajo stock', location: 'Ubicación' },
      units: {
        unidad: 'unidad',
        pieza: 'pieza',
        kg: 'kg',
        lb: 'lb',
        metro: 'metro',
        pie: 'pie',
        litro: 'litro',
        galon: 'galón',
        caja: 'caja',
        rollo: 'rollo',
        bolsa: 'bolsa',
      },
      modal: {
        addTitle: 'Nuevo artículo',
        editTitle: 'Editar artículo',
        nameLabel: 'Nombre *',
        namePlaceholder: 'ej. Tubo galvanizado 2"',
        skuLabel: 'SKU / Código',
        skuPlaceholder: 'TG-001',
        categoryLabel: 'Categoría',
        categoryPlaceholder: 'Materiales, Herramientas...',
        quantityLabel: 'Cantidad inicial',
        unitLabel: 'Unidad',
        unitCostLabel: 'Costo por unidad ($)',
        lowStockThresholdLabel: 'Stock mínimo (alerta)',
        errorNameRequired: 'El nombre es requerido',
        errorSave: 'Error al guardar.',
        scanHint: 'Apunta la cámara al código de barras o QR',
        cameraDenied: 'Necesitamos acceso a la cámara para escanear.',
        scanSku: 'Escanear código',
        generateSku: 'Generar SKU',
      },
      adjustModal: {
        title: 'Ajustar stock — {{name}}',
        currentStock: 'Stock actual:',
        addOption: 'Entrada',
        removeOption: 'Salida',
        quantityLabel: 'Cantidad',
        quantityPlaceholder: '0',
        errorInvalidQty: 'Ingresa una cantidad válida',
      },
    },
    calendar: {
      title: 'Calendario',
      newEvent: 'Nuevo evento',
      moreCount: '+{{count}} más',
      glance: { delayed: 'Retrasado', overlap: 'Mismo líder, se cruzan', overlapsWith: 'Se cruza con: {{titles}}' },
      noClient: 'Sin cliente',
      today: 'Hoy',
      views: {
        month: 'Mes',
        week: 'Semana',
        day: 'Día',
      },
      agenda: {
        empty: 'No hay nada este día',
        emptyAdd: '+ Agregar evento',
        allDay: 'Todo el día',
        count: '{{count}} en total',
      },
      availability: {
        button: 'Disponibilidad',
        title: 'Disponibilidad del equipo',
        hint: 'El número es cuántos trabajos asignados tiene cada persona ese día',
        available: 'Disponible',
        busy: 'Ocupado',
        noTeam: 'No hay empleados activos',
      },
      eventTypes: {
        job: 'Trabajo',
        meeting: 'Reunión',
        delivery: 'Entrega',
        reminder: 'Recordatorio',
        follow_up: 'Seguimiento',
        other: 'Otro',
      },
      modal: {
        newEventTitle: 'Nuevo evento — {{date}}',
        editTitle: 'Editar evento',
        titleLabel: 'Título *',
        titlePlaceholder: 'Reunión con cliente, entrega de material...',
        typeLabel: 'Tipo',
        allDayLabel: 'Todo el día',
        dateLabel: 'Fecha',
        endDateLabel: 'Fecha fin',
        timeStartLabel: 'Inicio',
        timeEndLabel: 'Fin',
        locationLabel: 'Ubicación',
        locationPlaceholder: 'Dirección o descripción del lugar',
        clientLabel: 'Cliente (opcional)',
        noClientOption: 'Sin cliente',
        notesLabel: 'Notas',
        notesPlaceholder: 'Detalles adicionales...',
        saveBtn: 'Guardar evento',
        closeBtn: 'Cerrar',
      },
    },
    workspaces: {
      switcherLabel: 'Cambiar negocio',
      reorderHint: 'Mantén presionado para cambiar el orden.',
      createBusiness: 'Crear negocio',
      switchedToast: 'Cambiado a {{name}}',
      delegateBtn: 'Delegar a…',
      delegateModalTitle: 'Delegar trabajo',
      delegateChooseTarget: 'Elige a qué negocio mandar este trabajo.',
      delegateConfirm: 'Delegar',
      delegatedBadge: '→ Delegado a {{name}}',
      delegateSuccess: '¡Listo! Delegado a {{name}}.',
      delegateError: 'No se pudo delegar. Intenta de nuevo.',
      delegateAlreadyDone: 'Este trabajo ya fue delegado.',
      switchToTarget: 'Cambiar a {{name}}',
      delegatedFilterTab: 'Delegados',
    },
    commissions: {
      title: 'Mis comisiones',
      subtitle: 'Comisión por los trabajos que traes a otras empresas.',
      settingHeading: 'Pago de comisión',
      settingSubtitle: 'Paga comisión a quien te trae trabajos. Pon la comisión en cada precio de tu lista, y en cada trabajo elige quién la gana. Se gana cuando el cliente paga la factura.',
      settingToggle: 'Activar',
      saveSuccess: 'Guardado',
      saveError: 'No se pudo guardar',
      itemLabel: 'Comisión',
      itemHint: 'Lo que pagas a quien trajo el trabajo, por línea. Déjalo vacío para no pagar comisión.',
      perUnit: 'Por {{unit}}',
      flat: 'Fija',
      flatWord: 'fija',
      commissionTo: 'Comisión para',
      nobody: 'Nadie',
      breakdownEmpty: 'Ningún precio de este trabajo tiene comisión.',
      fixedAmountNote: 'Monto fijo (reemplaza el cálculo de precios).',
      override: 'Monto fijo',
      overrideHint: 'Vacío = se usa el monto calculado (en gris). Escribe otro monto para reemplazarlo.',
      waiting: 'Esperando pago del cliente',
      owed: 'Por pagar',
      paid: 'Pagada',
      totalsOwed: 'Por pagar',
      totalsWaiting: 'Esperando pago',
      totalsPaidYear: 'Pagado este año',
      totalsPaidIn: 'Pagado en',
      allTime: 'Todo el tiempo',
      totalsPaidAll: 'Pagado',
      filterAll: 'Todas',
      allCompanies: 'Todas las empresas',
      markPaid: 'Marcar pagada',
      markAllPaid: 'Marcar todo pagado',
      paidOnLabel: 'Pagada el',
      markPaidTitle: 'Marcar comisión pagada',
      totalsUnpaid: 'Por pagar + esperando',
      viewByJob: 'Por trabajo',
      viewByInvoice: 'Por factura',
      notInvoiced: 'Sin factura todavía',
      jobsCount: '{{n}} trabajos',
      jobsCountOne: '1 trabajo',
      undoAll: 'Deshacer pagos',
      undoAllConfirm: '¿Marcar estas comisiones como no pagadas?',
      undoPaid: 'Deshacer',
      undoConfirm: '¿Marcar esta comisión como no pagada?',
      paidOn: 'Pagada {{date}}',
      clientPaidOn: 'Cliente pagó {{date}}',
      empty: 'Aún no hay trabajos con comisión.',
      emptyHint: 'Aparecen aquí cuando una empresa activa el pago de comisión y te elige en el trabajo.',
      actionError: 'No se pudo actualizar',
    },
    settings: {
      title: 'Ajustes',
      emails: {
        title: 'Correos',
        subtitle: 'Personaliza los correos que Amixos escribe por ti. Déjalos vacíos para usar el mensaje estándar.',
        kinds: {
          invoice: { name: 'Factura', hint: 'Al enviar una factura o enviarla de nuevo.' },
          reminder: { name: 'Recordatorio de pago', hint: '"Enviar recordatorio" antes de la fecha de vencimiento.' },
          reminder_overdue: { name: 'Recordatorio de pago vencido', hint: '"Enviar recordatorio" después de la fecha de vencimiento.' },
          proposal: { name: 'Cotización / propuesta', hint: 'Al enviar una cotización. {{vencimiento}} es la fecha en que expira.' },
          price_sheet: { name: 'Lista de precios', hint: 'Al enviar una lista de precios a un cliente.' },
          policy: { name: 'Solicitud de póliza', hint: 'Al pedirle a tu agente el COI o el workers comp de un cliente.' },
        },
        subjectLabel: 'Asunto',
        bodyLabel: 'Mensaje',
        varsHint: 'Toca una variable para insertarla donde está el cursor.',
        policySubjectHint: 'Un solo asunto para COI, workers comp o ambos — usa {{docs}} para indicar cuál.',
        custom: 'Personalizado',
        standard: 'Estándar',
        reset: 'Usar el estándar',
        save: 'Guardar',
        saved: 'Guardado',
        saveError: 'No se pudo guardar. Intenta de nuevo.',
        testBtn: 'Enviarme una prueba',
        testSent: 'Prueba enviada a {{email}}.',
        testNeedGmail: 'Conecta Gmail en Ajustes → Conexiones para enviarte una prueba.',
        testFailed: 'No se pudo enviar la prueba.',
        testHint: 'Usa datos de ejemplo y lo que está escrito arriba (aunque no lo hayas guardado). Factura y cotización incluyen un PDF de ejemplo con tu diseño.',
        auto: {
          title: 'Recordatorios automáticos',
          subtitle: 'Envía el correo de recordatorio de pago (factura vencida) por ti cuando una factura sigue sin pagarse. Usa tu mensaje de arriba y la forma de envío de tus facturas (PDF / enlace).',
          enable: 'Enviar recordatorios automáticos por correo',
          firstLabel: 'Primer recordatorio',
          everyLabel: 'Luego cada',
          maxLabel: 'Máximo de recordatorios',
          daysUnit: 'días después del vencimiento',
          everyUnit: 'días',
          sendingFrom: 'Se envían desde {{email}} cada mañana. Nunca a facturas facturadas a través de otra empresa.',
          needGmail: 'Conecta Gmail en Ajustes → Conexiones para activar esto.',
          onlyNew: 'Solo facturas que venzan desde el {{date}}. Las más antiguas se pueden activar una por una en la factura.',
          errGmail: 'Gmail está desconectado — reconéctalo en Ajustes → Conexiones. Los recordatorios están en pausa.',
          errOther: 'El último envío automático falló ({{error}}). Se reintentará.',
        },
      },
      display: { heading: 'Pantalla', splitView: 'Vista dividida', splitViewHint: 'En pantallas anchas, muestra la lista junto al elemento abierto.', expand: 'Abrir en pantalla completa', backToSplit: 'Volver a vista dividida', fullPage: 'Página completa' },
      importHub: {
        subtitle: 'Migra la información de tu negocio desde otra app o archivos CSV.',
        orderHint: 'Sigue el orden — cada paso enlaza con el anterior: los trabajos se vinculan a clientes y equipo por nombre, y las facturas se enlazan a los trabajos por su Project ID.',
        step1Title: 'Importar clientes',
        step1Desc: 'Primero — los trabajos y facturas se vincularán a estos clientes.',
        step2Title: 'Importar equipo',
        step2Desc: 'Los líderes y cuadrillas de los trabajos se vinculan por nombre.',
        step3Title: 'Importar trabajos',
        step3Desc: 'Se enlazan a clientes y equipo. Incluye el Project ID para enlazar las facturas.',
        step4Title: 'Subir fotos',
        step4Desc: 'Selecciona todas las fotos a la vez — se asignan a cada proyecto por el nombre de archivo de la columna "Fotos".',
        step5Title: 'Importar facturas',
        step5Desc: 'Al final — cada línea se enlaza a su trabajo por Project ID.',
        step6Title: 'Importar historial de nómina',
        step6Desc: 'Pagos anteriores por trabajador y período — aparecen en Nómina → Historial de pagos.',
        step7Title: 'Importar equipos',
        step7Desc: 'Vehículos y maquinaria: marca, modelo, placa, valor, seguro y más.',
        step8Title: 'Importar inventario',
        step8Desc: 'Materiales y artículos: cantidades, costos, categorías y alertas de stock.',
        recentTitle: 'Importaciones recientes',
        recentEmpty: 'Aún no hay importaciones registradas.',
        recNew: 'nuevos',
        recUpdated: 'actualizados',
        recExisted: 'ya existían',
        recFailed: 'con errores',
        photos: {
          title: 'Subir fotos de proyectos',
          intro: 'Selecciona todas las fotos de una vez. Cada archivo se asigna a su proyecto según la columna "Fotos (nombres de archivo)" del CSV de trabajos (o si el nombre contiene el Project ID). Las fotos sin coincidencia NO se suben ni ocupan almacenamiento.',
          pendingSummary: '{{names}} fotos esperadas en {{jobs}} proyectos.',
          pendingByRef: '{{jobs}} proyectos con Project ID. Empareja por el ID en el nombre del archivo (p. ej. "Proyecto-0a4f0ca7.Foto 1.jpg").',
          noPending: 'No hay fotos pendientes. Importa trabajos con la columna "Fotos (nombres de archivo)" primero.',
          chooseBtn: 'Elegir fotos',
          dropHint: 'o arrastra los archivos aquí',
          matchedSummary: '{{files}} fotos coinciden con {{jobs}} proyectos.',
          unmatchedTitle: 'Sin coincidencia ({{count}})',
          unmatchedHint: 'Estos archivos no se subirán. Revisa el nombre o agrégalos manualmente en el proyecto.',
          uploadBtn: 'Subir {{count}} fotos',
          uploading: 'Subiendo {{done}} de {{total}}…',
          doneMsg: '{{count}} fotos subidas.',
          failedMsg: '{{count}} fotos fallaron.',
          alreadyMsg: '{{count}} ya estaban subidas — omitidas.',
          retryBtn: 'Reintentar fallidas',
          limitSkipped: '{{count}} omitidas por el límite de {{max}} fotos por proyecto.',
          clearBtn: 'Elegir otras fotos',
        },
      },
      tabs: {
        negocio: 'Negocio',
        trabajos: 'Trabajos',
        clientes: 'Clientes',
        empleados: 'Equipo',
        precios: 'Precios',
        importar: 'Importar datos',
        facturas: 'Facturas',
        facturaTema: 'Tema de factura',
        cuenta: 'Cuenta',
        conexiones: 'Conexiones',
        equipo: 'Equipo',
        actividad: 'Actividad',
        tienda: 'Tienda de módulos',
        navegacion: 'Navegación',
        correos: 'Correos',
        ubicaciones: 'Ubicaciones',
      },
      priceSheet: {
        title: 'Lista de precios',
        subtitle: 'Precios para cobrar trabajos automáticamente.',
        addBtn: 'Agregar precio',
        empty: 'Aún no hay precios. Agrega el primero para autocalcular trabajos.',
        nameLabel: 'Nombre',
        namePlaceholder: 'Ej. Ensamble de pivote nuevo',
        categoryLabel: 'Categoría',
        categoryPlaceholder: 'Ej. Pivotes nuevos',
        uncategorized: 'Sin categoría',
        modeLabel: 'Cómo se cobra',
        modePerUnit: 'Por unidad',
        modeFlat: 'Precio fijo',
        unitLabel: 'Unidad',
        unitPlaceholder: 'pies, corte, artículo…',
        rateLabel: 'Precio',
        flatWord: 'fijo',
        stateRatesLabel: 'Precios por estado',
        stateRatesHint: 'Opcional. Si el trabajo es en ese estado, se usa este precio.',
        clientRatesLabel: 'Precios por cliente',
        clientRatesHint: 'Opcional. Precio especial para un cliente — gana sobre el precio por estado.',
        addClientRate: '+ Agregar cliente',
        clientPickPlaceholder: 'Elegir cliente…',
        addStateRate: 'Agregar estado',
        addAllStates: 'Agregar todos los estados',
        statePlaceholder: 'Estado (ej. NE)',
        selectStatePlaceholder: 'Selecciona un estado',
        searchPlaceholder: 'Buscar precios...',
        unitHint: 'Opcional. Déjalo vacío para un precio fijo (no por unidad).',
        noResults: 'Sin resultados.',
        inactiveBadge: 'Inactivo',
        deactivate: 'Desactivar',
        activate: 'Activar',
        duplicate: 'Duplicar',
        copySuffix: '(copia)',
        deleteConfirm: '¿Eliminar este precio?',
        saveBtn: 'Guardar',
        tiersTitle: 'Niveles de precio',
        tiersHint: 'Modelos de precio para distintos clientes (ej. Estándar, Lejos, Mayoreo). Asigna un nivel a cada cliente.',
        addTier: 'Agregar nivel',
        tierNamePlaceholder: 'Ej. Lejos',
        deleteTierConfirm: '¿Eliminar este nivel?',
        tierRatesLabel: 'Precios por nivel',
        matchTermsLabel: 'Términos para autoprecio',
        matchTermsHint: 'Opcional. Otras formas de decirlo, siglas o abreviaturas — ayudan al botón Autoprecio a encontrar este precio.',
        matchTermsPlaceholder: 'torre, tower, pivote nuevo…',
        addonLabel: 'Es un cargo adicional (add-on)',
        addonHint: 'Se suma al precio base de cualquier línea cuyo texto contenga sus términos (ej. Boombacks +$0.25/pie). No es un precio base por sí solo.',
        addonBadge: 'Add-on',
        addonInlineLabel: 'Incluir en la línea del trabajo',
        addonInlineHint: 'En vez de una línea propia, suma este cargo al total de la línea que coincida (tarifa combinada). Útil si prefieres que no aparezca por separado.',
        clientTierLabel: 'Nivel de precio',
        clientTierNone: 'Estándar (base)',
        generateBtn: 'Generar hoja',
        detail: {
          added: 'Agregado {{date}}',
          lastChanged: 'Precio cambiado por última vez {{date}} · {{ago}}',
          unchangedSinceAdded: 'Mismo precio desde que se agregó · {{ago}}',
          noChangesSinceTracking: 'Sin cambios de precio desde que empezó el historial ({{date}})',
          historyTitle: 'Historial de precios',
          historyLoading: 'Cargando historial…',
          historyAdded: 'Agregado',
          historyBaseline: 'Precio al iniciar el historial',
          historyChanged: 'Precio cambiado',
          by: 'por {{name}}',
          none: 'ninguno',
          editBtn: 'Editar',
          showAll: 'Ver todo ({{count}})',
          showLess: 'Ver menos',
        },
        sync: {
          btn: 'Copiar a otras empresas',
          title: 'Copiar precios a otras empresas',
          subtitle: 'Las empresas elegidas quedarán con exactamente esta lista de precios. Sus precios actuales se reemplazan.',
          pickTargets: 'Copiar a',
          previewBtn: 'Ver qué cambia',
          previewing: 'Revisando…',
          summary: '{{updated}} actualizados · {{added}} nuevos · {{removed}} eliminados',
          clientCopied: '{{count}} precios de clientes se copian',
          clientSkipped: '{{count}} precios de clientes NO se copian',
          skippedHeading: 'No se copian',
          skippedNone: 'el cliente no existe en {{company}}',
          skippedAmbiguous: '{{count}} clientes posibles en {{company}}',
          skippedHint: 'Esos clientes tendrán el precio normal en esa empresa. Agrégalos (o corrige su correo/teléfono) y vuelve a copiar.',
          autoLabel: 'Auto-sincronizar',
          autoHint: 'Mantener sus precios idénticos automáticamente',
          autoSyncsFrom: 'Sincroniza desde {{company}}',
          autoIsSource: 'Comparte sus precios con otras empresas',
          autoDone: 'Auto-sincronización activa para {{companies}}. Los cambios aquí se copian solos.',
          autoOffFailed: 'No se pudo apagar: {{error}}',
          autoPendingHint: 'Se activa después de revisar los cambios y confirmar.',
          previewAutoBtn: 'Revisar y activar auto-sincronización',
          confirmAutoBtn: 'Reemplazar precios y activar auto-sincronización',
          autoInSync: 'Sincronizada: los cambios se copian solos',
          autoTurnedOff: 'Auto-sincronización apagada para {{company}}. Conserva sus precios actuales.',
          syncedBanner: 'Estos precios se sincronizan automáticamente desde {{company}}. Edítalos allá; los cambios hechos aquí se reemplazarían.',
          syncedBannerUnknown: 'otra empresa',
          stopSync: 'Dejar de sincronizar',
          stopConfirm: '¿Dejar de sincronizar? Esta empresa conserva sus precios actuales y podrás editarlos de nuevo.',
          matchedBy: 'por {{how}}',
          howEmail: 'correo',
          howPhone: 'teléfono',
          howName: 'nombre',
          howCompany: 'compañía',
          showMatches: 'Ver clientes emparejados',
          warning: 'Cualquier precio que hayas cambiado directamente en esas empresas se reemplaza.',
          confirmBtn: 'Reemplazar precios en {{companies}}',
          running: 'Copiando…',
          done: 'Listo — precios copiados a {{companies}}.',
          failed: 'No se pudo copiar: {{error}}',
          back: 'Atrás',
        },
        generateTitle: 'Generar hoja de precios',
        generateError: 'No se pudo generar la hoja de precios. Revisa tu conexión e inténtalo de nuevo.',
        forClient: 'Cliente',
        forState: 'Estado',
        selectClientPlaceholder: 'Elegir cliente…',
        searchClientPlaceholder: 'Buscar cliente por nombre o empresa…',
        noClientMatches: 'Sin resultados.',
        emailBtn: 'Enviar por correo',
        viewBtn: 'Ver hoja',
        emailPickTitle: '¿A quién se lo enviamos?',
        emailSubject: 'Lista de precios – {{business}}',
        emailDraftTitle: '¿Guardaste el PDF?',
        emailDraftBody: 'Abre el correo para {{to}} y adjunta el PDF que acabas de guardar.',
        emailDraftOpen: 'Abrir correo',
        emailDraftClose: 'Cerrar',
        emailBody: 'Hola {{name}},\n\nTe comparto nuestra lista de precios actualizada (adjunta en PDF).\n\nSaludos,\n{{business}}',
        generateForClientBtn: 'Generar lista de precios',
        preparedFor: 'Preparado para',
        sheetTitle: 'Hoja de precios',
        additionalCharges: 'Cargos adicionales',
        printBtn: 'Imprimir / Guardar PDF',
        generatedOn: 'Generado el',
        allStatesLabel: 'Todos los estados',
        genericSheet: 'Precios generales',
        customizeBtn: 'Personalizar',
        customizeTitle: 'Personalizar hoja de precios',
        accentColorLabel: 'Color principal',
        designLabel: 'Diseño',
        layoutHint: 'Usa el diseño de tus facturas o elige otra plantilla solo para la hoja de precios.',
        matchInvoice: 'Igual que mi factura',
        accentLabel: 'Color',
        accentReset: 'Usar el de la plantilla',
        accentFromLayout: 'El de la plantilla',
        accentInvoiceNote: '"Igual que mi factura" usa los colores de tu factura.',
        showLabel: 'Mostrar en la hoja',
        showCompany: 'Empresa del cliente (debajo del estado)',
        showContact: 'Nombre del contacto ("Preparado para")',
        showDate: 'Fecha de generación',
        validEnable: 'Mostrar fecha de validez de precios',
        validFor: 'Válidos por',
        validDaysUnit: 'días',
        footerNoteLabel: 'Nota al final',
        footerNotePlaceholder: 'Ej. Precios sujetos a cambio',
        sectionOrderLabel: 'Orden de secciones',
        sectionOrderHint: 'Arrastra con las flechas para reordenar las categorías.',
        reorderSections: 'Ordenar secciones',
        reorderHint: 'Mantén presionado un precio para moverlo. Este orden también se ve en las facturas.',
        savingOrder: 'Guardando orden...',
        excludeSection: 'No incluir al imprimir',
        includeSection: 'Incluir al imprimir',
        sectionEmpty: 'Sin precios en esta sección.',
      },
      navigation: {
        subtitle: 'Elige qué apps aparecen en la barra inferior.',
        title: 'Barra de navegación',
        intro: 'Elige hasta {{max}} apps para la barra inferior y arrástralas para ordenarlas. Inicio y Más siempre están.',
        inBarLabel: 'En la barra',
        availableLabel: 'Disponibles',
        reorderHint: 'Mantén presionada una app y arrástrala para reordenar.',
        inicioLabel: 'Inicio',
        masLabel: 'Más',
        fixedBadge: 'Fijo',
        maxNote: 'Hasta {{max}} apps personalizables',
        maxReached: 'Puedes elegir hasta {{max}} apps. Quita una para agregar otra.',
        minReached: 'Debes mantener al menos una app.',
        savedError: 'No se pudo guardar. Intenta de nuevo.',
      },
      employeesSection: {
        title: 'Campos de empleados',
        subtitle: 'Configura campos personalizados para tus empleados.',
        customFieldsSubtitle: 'Campos extra que aparecerán en el formulario de cada empleado.',
      },
      jobsSection: {
        title: 'Campos del trabajo',
        subtitle: 'Reordena los campos, marca cuáles son requeridos, y agrega campos personalizados.',
      },
      invoicesSection: {
        title: 'Campos de la factura',
        subtitle: 'Reordena los campos, marca cuáles son requeridos, y agrega campos personalizados.',
      },
      crewMode: {
        heading: 'Modo cuadrilla',
        subtitle: 'Permite a los líderes asignar la cuadrilla y registrar sus horas. Desactívalo si trabajas solo: oculta los selectores de líder, cuadrilla y choferes en los trabajos.',
        saveBtn: 'Guardar modo cuadrilla',
        saveSuccess: 'Modo cuadrilla guardado.',
        saveError: 'No se pudo guardar.',
      },
      itemTypes: {
        heading: 'Materiales y mano de obra',
        subtitle: 'Muestra la sección de Materiales y mano de obra (con etiquetas Mano de obra / Material / Equipo / Otro) en los trabajos. Desactívalo para ocultarla por completo — para negocios que no detallan líneas. Las propuestas siempre la mantienen.',
        toggleLabel: 'Mostrar sección',
        saveSuccess: 'Guardado',
        saveError: 'No se pudo guardar',
      },
      crewFinderToggle: {
        heading: 'Sugerir cuadrilla',
        subtitle: 'Muestra un botón “Sugerir cuadrilla” en el formulario de trabajo que ordena a tu equipo por cercanía al trabajo y quién está libre ese día. Desactívalo si solo asignas a tu propio equipo.',
        toggleLabel: 'Mostrar botón',
        saveSuccess: 'Guardado',
        saveError: 'No se pudo guardar',
      },
      privateOnInvoice: {
        heading: 'Privado al facturar',
        subtitle: 'Cambia automáticamente los trabajos a privado (ocultos para la cuadrilla) en cuanto se facturan. Aplica a todos los caminos: detalle, generación de factura e importación.',
        toggleLabel: 'Cambiar trabajos a privado al facturar',
      },
      jobAlerts: {
        heading: 'Alertas de trabajos próximos',
        subtitle: 'Resalta los trabajos cuya fecha de inicio se acerca para que sepas cuáles necesitan ser programados.',
        enabledLabel: 'Activar alertas',
        enabledHint: 'Cuando esté activo, cada trabajo programado mostrará un borde de color en la lista según los niveles configurados.',
        levelsHeading: 'Niveles de alerta',
        levelsEmpty: 'Agrega al menos un nivel para mostrar alertas en las tarjetas.',
        daysLabel: 'Días antes',
        colorLabel: 'Color',
        daysSuffixOne: 'día antes',
        daysSuffixMany: 'días antes',
        addLevelBtn: 'Agregar nivel',
        removeLevelLabel: 'Eliminar nivel',
        overdueHeading: 'Indicador de atrasados',
        overdueSubtitle: 'Marca en rojo los trabajos que ya pasaron su fecha programada y aún no se completan.',
        overdueBadge: 'Atrasado',
        colors: {
          red: 'Rojo',
          orange: 'Naranja',
          yellow: 'Amarillo',
          blue: 'Azul',
          purple: 'Morado',
        },
        saveBtn: 'Guardar alertas',
        saveSuccess: '¡Guardado!',
        saveError: 'Error al guardar.',
      },
      assignmentFieldsSection: {
        title: 'Campos por trabajador',
        subtitle: 'Campos que el líder llenará para cada trabajador.',
      },
      contactsStats: {
        heading: 'Resumen de contactos',
        clientsLabel: 'Clientes',
        contactsLabel: 'Personas de contacto',
        totalLabel: 'Total',
        googleHint: 'Los clientes y sus personas de contacto se sincronizan con Google Contacts cuando la sincronización está activa.',
      },
      unsavedChangesTitle: 'Cambios sin guardar',
      unsavedChangesMessage: '¿Descartar los cambios? Esta acción no se puede deshacer.',
      discardBtn: 'Descartar',
      fieldTypes: {
        text: 'Texto',
        note: 'Nota (texto largo)',
        number: 'Número',
        date: 'Fecha',
        boolean: 'Sí / No',
        select: 'Lista de opciones',
      },
      pipelineSteps: {
        proposal: { label: 'Cotización', description: 'Fase inicial de cotizaciones' },
        sent: { label: 'Enviada', description: 'Cotización enviada al cliente' },
        accepted: { label: 'Aceptada', description: 'Cotización aceptada por el cliente' },
        scheduled: { label: 'Programado', description: 'Trabajo agendado con fecha' },
        in_progress: { label: 'En progreso', description: 'Trabajo actualmente en ejecución' },
        completed: { label: 'Completado', description: 'Trabajo terminado' },
        invoiced: { label: 'Facturado', description: 'Factura generada para el trabajo' },
      },
      business: {
        heading: 'Información del negocio',
        subtitle: 'Datos básicos de tu empresa.',
        nameLabel: 'Nombre del negocio',
        logoLabel: 'Logo',
        logoUploadBtn: 'Subir logo',
        logoChangeBtn: 'Cambiar logo',
        logoRemoveBtn: 'Quitar logo',
        logoRemoveConfirm: '¿Quitar el logo? Se eliminará permanentemente.',
        logoUploading: 'Subiendo…',
        logoError: 'No se pudo subir el logo. Intenta de nuevo.',
        logoSizeError: 'La imagen supera el límite de 2 MB.',
        cropper: {
          title: 'Ajustar logo',
          hint: 'Acerca y arrastra para que el logo llene el cuadro. "Ajustar solo" recorta el espacio vacío alrededor.',
          zoomLabel: 'Zoom',
          autoFitBtn: 'Ajustar solo',
          resetBtn: 'Restablecer',
          applyBtn: 'Usar este recorte',
        },
        contactHeading: 'Contacto',
        emailLabel: 'Correo electrónico',
        phoneLabel: 'Teléfono',
        websiteLabel: 'Sitio web',
        addressHeading: 'Dirección',
        addressLabel: 'Dirección',
        cityLabel: 'Ciudad',
        stateLabel: 'Estado',
        zipLabel: 'Código postal',
        legalHeading: 'Información fiscal y legal',
        policyAgentsHeading: 'Agente de seguros',
        policyAgentsHint: 'Para pedirle por correo el COI o el workers comp de un cliente (botón "Enviar póliza" en el cliente).',
        coiAgentLabel: 'Agente COI',
        workcompAgentLabel: 'Agente Workers Comp',
        agentNameLabel: 'Nombre del agente',
        agentEmailLabel: 'Correo del agente',
        workcompFallbackHint: 'Déjalo vacío si es el mismo agente del COI.',
        taxIdLabel: 'ID fiscal / EIN',
        licenseLabel: 'Número de licencia',
        invoiceHeading: 'Facturación',
        invoiceNotesLabel: 'Notas predeterminadas de factura',
        invoiceNotesPlaceholder: 'Términos de pago, instrucciones de transferencia, etc.',
        operatingHoursHeading: 'Horario de atención',
        operatingHoursSub: 'Define tu horario para recibir un aviso cuando un trabajo se programe fuera de él.',
        closedLabel: 'Cerrado',
        openTimeLabel: 'Abre',
        closeTimeLabel: 'Cierra',
        days: {
          mon: 'Lunes',
          tue: 'Martes',
          wed: 'Miércoles',
          thu: 'Jueves',
          fri: 'Viernes',
          sat: 'Sábado',
          sun: 'Domingo',
        },
        saveError: 'Error al guardar.',
        saveSuccess: '¡Guardado!',
      },
      pipeline: {
        heading: 'Etapas del proceso',
        subtitle: 'Desactiva las etapas que no uses en tu flujo de trabajo. Las etapas desactivadas no se mostrarán en el pipeline de trabajos.',
        saveBtn: 'Guardar configuración',
        saveError: 'Error al guardar.',
        saveSuccess: '¡Guardado!',
      },
      requiredFields: {
        heading: 'Campos obligatorios',
        subtitle: 'Elige cuáles campos son obligatorios al crear o editar un cliente.',
        saveBtn: 'Guardar preferencias',
        saveError: 'Error al guardar.',
        saveSuccess: '¡Guardado!',
      },
      invoices: {
        heading: 'Configuración predeterminada',
        subtitle: 'Términos por defecto y campos personalizados de tus facturas.',
        defaultLanguageLabel: 'Idioma de factura por defecto',
        defaultLanguageHint: 'El idioma en que empiezan las facturas nuevas. Puedes cambiarlo en cada factura.',
        emailDeliveryLabel: 'Envío por correo',
        emailDeliveryHint: 'Qué se incluye al enviar una factura por correo.',
        emailDeliveryPdf: 'Solo adjuntar PDF',
        emailDeliveryLink: 'Solo enlace',
        emailDeliveryBoth: 'PDF y enlace',
        emailLinkMissingWarning: 'El envío incluye un enlace, pero tu mensaje no tiene el marcador {{enlace}} — el cliente no recibirá el enlace. Agrega {{enlace}} al mensaje o cambia a "Solo adjuntar PDF".',
        emailLinkUnusedWarning: 'El envío es "Solo adjuntar PDF", pero tu mensaje tiene el marcador {{enlace}} — se quitará y no se enviará ningún enlace. Cambia a "Solo enlace" o "PDF y enlace" para incluirlo, o quita {{enlace}}.',
        dueDaysLabel: 'Días de vencimiento por defecto',
        dueDaysHint: 'Al crear una factura, la fecha de vencimiento se pone automáticamente a estos días de la fecha de emisión. Si lo dejas vacío, se usan 30 días (Neto 30).',
        taxRateLabel: 'Impuesto por defecto (%)',
        taxRateHint: 'Se aplica a las facturas nuevas; puedes ajustarlo en cada factura. Déjalo vacío o en 0 para no cobrar impuesto. No cambia las facturas ya creadas.',
        qtyFieldLabel: 'Campo para la cantidad',
        qtyFieldHint: 'Cuando un trabajo no tiene materiales y mano de obra, usa el valor de este campo personalizado (ej. "Total pies") como la cantidad de la línea. Déjalo en "Ninguno" para usar 1.',
        qtyFieldNone: 'Ninguno (cantidad 1)',
        startNumberLabel: 'Número inicial de factura',
        startNumberHint: 'La primera factura usará este número y las siguientes se numeran en orden (FAC-1000, FAC-1001…). No cambia las facturas ya creadas.',
        notesLabel: 'Notas / términos por defecto',
        notesPlaceholder: 'Términos de pago, instrucciones de transferencia, etc.',
        emailHeading: 'Email al enviar factura',
        emailSubtitle: 'Personaliza el correo que se abre al presionar "Enviar factura". No cambia el documento de la factura.',
        emailSubjectLabel: 'Asunto del email',
        emailBodyLabel: 'Mensaje del email',
        emailVarsHint: 'Toca una variable para insertarla donde esté el cursor. Déjalo vacío para usar el mensaje estándar.',
        saveError: 'Error al guardar.',
        saveSuccess: '¡Guardado!',
        confirmDeleteField: '¿Eliminar este campo? Los datos en facturas existentes se perderán.',
        design: {
          title: 'Diseño de factura',
          subtitle: 'Elige una plantilla y personalízala. Se aplica a la vista, al PDF y al enlace público.',
          defaultLanguage: 'Idioma por defecto de la factura',
          defaultLanguageHint: 'Las facturas nuevas se crean en este idioma. Puedes cambiarlo en cada factura.',
          layout: 'Disposición',
          layoutModes: { structured: 'Estructurada', freeform: 'Libre' },
          builderHint: 'Arrastra cada sección para moverla y usa la esquina para cambiar su tamaño.',
          builderMobileHint: 'La disposición libre se edita desde la web. Aquí puedes ver el resultado.',
          preset: 'Plantilla',
          presets: {
            classic: 'Plantilla 1', band: 'Plantilla 2', sidebar: 'Plantilla 3', split: 'Plantilla 4',
            stamp: 'Plantilla 5', leftbar: 'Plantilla 6', centered: 'Plantilla 7', minimal: 'Plantilla 8',
            hero: 'Plantilla 9', ledger: 'Plantilla 10', masthead: 'Plantilla 11', boutique: 'Plantilla 12',
            wave: 'Plantilla 13', fresh: 'Plantilla 14', orbit: 'Plantilla 15', prism: 'Plantilla 16',
          },
          presetGroups: {},
          browseThemes: 'Ver plantillas',
          themesTitle: 'Elige una plantilla',
          useTheme: 'Usar esta plantilla',
          currentTheme: 'Plantilla actual',
          archetype: 'Estilo de encabezado',
          archetypeHint: 'Cambia la estructura del encabezado sin cambiar de plantilla.',
          archetypes: {
            classic: 'Clásico', band: 'Banda', centered: 'Centrado', sidebar: 'Lateral', minimal: 'Minimalista',
          },
          accent: 'Color de acento',
          font: 'Tipografía',
          fonts: { sans: 'Sans serif', helvetica: 'Helvetica', gillsans: 'Gill Sans', futura: 'Futura', avenir: 'Avenir', optima: 'Optima', trebuchet: 'Trebuchet', verdana: 'Verdana', serif: 'Serif (Georgia)', times: 'Times', palatino: 'Palatino', baskerville: 'Baskerville', didot: 'Didot', hoefler: 'Hoefler', typewriter: 'American Typewriter', copperplate: 'Copperplate', mono: 'Monoespaciada', courier: 'Courier' },
          density: 'Densidad',
          densities: { comfortable: 'Cómoda', compact: 'Compacta' },
          showLogo: 'Mostrar logo',
          logoSize: 'Tamaño del logo',
          logoSizes: { sm: 'Pequeño', md: 'Mediano', lg: 'Grande' },
          sections: 'Secciones',
          sectionNames: {
            header: 'Encabezado', billTo: 'Facturar a', lineItems: 'Conceptos', totals: 'Totales',
            customFields: 'Campos personalizados', notes: 'Notas', paymentInstructions: 'Instrucciones de pago', footer: 'Pie de página',
          },
          columns: 'Columnas',
          columnNames: { qty: 'Cant.', rate: 'Precio', total: 'Total' },
          textBlocks: 'Bloques de texto',
          headerNote: 'Nota del encabezado',
          paymentInstructionsField: 'Instrucciones de pago',
          footerField: 'Pie de página',
          preview: 'Vista previa',
          elements: {
            addText: 'Texto',
            addField: 'Campo',
            addLogo: 'Logo',
            addShape: 'Forma',
            addIcon: 'Ícono',
            shapeKinds: { rectangle: 'Rectángulo', ellipse: 'Círculo' },
            fillColor: 'Relleno',
            opacity: 'Opacidad',
            cornerRadius: 'Esquinas',
            selectField: 'Elige un campo…',
            textContent: 'Texto',
            fontSize: 'Tamaño',
            color: 'Color',
            align: 'Alineación',
            deleteEl: 'Eliminar',
            empty: 'Arrastra los elementos para colocarlos. Toca uno para editarlo.',
          },
          decoration: 'Decoración',
          decorations: { none: 'Ninguna', corners: 'Esquinas', wave: 'Onda', arc: 'Arco' },
          pageTint: 'Tinte de fondo',
          fields: {
            businessName: 'Nombre del negocio', businessContact: 'Contacto del negocio',
            invoiceTitle: 'Título (Factura)', invoiceNumber: 'Número de factura', status: 'Estado',
            issueDate: 'Fecha de emisión', dueDate: 'Fecha de vencimiento',
            billToLabel: 'Etiqueta "Facturar a"', billToName: 'Nombre del cliente', billToContact: 'Contacto del cliente',
            lineItems: 'Tabla de conceptos', subtotal: 'Subtotal', tax: 'Impuesto', total: 'Total',
            notes: 'Notas', paymentInstructions: 'Instrucciones de pago',
            headerNote: 'Nota del encabezado', footer: 'Pie de página',
          },
          elementFont: 'Fuente',
          undo: 'Deshacer',
          redo: 'Rehacer',
          copyTheme: 'Empezar desde una plantilla',
          copyThemeTitle: 'Empezar desde una plantilla',
          blankTheme: 'En blanco',
        },
      },
      customFields: {
        heading: 'Campos personalizados',
        subtitle: 'Campos extra que aparecen en el formulario de cada cliente.',
        addBtn: 'Agregar',
        emptyState: 'Sin campos personalizados.',
        requiredBadge: 'Requerido',
        addModalTitle: 'Nuevo campo personalizado',
        editModalTitle: 'Editar campo personalizado',
        fieldNameLabel: 'Nombre del campo *',
        fieldNamePlaceholder: 'ej. Número de contrato',
        fieldNameLabelEs: 'Nombre (Español)',
        fieldNameLabelEn: 'Nombre (English)',
        translationHint: 'Completa al menos uno. Cada usuario ve el nombre en su idioma; si falta, se usa el otro.',
        keyLabel: 'Clave',
        fieldTypeLabel: 'Tipo de campo',
        optionsLabel: 'Opciones',
        optionsHint: '(una por línea)',
        optionsPlaceholder: 'Opción 1\nOpción 2\nOpción 3',
        requiredToggleLabel: 'Campo requerido',
        integerOnlyToggleLabel: 'Solo números enteros',
        integerOnlyHint: 'Sin decimales (ej. 5, no 5.5)',
        thousandsToggleLabel: 'Separador de miles',
        thousandsHint: 'Muestra 1,000 en vez de 1000',
        multiToggleLabel: 'Permitir varias opciones',
        multiHint: 'Se pueden marcar varias a la vez',
        addFieldBtn: 'Agregar campo',
        updateFieldBtn: 'Actualizar campo',
        errorNameRequired: 'El nombre del campo es requerido',
        errorDuplicate: 'Ya existe un campo con ese nombre',
        errorSave: 'Error al guardar.',
        confirmDelete: '¿Eliminar este campo? Los datos en clientes existentes se perderán.',
      },
      account: {
        danger: {
          heading: 'Zona de peligro',
          deleteAccount: 'Eliminar mi cuenta',
          deleteAccountBody: 'Tu acceso se cierra hoy y tus datos se eliminan en 30 días. Puedes restaurarla iniciando sesión antes de esa fecha.',
          deleteBusiness: 'Eliminar este negocio',
          deleteBusinessBody: 'Elimina el negocio y TODOS sus datos (clientes, trabajos, facturas) para todo el equipo. Sus cuentas siguen existiendo.',
          blockedTitle: 'Primero resuelve tus negocios',
          blockedBody: 'Eres dueño de un negocio con otras personas. Transfiere el negocio a otro administrador o elimínalo antes de borrar tu cuenta.',
          blockedMember: '{{name}} · {{count}} miembro(s) más',
          blockedDismiss: 'Entendido',
          confirmTitle: '¿Eliminar definitivamente?',
          confirmBody: 'Cancelaremos tu suscripción hoy. Tus datos se eliminan el {{date}} y no se pueden recuperar después.',
          confirmBusinessBody: 'Se eliminarán los datos de {{name}} el {{date}} para todo el equipo. La suscripción se cancela hoy.',
          typeToConfirm: 'Escribe {{word}} para confirmar',
          confirmWord: 'ELIMINAR',
          confirmBtn: 'Eliminar',
          cancelBtn: 'Cancelar',
          scheduled: 'Tu cuenta se eliminará el {{date}}.',
          scheduledBusiness: 'El negocio se eliminará el {{date}}.',
          failed: 'No se pudo procesar. Intenta de nuevo.',
          pendingTitle: 'Tu cuenta está programada para eliminarse',
          pendingBody: 'Se elimina el {{date}} (en {{days}} días). Puedes restaurarla hasta entonces.',
          pendingBusinessBanner: 'Este negocio se eliminará el {{date}}.',
          restoreBusinessBtn: 'Cancelar eliminación',
          restoreBusinessFailed: 'No se pudo cancelar. Intenta de nuevo.',
          paywallLink: 'Eliminar negocio o cuenta',
          paywallHint: 'No necesitas un plan para eliminar tus datos.',
          restoreBtn: 'Restaurar cuenta',
          restoreNote: 'Tu suscripción ya se canceló — tendrás que elegir un plan de nuevo.',
          signOutBtn: 'Cerrar sesión',
        },
        heading: 'Cuenta',
        subtitle: 'Tu información de acceso.',
        emailLabel: 'Correo',
        roleLabel: 'Rol',
        firstNameLabel: 'Nombre',
        lastNameLabel: 'Apellido',
        saveNameBtn: 'Guardar nombre',
        nameSaveSuccess: 'Nombre actualizado.',
        nameSaveError: 'No se pudo guardar el nombre.',
        businessesHeading: 'Tus negocios',
        businessesSubtitle: 'Negocios donde eres miembro y tu rol en cada uno.',
        businessesEmpty: 'Aún no eres miembro de ningún negocio.',
        logoutConfirm: '¿Seguro que quieres cerrar sesión?',
      },
      language: {
        heading: 'Idioma',
        subtitle: 'Elige el idioma para mostrar la interfaz.',
        label: 'Idioma de la interfaz',
        savedNote: 'Los cambios se aplican al instante.',
        autoOption: 'Automático',
        autoHint: 'Sigue el idioma del teléfono',
      },
      password: {
        heading: 'Cambiar contraseña',
        subtitle: 'Actualiza tu contraseña de acceso.',
        currentPasswordLabel: 'Contraseña actual',
        currentPasswordPlaceholder: 'Tu contraseña actual',
        newPasswordLabel: 'Nueva contraseña',
        newPasswordPlaceholder: 'Mínimo 8 caracteres',
        showPassword: 'Mostrar contraseña',
        hidePassword: 'Ocultar contraseña',
        saveBtn: 'Actualizar contraseña',
        errorMinLength: 'Mínimo 8 caracteres',
        errorWeak: 'Debe incluir mayúscula, minúscula, número y símbolo (ej. Sol#2026casa)',
        errorPwned: 'Esa contraseña apareció en una filtración de datos. Elige otra.',
        errorSamePassword: 'La nueva contraseña debe ser distinta de la actual.',
        errorCurrentRequired: 'Ingresa tu contraseña actual.',
        errorCurrentWrong: 'La contraseña actual es incorrecta.',
        errorPrefix: 'Error: {{message}}',
        requirementsHint: 'Mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo.',
        successMsg: '¡Contraseña actualizada!',
      },
      support: {
        heading: 'Soporte y comentarios',
        subtitle: '¿Tienes un problema o una idea? Escríbenos y te ayudamos.',
        contactBtn: 'Enviar correo',
        bugHeading: 'Reportar un problema',
        bugBody: 'Agita el teléfono en cualquier pantalla para reportar algo que no funcionó.',
        bugBtn: 'Reportar un problema',
        shakeToggle: 'Agitar para reportar',
        shakeToggleHint: 'Desactívalo si se abre solo.',
        emailSubject: 'Amixos — Soporte / Comentarios',
        legalHeading: 'Legal',
        privacy: 'Aviso de privacidad',
        terms: 'Términos de servicio',
        accessibility: 'Accesibilidad',
        legalHint: 'Se abren en tu navegador.',
        noMailApp: 'No se pudo abrir tu app de correo. Escríbenos a {{email}}.',
      },
      google: {
        heading: 'Google',
        subtitle: 'Sincroniza tus clientes con Google Contactos y envía correos desde tu Gmail.',
        scopeNote: 'Esta conexión es por negocio. Negocio activo: {{name}}',
        statusCheckError: 'No se pudo verificar la conexión. Revisa tu internet o la configuración del API.',
        connectBtn: 'Conectar con Google',
        reconnectBtn: 'Reconectar con Google',
        gmailTitle: 'Enviar correos desde Gmail',
        gmailHint: 'Envía facturas, cotizaciones y recordatorios desde tu propio Gmail, con el PDF adjunto. Aparecen en tus Enviados y las respuestas te llegan a ti.',
        gmailSendingFrom: 'Se envían desde {{email}}',
        gmailConnectBtn: 'Conectar Gmail',
        gmailBusinessToggle: 'Usar este Gmail para todo el negocio',
        gmailBusinessToggleHint: 'Todos los que pueden enviar correos los enviarán desde esta cuenta y las respuestas llegarán aquí.',
        gmailBusinessActive: 'Este negocio envía sus correos desde {{email}} (cuenta del negocio, configurada por el dueño).',
        gmailBusinessReconnect: 'La cuenta de Gmail del negocio necesita reconectarse. Pídele al dueño que la reconecte; mientras tanto se usa tu app de correo.',
        contactsSyncLabel: 'Google Contactos',
        contactsSyncHint: 'Cuando agregas un cliente, también se guarda en tus contactos de Google para que aparezca su nombre cuando te llamen.',
        contactsConnectBtn: 'Conectar Google Contactos',
        connectBothBtn: 'Conectar Contactos y Gmail',
        onlyContactsBtn: 'Solo Contactos',
        onlyGmailBtn: 'Solo Gmail',
        contactsOff: 'Apagado',
        turnOffBtn: 'Desactivar',
        disconnectAllBtn: 'Desconectar Google',
        disconnectAllHint: 'Detiene la sincronización de contactos y el envío desde Gmail en este negocio.',
        disconnectBtn: 'Desconectar',
        forceSyncBtn: 'Forzar sincronización manual',
        connected: 'Conectado',
        disconnected: 'No conectado',
        reconnectNeeded: 'Reconexión requerida',
        contactGroupLabel: 'Grupo de contactos',
        contactGroupNoneOption: 'Mis contactos (predeterminado)',
        lastSyncedAt: 'Última sincronización',
        lastSyncError: 'Último error',
        connectError: 'No se pudo conectar con Google. Intenta de nuevo.',
        cancelled: 'Conexión cancelada.',
        disconnectTitle: 'Desconectar Google Contactos',
        disconnectBody: 'Tus clientes de Amixos ya no se sincronizarán con Google.',
        disconnectCountGeneric: '¿Qué quieres hacer con los contactos que Amixos agregó a Google?',
        disconnectCountWithNumber: '¿Qué quieres hacer con los {{count}} contactos que Amixos agregó a Google?',
        disconnectKeepBtn: 'Mantener en Google',
        disconnectDeleteBtn: 'Eliminar de Google',
        backfillTitle: 'Sincronizar clientes existentes',
        backfillBody: 'Tienes {{count}} clientes en Amixos que aún no están en Google. ¿Quieres agregarlos a tus contactos de Google ahora?',
        backfillSyncBtn: 'Sí, sincronizar',
        backfillSkipBtn: 'No, gracias',
        backfillProgress: 'Sincronizando {{count}} contactos...',
        backfillDoneTitle: '¡Sincronización completa!',
        backfillDoneBody: '{{created}} agregados, {{linked}} vinculados.',
        backfillFailedToast: 'No se pudo completar la sincronización.',
        templateTitle: 'Plantilla de notas',
        templateHint: 'Personaliza el campo "Notas" de Google Contacts. Algunos campos personalizados no se ven en dispositivos que no usan Google Contacts de forma nativa. Usa {{Etiqueta del campo}} para insertar el valor. Las líneas con campos vacíos se omiten automáticamente.',
        templatePlaceholder: 'Ej.\nMarca de Pivot: {{Marca de Pivot}}\nMarca de Granero: {{Marca de Granero}}',
        templateAvailable: 'Disponibles',
        templateSaveBtn: 'Guardar plantilla',
        templateSaving: 'Guardando…',
        templateSaved: 'Plantilla guardada. Se aplicará al próximo sync.',
        templateSaveError: 'No se pudo guardar la plantilla. Intenta de nuevo.',
        templateReapplyBtn: 'Aplicar a contactos existentes',
        templateReapplyEmpty: 'No hay contactos sincronizados a los que aplicar la plantilla todavía.',
        templateReapplyConfirmTitle: '¿Aplicar la plantilla a contactos existentes?',
        templateReapplyConfirmBody: 'Se actualizarán {{count}} contactos sincronizados con Google. Tomará varios minutos. Puedes cancelar en cualquier momento.',
        templateReapplyConfirmBtn: 'Aplicar',
      },
      team: {
        heading: 'Equipo',
        subtitle: 'Invita a tu equipo y administra sus permisos',
        membersHeading: 'Miembros',
        invitesHeading: 'Invitaciones pendientes',
        inviteBtn: 'Invitar miembro',
        inviteModalTitle: 'Invitar a un miembro',
        emailLabel: 'Correo electrónico',
        emailPlaceholder: 'correo@ejemplo.com',
        roleLabel: 'Rol',
        sendInviteBtn: 'Enviar invitación',
        sending: 'Enviando...',
        copyLinkBtn: 'Copiar enlace',
        linkCopied: 'Enlace copiado',
        pendingBadge: 'Pendiente',
        expiredBadge: 'Expirada',
        acceptedBadge: 'Aceptada',
        revokeBtn: 'Revocar',
        removeBtn: 'Quitar',
        verComoBtn: 'Ver como',
        verComoNotAllowed: 'No puedes ver la cuenta de este usuario.',
        verComoNotMember: 'Este usuario ya no es miembro.',
        verComoOtherBusiness: 'No puedes usar «Ver como» con alguien que también pertenece a otro negocio.',
        verComoFailed: 'No se pudo iniciar “Ver como”. Inténtalo de nuevo.',
        changeRoleBtn: 'Cambiar rol',
        youSuffix: '(tú)',
        ownerSuffix: '(propietario)',
        noMembersYet: 'Aún no hay miembros además de ti.',
        noPendingInvites: 'No hay invitaciones pendientes.',
        inviteSentToast: 'Invitación enviada a {{email}}.',
        inviteFailedToast: 'No se pudo enviar la invitación.',
        inviteEmailFailed: 'Invitación creada, pero no pudimos enviar el correo. Copia el enlace y compártelo.',
        confirmRemove: '¿Quitar a {{name}} del negocio?',
        confirmRevoke: '¿Revocar la invitación para {{email}}?',
        errorInviteSelf: 'No puedes invitarte a ti mismo.',
        errorAlreadyMember: 'Esta persona ya es miembro.',
        errorSeatLimit: 'Tu plan permite {{limit}} miembros y ya los tienes. Mejora tu plan para agregar a alguien más.',
        errorAlreadyInvited: 'Ya hay una invitación pendiente para este correo.',
      },
      activity: {
        heading: 'Actividad',
        subtitle: 'Registro de cambios importantes en este negocio',
        emptyState: 'Aún no hay actividad registrada.',
        loadMore: 'Cargar más',
        unknownUser: 'Usuario desconocido',
        searchPlaceholder: 'Buscar por persona, acción o detalle...',
        noResults: 'Ningún cambio coincide con tu búsqueda.',
        timeJustNow: 'ahora mismo',
        timeMinutesAgo: 'hace {{n}} min',
        timeHoursAgo: 'hace {{n}} h',
        timeDaysAgo: 'hace {{n}} d',
      },
      store: {
        heading: 'Tienda de módulos',
        subtitle: 'Activa o desactiva los módulos para tu negocio.',
        statusAvailable: 'Disponible',
        statusComingSoon: 'Próximamente',
        enabledBadge: 'Activo',
        enable: 'Activar',
        disable: 'Desactivar',
        enableConfirmTitle: '¿Activar {{name}}?',
        enableConfirmBody: 'Estos módulos no son necesarios — agregan funciones extra para tu negocio. Puedes desactivarlo en cualquier momento.',
        disableConfirmTitle: '¿Desactivar {{name}}?',
        disableConfirmBody: 'Perderás acceso a las funciones de este módulo. Tus datos se conservan y puedes volver a activarlo cuando quieras.',
        searchPlaceholder: 'Buscar módulo...',
        categoryAll: 'Todos',
        categoryTools: 'Herramientas',
        categoryIndustry: 'Industria',
        noResults: 'No se encontraron módulos.',
        moreComingTitle: 'Más módulos en camino',
        moreComingBody: 'Estamos construyendo más. Escríbenos y dinos cuál necesita tu industria.',
      },
    },
    modules: {
      placeholder: {
        heading: 'Próximamente',
        body: 'Este módulo aún está en desarrollo. Pronto podrás usarlo aquí.',
      },
      crash: {
        title: 'Este módulo no se pudo abrir',
        body: 'El resto de la app sigue funcionando. Intenta de nuevo o vuelve más tarde.',
        retry: 'Reintentar',
        details: 'Ver detalles técnicos',
      },
      list: {
        map:          { name: 'Mapa',         description: 'Visualiza clientes, trabajos y empleados en un mapa' },
        mechanic:     { name: 'Mecánico',     description: 'Órdenes de trabajo, VIN, partes, diagnóstico' },
        salon:        { name: 'Salón',        description: 'Citas, comisiones de estilistas, menú de servicios' },
        landscaping:  { name: 'Jardinería',   description: 'Propiedades, calendario estacional, equipo' },
        restaurant:   { name: 'Restaurante',  description: 'Mesas, menú, pedidos, inventario de cocina' },
        cleaning:     { name: 'Limpieza',     description: 'Rutas, listas de tareas, productos' },
        construction: { name: 'Construcción', description: 'Permisos, planos, mediciones, subcontratistas' },
        rentals:      { name: 'Propiedades en renta', description: 'Inquilinos, pagos, contratos, solicitudes de mantenimiento' },
        loyalty:      { name: 'Programa de lealtad',   description: 'Recompensas y puntos de clientes frecuentes' },
        trainer:      { name: 'Entrenador',            description: 'Planes de entrenamiento y alimentación para tus clientes' },
        files:        { name: 'Archivos',              description: 'Manuales y documentos que tu equipo puede abrir (sube archivos o pega enlaces)' },
        fundraising:  { name: 'Recaudación',           description: 'Para organizaciones sin fines de lucro: metas y fondos recaudados' },
        equipment:    { name: 'Maquinaria',            description: 'Camiones, autos, equipo pesado y todo lo demás de tu negocio' },
        inventory:    { name: 'Inventario',            description: 'Productos, partes y materiales con conteo de existencias' },
        wedding:      { name: 'Bodas',                 description: 'Invitados, cronograma del evento y planeación' },
        dealership:   { name: 'Concesionario',         description: 'Inventario de autos y ventas del lote' },
        messaging:    { name: 'Mensajería SMS',        description: 'Envía mensajes de texto a tus clientes con Twilio o ClickSend' },
      },
      messaging: {
        title: 'Mensajería SMS',
        subtitle: 'Conecta tu proveedor y manda mensajes a tus clientes desde Amixos.',
        connectTitle: 'Conectar proveedor',
        providerLabel: 'Proveedor',
        providerHint: 'Usa tu propia cuenta de Twilio o ClickSend.',
        twilio: 'Twilio',
        clicksend: 'ClickSend',
        accountSidLabel: 'Account SID',
        authTokenLabel: 'Auth Token',
        usernameLabel: 'Usuario',
        apiKeyLabel: 'API Key',
        fromNumberLabel: 'Número remitente',
        fromNumberHint: 'El número desde el que se envían los SMS (formato +1...).',
        saveBtn: 'Conectar',
        verifying: 'Verificando…',
        connected: 'Conectado',
        connectedVia: 'Conectado con {{provider}}',
        fromShown: 'Desde {{number}}',
        change: 'Cambiar',
        disconnect: 'Desconectar',
        composeTitle: 'Enviar mensaje',
        clientLabel: 'Cliente',
        selectClient: 'Selecciona un cliente',
        manualNumber: 'Número manual',
        toLabel: 'Para',
        toPlaceholder: '+1 555 123 4567',
        messageLabel: 'Mensaje',
        messagePlaceholder: 'Escribe tu mensaje...',
        sendBtn: 'Enviar SMS',
        sending: 'Enviando…',
        sentToast: '¡Mensaje enviado!',
        onlyWriters: 'Solo el dueño o administradores pueden conectar el proveedor.',
        notConfigured: 'Conecta un proveedor para empezar a enviar mensajes.',
        errors: {
          invalid_credentials: 'Credenciales inválidas. Revisa tus datos.',
          missing_credentials: 'Faltan datos de la cuenta.',
          not_configured: 'No hay proveedor conectado.',
          network_error: 'No se pudo conectar con el proveedor.',
          generic: 'Algo salió mal. Intenta de nuevo.',
        },
      },
      map: {
        loadError: {
          title: 'El mapa no pudo cargar',
          keyRejected: 'Google Maps rechazó la clave de API para este sitio ({{origin}}). Normalmente es porque la clave no incluye esta dirección en sus sitios permitidos (Google Cloud → Credenciales). La consola del navegador muestra el error exacto de Google.',
          scriptFailed: 'No se pudo conectar con Google Maps. Revisa tu conexión y vuelve a cargar la página.',
        },
        layers: {
          clients: 'Clientes',
          jobs: 'Trabajos',
          employees: 'Empleados',
        },
        searchPlaceholder: 'Buscar por nombre, ciudad, estado...',
        searchNoResults: 'Sin resultados.',
        searchResultsCount: '{{count}} resultados',
        placeNoPins: 'Mostrando {{place}} — aquí no tienes pines. Te mostramos todos para ver qué hay cerca.',
        placeSearching: 'Buscando el lugar…',
        layerToggleHint: 'Toca para mostrar / ocultar',
        resetView: 'Ver todos los pines',
        noPinsYet: 'Aún no hay pines para mostrar.',
        geocodeMissing: '{{count}} clientes sin coordenadas. Toca para localizarlos.',
        geocodeRunning: 'Localizando clientes...',
        geocodeDone: 'Listo. {{count}} clientes localizados.',
        geocodeProgress: 'Localizando: {{done}} de {{total}}…',
        geocodeBreakdown: '{{noAddr}} sin dirección · {{unresolved}} no encontrados · {{pending}} pendientes',
        geocodeBreakdownNoAddress: '{{count}} sin dirección',
        geocodeBreakdownUnresolved: '{{count}} no encontrados',
        geocodeBreakdownPending: '{{count}} pendientes',
        geocodeNoneLeft: 'No quedan clientes para localizar.',
        geocodeListTitle: 'Clientes sin coordenadas',
        geocodeListSectionNoAddress: 'Sin dirección',
        geocodeListSectionUnresolved: 'No encontrados',
        geocodeListSectionPending: 'Pendientes',
        geocodeListEmpty: 'No hay clientes sin coordenadas.',
        geocodeListNoAddressHint: 'Agrega calle, ciudad y estado en el detalle del cliente.',
        geocodeListUnresolvedHint: 'Google no pudo encontrar esta dirección. Verifica y corrige los campos.',
        geocodeListRetryBtn: 'Reintentar pendientes',
        geocodeListOpenClient: 'Abrir cliente',
        geocodeListUnnamed: 'Sin nombre',
        geocodeIgnoreBtn: 'Ignorar permanentemente',
        geocodeRestoreBtn: 'Restaurar',
        ignoredSectionTitle: 'Clientes ignorados',
        ignoredSectionSubtitle: 'Restaura un cliente para que vuelva a contar en el mapa.',
        outreachModeOn: 'Modo seguimiento',
        outreachModeOff: 'Quitar seguimiento',
        outreachModeBadge: 'Contactados en los últimos {{days}} días: marcados con ✓',
        outreachDaysLabel: 'Seguimiento de contacto',
        outreachDaysSubtitle: 'Días para marcar un cliente como contactado en el modo seguimiento.',
        outreachDaysValue: '{{days}} días',
        settingsTitle: 'Ajustes del mapa',
        mapTypeLabel: 'Tipo de mapa',
        mapTypeStandard: 'Estándar',
        mapTypeSatellite: 'Satélite',
        mapTypeHybrid: 'Híbrido',
        mapTypeTerrain: 'Terreno',
        clusteringLabel: 'Agrupar pines cercanos',
        clusteringSubtitle: 'Junta los pines en grupos cuando estén apilados.',
        pinSizeLabel: 'Tamaño del pin',
        pinSizeSmall: 'Pequeño',
        pinSizeMedium: 'Mediano',
        pinSizeLarge: 'Grande',
        pinRulesHeading: 'Estilos por capa',
        pinRulesSubtitle: 'Color y forma del pin según el valor de un campo.',
        pinLayerClients: 'Clientes',
        pinLayerJobs: 'Trabajos',
        pinLayerEmployees: 'Empleados',
        defaultStyleLabel: 'Estilo por defecto',
        colorByFieldLabel: 'Colorear según el campo',
        noFieldOption: 'Sin regla (usar estilo por defecto)',
        addRuleBtn: 'Agregar regla',
        rulesEmpty: 'Sin reglas. Agrega una para colorear según un valor.',
        ruleValueLabel: 'Valor',
        ruleValuePlaceholder: 'Ej. Valley',
        pinShapePin: 'Pin',
        pinShapeCircle: 'Círculo',
        pinShapeSquare: 'Cuadrado',
        pinShapeTriangle: 'Triángulo',
        pinShapeStar: 'Estrella',
        modeLabel: 'Modo',
        modeNoRule: 'Sin regla',
        modeCustom: 'Regla personalizada',
        applyRuleToLabel: 'Aplicar regla al campo',
        ruleFieldPlaceholder: 'Elige un campo',
        editStylePinHint: 'Editar estilo',
        stylePickerTitle: 'Color e icono',
        colorLabel: 'Color del pin',
        iconColorLabel: 'Color del icono',
        iconLabel: 'Icono',
        iconCategories: {
          location: 'Ubicación',
          buildings: 'Edificios',
          agriculture: 'Agricultura',
          weather: 'Clima',
          tools: 'Herramientas',
          vehicles: 'Vehículos',
          people: 'Personas',
          status: 'Estado',
          commerce: 'Comercio',
          tech: 'Tecnología',
        },
        iconSearchPlaceholder: 'Buscar icono… (ej. tornado, droplets)',
        iconSearchNoResults: 'No hay iconos que coincidan.',
        ruleMatchCount: '{{count}} coincidencias',
        ruleMatchCountSingle: '1 coincidencia',
        ruleMatchCountZero: 'Sin coincidencias',
        operatorEquals: 'Igual a',
        operatorNotEquals: 'Diferente de',
        operatorHasValue: 'Tiene cualquier valor',
        operatorContains: 'Contiene',
        operatorGt: 'Mayor que',
        operatorGte: 'Mayor o igual a',
        operatorLt: 'Menor que',
        operatorLte: 'Menor o igual a',
        anyValuePlaceholder: '(cualquier valor)',
        ruleHideTooltip: 'Ocultar pines que coincidan',
        ruleHiddenCount: '{{count}} ocultos',
        ruleHiddenCountSingle: '1 oculto',
        ruleOrderNote: 'El orden importa: la primera regla que coincide gana.',
        saveBtn: 'Guardar',
        saveSuccess: 'Ajustes guardados.',
        saveError: 'No se pudieron guardar los ajustes.',
        openRecord: 'Abrir',
        noClient: 'Sin cliente',
        noAddress: 'Sin dirección',
        assignedToJob: 'Asignado a',
        weather: {
          sectionTitle: 'Alertas de clima',
          sectionSubtitle: 'Activa para mostrar alertas del NWS (api.weather.gov) en el mapa.',
          enabledLabel: 'Activar alertas de clima',
          enabledSubtitle: 'Se mostrarán las alertas activas que coincidan con tus eventos.',
          retentionLabel: 'Retención de alertas (días)',
          retentionSubtitle: 'Las alertas vencidas se mantienen en caché este número de días antes de eliminarse.',
          proximityRadiusLabel: 'Radio de enfoque (millas)',
          proximityRadiusSubtitle: 'Distancia para filtrar clientes/trabajos/empleados cerca de una alerta cuando se activa el "Enfoque tormentas" en el mapa.',
          focusModeOn: 'Enfoque tormentas',
          focusModeOff: 'Quitar enfoque',
          focusModeBadge: 'Solo cerca de tormentas',
          excludedStatesLabel: 'Estados excluidos',
          excludedStatesPlaceholder: 'Ej: AK, HI, CA',
          eventsHeading: 'Tipos de alerta',
          eventsSubtitle: 'Sólo se mostrarán alertas cuyo "event" coincida con esta lista.',
          addEventBtn: 'Agregar Alerta',
          eventsEmpty: 'Sin tipos configurados.',
          eventNameLabel: 'Nombre del evento',
          eventNamePlaceholder: 'Selecciona un tipo',
          eventPickerTitle: 'Seleccionar tipo de alerta',
          eventPickerSearchPlaceholder: 'Buscar tipo...',
          eventPickerNoResults: 'Ningún tipo coincide.',
          eventCategories: {
            severe: 'Tormentas severas',
            wind: 'Viento',
            flood: 'Inundación',
            winter: 'Invierno',
            temperature: 'Temperatura',
            tropical: 'Tropical',
            fire: 'Fuego y aire',
            tsunami: 'Tsunami',
            general: 'General',
          },
          minWindLabel: 'Viento mínimo (mph)',
          minWindHint: 'Opcional. Filtra la alerta por velocidad de ráfaga reportada.',
          layerName: 'Clima',
          layerToggleHint: 'Toca para mostrar u ocultar las alertas activas.',
          refreshingNow: 'Actualizando alertas...',
          refreshLastAt: 'Actualizado {{when}}',
          refreshError: 'No se pudieron actualizar las alertas.',
          alertCount: '{{count}} alertas activas',
          alertCountSingle: '1 alerta activa',
          alertCountZero: 'Sin alertas activas',
          pinPopupExpires: 'Vence',
          pinPopupArea: 'Área',
          pinPopupSeverity: 'Severidad',
          pinPopupOpenNws: 'Abrir en NWS',
          pinPopupHeadline: 'Alerta',
          pinPopupEvent: 'Evento',
          pinPopupCity: 'Condado',
          pinPopupState: 'Estado',
          pinPopupStarts: 'Inicio',
          pinPopupEnds: 'Fin',
          pinPopupSent: 'Enviada NWS',
          pinPopupAdded: 'Agregada',
          pinPopupDescription: 'Descripción',
          pinPopupOtherAlerts: 'Otras alertas en esta ubicación',
          saveBtn: 'Guardar clima',
          saveSuccess: 'Configuración de clima guardada.',
          saveError: 'No se pudo guardar la configuración de clima.',
        },
      },
      equipment: {
        title: 'Maquinaria',
          subtitle: 'Camiones, autos, equipos pesados y todo lo demás.',
          countTotal: '{{count}} en total',
          addBtn: 'Agregar equipo',
          searchPlaceholder: 'Buscar por nombre, marca o placa...',
          emptyTitle: 'Sin equipos aún',
          emptyHint: 'Agrega tu primer equipo para empezar a darle seguimiento.',
          unassignedBadge: 'Sin asignar',
          paidOffBadge: 'Pagado',
          loanBadge: 'Préstamo',
          plateExpiresSoon: 'Placa vence en {{days}} días',
          splitEmpty: 'Selecciona un equipo',
          plateExpired: 'Placa vencida',
          mileageUnit: '{{n}} mi',
          addTitle: 'Nuevo equipo',
          editTitle: 'Editar equipo',
          basicInfoHeading: 'Información básica',
          registrationHeading: 'Registro y placa',
          ownershipHeading: 'Propiedad',
          assignmentHeading: 'Asignación',
          photosHeading: 'Fotos',
          nameLabel: 'Nombre',
          namePlaceholder: 'Camión #1, Skid Loader, etc.',
          typeLabel: 'Tipo',
          typePlaceholder: 'Camión, auto, semi...',
          typeSuggestions: {
            truck: 'Camión',
            car: 'Auto',
            van: 'Camioneta',
            semi: 'Semi',
            trailer: 'Tráiler',
            skidLoader: 'Skid loader',
            tractor: 'Tractor',
            generator: 'Generador',
            other: 'Otro',
          },
          makeLabel: 'Marca',
          makePlaceholder: 'Ford, Chevrolet, John Deere...',
          modelLabel: 'Modelo',
          modelPlaceholder: 'F-150, Silverado, S650...',
          yearLabel: 'Año',
          yearPlaceholder: '2024',
          colorLabel: 'Color',
          colorPlaceholder: 'Blanco, negro, rojo...',
          vinLabel: 'VIN',
          vinPlaceholder: '17 caracteres',
          mileageLabel: 'Millaje',
          mileagePlaceholder: '0',
          plateNumberLabel: 'Número de placa',
          plateNumberPlaceholder: 'ABC-1234',
          plateExpirationLabel: 'Vencimiento de placa',
          paidOffLabel: 'Pagado por completo',
          loanLenderLabel: 'Prestamista',
          loanLenderPlaceholder: 'Banco, concesionario, persona...',
          assignedToLabel: 'Asignado a',
          assignedToNone: 'Sin asignar',
          notesLabel: 'Notas',
          notesPlaceholder: 'Detalles internos, recordatorios...',
          photoEmpty: 'Sin fotos aún. Agrega una para identificar este equipo.',
          photoAddBtn: 'Agregar foto',
          photoTakeBtn: 'Tomar foto',
          photoLibraryBtn: 'Elegir de la galería',
          photoUploading: 'Subiendo...',
          photoUploadError: 'No se pudo subir la foto.',
          photoDeleteConfirm: '¿Eliminar esta foto?',
          photoLimitHit: 'Máximo {{n}} fotos por equipo.',
          saveSuccess: 'Equipo guardado.',
          saveError: 'No se pudo guardar el equipo.',
          deleteBtn: 'Eliminar equipo',
          deleteConfirmTitle: '¿Eliminar {{name}}?',
          deleteConfirmMsg: 'Se borrarán sus fotos y todos sus datos. Esto no se puede deshacer.',
          renewBtn: 'Renovar',
          renewSaveError: 'No se pudo guardar la fecha.',
          nameRequiredError: 'El nombre es requerido.',
          assignedToSearch: 'Buscar empleado...',
          selectNoResults: 'Sin resultados',
          scanVinHint: 'Apunta la cámara al código de barras del VIN',
          scanPermissionDenied: 'Permite el acceso a la cámara para escanear.',
          valueLabel: 'Valor',
          valuePlaceholder: '0',
          loanAmountLabel: 'Monto del préstamo',
          loanAmountPlaceholder: '0',
          detailTitle: 'Detalles del equipo',
          editBtn: 'Editar',
          createdLabel: 'Creado',
          updatedLabel: 'Última edición',
          setCoverBtn: 'Usar como portada',
          coverBadge: 'Portada',
          viewAllPhotos: 'Ver todas ({{n}})',
          serialNumberLabel: 'Número de serie',
          serialNumberPlaceholder: 'Número de serie',
          insuranceHeading: 'Seguro',
          insuranceCarrierLabel: 'Aseguradora',
          insuranceCarrierPlaceholder: 'State Farm, Progressive...',
          insurancePolicyLabel: 'Número de póliza',
          insurancePolicyPlaceholder: 'Número de póliza',
          insuranceAgentLabel: 'Agente',
          insuranceAgentPlaceholder: 'Nombre del agente',
          insuranceAgentPhoneLabel: 'Teléfono del agente',
          insuranceAgentPhonePlaceholder: '(555) 123-4567',
          insuranceExpirationLabel: 'Vencimiento del seguro',
          insuranceExpired: 'Seguro vencido',
          insuranceExpiresSoon: 'Vence en {{days}} d',
          purchaseDateLabel: 'Fecha de compra',
          warrantyExpirationLabel: 'Vencimiento de garantía',
          locationLabel: 'Ubicación',
          locationPlaceholder: 'Taller, obra, almacén...',
          groups: {
            button: 'Agrupar',
            title: 'Agrupar por',
            none: 'Ninguno',
            lead: 'Encargado',
            type: 'Tipo',
            property: 'Propiedad',
            expiration: 'Vencimiento de placa',
            unassigned: 'Sin asignar',
            noType: 'Sin tipo',
            paid: 'Pagado',
            financed: 'Financiado',
            expired: 'Placas vencidas',
            expiringSoon: 'Por vencer',
            valid: 'Vigentes',
            noPlate: 'Sin placa',
          },
          filters: {
            title: 'Filtro rápido',
            all: 'Todo',
            plateExpired: 'Placa vencida',
            plateExpiring: 'Placa por vencer',
            policyExpired: 'Póliza vencida',
            policyExpiring: 'Póliza por vencer',
          },
          view: {
            sort: { name: 'Nombre', recent: 'Agregados recientemente', plate: 'Vence la placa', policy: 'Vence la póliza' },
            dir: { az: 'A → Z', za: 'Z → A', newest: 'Más recientes primero', oldest: 'Más antiguos primero', soonest: 'Vence antes primero', latest: 'Vence después primero' },
            expirations: 'Vencimientos',
            assignment: 'Asignación',
            assigned: { any: 'Todos', assigned: 'Asignados', unassigned: 'Sin asignar' },
          },
        },
      rentals: {
        title: 'Propiedades en renta',
        subtitle: 'Inquilinos, rentas, contratos y mantenimiento.',
        saveError: 'No se pudo guardar. Intenta de nuevo.',
        tabs: { overview: 'Resumen', properties: 'Propiedades', tenants: 'Inquilinos' },
        propertiesCount: '{{count}} propiedades',
        searchPlaceholder: 'Buscar por nombre o dirección…',
        addProperty: 'Agregar propiedad',
        editProperty: 'Editar propiedad',
        deleteConfirmTitle: '¿Eliminar propiedad?',
        deleteConfirmBody: 'Se eliminarán también sus contratos, cobros, pagos, gastos y mantenimiento. Esta acción no se puede deshacer.',
        emptyTitle: 'Sin propiedades todavía',
        emptyHint: 'Agrega tu primera propiedad para empezar a llevar rentas y gastos.',
        propertyForm: {
          nameLabel: 'Nombre',
          namePlaceholder: 'Casa Calle 5, Duplex Norte…',
          addressLabel: 'Dirección',
          cityLabel: 'Ciudad',
          stateLabel: 'Estado',
          zipLabel: 'Código postal',
          typeLabel: 'Tipo',
          unitCountLabel: 'Número de unidades',
          unitCountHint: 'Unidades o cuartos que se rentan por separado (ej. 5 cuartos = 5). Déjalo vacío si se renta completa.',
          purchaseDateLabel: 'Fecha de compra',
          purchasePriceLabel: 'Precio de compra',
          notesLabel: 'Notas',
          statusLabel: 'Estado de la propiedad',
          branchLabel: 'Sucursal',
        },
        propertyTypes: { house: 'Casa', duplex: 'Dúplex', apartment: 'Apartamentos', commercial: 'Comercial', land: 'Terreno', other: 'Otro' },
        propertyStatus: { active: 'Activa', inactive: 'Inactiva' },
        photos: {
          heading: 'Fotos',
          addBtn: 'Agregar',
          takePhoto: 'Tomar foto',
          chooseFromLibrary: 'Elegir de la galería',
          pastePhoto: 'Pegar foto copiada',
          pasteEmpty: 'No hay ninguna foto copiada.',
          uploading: 'Subiendo…',
          limitHit: 'Máximo {{max}} fotos por propiedad.',
          uploadError: 'No se pudo subir la foto. Intenta de nuevo.',
          deleteConfirm: '¿Eliminar esta foto?',
          setCoverBtn: 'Usar como portada',
          coverBadge: 'Portada',
          categoryLabel: 'Categoría',
          catGeneral: 'Generales',
          catBefore: 'Antes',
          catAfter: 'Después',
        },
        detailTabs: { overview: 'Resumen', leases: 'Contratos', ledger: 'Pagos', expenses: 'Gastos', maintenance: 'Mantenimiento', photos: 'Fotos' },
        tenants: {
          title: 'Inquilinos',
          addBtn: 'Agregar inquilino',
          editTitle: 'Editar inquilino',
          empty: 'Sin inquilinos todavía.',
          deleteConfirmTitle: '¿Eliminar inquilino?',
          deleteConfirmBody: 'Se eliminarán también sus contratos y su historial de pagos. Esta acción no se puede deshacer.',
          copyFromClient: 'Copiar de cliente',
          activeLease: 'Contrato activo',
          detail: {
            contactHeading: 'Contacto',
            emergencyHeading: 'Contacto de emergencia',
            notesHeading: 'Notas',
            leasesHeading: 'Contratos',
            noLeases: 'Sin contratos todavía.',
            statLeases: 'Contratos',
            statTotalPaid: 'Total pagado',
            statBalance: 'Saldo pendiente',
            addedOn: 'Agregado el {{date}}',
            editedOn: 'Última edición {{date}}',
          },
          form: {
            firstNameLabel: 'Nombre',
            lastNameLabel: 'Apellido',
            phoneLabel: 'Teléfono',
            emailLabel: 'Correo',
            emergencyNameLabel: 'Contacto de emergencia',
            emergencyPhoneLabel: 'Teléfono de emergencia',
            emergencyRelationLabel: 'Parentesco',
            emergencyRelationPlaceholder: 'Madre, esposo, amigo…',
            notesLabel: 'Notas',
          },
        },
        leases: {
          title: 'Contratos',
          addBtn: 'Nuevo contrato',
          editTitle: 'Editar contrato',
          empty: 'Sin contratos en esta propiedad.',
          endBtn: 'Terminar contrato',
          renewBtn: 'Renovar',
          renewTitle: 'Renovar contrato',
          endConfirmTitle: '¿Terminar contrato?',
          endConfirmBody: 'El contrato se marcará como terminado y ya no generará cobros de renta.',
          deleteConfirmTitle: '¿Eliminar contrato?',
          deleteConfirmBody: 'Se eliminarán también sus cobros, pagos y documentos. Esta acción no se puede deshacer.',
          monthToMonth: 'Mes a mes',
          endsInDays: 'Vence en {{days}} días',
          endedBadge: 'Terminado',
          depositHeading: 'Depósito',
          depositHeld: 'Retenido',
          depositReturned: 'Devuelto el {{date}}',
          depositWithheldLabel: 'Monto retenido por daños',
          depositNoteLabel: 'Nota',
          depositNotePlaceholder: 'Daño en la pared, limpieza…',
          returnDepositBtn: 'Registrar devolución',
          returnDepositTitle: 'Devolver depósito',
          returnDateLabel: 'Fecha de devolución',
          undoReturnBtn: 'Deshacer devolución',
          signHeading: 'Firma del inquilino',
          signedBadge: 'Firmado',
          unsignedBadge: 'Pendiente de firma',
          signLinkBtn: 'Generar enlace de firma',
          copyLinkBtn: 'Copiar enlace',
          linkCopied: 'Enlace copiado',
          signInPersonBtn: 'Firmar en persona',
          viewSignatureBtn: 'Ver firma',
          signedBy: 'Firmado por {{name}} el {{date}}',
          signPadHint: 'Firma con el dedo o el mouse',
          signerNameLabel: 'Nombre de quien firma',
          signSubmitBtn: 'Firmar contrato',
          expiredBadge: 'Vencido',
          form: {
            tenantLabel: 'Inquilino',
            tenantPlaceholder: 'Selecciona un inquilino',
            unitLabel: 'Unidad',
            unitPlaceholder: 'Apto 2, Unidad B… (opcional)',
            startLabel: 'Inicio del contrato',
            endLabel: 'Fin del contrato',
            endHint: 'Déjalo vacío si es mes a mes.',
            rentLabel: 'Renta mensual',
            dueDayLabel: 'Día de pago',
            dueDayHint: 'Día del mes en que vence la renta.',
          lateFeeHeading: 'Recargo por atraso',
          lateFeeAmountLabel: 'Monto del recargo',
          lateFeeGraceLabel: 'Días de gracia',
          lateFeeGraceHint: 'Días después del vencimiento antes de aplicar el recargo.',
          lateFeeSinceHint: 'Solo se aplica a rentas que vencen desde {{date}} en adelante.',
          prorateLabel: 'Prorratear meses parciales',
          prorateHint: 'Cobra solo los días ocupados en el primer y último mes.',
            depositLabel: 'Depósito',
            notesLabel: 'Notas',
          },
          docs: {
            heading: 'Documentos del contrato',
            addBtn: 'Subir documento',
            empty: 'Sin documentos. Sube el contrato firmado (PDF o foto).',
            uploading: 'Subiendo…',
            tooLarge: 'El archivo supera el límite de 50 MB.',
            limitHit: 'Máximo {{max}} documentos por contrato.',
            deleteConfirm: '¿Eliminar este documento?',
          },
        },
        ledger: {
          title: 'Historial de renta',
          balanceLabel: 'Saldo pendiente',
          markAllPaidBtn: 'Marcar todo pagado',
          markAllConfirmTitle: 'Marcar todo pagado',
          markAllConfirmBody: 'Se registrará el pago completo de {{count}} meses por {{total}}, con fecha de vencimiento de cada mes. ¿Continuar?',
          unmarkAllPaidBtn: 'Desmarcar todo',
          unmarkAllConfirmTitle: 'Desmarcar pagos',
          unmarkAllConfirmBody: 'Se eliminarán {{count}} pagos por un total de {{total}}. ¿Continuar?',
          depositLabel: 'Depósito',
          statusPaid: 'Pagado',
          statusPartial: 'Parcial',
          statusUnpaid: 'Pendiente',
          statusLate: 'Atrasado',
          daysLate: '{{days}} días de atraso',
          recordPaymentBtn: 'Registrar pago',
          editChargeTitle: 'Editar cobro',
          kindRent: 'Renta',
          kindLateFee: 'Recargo',
          kindOther: 'Otro cargo',
          addChargeBtn: 'Agregar cargo',
          addChargeTitle: 'Nuevo cargo',
          chargeKindLabel: 'Tipo',
          chargeDueLabel: 'Fecha de vencimiento',
          chargeNoteLabel: 'Concepto',
          chargeNotePlaceholder: 'Agua, daño a la pared…',
          waiveBtn: 'Eximir recargo',
          waiveConfirmTitle: 'Eximir recargo',
          waiveConfirmBody: 'El recargo quedará en $0 y no contará en el saldo. ¿Continuar?',
          waivedBadge: 'Eximido',
          deleteChargeConfirmTitle: 'Eliminar cargo',
          deleteChargeConfirmBody: 'Se eliminará este cargo y sus pagos registrados. ¿Continuar?',
          autoLateFeeNote: 'Recargo automático',
          chargeAmountLabel: 'Monto del cobro',
          noCharges: 'Aún no hay cobros generados.',
          paidOfAmount: '{{paid}} de {{total}}',
        },
        payments: {
          recordTitle: 'Registrar pago',
          editTitle: 'Editar pago',
          amountLabel: 'Monto',
          fullAmountBtn: 'Monto completo',
          methodLabel: 'Método de pago',
          methodPlaceholder: 'Efectivo, Zelle, cheque #1024…',
          dateLabel: 'Fecha de pago',
          photoLabel: 'Foto del pago',
          addPhoto: 'Agregar foto (ej. cheque)',
          changePhoto: 'Cambiar',
          removePhoto: 'Quitar',
          noteLabel: 'Nota',
          recordBtn: 'Registrar pago',
          deleteConfirmTitle: '¿Eliminar pago?',
          deleteConfirmBody: 'El monto volverá a quedar pendiente en el cobro.',
        },
        expenses: {
          title: 'Gastos',
          addBtn: 'Agregar gasto',
          editTitle: 'Editar gasto',
          empty: 'Sin gastos registrados.',
          totalLabel: 'Total',
          deleteConfirmTitle: '¿Eliminar gasto?',
          deleteConfirmBody: 'Esta acción no se puede deshacer.',
          fromMaintenance: 'De mantenimiento',
          form: {
            dateLabel: 'Fecha',
            amountLabel: 'Monto',
            categoryLabel: 'Categoría',
            vendorLabel: 'Proveedor',
            vendorPlaceholder: 'Plomería García, CFE…',
            noteLabel: 'Nota',
            receiptLabel: 'Recibo',
            addReceipt: 'Agregar foto del recibo',
            changeReceipt: 'Cambiar',
            removeReceipt: 'Quitar',
          },
          categories: {
            repairs: 'Reparaciones',
            utilities: 'Servicios',
            property_tax: 'Impuesto predial',
            insurance: 'Seguro',
            mortgage: 'Hipoteca',
            hoa: 'HOA',
            management: 'Administración',
            other: 'Otro',
          },
        },
        maintenance: {
          title: 'Mantenimiento',
          addBtn: 'Agregar',
          editTitle: 'Editar mantenimiento',
          empty: 'Sin registros de mantenimiento.',
          deleteConfirmTitle: '¿Eliminar registro?',
          deleteConfirmBody: 'Esta acción no se puede deshacer.',
          statusOpen: 'Abierto',
          statusInProgress: 'En progreso',
          statusDone: 'Terminado',
          createExpenseToggle: 'Registrar como gasto',
          createExpenseHint: 'Al terminar, el costo se agrega a los gastos de la propiedad.',
          form: {
            titleLabel: 'Problema',
            titlePlaceholder: 'Fuga en el baño, calentador…',
            descriptionLabel: 'Descripción',
            statusLabel: 'Estado',
            reportedLabel: 'Reportado el',
            completedLabel: 'Terminado el',
            costLabel: 'Costo',
            fixedByLabel: 'Reparado por',
            fixedByPlaceholder: 'Nombre o empresa',
            employeeLabel: 'Empleado',
          },
        },
        overview: {
          monthTitle: 'Rentas de {{month}}',
          todayBtn: 'Hoy',
          billedLabel: 'Facturado',
          overdueAmountLabel: 'Vencido',
          depositsHeldLabel: 'Depósitos retenidos',
          ytdHeading: 'Año en curso',
          ytdIncomeLabel: 'Ingresos del año',
          ytdExpensesLabel: 'Gastos del año',
          ytdNetLabel: 'Neto del año',
          trendHeading: 'Ingresos vs gastos (12 meses)',
          trendHint: 'Ingresos = pagos recibidos en el mes.',
          agingHeading: 'Saldos vencidos',
          agingCurrent: 'Por vencer',
          aging1_30: '1–30 días',
          aging31_60: '31–60 días',
          aging60plus: '60+ días',
          agingTotal: 'Total',
          agingEmpty: 'Nadie debe renta. ¡Todo al corriente!',
          attentionHeading: 'Requiere atención',
          expiringSoon: '{{count}} contrato(s) vencen en 60 días',
          vacantUnits: '{{count}} unidad(es) vacía(s)',
          monthToMonth: '{{count}} contrato(s) mes a mes',
          allGood: 'Nada pendiente por ahora.',
          propertiesHeading: 'Rendimiento por propiedad',
          unitsColumn: 'Unidades',
          rentRollColumn: 'Renta mensual',
          collectedColumn: 'Cobrado',
          outstandingColumn: 'Pendiente',
          ytdNetColumn: 'Neto del año',
          exportCsvBtn: 'Exportar CSV',
          statementBtn: 'Estado de cuenta',
          statementTitle: 'Estado de cuenta · {{month}}',
          statementIncomeHeading: 'Ingresos por propiedad',
          statementExpensesHeading: 'Gastos por categoría',
          statementCategoryColumn: 'Categoría',
          statementAmountColumn: 'Monto',
          statementTotalIncome: 'Total de ingresos',
          statementTotalExpenses: 'Total de gastos',
          statementNet: 'Neto',
          statementGeneratedOn: 'Generado el {{date}}',
          collectedLabel: 'Cobrado',
          outstandingLabel: 'Pendiente',
          overdueLabel: 'Atrasados',
          occupancyLabel: 'Ocupación',
          occupiedOf: '{{occupied}} de {{capacity}} unidades',
          incomeLabel: 'Ingresos',
          expensesLabel: 'Gastos',
          netLabel: 'Neto',
          noLeases: 'Sin contratos activos este mes.',
          propertyColumn: 'Propiedad',
          tenantColumn: 'Inquilino',
          rentColumn: 'Renta',
          statusColumn: 'Estado',
        },
      },
    },
    assistant: {
      title: 'Ami',
      subtitle: 'Tu asistente de negocio',
      consent: {
        title: 'Antes de usar a Ami',
        intro: 'Ami es un asistente de inteligencia artificial. Para responderte, necesita compartir información con servicios de IA de terceros.',
        sends: 'Se envía tu pregunta y la información de tu negocio necesaria para responder: clientes, trabajos, empleados y horas trabajadas.',
        providers: 'Las respuestas las genera Anthropic (Claude). Si Ami te responde en voz alta, el texto se convierte en audio con Google.',
        notTraining: 'Tu información no se usa para entrenar modelos de IA.',
        changeLater: 'Puedes cambiar esto cuando quieras en Ajustes → Cuenta.',
        allow: 'Permitir y continuar',
        decline: 'Ahora no',
        settingTitle: 'Ami (asistente de IA)',
        settingHint: 'Permite que Ami comparta tu pregunta y la información necesaria de tu negocio con Anthropic (y con Google para la voz) para responderte. Si lo desactivas, Ami se oculta.',
        settingOn: 'Activado',
        settingOff: 'Desactivado — el botón de Ami está oculto',
        settingUnasked: 'Ami te pedirá permiso la primera vez que lo abras',
      },
      placeholder: 'Escríbele a Ami…',
      send: 'Enviar',
      editingHint: 'Editando tu mensaje — se responderá de nuevo desde aquí',
      listening: 'Escuchando…',
      micUnavailable: 'Dictado no disponible en este navegador',
      thinking: 'Ami está pensando…',
      emptyTitle: '¡Hola! Soy Ami 👋',
      emptyState: 'Pregúntame sobre tu negocio o dime qué agregar.',
      suggestion1: '¿Qué trabajos agregué esta semana?',
      suggestion2: '¿Quién trabajó ayer?',
      suggestion3: 'Agrega un trabajo nuevo para hoy',
      draftTitle: 'Borrador de trabajo',
      updateTitle: 'Cambio al trabajo',
      updated: 'Trabajo actualizado',
      invoiceUpdateTitle: 'Cambio a la factura',
      actionTitle: 'Por confirmar',
      done: 'Listo',
      viewClient: 'Ver cliente',
      undone: 'Listo, lo deshice.',
      nothingToUndo: 'No tengo ningún cambio reciente que deshacer.',
      invoiceUpdated: 'Factura actualizada',
      viewInvoice: 'Ver factura',
      timeLabel: 'Horario',
      allDayLabel: 'Todo el día',
      confirm: 'Confirmar',
      confirming: 'Creando…',
      created: 'Trabajo creado',
      viewJob: 'Ver trabajo',
      unresolvedClient: 'Cliente sin coincidencia',
      errorMsg: 'Ami no pudo responder. Intenta de nuevo.',
      clientLabel: 'Cliente',
      dateLabel: 'Fecha',
      hoursLabel: 'Horas',
      crewLabel: 'Cuadrilla',
      leadBadge: 'Líder',
      driverLabel: 'Chofer',
      notesLabel: 'Notas',
      newChat: 'Nueva conversación',
      callButton: 'Hablar con Ami',
      callListening: 'Te escucho…',
      callThinking: 'Pensando…',
      callSpeaking: 'Hablando…',
      callInterrupt: 'Habla o toca para interrumpir',
      callThinkingHint: 'Un momento — buscando la respuesta.',
      callConnecting: 'Conectando…',
      callEnd: 'Terminar',
      callHint: 'Habla ahora · toca el micrófono para silenciarte',
      callMinimize: 'Minimizar — sigue hablando mientras usas la app',
      callExpand: 'Abrir chat',
      callMute: 'Silenciar micrófono',
      liveMute: 'Silenciar',
      widgetToday: 'Hoy',
      widgetJobs: 'trabajos',
      widgetDone: 'terminados',
      widgetNext: 'Sigue',
      widgetNoJobs: 'Sin trabajos hoy',
      widgetUnassigned: 'sin cuadrilla',
      widgetOverdue: 'vencidas',
      widgetTalk: 'Hablar con Ami',
      widgetMoney: 'Cobros',
      widgetPaidMonth: 'cobrado este mes',
      widgetOwed: 'vencido por cobrar',
      widgetNoAccess: 'Solo para dueños y administradores',
      widgetOpenApp: 'Abre Amixos para cargar',
      liveUnmute: 'Activar mic',
      liveMuted: 'Silenciado',
      callUnmute: 'Activar micrófono',
      callMuted: 'Silenciado · toca el micrófono para hablar',
      callDraftHint: 'Borrador listo — di "sí" para confirmar o abre el chat',
      statusLabel: 'Estado',
      archivedLabel: 'Archivo',
      archivedYes: 'Archivado',
      archivedNo: 'Activo',
      jobStatus: { scheduled: 'Agendado', in_progress: 'En progreso', completed: 'Completado', cancelled: 'Cancelado', other: '—' },
      callMicDenied: 'Ami necesita permiso de micrófono para la llamada.',
    },
    crewFinder: {
      openButton: 'Sugerir cuadrilla',
      title: 'Cuadrilla sugerida',
      subtitle: 'Más cercanos y disponibles primero',
      distanceMi: '{{n}} mi',
      noLocation: 'Sin ubicación',
      basisCurrentJob: 'En trabajo actual',
      basisJob: 'Según su trabajo',
      basisHome: 'Desde casa',
      freeOnDate: 'Libre este día',
      busyNextFree: 'Ocupado — libre {{date}}',
      busyNoFree: 'Ocupado',
      nearbyNote: 'Cerca: {{miles}} mi el {{day}}',
      add: 'Agregar',
      added: 'Agregado',
      scheduleThatDay: 'Programar {{day}}',
      geocoding: 'Ubicando empleados…',
      needsAddresses: '{{n}} sin dirección',
      targetNoCoords: 'Este trabajo no tiene ubicación (agrega dirección o cliente).',
      empty: 'Sin empleados para sugerir',
      offline: 'Sin conexión — no se puede sugerir',
      close: 'Cerrar',
    },
    reports: {
      payroll: {
        title: 'Nómina',
        subtitle: 'Horas y pago por trabajador',
        entry: 'Nómina',
        prevPeriod: 'Período anterior',
        pickPeriod: 'Elegir período de pago',
        currentPeriod: 'Actual',
        olderPeriods: 'Ver periodos anteriores',
        nextPeriod: 'Período siguiente',
        freqLabel: 'Frecuencia',
        freqWeekly: 'Semanal',
        freqCustom: 'Personalizado',
        customDaysLabel: 'Días por período (ej. 3)',
        settingsTitle: 'Configuración de nómina',
        componentsHeading: 'Componentes de pago',
        otEnable: 'Pagar horas extra',
        otThresholdLabel: 'Horas regulares por semana',
        otMultiplierLabel: 'Multiplicador (ej. 1.5)',
        otEligibleHeading: 'Quién recibe horas extra',
        otEligibleHint: 'Solo trabajadores por hora. Los cambios se guardan al instante.',
        driverHeading: 'Pago por manejo',
        driverSame: 'Misma tarifa',
        driverRate: 'Tarifa por hora',
        driverFlat: 'Fijo por viaje',
        driverRateLabel: 'Tarifa por hora manejada ($)',
        driverFlatLabel: 'Monto por viaje ($)',
        formulaHeading: 'Cálculo de pago',
        formulaStandardHint: 'Cálculo estándar: horas × tarifa, más horas extra y pago por manejo.',
        formulaCreate: 'Crear fórmula personalizada',
        formulaRemove: 'Usar cálculo estándar',
        formulaBuildHint: 'La fórmula calcula el pago bruto de los trabajadores por hora. Toca una ficha para quitarla.',
        formulaEmpty: 'Toca variables, operadores y números para armar la fórmula.',
        formulaInvalid: 'Fórmula incompleta — revisa paréntesis y operadores.',
        formulaVarsHeading: 'Variables',
        formulaEmpFieldsHeading: 'Campos del equipo',
        formulaJobFieldsHeading: 'Campos de trabajos',
        formulaJobFieldHint: 'Los campos de trabajos se suman entre los trabajos del período de cada trabajador.',
        formulaNumberPlaceholder: 'Número',
        formulaAddNumber: 'Agregar',
        formulaClear: 'Borrar todo',
        formulaVarNames: {
          pay_rate: 'Tarifa de pago',
          worked_hours: 'Horas trabajadas',
          driven_hours: 'Horas manejadas',
          total_hours: 'Horas totales',
          normal_hours: 'Horas normales',
          overtime_hours: 'Horas extra',
          normal_pay: 'Pago normal',
          overtime_pay: 'Pago de horas extra',
          driver_pay: 'Pago por manejo',
          standard_pay: 'Pago estándar',
        },
        formulaVarDescs: {
          pay_rate: 'La tarifa del trabajador según su tipo de pago (por hora, por día o salario).',
          worked_hours: 'Horas de trabajo del período: horas registradas + horas totales de los trabajos donde está asignado.',
          driven_hours: 'Horas de manejo del período: horas de manejo de los trabajos donde figura como chofer.',
          total_hours: 'Horas trabajadas + horas manejadas.',
          normal_hours: 'Horas hasta el límite de horas extra (p. ej. 40 por semana, ajustado al período). Si el trabajador no tiene horas extra activadas, son todas sus horas.',
          overtime_hours: 'Horas que superan el límite. Es 0 si el trabajador no tiene horas extra activadas.',
          normal_pay: 'Horas normales × tarifa. No incluye horas extra ni pago por manejo.',
          overtime_pay: 'Horas extra × tarifa × multiplicador (p. ej. 1.5). Es 0 si no aplica.',
          driver_pay: 'Pago por manejo según el modo elegido (tarifa por hora manejada o monto por viaje). Es 0 en modo «misma tarifa».',
          standard_pay: 'El cálculo estándar completo: pago normal + pago de horas extra + pago por manejo.',
        },
        formulaEcfDesc: 'Usa el valor de este campo en la ficha del trabajador.',
        formulaJcfDesc: 'Suma este campo entre los trabajos del trabajador en el período.',
        formulaEcfMatchDesc: 'Vale 1 si el campo del trabajador tiene esta respuesta; 0 si no.',
        formulaJcfCountDesc: 'Cuenta los trabajos del período del trabajador donde este campo tiene esta respuesta.',
        historyTitle: 'Historial de pagos',
        historyEmpty: 'Aún no hay pagos registrados. Marca un pago como pagado y quedará guardado aquí.',
        historyBonus: 'Bono',
        historySearchPlaceholder: 'Buscar por nombre, cheque o monto…',
        historyNoResults: 'Sin resultados para esta búsqueda.',
        historyFrom: 'Desde',
        historyTo: 'Hasta',
        historySelect: 'Seleccionar',
        historyCancelSelect: 'Cancelar',
        historySelectedCount: '{{count}} seleccionados',
        historyDeleteBtn: 'Eliminar',
        historyDeleteConfirm: '¿Eliminar {{count}} pago(s) del historial? Esta acción no se puede deshacer.',
        historyTotalLabel: 'Total mostrado',
        historyPaymentsCount: '{{count}} pagos',
        compare: { btn: 'Comparar', list: 'Pagos', all: 'Todos', monthly: 'Por mes', yearly: 'Por año', vsPrevMonth: 'vs mes anterior', vsPrevYear: 'vs año anterior', yearTotal: 'Total del año', empty: 'Aún no hay pagos guardados.', searchWorker: 'Buscar trabajador…', noMatch: 'Sin resultados', byPeriod: 'Por período', vsPrevPeriod: 'vs período anterior', difference: 'Diferencia', workers: 'trabajadores', maxWorkers: 'Hasta {{n}} trabajadores', done: 'Listo', mismatch: 'No coinciden', total: 'Total', diffHint: 'el más alto − el más bajo entre trabajadores' },
        historyPresets: {
          thisPeriod: 'Este período de pago',
          lastPeriod: 'Período anterior',
          thisWeek: 'Esta semana',
          lastWeek: 'Semana pasada',
          last2Weeks: 'Últimas 2 semanas',
          thisMonth: 'Este mes',
          lastMonth: 'Mes pasado',
          thisYear: 'Este año',
          lastYear: 'Año pasado',
        },
        amountLabel: 'Monto a pagar',
        partialLabel: 'Parcial',
        hoursCoveredLabel: 'Horas que cubre este pago',
        alreadyPaidLabel: 'Pagos anteriores',
        paidSoFarLabel: 'Pagado',
        paidTag: 'pagado',
        paidDiffersNote: 'El monto pagado no coincide con el cálculo del período.',
        manualPayBtn: 'Registrar pago',
        manualWorkerLabel: 'Empleado',
        manualSelectWorker: 'Seleccionar empleado',
        manualPeriodLabel: 'Período de pago',
        paidOnLabel: 'Fecha de pago',
        unpaidBannerOne: '{{period}}: 1 trabajador con pago pendiente de registrar',
        unpaidBannerMany: '{{period}}: {{count}} trabajadores con pago pendiente de registrar',
        unpaidReview: 'Revisar',
        unpaidMore: '+{{count}} períodos más',
        unpaidSummaryOne: '1 período pasado con pagos sin registrar',
        unpaidSummaryMany: '{{count}} períodos pasados con pagos sin registrar',
        clearPaymentsLabel: 'Anular todos los pagos',
        clearPaymentsConfirm: '¿Anular todos los pagos de este período para {{name}}? Se quedan en el historial marcados como anulados.',
        totalPending: 'Pendiente por pagar',
        ofTotal: 'de {{total}}',
        bonusLabel: 'Bono (opcional)',
        loanTitle: 'Préstamo',
        loanOwed: 'debe',
        loanDeductLabel: 'Descontar de este cheque',
        loanNetToPay: 'Neto a pagar',
        deductBtn: 'Descontar',
        deductAmountLabel: 'Monto a descontar',
        deductReasonPlaceholder: 'Motivo (ej. adelanto en efectivo)',
        deductReasonDefault: 'Adelanto en efectivo',
        addBtn: 'Agregar',
        addAmountLabel: 'Monto a agregar',
        addReasonPlaceholder: 'Motivo (ej. pagó $200 a un trabajador)',
        adjustDeducted: '−{{amount}} descontado',
        adjustAdded: '+{{amount}} agregado',
        loanNoteFromCheckNum: 'Descontado del cheque #{{n}}',
        loanNoteFromCheck: 'Descontado del cheque',
        loanNoteFromWire: 'Descontado de la transferencia',
        loanNoteFromCash: 'Descontado del pago en efectivo',
        addLoanBtn: 'Agregar préstamo',
        loanAmountPlaceholder: 'Monto del préstamo',
        loanNotePlaceholder: 'Nota (opcional)',
        loanViewBtn: 'Ver préstamos',
        loanHistoryTitle: 'Préstamos',
        loanDateLabel: 'Fecha',
        loanGivenLabel: 'Préstamo',
        loanPaymentLabel: 'Abono',
        loanEmpty: 'Sin registros de préstamos',
        loanDeleteConfirm: '¿Eliminar este registro?',
        loanNewTitle: 'Nuevo préstamo',
        loanEditTitle: 'Editar registro',
        loanSaveBtn: 'Guardar',
        loanSearchPlaceholder: 'Buscar trabajador…',
        loanNoWorkerFound: 'No se encontró ningún trabajador',
        loanPickHint: 'Toca un trabajador para ver o agregar un préstamo',
        recordPaymentBtn: 'Registrar abono',
        loanPaymentNewTitle: 'Registrar abono',
        loanPickTitle: 'Elegir trabajador',
        otShort: 'extra',
        driveShort: 'manejo',
        freqBiweekly: 'Quincenal',
        freqMonthly: 'Mensual',
        anchorLabel: 'Inicio de pago',
        anchorHint: 'Los períodos se calculan a partir de esta fecha.',
        colWorker: 'Trabajador',
        colHours: 'Horas',
        colPay: 'Pago',
        totalHours: 'Horas totales',
        totalPay: 'Pago total',
        paidSummary: '{{paid}} de {{total}} pagados',
        markPaid: 'Marcar pagado',
        paidBadge: 'Pagado',
        undo: 'Deshacer',
        methodHeading: 'Método de pago',
        methodCash: 'Efectivo',
        methodCheck: 'Cheque',
        methodWire: 'Transferencia',
        checkNumberLabel: 'Número de cheque',
        checkNumberPlaceholder: 'Opcional',
        confirmBtn: 'Confirmar',
        saveBtn: 'Guardar cambios',
        removePayment: 'Quitar pago',
        voidPayment: 'Anular pago',
        voidConfirm: '¿Anular este pago? {{name}} · {{amount}}{{check}}. Se queda en el historial marcado como anulado y deja de contar en los totales.',
        voidedTag: 'Anulado',
        voidedOn: 'Anulado el {{date}}',
        checkPrefix: 'Cheque #',
        empty: 'No hay trabajadores con horas.',
        breakdownHours: 'Desglose de horas',
        hoursWorked: 'Trabajadas',
        hoursDriven: 'Manejadas',
        hoursLogged: 'Registradas',
        projectsHeading: 'Trabajos',
        untitledJob: 'Trabajo sin título',
        noBreakdown: 'Sin horas en este periodo.',
      },
      title: 'Reportes',
      subtitle: 'Analiza el rendimiento de tu negocio',
      ranges: {
        month: 'Este mes',
        last_month: 'Mes anterior',
        quarter: 'Últimos 3 meses',
        half: 'Últimos 6 meses',
        year: 'Este año',
        last_year: 'Año pasado',
        all: 'Todo el tiempo',
      },
      customRange: 'Personalizado',
      kpis: {
        revenueCollected: 'Facturado y pagado',
        pendingToCollect: 'Pendiente de cobro',
        avgJobValue: 'Valor promedio/trabajo',
        hoursLogged: 'Horas registradas',
        paidInvoicesCountSingle: '{{count}} factura pagada',
        paidInvoicesCountPlural: '{{count}} facturas pagadas',
        noPaidInvoices: 'Sin facturas pagadas',
        overdueSuffix: '{{amount}} vencido',
        completedJobsCount: '{{count}} trabajos completados',
        estPayrollSub: 'Est. nómina: {{amount}}',
        payroll: 'Nómina estimada',
        payrollWorkersSub: '{{count}} trabajadores',
        grossMargin: 'Margen bruto est.',
        grossMarginSub: '{{percent}}% de margen',
      },
      sections: {
        revenueByMonth: 'Ingresos por mes',
        invoiceStatus: 'Estado de facturas',
        jobsByStatus: 'Trabajos por estado',
        hoursByEmployee: 'Horas por empleado',
        newClients: 'Nuevos clientes',
        financialSummary: 'Resumen financiero',
        inventory: 'Inventario',
      },
      chart: {
        revenueSeries: 'Ingresos',
        jobsSeries: 'Trabajos',
      },
      empty: {
        revenue: 'Sin datos de ingresos en este período.',
        invoices: 'Sin facturas en este período.',
        jobs: 'Sin trabajos en este período.',
        hours: 'Sin registros de horas en este período.',
      },
      pieStatuses: {
        paid: 'Pagadas',
        sent: 'Enviadas',
        draft: 'Borrador',
        overdue: 'Vencidas',
        cancelled: 'Canceladas',
      },
      invoicePie: {
        total: 'Total',
      },
      jobsBreakdown: {
        seriesName: 'Trabajos',
        totalJobs: 'Total trabajos',
        completionRate: 'Tasa de completado',
      },
      employees: {
        hoursSuffix: '{{hours}}h',
        totalEstimatedPayroll: 'Total estimado nómina',
        manualWorker: 'Manual',
      },
      byLocation: {
        title: 'Por ubicación',
        jobs: 'trabajos',
        unassigned: 'Sin ubicación',
      },
      newClientsBlock: {
        newCount: 'clientes nuevos',
        totalAccumulated: '{{count}} total acumulado',
      },
      financial: {
        revenueCollected: 'Facturado y pagado',
        pending: 'Por cobrar',
        overdue: 'Vencido',
        estPayroll: 'Nómina estimada',
        grossMarginEst: 'Margen bruto est.',
      },
      inventoryBlock: {
        totalValueLabel: 'valor total en inventario',
        totalItems: 'Artículos totales',
        lowStock: 'Bajo stock',
        outOfStock: 'Sin stock',
      },
    },
    files: {
      title: 'Archivos',
      subtitle: 'Manuales y documentos para tu equipo',
      empty: 'Aún no hay archivos',
      emptyHint: 'Pídele a tu oficina que suba manuales y documentos.',
      newCategory: 'Nueva categoría',
      newSection: 'Nueva sección',
      addEntry: 'Agregar archivo',
      categoryNameLabel: 'Nombre de la categoría',
      categoryNamePlaceholder: 'Ej. Manuales, Seguridad, Contratos',
      sectionNameLabel: 'Nombre de la sección',
      sectionNamePlaceholder: 'Ej. Tractores, Bombas',
      entryTitleLabel: 'Título',
      entryTitlePlaceholder: 'Ej. Manual del operador',
      crewVisibleLabel: 'Visible para el equipo',
      crewVisibleHint: 'Si está apagado, solo la oficina ve esta categoría.',
      officeOnlyBadge: 'Solo oficina',
      crewBadge: 'Equipo',
      kindFile: 'Subir archivo',
      kindLink: 'Pegar enlace',
      uploadBtn: 'Subir',
      uploading: 'Subiendo…',
      chooseFile: 'Elegir archivo',
      linkUrlLabel: 'Enlace',
      linkUrlPlaceholder: 'https://… (Drive, Dropbox, YouTube)',
      linkBadge: 'Enlace',
      listView: 'Ver como lista',
      gridView: 'Ver como cuadrícula',
      coverLabel: 'Portada',
      coverAdd: 'Agregar portada',
      coverChange: 'Cambiar',
      coverRemove: 'Quitar',
      coverLinkNote: 'Los enlaces no generan portada automáticamente. Sube una imagen para verla en la cuadrícula.',
      coverFileNote: 'Se genera sola desde la primera página del PDF. Sube una imagen solo si prefieres otra.',
      coverUploading: 'Subiendo portada...',
      coverPaste: 'Pegar foto copiada',
      selectButton: 'Seleccionar',
      folderCoverNote: 'Elige una imagen para esta carpeta. Si no, se muestra el ícono.',
      coverDragHint: 'Arrastra la imagen para elegir qué parte se ve.',
      openBtn: 'Abrir',
      noSections: 'Sin secciones todavía',
      noEntries: 'Sin archivos todavía',
      deleteCategoryConfirm: '¿Eliminar esta categoría y todo su contenido?',
      deleteSectionConfirm: '¿Eliminar esta sección y sus archivos?',
      deleteEntryConfirm: '¿Eliminar este archivo?',
      tooBig: 'El archivo supera el límite de 50 MB. Usa un enlace.',
      sectionsCount: '{{count}} secciones',
      filesCount: '{{count}} archivos',
      selectedCount: '{{count}} seleccionados',
      moveBtn: 'Mover',
      moveTitle: 'Mover a…',
      moveHere: 'Mover aquí',
      moveFolderTitle: 'Mover carpeta a…',
      moveHint: 'Toca una carpeta para mover ahí · ›  para abrirla',
      itemsOne: '1 elemento',
      itemsMany: '{{count}} elementos',
      itemsEmpty: 'Vacía',
      selectPrompt: 'Selecciona archivos o carpetas para mover',
      newFolder: 'Nueva carpeta',
      folderNameLabel: 'Nombre de la carpeta',
      folderNamePlaceholder: 'Ej. Tractores, Corner, Manuales',
      deleteFolderConfirm: '¿Eliminar esta carpeta y todo su contenido?',
      emptyFolder: 'Esta carpeta está vacía',
      visibilityLabel: 'Visibilidad',
      visInherit: 'Heredar',
      clearSelectionBtn: 'Quitar selección', goUpBtn: 'Subir un nivel',
    },
    dateLocale: 'es-MX',
  },
  en: {
    sidebar: {
      inicio: 'Home',
      trabajos: 'Jobs',
      clientes: 'Clients',
      facturas: 'Invoices',
      empleados: 'Team',
      equipo: 'Team',
      calendario: 'Calendar',
      inventario: 'Inventory',
      archivos: 'Files',
      reportes: 'Reports',
      ajustes: 'Settings',
      mas: 'More',
      logout: 'Sign out',
      appsSection: 'Apps',
      collapseSidebar: 'Collapse menu',
      expandSidebar: 'Expand menu',
      descriptions: {
        clientes: 'Your clients and contacts.',
        trabajos: 'Jobs, proposals, and their progress.',
        facturas: 'Create and send invoices to clients.',
        empleados: 'Manage your team, access, schedules, and pay.',
        equipo: 'Invite users and manage access roles.',
        calendario: 'Appointments, scheduled jobs, and hours.',
        inventario: 'Products, parts, and materials.',
        archivos: 'Manuals and documents for your team.',
        reportes: 'Revenue, jobs, hours, and more.',
        tienda: 'Enable or disable modules for your business.',
        ajustes: 'Configure your business, team, and connections.',
      },
    },
    fieldHome: {
      greeting: 'Hi 👋',
      clockIn: 'Clock in',
      clockOut: 'Clock out',
      clockedInSince: 'Working since {{time}}',
      notClockedIn: 'Not clocked in',
      clockError: 'Could not save. Try again.',
      todayTitle: 'My jobs today',
      upcomingTitle: 'Upcoming jobs',
      empty: 'You have no assigned jobs.',
      lead: 'Lead',
      start: 'Start',
      complete: 'Complete',
      noClient: 'No client',
      noDate: 'No date',
      summaryTitle: 'My summary',
      statAssigned: 'Assigned',
      statCompleted: 'Completed (mo.)',
      statHoursWeek: 'Hours (week)',
      statHoursMonth: 'Hours (month)',
      statActiveHours: 'Active hours',
      hoursToggleActive: 'Active',
      hoursToggleWeek: 'Week',
      hoursToggleMonth: 'Month',
      recentCompletedTitle: 'Recently completed',
      logJob: 'Log job',
      logTitle: 'Log a job',
      jobTitleLabel: 'Job title',
      jobTitlePlaceholder: 'What did you do?',
      clientLabel: 'Client (optional)',
      clientSearch: 'Search client...',
      noClientOption: '— No client —',
      dateLabel: 'Date',
      notesLabel: 'Notes (optional)',
      titleRequired: 'Enter a title',
      saveError2: 'Could not log. Try again.',
      saved: 'Job logged',
      noResults: 'No results',
      locCapturing: 'Capturing location…',
      locUnavailable: 'Location unavailable',
    },
    roles: {
      title: 'Roles & permissions',
      subtitle: 'Customize what each role can see and do.',
      entry: 'Roles & permissions',
      ownerLocked: 'The owner always has full control.',
      customized: 'Customized',
      reset: 'Reset to default',
      resetConfirm: 'Reset this role to default permissions?',
      saved: 'Changes saved',
      saveError: 'Could not save. Try again.',
      sectionData: 'Data access',
      sectionSystem: 'Administration',
      colView: 'View',
      colCreate: 'Create',
      colEdit: 'Edit',
      colDelete: 'Delete',
      scopeNone: 'No',
      scopeAssigned: 'Assigned',
      scopeAll: 'All',
      resourceNames: { jobs: 'Jobs', clients: 'Clients', invoices: 'Invoices', employees: 'Employees', calendar: 'Calendar', inventory: 'Inventory', equipment: 'Equipment', rentals: 'Rental properties', reports: 'Reports' },
      capNames: { manageSettings: 'Business settings', manageMembers: 'Manage team & roles', viewAuditLog: 'View activity', viewAllTimesheets: 'View all hours', assignWorkers: 'Assign workers to any job', createEstimates: 'Allow estimates', clockInOut: 'Clock in/out', scheduleJobs: 'Schedule jobs (not just completed)', completedByDefault: 'Mark jobs as completed by default', switchLocations: 'Switch between branches (else limited to their own)' },
      newRole: 'New role',
      newRoleTitle: 'Create custom role',
      roleNameLabel: 'Role name',
      roleNamePlaceholder: 'e.g. Mechanic',
      baseRoleLabel: 'Start with the permissions of',
      createBtn: 'Create role',
      createError: 'Could not create the role. Does one with that name already exist?',
      customRoleDesc: 'Custom role for your business.',
      customRoleBadge: 'Custom role',
      renameRole: 'Rename',
      renameRoleTitle: 'Rename role',
      deleteRole: 'Delete role',
      deleteRoleConfirm: 'Delete this role? This cannot be undone.',
      deleteRoleInUse: 'Members or pending invites still use this role. Assign them another role first.',
      deleteRoleError: 'Could not delete the role.',
    },
    home: {
      welcome: 'Welcome 👋',
      newInvoice: 'New invoice',
      customize: {
        editBtn: 'Customize',
        doneBtn: 'Done',
        dragHint: 'Drag to reorder your widgets',
        hideLabel: 'Hide widget',
        addTitle: 'Add widgets',
        addEmpty: "You're already showing every widget.",
        saveError: "Couldn't save your layout. Try again.",
        sizes: {
          sm: 'Small',
          md: 'Medium',
          lg: 'Large',
        },
      },
      widgetNames: {
        quickActions: 'Quick actions',
        earningsMonth: 'Earnings this month',
        payrollPeriod: 'Payroll this period',
        invoicesPending: 'Pending invoices',
        clientsTotal: 'Clients',
        invoicesOverdue: 'Overdue invoices',
        clockedIn: 'Active now',
        earningsYear: 'Earnings this year',
        jobsActive: 'Active jobs',
        monthlyChart: 'Revenue by month',
        upcomingJobs: 'Upcoming jobs',
        recentInvoices: 'Recent invoices',
      },
      widgets: {
        earningsMonthLabel: 'Earnings this month',
        payrollPeriodLabel: 'Payroll this period',
        payrollPeriodSub: '{{hours}} h · {{count}} workers',
        payrollPeriodEmpty: 'No hours this period',
        payrollPeriodWorkers: 'By worker',
        payrollPeriodVsPrev: 'vs last period',
        payrollPeriodNoPrev: 'No previous period',
        payrollPeriodHours: 'Hours',
        payrollPeriodWorkerCount: 'Workers',
        pendingTotalLabel: 'Total outstanding',
        pendingDueSoon: 'Due first',
        pendingOverdueLabel: 'Overdue',
        pendingNone: 'Nothing pending',
        overdueTotalLabel: 'Total overdue',
        overdueOldest: 'Oldest',
        overdueDaysShort: '{{count}}d',
        overdueNone: 'Nothing overdue',
        clientsTop: 'Top clients',
        clientsRecent: 'Recently added',
        clientsNoRevenue: 'No payments this year',
        clientsInvoiceCount: '{{count}} inv.',
        yearQuarters: 'By quarter',
        yearBestMonth: 'Best month',
        yearProjected: 'Projected year',
        yearNoRevenue: 'No revenue this year',
        jobsScheduled: 'Scheduled',
        jobsInProgress: 'In progress',
        jobsToday: 'Today',
        jobsUpcoming: 'Upcoming',
        jobsNone: 'No active jobs',
        earningsMonthSub: '{{amount}} this year',
        invoicesPendingLabel: 'Pending invoices',
        invoicesPendingSub: 'awaiting payment',
        clientsLabel: 'Clients',
        clientsSub: 'in your list',
        clientsNewThisMonth: '+{{count}} this month',
        clientsRecentHeading: 'Recently added',
        invoicesOverdueLabel: 'Overdue invoices',
        invoicesOverdueSub: 'need attention',
        clockedInLabel: 'Active now',
        clockedInSub: 'employees working',
        earningsYearLabel: 'Earnings this year',
        earningsYearSub: 'since Jan {{year}}',
        jobsActiveLabel: 'Active jobs',
        jobsActiveSub: 'scheduled or in progress',
        vsLastMonth: '{{pct}} vs last month',
        avgPerMonth: 'Avg {{amount}}/mo',
      },
      quickActions: {
        newInvoice: 'New invoice',
        newClient: 'New client',
        newJob: 'New job',
        calendar: 'Calendar',
      },
      monthlyChart: {
        title: 'Revenue by month',
        empty: 'No payments yet this year.',
        totalLabel: 'Total {{year}}',
        avgLabel: 'Monthly average',
        noPrevMonth: 'first month',
      },
      upcomingJobs: {
        title: 'Upcoming jobs',
        viewAll: 'View all',
        empty: 'No scheduled jobs.',
        noClient: 'No client',
        today: 'Today',
        tomorrow: 'Tomorrow',
      },
      recent: {
        title: 'Recent invoices',
        viewAll: 'View all',
        empty: "You don't have any invoices yet.",
        createFirst: 'Create your first invoice →',
        noClient: 'No client',
      },
    },
    invoiceStatus: {
      draft: 'Draft',
      sent: 'Sent',
      paid: 'Paid',
      overdue: 'Overdue',
      cancelled: 'Cancelled',
      total_loss: 'Total loss',
    },
    invoices: {
      title: 'Invoices',
      countTotal: '{{count}} total',
      countFound: '{{count}} found',
      selectButton: 'Select',
      selectAll: 'All',
      bulkDelete: 'Delete',
      confirmDeleteBulk: 'Permanently delete {{count}} invoice(s)? Linked jobs go back to Completed and can be re-invoiced.',
      splitEmpty: 'Select an invoice',
      selectedCountSingle: '{{count}} selected',
      selectedCountPlural: '{{count}} selected',
      newInvoice: 'New invoice',
      filters: {
        all: 'All',
        drafts: 'Drafts',
        sent: 'Sent',
        paid: 'Paid',
        overdue: 'Overdue',
        totalLoss: 'Total loss',
      },
      filters2: {
        button: 'Filters',
        title: 'Filter',
        company: 'Company',
        state: 'State',
        allCompanies: 'All companies',
        allStates: 'All states',
        clear: 'Clear filters',
      },
      group: {
        button: 'Group',
        title: 'Group by',
        none: 'None',
        company: 'Company',
        state: 'State',
        status: 'Status',
      },
      searchPlaceholder: 'Search number, client, job or amount...',
      summarySingle: '{{count}} invoice',
      summaryPlural: '{{count}} invoices',
      summaryTotal: 'Total',
      empty: 'No invoices yet.',
      createFirst: 'Create the first one →',
      noClient: 'No client',
      dueShort: 'Due {{date}}',
      markSent: 'Mark sent',
      undoSent: 'Mark as unsent',
      markSentDateLabel: 'Date sent',
      markSentDateHint: 'When did you send this invoice to the client?',
      previewBtn: 'View invoice',
      markPaid: 'Mark paid',
      markTotalLoss: 'Mark as total loss',
      totalLossConfirm: 'Mark invoice {{number}} as a total loss? It will no longer count as owed or overdue. You can reinstate it later.',
      markTotalLossConfirm: 'Mark this invoice as a total loss? It drops out of overdue and stops counting toward your revenue.',
      reinstateInvoice: 'Reinstate invoice',
      daysOverdue: 'by {{n}} days',
      overdueAgo: 'overdue by {{n}}d',
      sentAgo: 'sent {{n}}d ago',
      sentToday: 'sent today',
      payments: {
        title: 'Payments',
        recordTitle: 'Record payment',
        editTitle: 'Edit payment',
        recordBtn: 'Record payment',
        amountLabel: 'Amount',
        fullAmountBtn: 'Full amount',
        methodLabel: 'Payment method',
        dateLabel: 'Payment date',
        remaining: 'Balance due',
        partialPill: 'Partially paid',
        paidInFullHint: 'This payment settles the invoice in full.',
        deleteConfirm: 'Delete this payment?',
        undoPaid: 'Mark unpaid',
        undoPaidConfirm: 'The invoice will go back to sent and its recorded payments will be removed.',
        otherPlaceholder: 'Specify…',
        addPhoto: 'Add photo (e.g. check)',
        changePhoto: 'Change photo',
        removePhoto: 'Remove photo',
        photoLabel: 'Payment photo',
        methods: { cash: 'Cash', check: 'Check', card: 'Card', transfer: 'Bank transfer', zelle: 'Zelle', cashapp: 'Cash App', venmo: 'Venmo', paypal: 'PayPal', moneyOrder: 'Money order', other: 'Other' },
      },
      reminders: {
        title: 'Payment reminders',
        none: "You haven't reminded the client yet.",
        summary: 'Reminded {{count}}× · last {{n}}d ago',
        summaryToday: 'Reminded {{count}}× · last today',
        markBtn: 'Mark as reminded',
        sendBtn: 'Send reminder email',
        emailSubject: 'Reminder: invoice {{number}}',
        emailBody: 'Hi {{first_name}},\n\nThis is a friendly reminder that invoice {{number}} for {{total}} is due {{due_date}}.\n\nYou can view it here: {{link}}\n\nThank you,\n{{business}}',
        emailSubjectOverdue: 'Past due: invoice {{number}}',
        emailBodyOverdue: 'Hi {{first_name}},\n\nThis is a friendly reminder that invoice {{number}} for {{total}} was due {{due_date}} and is now past due.\n\nYou can view it here: {{link}}\n\nIf you have already sent payment, please disregard this message.\n\nThank you,\n{{business}}',
        methodLabel: 'How did you remind them?',
        dateLabel: 'Date',
        noteLabel: 'Note (optional)',
        notePlaceholder: 'e.g. Said they will pay Friday',
        save: 'Save reminder',
        cancel: 'Cancel',
        deleteConfirm: 'Delete this reminder?',
        deleteBtn: 'Delete',
        byUser: 'by {{name}}',
        autoLabel: 'Automatic email reminders',
        autoHint: '{{first}} days after the due date, then every {{every}} days (up to {{max}}).',
        autoBilledThrough: 'Billed through {{company}} — no automatic reminders.',
        autoBeforeStart: 'Due before automatic reminders were turned on. Switch on to include it.',
        autoOffHint: 'Off for this invoice.',
        autoTag: 'Automatic',
        listReminded: 'Reminded {{n}}d ago',
        listRemindedToday: 'Reminded today',
        listNotReminded: 'Not reminded',
        showAll: 'Show all ({{n}})',
        showLess: 'Show less',
        methods: { email: 'Email', text: 'Text', call: 'Call', in_person: 'In person', other: 'Other' },
      },
      loadFailed: "Couldn't load the invoices.",
      dateFilterBasis: 'Filters by issue date (rows show the due date).',
      listTools: {
        sortTitle: 'Sort invoices',
        sort: { newest: 'Newest', due: 'Due date', amount: 'Amount', paid: 'Paid date', updated: 'Recently updated' },
        dir: { newest: 'Newest first', oldest: 'Oldest first', soonest: 'Due soonest first', latest: 'Due latest first', highest: 'Highest first', lowest: 'Lowest first', tapToReverse: 'Tap again to reverse' },
        dateChip: 'Date',
        dateField: 'Which date?',
        fields: { issue: 'Issued', due: 'Due', paid: 'Paid' },
        quick: { recent_paid: 'Recently paid', recent_updated: 'Recently updated', reminded: 'Reminded', not_reminded: 'Not reminded', due_soon: 'Due soon', partial: 'Partially paid', collect: 'Collect from partner' },
      },
      sendInvoice: 'Send invoice',
      resendInvoice: 'Email again',
      resendHint: 'Re-sends the email without changing the sent date.',
      emailSubject: 'Invoice {{number}}',
      emailBody: 'Hi,\n\nPlease find your invoice attached.\nYou can view it here: {{link}}\n\nThank you for your business.',
      sendNoEmail: 'This client has no email on file.',
      issueDateStaleTitle: 'Use today’s date?',
      billedThroughSendTitle: 'Billed through {{company}}',
      billedThroughSendMsg: 'This invoice was already billed to the client on {{company}} invoice {{number}}. Sending this one too could get it paid twice. Send the reminder from {{company}} instead.',
      billedThroughSendAnyway: 'Send anyway',
      issueDateStalePast: 'This invoice’s issue date is {{date}} ({{days}} days ago).',
      issueDateStaleFuture: 'This invoice’s issue date is {{date}} ({{days}} days from now).',
      issueDateDueMoves: 'Changing it to today ({{today}}) moves the due date to {{due}}.',
      issueDateUseToday: 'Use today',
      issueDateKeep: 'Keep {{date}}',
      createdLabel: 'Created',
      moreActionsTitle: 'More actions',
      shareLinkAction: 'Share link',
      billThrough: {
        action: 'Bill through another company',
        linkedAction: 'Billed through another company',
        linkedTitle: 'Billed through another company',
        linkedBody: "This invoice's lines are on {{company}}'s {{invoice}}. This invoice stays unpaid until that company pays you.",
        viewTarget: 'View invoice',
        removeLink: 'Remove from that invoice',
        removeConfirm: 'Remove these lines from {{invoice}}? {{company}}\'s invoice updates itself.',
        removeConfirmYes: 'Yes, remove',
        removing: 'Removing…',
        removed: 'Done. The lines were removed from {{invoice}}.',
        removedDeleted: 'Done. {{invoice}} had no lines left and was deleted.',
        removeFailed: "Couldn't remove it. Check that you still have access to that company.",
        title: 'Bill through another company',
        subtitle: "Copies these lines onto an invoice from your other company. This invoice stays as it is (unpaid) until that company pays you.",
        notEnabled: "This company doesn't allow its invoices to be billed through other companies. An admin can turn it on in Settings → Invoices.",
        stepCompany: 'Company',
        stepClient: 'Client',
        stepInvoice: 'Invoice',
        stepLines: 'Lines to copy',
        suggested: 'Suggested',
        reasonEmail: 'same email',
        reasonPhone: 'same phone',
        reasonName: 'same name',
        reasonCompany: 'same company',
        noMatch: "We couldn't find this client in {{company}}. Search for them or copy them over.",
        searchPlaceholder: 'Search clients…',
        copyClient: 'Copy this client to {{company}}',
        copyClientHint: 'Creates a new client with the same details.',
        newInvoice: 'New invoice',
        newInvoiceHint: 'Creates a draft with these lines.',
        openInvoicesHeading: "This client's open invoices",
        noOpenInvoices: 'This client has no open invoices.',
        selectAll: 'Select all',
        linesSelected: '{{count}} lines · {{amount}}',
        linesSelectedOne: '1 line · {{amount}}',
        confirmBtn: 'Copy to {{company}}',
        working: 'Copying…',
        back: 'Back',
        change: 'Change',
        duplicateTitle: 'Copy again?',
        duplicateMessage: 'That invoice already has lines from {{invoice}}. Copying them again would bill them twice.',
        duplicateConfirm: 'Copy anyway',
        done: "Done — added to {{company}}'s {{invoice}}.",
        openTarget: 'View invoice',
        failed: "Couldn't copy: {{error}}",
        fromTag: 'From {{company}} · {{invoice}}',
        ownShare: '{{company}} total',
        clientPays: 'Client pays {{total}} · includes {{amount}} for other companies',
        billedVia: 'Billed through {{company}} · {{invoice}}',
        clientPaid: 'The client paid {{company}} on {{date}} — collect {{amount}} from them',
        collectFrom: 'Collect from {{company}}',
        listClientPays: 'Client pays {{total}}',
        owedTitle: 'Owed by your other companies',
        owedHint: 'The client already paid the other company’s invoice. Ask them for your share.',
        owedLine: '{{invoice}} · paid to {{company}} on {{date}}',
        linkAction: 'Link to an invoice already sent',
        linkTitle: 'Link existing invoice',
        linkIntro: 'For invoices another company already billed by copying the lines by hand. Nothing is copied: those lines are just marked as yours.',
        linkPickCompany: 'Which company billed the client?',
        linkPickInvoice: 'Pick their invoice',
        linkSearch: 'Search invoice number…',
        linkEmpty: 'No matching invoices.',
        linkPickLines: 'Lines that are yours',
        linkLinesHint: 'We checked the ones matching this invoice. Review and adjust.',
        linkTaken: 'Already another invoice’s',
        linkConfirm: 'Link',
        linkDone: 'Invoices linked.',
        linkFailed: 'Couldn’t link. Check you have access to the other company.',
        linkBack: 'Back',
        settingTitle: 'Bill through another company',
        settingHint: "Lets this company's invoice lines be copied onto an invoice from your other companies. Copied lines don't count as the other company's revenue.",
      },
      clientPrices: {
        viewBtn: 'View prices',
        title: 'Prices for this client',
        flatWord: 'flat',
        tierNote: "This client's special price",
      },
      autonameBtn: 'Autoname',
      duplicateBtn: 'Duplicate invoice',
      autonameDone: '{{count}} job name(s) updated.',
      autonameNone: 'Names already look good.',
      autonameReading: 'Reading job photos…',
      autonamePreviewTitle: 'New names',
      autonameApply: 'Apply ({{count}})',
      autonameFromPhoto: 'From the build sheet in the photos',
      autonameConsent: 'Turn on the AI assistant (Settings) to read build sheets in photos. Used the text rules only.',
      lastEditedLabel: 'Last edited',
      byUser: 'by {{name}}',
      print: 'Print / PDF',
      linkCopied: 'Invoice link copied',
      notFound: 'Invoice not found.',
      editTitle: 'Edit invoice',
      jobsSection: {
        title: 'Jobs on this invoice',
        empty: 'No jobs linked.',
        addBtn: 'Add job',
        removeBtn: 'Remove',
        moveBtn: 'Move',
        clearPricesBtn: 'Clear prices',
        serviceDateLabel: 'Date performed (optional)',
        excludeHint: 'Exclude from invoice (temporary — totals and the document omit it)',
        sortByDateBtn: 'Sort by date',
        clearPricesConfirm: 'Clear all prices on this invoice? Lines reset to $0 so you can re-run Autoprice.',
        unpricedConfirm: '{{n}} line(s) have no price ($0). Continue anyway?',
        unpricedContinue: 'Continue',
        linkBtn: 'Link',
        linkTitle: 'Link to a job',
        moveTitle: 'Move to another invoice',
        moveEmpty: 'No other draft invoices for this client.',
        addTitle: 'Add to invoice',
        addEmpty: 'No un-invoiced completed jobs. Search to find other clients’.',
        addSearchPlaceholder: 'Search a job (any client)…',
        addConfirm: 'Add',
        manualHeading: 'Custom item',
        manualDescPlaceholder: 'Description (e.g. Travel)',
        manualAddBtn: 'Add item',
        jobsHeading: 'Completed jobs',
        removeItemConfirm: 'Remove this item from the invoice?',
        editItemTitle: 'Edit item',
        itemsCountOne: '1 item',
        addonsLabel: 'Add-ons',
        addonsHint: 'Added to this line without changing its base price.',
        itemsCountMany: '{{count}} items',
        viewProject: 'Go to job',
        previewDescription: 'Description',
        previewNoDescription: 'No description',
        previewNotes: 'Notes',
      },
      deleteTitle: 'Delete invoice',
      deleteConfirm: 'Delete invoice <strong>{{number}}</strong>? This cannot be undone.',
      deleting: 'Deleting...',
      errorDelete: 'Could not delete the invoice.',
      new: {
        heading: 'New invoice',
        headingEdit: 'Edit invoice',
        subtitleNew: 'Fill in the invoice details',
        subtitleEdit: 'Update the invoice details',
        generalInfo: 'General info',
        clientsLabel: 'Clients',
        selectClient: 'Select client...',
        addAnotherClient: 'Add another client...',
        invoiceNumberLabel: 'Invoice number',
        issueDateLabel: 'Issue date',
        dueDateLabel: 'Due date',
        languageLabel: 'Invoice language',
        itemsHeading: 'Items',
        colDescription: 'Description',
        colQty: 'Qty',
        colRate: 'Price',
        itemPlaceholder: 'Description of the service or product',
        addItem: 'Add item',
        subtotal: 'Subtotal',
        taxPercent: 'Tax (%)',
        discount: 'Discount',
        total: 'Total',
        notesLabel: 'Notes (optional)',
        notesPlaceholder: 'Payment terms, transfer instructions, etc.',
        notesUseDefault: 'Use default',
        notesCustom: 'Custom',
        internalNotesLabel: 'Internal notes (only for you)',
        internalNotesPlaceholder: 'Private reminders — not shown on the invoice...',
        customFieldsHeading: 'Custom fields',
        errorAtLeastOne: 'Add at least one item',
        errorRequiredField: 'The "{{field}}" field is required',
        errorSave: 'Save error. Try again.',
        saveDraft: 'Save draft',
        sendInvoice: 'Create',
      },
      dateLocale: 'en-US',
    },
    clients: {
      title: 'Clients',
      countTotal: '{{count}} total',
      countFound: '{{count}} found',
      newClient: 'New client',
      group: {
        button: 'Group',
        title: 'Group by',
        name: 'Name (A–Z)',
        company: 'Company',
        state: 'State',
        city: 'City',
        noCompany: 'No company',
        noState: 'No state',
        noCity: 'No city',
        noValue: 'No value',
      },
      importBtn: 'Import clients from CSV',
      listTools: {
        sortTitle: 'Sort clients',
        sort: { name: 'Name', recent: 'Recently added', invoiced: 'Last invoiced', balance: 'Balance owed', billed: 'Total billed', updated: 'Recently updated' },
        dir: { az: 'A → Z', za: 'Z → A', newest: 'Newest first', oldest: 'Oldest first', highest: 'Highest first', lowest: 'Lowest first' },
        dateField: 'Which date?',
        fields: { added: 'Added', invoiced: 'Last invoiced' },
        quick: { recent_added: 'Recently added', recent_invoiced: 'Recently invoiced', owes: 'Owes money', overdue: 'Overdue invoices', active_jobs: 'Active jobs', inactive: 'Inactive (6+ months)', no_email: 'No email' },
        stat: { owes: 'Owes {{amount}}', billed: 'Billed {{amount}}', lastInvoiced: 'Last invoice {{date}}', neverInvoiced: 'No invoices', added: 'Added {{date}}' },
      },
      dupTitle: 'Some clients already exist',
      dupBody: '{{count}} of {{total}} are already in this business. What should happen to those?',
      dupMerge: 'Fill in what is missing',
      dupMergeHint: 'Only fills blank fields and adds new contacts. Nothing you already have is changed.',
      dupReplace: 'Replace with the file',
      dupReplaceHint: 'The file is the master. Overwrites details and contacts, and clears anything the file doesn\'t have.',
      dupSkip: 'Leave them alone',
      dupSkipHint: 'Import only the new clients.',
      dupMaybeTitle: 'Some clients might already exist',
      dupMaybeBody: '{{count}} of {{total}} match an existing client, but the file is missing the name or company to confirm it. What should happen to those?',
      dupNew: 'Create as new clients',
      dupNewHint: 'Adds them as separate clients. Handy for using one as a template and renaming it after.',
      importHint: 'Upload a CSV or pull from your phone contacts. Useful when migrating from another app.',
      searchPlaceholder: 'Search clients...',
      selectButton: 'Select',
      selectAll: 'Select all',
      selectAllShort: 'All',
      selectedCountSingle: '{{count}} selected',
      selectedCountPlural: '{{count}} selected',
      bulkDelete: 'Delete',
      emptyNoMatch: 'No results.',
      emptyAll: "You don't have any clients yet.",
      addFirst: 'Add the first one →',
      confirmDeleteSingle: 'Delete this client permanently?',
      splitEmpty: 'Select a client',
      confirmDeleteBulk: 'Delete {{count}} client(s) permanently?',
      notFound: 'Client not found.',
      fields: {
        firstName: 'First name',
        lastName: 'Last name',
        company: 'Company',
        phoneCell: 'Cell',
        phoneOffice: 'Office phone',
        emailOffice: 'Office email',
        emailHome: 'Personal email',
        includeInEmails: 'Include in emails',
        addressLine1: 'Street address',
        addressLine2: 'Apartment / Suite',
        city: 'City',
        state: 'State',
        zipCode: 'ZIP code',
        notes: 'Notes',
        placeholders: {
          firstName: 'John',
          lastName: 'Doe',
          company: 'Doe Construction',
          phone: '(555) 000-0000',
          emailOffice: 'office@company.com',
          emailHome: 'john@personal.com',
          address: '123 Main St',
          addressLine2: 'Apt 4B',
          city: 'Omaha',
          zipCode: '68102',
          notes: 'Internal notes about this client...',
        },
      },
      sections: {
        basicInfo: 'Basic info',
        phones: 'Phones',
        emails: 'Emails',
        address: 'Address',
        customFields: 'Custom fields',
        notes: 'Notes',
      },
      modal: {
        addTitle: 'New client',
        editTitle: 'Edit client',
        requiredError: 'Required fields: {{fields}}',
        saveError: 'Save error.',
        saveBtn: 'Save client',
      },
      detail: {
        contact: 'Contact',
        noContactInfo: 'No contact info.',
        contactPeople: 'Contact people',
        noContacts: 'No contacts added.',
        addContact: '+ Add contact',
        actionCall: 'Call',
        actionText: 'Text',
        actionEmail: 'Email',
        emailPickTitle: 'Which email?',
        summary: 'Summary',
        totalPaid: 'Total paid',
        pending: 'Pending',
        invoicesCount: 'Invoices',
        addedAt: 'Added',
        modifiedAt: 'Modified',
        invoicesTitle: 'Invoices',
        newInvoiceShort: 'New',
        noInvoices: 'No invoices yet.',
        createFirstInvoice: 'Create first invoice →',
        dueShort: 'Due {{date}}',
        shareTitle: 'Share',
        sharePdfBtn: 'Print / PDF',
        shareCsvBtn: 'Share as CSV',
        shareDialogTitle: 'What to include?',
        shareDialogBasic: 'Contact details only',
        shareDialogAll: 'All fields + invoices',
        pdfInvoicesHeading: 'Invoices',
        pdfInvoicesTotal: 'Total invoiced',
        pdfGeneratedOn: 'Generated on {{date}}',
        policy: {
          btn: 'Email policy',
          dialogTitle: 'What should the agent send?',
          coi: 'COI (certificate of insurance)',
          workcomp: 'Workers comp',
          both: 'Both',
          noAgentMsg: 'First add your agent\'s name and email in Settings → Business → Insurance agent.',
          subjectCoi: 'Send Out Insurance | {{business}}',
          subjectWorkcomp: 'Send Out WorkComp. | {{business}}',
          subjectBoth: 'Send Out Policy | {{business}}',
          body: "Hey {{agent}}, hope you're having a wonderful day! Could you email out {{docs}} to:\n\n{{details}}\n\nSincerely,\n{{business}}",
          docsCoi: 'our COI',
          docsWorkcomp: 'our workers comp',
          docsBoth: 'our COI and workers comp',
          nameLabel: 'Name',
          companyLabel: 'Company',
          addressLabel: 'Address',
          phoneLabel: 'Phone',
          emailLabel: 'Email',
        },
        shareError: "Couldn't share. Try again.",
        contactModal: {
          addTitle: 'New contact',
          editTitle: 'Edit contact',
          nameLabel: 'Name *',
          namePlaceholder: 'Jane Smith',
          roleLabel: 'Role / Title',
          rolePlaceholder: 'Owner, Assistant, Manager...',
          phoneLabel: 'Phone',
          emailLabel: 'Email',
          emailPlaceholder: 'jane@company.com',
          notesLabel: 'Notes',
          notesPlaceholder: 'E.g. Only available in the mornings...',
          primaryLabel: 'Primary contact',
          ccLabel: 'CC this person on',
          ccBadge: 'CC',
          ccInvoices: 'Invoices',
          ccInsurance: 'Insurance',
          ccBadgeInsurance: 'CC insurance',
          ccAllEmails: 'All emails',
          ccBadgeInvoices: 'CC invoices',
          recipientLabel: 'Send emails here',
          recipientHint: 'Email goes to this person instead of the client.',
          recipientBadge: 'Email',
          addBtn: 'Add contact',
          confirmDelete: 'Delete this contact?',
        },
        commLog: {
          heading: 'Communications',
          lastContacted: 'Last contact: {{rel}}',
          neverContacted: 'No contact yet',
          add: 'Log contact',
          empty: "You haven't contacted this client yet.",
          emptyFiltered: 'No contacts match the filters.',
          withContact: 'with {{name}}',
          types: {
            call: 'Call',
            sms: 'Text',
            email: 'Email',
            in_person: 'In person',
            whatsapp: 'WhatsApp',
            note: 'Note',
          },
          outcomes: {
            connected: 'Answered',
            no_answer: 'No answer',
            sent: 'Sent',
            left_voicemail: 'Voicemail',
          },
          prompt: {
            callTitle: 'Did you reach them?',
            smsTitle: 'Did you send the message?',
            emailTitle: 'Did you send the email?',
            connected: 'Answered',
            noAnswer: 'No answer',
            sent: 'Sent',
            dontLog: "Don't log",
          },
          form: {
            addTitle: 'Log contact',
            editTitle: 'Edit entry',
            typeLabel: 'Type',
            outcomeLabel: 'Outcome',
            outcomeNone: 'No outcome',
            directionLabel: 'Direction',
            directionOutbound: 'Outbound',
            directionInbound: 'Inbound',
            dateLabel: 'Date',
            noteLabel: 'Note',
            notePlaceholder: 'Communication details…',
            contactLabel: 'Contact person',
            contactNone: 'Client (general)',
            save: 'Save',
            cancel: 'Cancel',
            confirmDelete: 'Delete this entry?',
            delete: 'Delete',
            edit: 'Edit',
          },
          rel: {
            now: 'just now',
            minute: '{{n}} minute ago',
            minutes: '{{n}} minutes ago',
            hour: '{{n}} hour ago',
            hours: '{{n}} hours ago',
            day: '{{n}} day ago',
            days: '{{n}} days ago',
            week: '{{n}} week ago',
            weeks: '{{n}} weeks ago',
            month: '{{n}} month ago',
            months: '{{n}} months ago',
            year: '{{n}} year ago',
            years: '{{n}} years ago',
          },
        },
      },
      importModal: {
        title: 'Import clients',
        colAdded: 'Added (date/time)',
        colEdited: 'Last edited (date/time)',
        mapTitle: 'Map columns',
        previewTitle: 'Preview',
        doneTitle: 'Import complete!',
        uploadPrimary: 'Click to select a CSV file',
        uploadSecondary: 'Or drag and drop here',
        templatePromptTitle: 'Need the right format?',
        templatePromptSub: 'Download the example template',
        templateBtn: 'CSV example',
        mapDetected: '{{count}} rows detected',
        mapInstruction: 'Map each Amixos field to a column from your file.',
        customLabel: 'custom',
        noImport: "— Don't import —",
        viewData: 'View data',
        previewSummary: 'Showing the first {{shown}} of {{total}} rows.',
        importNRows: 'Import {{count}} client(s)',
        importDone: 'Import finished',
        importedCount: '{{count}} imported',
        updatedCount: '{{count}} updated',
        skippedCount: '{{count}} skipped (already existed)',
        errorsCount: '{{count}} with errors',
        errorsExplanation: 'Rows with errors were missing a "Name" or failed to save.',
        goToList: 'View clients',
        templateFilename: 'clients_template.csv',
        pickFileBtn: 'Select CSV file',
        pickFileHint: 'Upload a .csv with headers',
        importContactsBtn: 'Import from contacts',
        importContactsHint: 'Pick from your phone contacts',
        contactsPermissionDenied: 'Permission denied. Enable contacts access in Settings to use this.',
        pickOneContactBtn: 'Choose a contact',
        pickOneContactHint: 'Without giving access to all your contacts',
        pickManyContactsBtn: 'Import several contacts',
        pickManyContactsHint: 'Asks for access to your contacts so you can pick several',
        contactsListTitle: 'Choose contacts',
        contactsSearch: 'Search contacts…',
        contactsSelectAll: 'Select all',
        contactsClear: 'Clear selection',
        contactsImportSelected: 'Import {{count}}',
        contactsEmpty: 'No matching contacts.',
        contactsImportedCount: '{{count}} contact(s) imported',
      },
    },
    jobs: {
      title: 'Jobs',
      countTotal: '{{count}} total',
      countFound: '{{count}} found',
      pendingValue: '{{amount}} pending',
      inProgressValue: '{{amount}} in progress',
      completedValue: '{{amount}} completed',
      newDropdown: {
        trigger: 'New',
        jobOption: 'New job',
        jobOptionSub: 'Schedule a job directly',
        proposalOption: 'New estimate',
        proposalOptionSub: 'Estimate before working',
        quickOption: 'Quick quote',
        quickOptionSub: 'Jot down a maybe job and its price',
      },
      quickQuote: {
        title: 'Quick quote',
        clientLabel: 'Client',
        clientSearch: 'Search a client…',
        noResults: 'No results.',
        whatLabel: 'Job',
        whatPlaceholder: 'e.g. Repair',
        priceLabel: 'Price (optional)',
        notesLabel: 'Notes (optional)',
        notesPlaceholder: 'Only for you',
        save: 'Save as possible',
        saveError: "Couldn't save. Try again.",
      },
      possibleAgeToday: 'Added today',
      possibleAge: '{{n}} days old',
      searchPlaceholder: 'Search by name, client, number, city...',
      clearFilters: 'Clear filters',
      summary: {
        button: 'Summary',
        title: 'Jobs summary',
        subtitleFiltered: 'Totals for the jobs matching your filters.',
        subtitleAll: 'Totals across all your jobs.',
        subtitleSelected: 'Totals for the jobs you selected.',
        scopeSelected: 'Selected ({{count}})',
        scopeAll: 'All',
        jobs: 'Jobs',
        totalValue: 'Total value',
        avgPerJob: 'Average per job',
        crewHours: 'Crew hours',
        driverHours: 'Driving hours',
        estPayroll: 'Estimated payroll',
        workers: 'Workers',
        byStatus: 'By status',
        unavailable: 'A summary is not available for this combination of tabs. Pick a single tab.',
        moneyNote: 'Counts only amounts saved on the job. If you price on the invoice, this total reads low.',
        payrollNote: 'An estimate. Excludes hours logged outside these jobs, and overtime.',
        salariedNote: '{{count}} of your team are salaried — their cost is not split per job.',
        empty: 'No jobs match these filters.',
      },
      selectButton: 'Select',
      bulkDelete: 'Delete',
      bulkArchive: 'Archive',
      bulkUnarchive: 'Unarchive',
      bulkMoveClient: 'Move to client',
      confirmArchiveBulk: 'Archive {{count}} job(s)? They are hidden from lists but still count in reports and hours.',
      archiveDisabledHint: "Only closed jobs (completed, invoiced, cancelled) that aren't already archived can be archived. Unselect the others.",
      archivedBadge: 'Archived',
      confirmDeleteBulk: 'Delete {{count}} job(s) permanently? Their photos, line items, and assignments will be removed too.',
      splitEmpty: 'Select a job',
      batchInvoice: {
        selectButton: 'Invoice',
        cancel: 'Cancel',
        createButton: 'Create invoice',
        creating: 'Creating...',
        selectedCount: '{{count}} selected',
        sameClientHint: 'Same-client jobs only',
        multiClientHint: 'Will create {{count}} invoices (one per client)',
        createdMultiple: 'Created {{count}} invoices, one per client.',
        multiConfirmTitle: 'Create multiple invoices',
        multiConfirmCreate: 'Create {{count}} invoices',
        selectAll: 'Select all',
        deselectAll: 'Deselect all',
      },
      sort: {
        button: 'Sort',
        title: 'Sort & group',
        sortByTitle: 'Sort by',
        dir: {
          newest: 'Newest first',
          oldest: 'Oldest first',
          az: 'A–Z',
          za: 'Z–A',
          pipeline: 'Pipeline order',
          pipelineReverse: 'Reverse order',
          urgentFirst: 'Most urgent first',
          lowFirst: 'Least urgent first',
          tapToReverse: 'Tap again to reverse',
        },
        groupByTitle: 'Group by',
        by: {
          recent: 'Recently added',
          status: 'Job status',
          startDate: 'Start date (scheduled)',
          priority: 'Priority',
          updated: 'Recently updated',
          title: 'Job title (A–Z)',
          endDate: 'End date (finish)',
          client: 'Client',
          lead: 'Crew lead',
        },
        group: {
          none: 'No grouping',
          client: 'Client',
          lead: 'Crew lead',
          company: 'Company',
          state: 'State (location)',
        },
        noClient: 'No client',
        noLead: 'No lead',
        noCompany: 'No company',
        noState: 'No state',
      },
      fieldFilters: {
        lead: 'Lead', crew: 'Crew member', client: 'Client', priority: 'Priority', state: 'State', city: 'City',
        empty: '(Empty)', loading: 'Loading…', none: 'No values yet', search: 'Search…',
      },
      dateFilter: {
        button: 'Filter by date',
        title: 'Filter by date',
        from: 'From',
        to: 'To',
        today: 'Today',
        yesterday: 'Yesterday',
        last2Days: 'Last 2 days',
        last5Days: 'Last 5 days',
        apply: 'Apply filter',
        clear: 'Clear dates',
        summary: '{{from}} — {{to}}',
      },
      tabs: {
        all: 'All',
        proposals: 'Estimates',
        posible: 'Possible',
        scheduled: 'Scheduled',
        in_progress: 'In progress',
        paused: 'On hold',
        completed: 'Completed',
        invoiced: 'Invoiced',
        cancelled: 'Cancelled',
        archived: 'Archived',
      },
      pause: {
        action: 'Put on hold',
        resumeAction: 'Resume job',
        sheetTitle: 'Put on hold',
        sheetBody: 'The crew is freed for other jobs. The scheduled date is kept.',
        reasonLabel: 'Reason',
        reasonPlaceholder: 'Material, weather, client...',
        recentLabel: 'Used before',
        noteLabel: 'Note (optional)',
        notePlaceholder: 'Details for the crew',
        confirm: 'Put on hold',
        bannerTitle: 'On hold · {{reason}}',
        bannerSince: 'Since {{date}}',
        saveError: "Couldn't save.",
        historyTimes: 'On hold {{count}} times',
        historyTimesOne: 'On hold once',
        historyDays: '{{count}} days total',
        historyHours: '{{count}} h total',
        historyHeading: 'Hold history',
        historySubtitle: 'Every time this job stopped.',
        historyOpen: 'On hold now',
        durDays: '{{count}} d',
        durHours: '{{count}} h',
      },
      statuses: {
        proposal: 'Estimate',
        sent: 'Sent',
        accepted: 'Accepted',
        declined: 'Declined',
        posible: 'Possible',
        scheduled: 'Scheduled',
        in_progress: 'In progress',
        paused: 'On hold',
        completed: 'Completed',
        cancelled: 'Cancelled',
        invoiced: 'Invoiced',
      },
      priorities: {
        low: 'Low',
        normal: 'Normal',
        high: 'High',
        urgent: 'Urgent',
      },
      expired: '⚠ Expired',
      leadPrefix: 'Lead',
      emptyNoMatch: 'No results.',
      emptyAll: 'No jobs yet.',
      createFirst: 'Create the first one →',
      dueShort: 'Due {{date}}',
      alertChip: {
        today: 'Today',
        tomorrow: 'Tomorrow',
        inDays: 'In {{count}} days',
      },
      actions: {
        markSent: 'Mark sent',
        markAccepted: 'Accepted',
        markDeclined: 'Declined',
        schedule: 'Schedule',
        generateInvoice: 'Invoice',
        startWork: '▶ Start work',
        markCompleted: '✓ Mark completed',
        viewInvoice: 'View invoice',
        cancel: 'Cancel',
      },
      notFound: 'Job not found.',
      detail: {
        shareTooltip: 'Copy share link',
        shareCopied: 'Link copied',
        sendAction: 'Send estimate',
        sendActionMessage: 'Send it by email with the accept-and-sign link, or just mark it as sent.',
        markOnly: 'Mark sent only',
        shareError: 'Could not share',
        statusUpdateError: "Couldn't update the status. Try again.",
        printTooltip: 'Download PDF',
        editTooltip: 'Edit job',
        duplicateTooltip: 'Duplicate job',
        duplicateAskTitle: 'What do you want to copy?',
        duplicateFullOption: 'Copy everything',
        duplicateTeamOption: 'Client and crew only',
        deleteTooltip: 'Delete job',
        generateInvoiceBtn: 'Generate invoice',
        viewInvoiceBtn: 'View invoice',
        unInvoiceBtn: 'Remove from invoice',
        unInvoiceConfirm: 'Remove this job from the invoice? It will return to "Completed".',
        unInvoiceSentWarning: 'This invoice was already sent or paid. Removing the job will change an existing invoice. Continue?',
        unInvoiceDeleteEmpty: 'Invoice {{number}} has no jobs left. Delete it?',
        editItemsBtn: 'Edit',
        addItemsBtn: 'Add items',
        laborCost: {
          title: 'Estimated labor cost',
          totalLabel: 'Total',
          hoursShort: 'h',
          salariedNote: '{{count}} salaried worker(s) not included',
          hint: "Job hours × each worker's rate, plus driver pay and your pay formula if set. Excludes overtime.",
          showBreakdown: 'Show breakdown ({{count}})',
          hideBreakdown: 'Hide breakdown',
        },
        scheduleWork: 'Schedule work',
        invoiceDirectly: 'Invoice directly',
        cancelledBanner: 'This job was cancelled.',
        declinedBanner: 'This estimate was declined.',
        declinedByClientBanner: 'The client declined this estimate.',
        cancelledOn: 'Cancelled on {{date}}',
        declinedOn: 'Declined on {{date}}',
        reinstate: 'Reinstate',
        emailAction: 'Send by email',
        emailTooltip: 'Send by email',
        sendNoEmail: 'This client has no email on file. Add one to their profile to send the estimate.',
        emailSubject: 'Estimate {{number}} | {{business}}',
        emailBody: 'Hi {{first_name}},\n\nHere is estimate {{number}} for {{total}}.\n\nYou can review, accept and sign it online here:\n{{link}}\n\nThank you,\n{{business}}',
        approvalTitle: 'Client approval',
        signedByLine: 'Signed by {{name}} on {{date}}',
        cancelSignedConfirm: 'This estimate was signed by the client. If you cancel it and later reinstate it, the signed approval will be removed and the client will need to approve and sign again. Cancel the job?',
        backStepSignedConfirm: 'This estimate was signed by the client. Going back will remove the signed approval and the client will need to accept and sign again. Continue?',
        signOnSite: 'Sign in person',
        signOnSiteHint: 'Hand the device to your client so they can enter their name and sign the estimate.',
        schedulePromptHint: 'Pick the work date to schedule it. You can fine-tune times and other details by editing the job.',
        documentsHeading: 'Documents',
        addDocumentBtn: 'Add document',
        noDocuments: 'No documents attached.',
        docTooBig: 'The file exceeds the 50 MB limit.',
        docLimitReached: 'This job already has the maximum of {{max}} documents.',
        docStorageFull: "Your business reached its plan's storage limit. Upgrade your plan or free up space.",
        deleteDocConfirm: 'Delete this document?',
        docUploadError: 'The document could not be uploaded. Try again.',
        docImageWarn: 'This file is an image. Job photos belong in the Photos section. Attach it as a document anyway (e.g. a scanned contract)?',
        docImageAttachAnyway: 'Attach anyway',
        proposalHeading: 'Estimate',
        issuedAt: 'Issued',
        validUntil: 'Valid until',
        detailsHeading: 'Details',
        scheduledDate: 'Scheduled date',
        location: 'Location',
        callClient: '📞 Call client',
        description: 'Description',
        copied: 'Copied ✓',
        clientNote: 'Note for client',
        internalNote: '📝 Internal note',
        createdOn: 'Created on {{date}}',
        lastEditedOn: 'Last edited {{date}}',
        byUser: 'by {{name}}',
        clientModalTitle: 'Client',
        locationModalTitle: 'Location',
        openInMaps: 'Open in Maps',
        noCustomFields: 'No custom fields.',
        coordinates: 'Coordinates',
        shareLocation: 'Share location',
        sendToCrew: 'Send to crew',
        crewTextClient: 'Client',
        crewTextDate: 'Date',
        workersHeading: 'Workers',
        itemsHeadingProposal: 'Service details',
        itemsHeadingJob: 'Materials and labor',
        noItems: 'No items recorded.',
        colUnitPriceShort: 'U/p',
        autopriceBtn: 'Autoprice',
        autopriceVerify: 'Prices were auto-calculated — please double-check each line, it is not always exact.',
        autopriceNoMatch: 'No lines matched a price. Add match terms (e.g. "tower", "repair") to your items in the Price sheet.',
        autopriceAlreadyPriced: 'Lines that already have a price are left unchanged by Autoprice. Clear a line\'s price if you want it recalculated.',
        autopricePickTitle: 'Choose a price',
        autopricePickSubtitle: 'These lines match more than one price. Pick the right one for each.',
        autopricePickApply: 'Apply prices',
        autopricePickSkip: 'Leave unpriced',
        measuredNote: 'measured {{qty}}',
        tax: 'Tax ({{rate}}%)',
        discount: 'Discount',
        totalEstimated: 'Estimated total',
        convertToInvoice: 'Convert to invoice',
        genInvoiceTitle: 'Generate invoice',
        summary: 'Summary',
        clientPrefix: 'Client: {{name}}',
        itemsCountSingle: '{{count}} item',
        itemsCountPlural: '{{count}} items',
        draftStatusNote: 'The invoice will be created as a <strong>Draft</strong>. You can edit it before sending.',
        createInvoiceBtn: 'Create invoice →',
        draftExistsTitle: 'This client already has a draft invoice',
        draftExistsHint: 'Add this job to that invoice, or create a new one?',
        draftOption: 'Add to {{number}}',
        draftMetaSingle: '{{count}} job · {{total}}',
        draftMetaPlural: '{{count}} jobs · {{total}}',
        newInvoiceOption: 'Create a new invoice',
        newInvoiceMeta: 'A separate invoice for just this job',
        addToDraftBtn: 'Add to {{number}} →',
        addToDraftNote: "The job is added as new lines on the draft invoice. That invoice's tax and discount stay as they are.",
        deleteJobTitle: 'Delete job',
        deleteJobConfirm: 'Are you sure you want to delete this job? This action cannot be undone.',
        cancelJobBtn: 'Cancel job',
        archiveBtn: 'Archive job',
        unarchiveBtn: 'Unarchive job',
        cancelJobConfirm: 'Cancel this job?',
        deleteInvoiceWarning: 'This job has a linked invoice — it will stay in Facturas.',
        deleting: 'Deleting...',
        deleteBtn: 'Delete',
        photos: {
          heading: 'Photos',
          countLabel: '{{count}} of {{max}}',
          addBtn: 'Add photo',
          takePhoto: 'Take photo',
          chooseFromLibrary: 'Choose from library',
          pastePhoto: 'Paste copied photo',
          pasteEmpty: 'No copied photo found.',
          empty: 'No photos for this job yet.',
          uploading: 'Uploading...',
          uploadError: "Couldn't upload the photo. Try again.",
          deleteError: "Couldn't delete the photo. Try again.",
          limitHit: 'Maximum {{max}} photos per job.',
          deleteConfirm: 'Delete this photo?',
          viewerClose: 'Close',
          pendingHint: "Photos will upload when you save the job.",
        },
      },
      new: {
        headingNewJob: 'New job',
        headingNewProposal: 'New estimate',
        headingEditJob: 'Edit job',
        headingEditProposal: 'Edit estimate',
        subtitleNewJob: 'Fill in the job details',
        subtitleNewProposal: 'Create a price estimate for your client',
        subtitleEdit: 'Modify the details',
        generalInfo: 'General info',
        titleLabelJob: 'Job title *',
        titleLabelProposal: 'Title *',
        titlePlaceholder: 'e.g. Pivot installation — Rancho García',
        clientLabel: 'Client',
        clientPlaceholder: '— No client —',
        clientSearchPlaceholder: 'Search client...',
        clientNoResults: 'No results',
        clientNone: '— No client —',
        publishedToCrewLabel: 'Visible to crew',
        publishedToCrewHint: "When off, only you and the office see this job. Assigned crew won't see it.",
        privateBadge: 'Private',
        publicBadge: 'Public',
        issueDateLabel: 'Issue date',
        expiryDateLabel: 'Valid until',
        projectStartLabel: 'Job start',
        statusLabel: 'Status',
        priorityLabel: 'Priority',
        descriptionLabel: 'Description',
        descriptionPlaceholder: 'Details of the work to be done...',
        locationHeading: 'Job location',
        mapLinkLabel: 'Paste map link',
        mapLinkPlaceholder: 'https://maps.google.com/... or https://maps.apple.com/...',
        mapLinkHint: 'Paste a Google Maps or Apple Maps link to capture coordinates',
        coordinatesLabel: 'Coordinates (lat, lng)',
        coordinatesPlaceholder: 'e.g. 40.7128, -74.0060',
        coordinatesInvalid: 'Invalid format. Use "lat, lng" — e.g. 40.7128, -74.0060',
        useMyLocation: 'Use my location',
        gettingLocation: 'Getting location…',
        locationDenied: 'Location permission denied. Enable it in Settings.',
        locationError: 'Could not get your location. Please try again.',
        addressLabel: 'Address',
        addressPlaceholder: '123 County Road',
        cityLabel: 'City',
        cityPlaceholder: 'Omaha',
        stateLabel: 'State',
        stateNone: '—',
        scheduleHeading: 'Date and time',
        allDayLabel: 'All day',
        dateLabel: 'Start date',
        endDateLabel: 'Finish date',
        endDateHint: 'Hide it to use a single date (one-day jobs).',
        dateFieldLabel: 'Date',
        timeFieldLabel: 'Time',
        estimatedHoursLabel: 'Estimated hours',
        estimatedHoursPlaceholder: 'e.g. 52',
        timeStartLabel: 'Start time',
        timeEndLabel: 'End time',
        totalTimeLabel: 'Total time',
        totalHoursLabel: 'Total hours',
        totalHoursAutoHint: 'From start/end',
        totalHoursHint: 'Counts toward worker hours',
        outOfHoursNote: 'Outside business hours',
        outOfHoursClosedNote: 'This day is marked as closed',
        workersHeading: 'Assigned workers',
        additionalWorkersLabel: 'Additional workers (manual)',
        workerNumberPlaceholder: 'Worker {{count}}',
        addWorker: '+ Add worker',
        leadBadge: 'Lead',
        markAsLead: 'Mark as lead',
        leadLabel: 'Job lead',
        leadUnpaidHint: 'Not counted in work hours. Add them to Crew to pay them.',
        unpaidWorkersTitle: 'Not earning hours',
        unpaidWorkersBody: 'These show on the job but are paid no hours. Add them to Crew, or link them to an employee if only a name was saved.',
        unpaidAddBtn: 'Add',
        unpaidLinkBtn: 'Link',
        linkWorkerTitle: 'Link {{name}}',
        noHoursBadge: 'No hours',
        leadNone: 'No lead',
        crewLabel: 'Crew',
        driverLabel: 'Driver',
        driverNone: 'No driver',
        driverHoursLabel: 'Driver hours',
        driverHoursHint: 'Extra hours paid only to the driver',
        workerSearchPlaceholder: 'Search worker...',
        workerNoResults: 'No results',
        crewPlaceholder: 'Select crew',
        crewSelectedCount: '{{count}} selected',
        crewDoneBtn: 'Done',
        itemsHeadingProposal: 'Services',
        itemsHeadingJob: 'Materials and labor',
        colType: 'Type',
        colDescription: 'Description',
        colQty: 'Qty',
        colUnitPrice: 'Unit price',
        colTotal: 'Total',
        itemTypeLabor: 'Labor',
        itemTypeMaterial: 'Material',
        itemTypeEquipment: 'Equipment',
        itemTypeOther: 'Other',
        itemDescriptionPlaceholderProposal: 'Description of the service or material',
        itemDescriptionPlaceholderJob: 'Description',
        subtotal: 'Subtotal',
        taxPercent: 'Tax (%)',
        discountAmount: 'Discount ($)',
        total: 'Total',
        totalEstimated: 'Estimated total',
        notesHeading: 'Notes',
        clientNoteLabel: 'Note for client',
        clientNotePlaceholder: 'Terms, conditions, additional details for the client...',
        internalNoteLabelProposal: 'Internal note',
        internalNoteLabelJob: 'Internal notes',
        internalNotePlaceholderProposal: 'Private notes (not visible to the client)...',
        internalNotePlaceholderJob: 'Special instructions, site details, access...',
        workerNoteLabel: 'Notes for the worker',
        workerNotePlaceholder: 'Specific instructions for the assigned crew...',
        errorTitleRequiredJob: 'Job title is required',
        errorTitleRequiredProposal: 'Title is required',
        errorAtLeastOneItem: 'Add at least one item',
        errorSaveGeneric: 'Save error',
        conflictTitle: 'Scheduling conflict',
        conflictSoftHeading: 'Also scheduled that day',
        conflictAllDay: 'all day',
        conflictUntitled: 'Untitled job',
        conflictConfirmMessage: 'Some assigned people are already booked at this time. Save anyway?',
        conflictSaveAnyway: 'Save anyway',
        conflictGoBack: 'Go back',
        submitCreateJob: 'Create job',
        submitCreateProposal: 'Create estimate',
      },
      actuals: {
        heading: 'Log job',
        subtitle: 'Hours and data per worker.',
        hoursWorkedLabel: 'Hours worked',
        hoursWorkedPlaceholder: '0.0',
        saveBtn: 'Save log',
        markCompleteBtn: 'Mark as completed',
        saveSuccess: 'Log saved.',
        saveError: 'Could not save log.',
      },
      myJobs: {
        title: 'My Jobs',
        subtitle: "Jobs where you're the lead.",
        emptyAll: "You don't have any jobs as lead.",
      },
    },
    employees: {
      title: 'Team',
      summary: '{{active}} active · {{hours}}h this period',
      logHours: 'Log hours',
      hoursLogged: 'Hours logged',
      addHours: 'Add',
      hoursSearchPlaceholder: 'Search by employee or work...',
      hoursNoResults: 'No entries found.',
      hoursThisPeriod: 'Pay period: {{period}}',
      emptyHourTotals: 'No hours this pay period.',
      deleteHoursConfirm: 'Delete this hours entry?',
      teamSearchPlaceholder: 'Search name, phone or field…',
      splitEmpty: 'Select an employee',
      viewActive: 'Active',
      viewInactive: 'Inactive',
      resultsCount: '{{count}} results',
      selectAllShort: 'All',
      selectedCountSingle: '{{count}} selected',
      selectedCountPlural: '{{count}} selected',
      bulkDelete: 'Delete',
      confirmDeleteBulk: 'Delete {{count}} employees? This cannot be undone and removes their history.',
      filter: {
        button: 'Filter',
        status: 'Status',
        active: 'Active',
        inactive: 'Inactive',
        access: 'App access',
        accessYes: 'Has access',
        accessInvited: 'Invited',
        accessNo: 'No access',
        overtime: 'Overtime',
        yes: 'Yes',
        no: 'No',
        payType: 'Pay type',
        role: 'Role',
        city: 'City',
        state: 'State',
        empty: '(Empty)',
        searchValue: 'Search value…',
        clear: 'Clear filters',
      },
      view: {
        sort: { name: 'Name', recent: 'Recently added', payRate: 'Pay rate' },
        dir: { az: 'A → Z', za: 'Z → A', newest: 'Newest first', oldest: 'Oldest first', highest: 'Highest first', lowest: 'Lowest first' },
        group: { none: 'None', role: 'Role', payType: 'Pay type' },
        more: '+{{count}} more',
      },
      addBtn: 'Add',
      deleteBtn: 'Delete employee',
      deleteConfirm: 'Delete {{name}}? This cannot be undone and removes their history.',
      deactivateBtn: 'Deactivate employee',
      rosterRemoveBtn: 'Remove from crews',
      createdOnLine: 'Added on {{date}}',
      lastEditedOnLine: 'Last edited {{date}}',
      transferOwnershipBtn: 'Transfer ownership',
      transferOwnershipConfirm: 'Transfer business ownership to {{name}}? They will become the owner (full control, including billing) and your role will change to Admin. Only the new owner can reverse this.',
      transferOwnershipError: 'Could not transfer ownership. Try again.',
      rosterAddBtn: 'Include in crews',
      rosterHint: 'Won\'t be offered when picking a lead, workers or drivers on a job. Still active for payroll and app access.',
      reactivateBtn: 'Reactivate employee',
      tabs: {
        empleados: 'Team',
        horas: 'Hours',
        historial: 'History',
        nomina: 'Payroll',
      },
      inactiveBadge: 'Inactive',
      roles: {
        owner: 'Owner',
        manager: 'Manager',
        worker: 'Worker',
      },
      payTypes: {
        hourly: 'Hourly',
        salary: 'Salary',
        daily: 'Daily',
      },
      payRateUnit: {
        hourly: '$/hr',
        salary: '$/mo',
        daily: '$/day',
      },
      payRateUnitShort: {
        hourly: 'hr',
        salary: 'mo',
        daily: 'day',
      },
      emptyEmployees: "You don't have any employees yet.",
      addFirst: 'Add the first one →',
      emptyTimesheets: 'No hours logged yet.',
      emptyPayroll: 'No hours logged this month.',
      timesheetCols: {
        worker: 'Worker',
        date: 'Date',
        hours: 'Hours',
        work: 'Work',
      },
      payroll: {
        summaryHeading: 'Payroll summary — {{month}}',
        colEmployee: 'Employee',
        colHours: 'Hours',
        colRate: 'Rate',
        colTotal: 'Total',
        monthlyTotal: 'Estimated monthly total',
        unknownWorker: 'Unknown',
      },
      modal: {
        addTitle: 'New employee',
        editTitle: 'Edit employee',
        firstNameLabel: 'First name *',
        firstNamePlaceholder: 'John',
        lastNameLabel: 'Last name',
        lastNamePlaceholder: 'Doe',
        checkNameLabel: 'Check name',
        checkNamePlaceholder: 'Full legal name',
        checkNameHint: 'Leave blank if it\'s the same as the first and last name.',
        phoneLabel: 'Phone',
        phonePlaceholder: '+1 (555) 000-0000',
        roleLabel: 'Role',
        payTypeLabel: 'Pay type',
        payRateLabel: 'Rate ({{unit}})',
        overtimeLabel: 'Gets overtime',
        overtimeThresholdLabel: 'Regular hours/week',
        overtimeMultiplierLabel: 'Multiplier',
        overtimeDefaultPlaceholder: 'Default',
        overtimeHint: 'Hours over this limit in a week are paid at the multiplier (1.5 = time and a half). Leave blank to use your business setting: {{hours}} h · {{mult}}×.',
        overtimeHoursDefault: '{{n}} (default)',
        overtimeMultDefault: '{{n}}× (default)',
        errorFirstNameRequired: 'First name is required',
        requiredError: 'Required fields: {{fields}}',
        emailLabel: 'Personal email',
        emailPlaceholder: 'john@example.com',
        birthdayLabel: 'Date of birth',
        hireDateLabel: 'Hire date',
        addressLabel: 'Address',
        addressPlaceholder: '123 Main St',
        cityLabel: 'City',
        cityPlaceholder: 'Omaha',
        stateLabel: 'State',
        stateNone: '—',
        zipLabel: 'ZIP code',
        zipPlaceholder: '68102',
        emergencyContactHeading: 'Emergency contact',
        emergencyNameLabel: 'Name',
        emergencyNamePlaceholder: 'Mary Doe',
        emergencyPhoneLabel: 'Phone',
        emergencyPhonePlaceholder: '+1 (555) 000-0000',
        customFieldsHeading: 'Custom fields',
        noCustomFields: 'No custom fields. Configure them in Settings → Employees.',
        basicInfoHeading: 'Basic info',
        personalHeading: 'Personal info',
        employmentHeading: 'Employment & pay',
        appAccessHeading: 'App access',
        appAccessNoneHint: 'Invite this person to sign in to the app with a role.',
        appAccessEmailRequired: 'Add an email to send an invite.',
        appAccessNoManage: 'You do not have permission to manage access.',
      },
      timesheetModal: {
        title: 'Log hours',
        editTitle: 'Edit hours',
        employeeLabel: 'Employee',
        employeeManualOption: 'Type name manually',
        workerNameLabel: 'Worker name',
        workerNamePlaceholder: 'John Doe',
        dateLabel: 'Date',
        hoursLabel: 'Hours worked',
        hoursPlaceholder: '8',
        jobDescriptionLabel: 'Job description',
        jobDescriptionPlaceholder: 'Pivot installation, North section',
        errorHoursRequired: 'Hours are required',
        selectEmployee: 'Select employee',
        errorEmployeeRequired: 'Select an employee',
      },
      history: {
        title: 'History',
        openBtn: 'View history',
        empty: 'No changes logged yet.',
        events: {
          hired: 'Hired',
          payChange: 'Pay change',
          roleChange: 'Role change',
          terminated: 'Deactivated',
          rehired: 'Reactivated',
          note: 'Note',
        },
        payChangeSummary: '{{from}} → {{to}}',
        payChangeTypeSummary: '{{fromType}} → {{toType}}',
        roleChangeSummary: '{{from}} → {{to}}',
        hiredSummary: 'Started as {{role}} · {{rate}}',
      },
    },
    inventory: {
      title: 'Inventory',
      summary: '{{count}} items · Value: {{value}}',
      summaryLowStock: '{{count}} low stock',
      addItem: 'Add item',
      lowStockBannerSingle: '{{count}} item',
      lowStockBannerPlural: '{{count}} items',
      lowStockBannerSuffix: 'below the minimum level.',
      lowStockBannerCta: 'View now',
      filters: {
        all: 'All',
        lowStock: '⚠️ Low stock',
      },
      searchPlaceholder: 'Search by name, SKU, or category...',
      emptyNoMatch: 'No results.',
      emptyAll: 'Your inventory is empty.',
      addFirst: 'Add the first item →',
      cols: {
        item: 'Item',
        stock: 'Stock',
        unit: 'Unit',
        unitCost: 'Cost/u',
        actions: 'Actions',
      },
      itemMeta: {
        skuPrefix: 'SKU: {{sku}}',
        minPrefix: 'Min: {{min}}',
      },
      actions: {
        adjustStock: 'Adjust stock',
      },
      confirmDelete: 'Delete this item?',
      splitEmpty: 'Select an item',
      scanFind: 'Scan code',
      scanNotFound: 'No item has the code {{code}}.',
      detail: { stock: 'In stock', totalValue: 'Total value', minStock: 'Minimum level', lowStock: 'Low stock', location: 'Location' },
      units: {
        unidad: 'unit',
        pieza: 'piece',
        kg: 'kg',
        lb: 'lb',
        metro: 'meter',
        pie: 'foot',
        litro: 'liter',
        galon: 'gallon',
        caja: 'box',
        rollo: 'roll',
        bolsa: 'bag',
      },
      modal: {
        addTitle: 'New item',
        editTitle: 'Edit item',
        nameLabel: 'Name *',
        namePlaceholder: 'e.g. 2" galvanized pipe',
        skuLabel: 'SKU / Code',
        skuPlaceholder: 'TG-001',
        categoryLabel: 'Category',
        categoryPlaceholder: 'Materials, Tools...',
        quantityLabel: 'Initial quantity',
        unitLabel: 'Unit',
        unitCostLabel: 'Unit cost ($)',
        lowStockThresholdLabel: 'Low stock threshold',
        errorNameRequired: 'Name is required',
        errorSave: 'Save error.',
        scanHint: 'Point the camera at the barcode or QR code',
        cameraDenied: 'Camera access is needed to scan.',
        scanSku: 'Scan code',
        generateSku: 'Generate SKU',
      },
      adjustModal: {
        title: 'Adjust stock — {{name}}',
        currentStock: 'Current stock:',
        addOption: 'Stock in',
        removeOption: 'Stock out',
        quantityLabel: 'Quantity',
        quantityPlaceholder: '0',
        errorInvalidQty: 'Enter a valid quantity',
      },
    },
    calendar: {
      title: 'Calendar',
      newEvent: 'New event',
      moreCount: '+{{count}} more',
      glance: { delayed: 'Delayed', overlap: 'Same lead, overlapping', overlapsWith: 'Overlaps with: {{titles}}' },
      noClient: 'No client',
      today: 'Today',
      views: {
        month: 'Month',
        week: 'Week',
        day: 'Day',
      },
      agenda: {
        empty: 'Nothing on this day',
        emptyAdd: '+ Add event',
        allDay: 'All day',
        count: '{{count}} total',
      },
      availability: {
        button: 'Availability',
        title: 'Team availability',
        hint: 'The number is how many jobs each person has that day',
        available: 'Available',
        busy: 'Busy',
        noTeam: 'No active employees',
      },
      eventTypes: {
        job: 'Job',
        meeting: 'Meeting',
        delivery: 'Delivery',
        reminder: 'Reminder',
        follow_up: 'Follow-up',
        other: 'Other',
      },
      modal: {
        newEventTitle: 'New event — {{date}}',
        editTitle: 'Edit event',
        titleLabel: 'Title *',
        titlePlaceholder: 'Client meeting, material delivery...',
        typeLabel: 'Type',
        allDayLabel: 'All day',
        dateLabel: 'Date',
        endDateLabel: 'End date',
        timeStartLabel: 'Start',
        timeEndLabel: 'End',
        locationLabel: 'Location',
        locationPlaceholder: 'Address or place description',
        clientLabel: 'Client (optional)',
        noClientOption: 'No client',
        notesLabel: 'Notes',
        notesPlaceholder: 'Additional details...',
        saveBtn: 'Save event',
        closeBtn: 'Close',
      },
    },
    workspaces: {
      switcherLabel: 'Switch business',
      reorderHint: 'Press and hold to change the order.',
      createBusiness: 'Create business',
      switchedToast: 'Switched to {{name}}',
      delegateBtn: 'Delegate to…',
      delegateModalTitle: 'Delegate job',
      delegateChooseTarget: 'Pick which business should take over this job.',
      delegateConfirm: 'Delegate',
      delegatedBadge: '→ Delegated to {{name}}',
      delegateSuccess: 'Delegated to {{name}}.',
      delegateError: 'Couldn\'t delegate. Try again.',
      delegateAlreadyDone: 'This job has already been delegated.',
      switchToTarget: 'Switch to {{name}}',
      delegatedFilterTab: 'Delegated',
    },
    commissions: {
      title: 'My commissions',
      subtitle: 'Commission on the jobs you bring to other companies.',
      settingHeading: 'Commission pay',
      settingSubtitle: 'Pay commission to whoever brings you work. Set the commission on each item in your price sheet, and pick who earns it on each job. It is earned when the client pays the invoice.',
      settingToggle: 'Enable',
      saveSuccess: 'Saved',
      saveError: 'Could not save',
      itemLabel: 'Commission',
      itemHint: 'What you pay whoever brought in the job, per line. Leave blank for no commission.',
      perUnit: 'Per {{unit}}',
      flat: 'Flat',
      flatWord: 'flat',
      commissionTo: 'Commission to',
      nobody: 'No one',
      breakdownEmpty: 'No price on this job has a commission.',
      fixedAmountNote: 'Fixed amount (replaces the price-sheet calculation).',
      override: 'Set amount',
      overrideHint: 'Blank = uses the calculated amount (in grey). Type a different amount to replace it.',
      waiting: 'Waiting on client payment',
      owed: 'Owed',
      paid: 'Paid',
      totalsOwed: 'Owed',
      totalsWaiting: 'Waiting on payment',
      totalsPaidYear: 'Paid this year',
      totalsPaidIn: 'Paid in',
      allTime: 'All time',
      totalsPaidAll: 'Paid',
      filterAll: 'All',
      allCompanies: 'All companies',
      markPaid: 'Mark paid',
      markAllPaid: 'Mark all paid',
      paidOnLabel: 'Paid on',
      markPaidTitle: 'Mark commission paid',
      totalsUnpaid: 'Owed + waiting',
      viewByJob: 'By job',
      viewByInvoice: 'By invoice',
      notInvoiced: 'Not invoiced yet',
      jobsCount: '{{n}} jobs',
      jobsCountOne: '1 job',
      undoAll: 'Undo paid',
      undoAllConfirm: 'Mark these commissions as not paid?',
      undoPaid: 'Undo',
      undoConfirm: 'Mark this commission as not paid?',
      paidOn: 'Paid {{date}}',
      clientPaidOn: 'Client paid {{date}}',
      empty: 'No commission jobs yet.',
      emptyHint: 'They show up here once a business turns on Commission pay and picks you on the job.',
      actionError: 'Could not update',
    },
    settings: {
      title: 'Settings',
      emails: {
        title: 'Emails',
        subtitle: 'Customize the emails Amixos writes for you. Leave them empty to use the standard message.',
        kinds: {
          invoice: { name: 'Invoice', hint: 'When you send an invoice or email it again.' },
          reminder: { name: 'Payment reminder', hint: '"Send reminder email" before the due date.' },
          reminder_overdue: { name: 'Past-due reminder', hint: '"Send reminder email" after the due date.' },
          proposal: { name: 'Estimate / proposal', hint: 'When you send an estimate. {{due_date}} is the date it expires.' },
          price_sheet: { name: 'Price sheet', hint: 'When you email a price sheet to a client.' },
          policy: { name: 'Insurance policy request', hint: "When you ask your agent for a client's COI or workers comp." },
        },
        subjectLabel: 'Subject',
        bodyLabel: 'Message',
        varsHint: 'Tap a variable to insert it at the cursor.',
        policySubjectHint: 'One subject for COI, workers comp or both — use {{docs}} to say which.',
        custom: 'Custom',
        standard: 'Standard',
        reset: 'Use standard',
        save: 'Save',
        saved: 'Saved',
        saveError: "Couldn't save. Try again.",
        testBtn: 'Send me a test',
        testSent: 'Test sent to {{email}}.',
        testNeedGmail: 'Connect Gmail in Settings → Connections to send yourself a test.',
        testFailed: "Couldn't send the test.",
        testHint: "Uses sample details and what's typed above (even if not saved). Invoice and estimate emails include a sample PDF in your design.",
        auto: {
          title: 'Automatic reminders',
          subtitle: "Sends the payment-reminder (past due) email for you while an invoice stays unpaid. Uses your message above and your invoices' delivery (PDF / link).",
          enable: 'Send automatic email reminders',
          firstLabel: 'First reminder',
          everyLabel: 'Then every',
          maxLabel: 'Most reminders',
          daysUnit: 'days after the due date',
          everyUnit: 'days',
          sendingFrom: 'Sent from {{email}} each morning. Never for invoices billed through another company.',
          needGmail: 'Connect Gmail in Settings → Connections to turn this on.',
          onlyNew: 'Only invoices due since {{date}}. Older ones can be switched on one at a time on the invoice.',
          errGmail: 'Gmail is disconnected — reconnect it in Settings → Connections. Reminders are paused.',
          errOther: 'The last automatic send failed ({{error}}). It will retry.',
        },
      },
      display: { heading: 'Display', splitView: 'Split view', splitViewHint: 'On wide screens, show the list beside the open item.', expand: 'Open full page', backToSplit: 'Back to split view', fullPage: 'Full page' },
      importHub: {
        subtitle: "Migrate your business data from another app or CSV files.",
        orderHint: 'Follow the order — each step links to the previous one: jobs match clients and team by name, and invoices link to jobs by their Project ID.',
        step1Title: 'Import clients',
        step1Desc: 'First — jobs and invoices will link to these clients.',
        step2Title: 'Import team',
        step2Desc: 'Job leads and crews are matched by name.',
        step3Title: 'Import jobs',
        step3Desc: 'They link to clients and team. Include the Project ID so invoices can link later.',
        step4Title: 'Upload photos',
        step4Desc: 'Select all photos at once — each is matched to its project by the file name from the "Photos" column.',
        step5Title: 'Import invoices',
        step5Desc: 'Last — each line links to its job by Project ID.',
        step6Title: 'Import payroll history',
        step6Desc: 'Past payments per worker and period — they show up in Payroll → Payment history.',
        step7Title: 'Import equipment',
        step7Desc: 'Vehicles and machinery: make, model, plate, value, insurance and more.',
        step8Title: 'Import inventory',
        step8Desc: 'Materials and items: quantities, costs, categories and stock alerts.',
        recentTitle: 'Recent imports',
        recentEmpty: 'No imports recorded yet.',
        recNew: 'new',
        recUpdated: 'updated',
        recExisted: 'already existed',
        recFailed: 'failed',
        photos: {
          title: 'Upload project photos',
          intro: 'Select all your photos at once. Each file is matched to its project using the jobs CSV\'s "Photos (file names)" column (or a file name containing the Project ID). Unmatched photos are NOT uploaded and use no storage.',
          pendingSummary: '{{names}} photos expected across {{jobs}} projects.',
          pendingByRef: '{{jobs}} projects with a Project ID. Matched by the ID in the file name (e.g. "Proyecto-0a4f0ca7.Foto 1.jpg").',
          noPending: 'No pending photos. Import jobs with the "Photos (file names)" column first.',
          chooseBtn: 'Choose photos',
          dropHint: 'or drag the files here',
          matchedSummary: '{{files}} photos match {{jobs}} projects.',
          unmatchedTitle: 'No match ({{count}})',
          unmatchedHint: 'These files will not be uploaded. Check the name or add them manually on the project.',
          uploadBtn: 'Upload {{count}} photos',
          uploading: 'Uploading {{done}} of {{total}}…',
          doneMsg: '{{count}} photos uploaded.',
          failedMsg: '{{count}} photos failed.',
          alreadyMsg: '{{count}} were already uploaded — skipped.',
          retryBtn: 'Retry failed',
          limitSkipped: '{{count}} skipped by the {{max}} photos-per-project limit.',
          clearBtn: 'Choose different photos',
        },
      },
      tabs: {
        negocio: 'Business',
        trabajos: 'Jobs',
        clientes: 'Clients',
        empleados: 'Team',
        precios: 'Price sheet',
        importar: 'Import data',
        facturas: 'Invoices',
        facturaTema: 'Invoice theme',
        cuenta: 'Account',
        conexiones: 'Connections',
        equipo: 'Team',
        actividad: 'Activity',
        tienda: 'Module Store',
        navegacion: 'Navigation',
        correos: 'Emails',
        ubicaciones: 'Locations',
      },
      priceSheet: {
        title: 'Price sheet',
        subtitle: 'Prices used to autoprice jobs.',
        addBtn: 'Add price',
        empty: 'No prices yet. Add the first to autoprice jobs.',
        nameLabel: 'Name',
        namePlaceholder: 'e.g. New pivot assembly',
        categoryLabel: 'Category',
        categoryPlaceholder: 'e.g. New pivots',
        uncategorized: 'Uncategorized',
        modeLabel: 'How it is charged',
        modePerUnit: 'Per unit',
        modeFlat: 'Flat price',
        unitLabel: 'Unit',
        unitPlaceholder: 'ft, cut, item…',
        rateLabel: 'Price',
        flatWord: 'flat',
        stateRatesLabel: 'Prices by state',
        stateRatesHint: 'Optional. Used when the job is in that state.',
        clientRatesLabel: 'Prices by client',
        clientRatesHint: 'Optional. A special price for one client — beats state pricing.',
        addClientRate: '+ Add client',
        clientPickPlaceholder: 'Pick a client…',
        addStateRate: 'Add state',
        addAllStates: 'Add all states',
        statePlaceholder: 'State (e.g. NE)',
        selectStatePlaceholder: 'Select a state',
        searchPlaceholder: 'Search prices...',
        unitHint: 'Optional. Leave empty for a flat price (not per unit).',
        noResults: 'No results.',
        inactiveBadge: 'Inactive',
        deactivate: 'Deactivate',
        activate: 'Activate',
        duplicate: 'Duplicate',
        copySuffix: '(copy)',
        deleteConfirm: 'Delete this price?',
        saveBtn: 'Save',
        tiersTitle: 'Price tiers',
        tiersHint: 'Pricing models for different clients (e.g. Standard, Far, Wholesale). Assign a tier to each client.',
        addTier: 'Add tier',
        tierNamePlaceholder: 'e.g. Far',
        deleteTierConfirm: 'Delete this tier?',
        tierRatesLabel: 'Prices by tier',
        matchTermsLabel: 'Auto-price terms',
        matchTermsHint: 'Optional. Other phrasings, acronyms or abbreviations — help the Auto-price button find this price.',
        matchTermsPlaceholder: 'tower, pivot, new pivot…',
        addonLabel: 'This is an add-on (surcharge)',
        addonHint: 'Adds on top of the base price for any line whose text contains its terms (e.g. Boombacks +$0.25/ft). Not a base price on its own.',
        addonBadge: 'Add-on',
        addonInlineLabel: "Bundle into the job's line",
        addonInlineHint: 'Instead of its own line, fold this fee into the matched line’s total (blended rate). Use it when you’d rather it not show separately.',
        clientTierLabel: 'Price tier',
        clientTierNone: 'Standard (base)',
        generateBtn: 'Generate sheet',
        detail: {
          added: 'Added {{date}}',
          lastChanged: 'Price last changed {{date}} · {{ago}}',
          unchangedSinceAdded: 'Same price since it was added · {{ago}}',
          noChangesSinceTracking: 'No price changes since history began ({{date}})',
          historyTitle: 'Price history',
          historyLoading: 'Loading history…',
          historyAdded: 'Added',
          historyBaseline: 'Price when history began',
          historyChanged: 'Price changed',
          by: 'by {{name}}',
          none: 'none',
          editBtn: 'Edit',
          showAll: 'Show all ({{count}})',
          showLess: 'Show less',
        },
        sync: {
          btn: 'Copy to other companies',
          title: 'Copy prices to other companies',
          subtitle: 'The chosen companies end up with exactly this price sheet. Their current prices are replaced.',
          pickTargets: 'Copy to',
          previewBtn: 'See what changes',
          previewing: 'Checking…',
          summary: '{{updated}} updated · {{added}} new · {{removed}} removed',
          clientCopied: '{{count}} client prices copied',
          clientSkipped: '{{count}} client prices NOT copied',
          skippedHeading: 'Not copied',
          skippedNone: 'client not found in {{company}}',
          skippedAmbiguous: '{{count}} possible clients in {{company}}',
          skippedHint: "Those clients get the normal price in that company. Add them there (or fix their email/phone) and copy again.",
          autoLabel: 'Auto-sync',
          autoHint: "Keep this company's prices identical automatically",
          autoSyncsFrom: 'Syncs from {{company}}',
          autoIsSource: 'Shares its prices with other companies',
          autoDone: 'Auto-sync is on for {{companies}}. Changes here copy over automatically.',
          autoOffFailed: "Couldn't turn it off: {{error}}",
          autoPendingHint: 'Turns on after you review the changes and confirm.',
          previewAutoBtn: 'Review & turn on auto-sync',
          confirmAutoBtn: 'Replace prices & turn on auto-sync',
          autoInSync: 'In sync — changes copy over automatically',
          autoTurnedOff: 'Auto-sync turned off for {{company}}. It keeps its current prices.',
          syncedBanner: 'These prices sync automatically from {{company}}. Edit them there — changes made here would be overwritten.',
          syncedBannerUnknown: 'another company',
          stopSync: 'Stop syncing',
          stopConfirm: 'Stop syncing? This company keeps its current prices and you can edit them again.',
          matchedBy: 'by {{how}}',
          howEmail: 'email',
          howPhone: 'phone',
          howName: 'name',
          howCompany: 'company',
          showMatches: 'Show matched clients',
          warning: 'Any price you changed directly in those companies gets replaced.',
          confirmBtn: 'Replace prices in {{companies}}',
          running: 'Copying…',
          done: 'Done — prices copied to {{companies}}.',
          failed: "Couldn't copy: {{error}}",
          back: 'Back',
        },
        generateTitle: 'Generate price sheet',
        generateError: 'Couldn’t generate the price sheet. Check your connection and try again.',
        forClient: 'Client',
        forState: 'State',
        selectClientPlaceholder: 'Choose a client…',
        searchClientPlaceholder: 'Search client by name or company…',
        noClientMatches: 'No matches.',
        emailBtn: 'Email to client',
        viewBtn: 'View sheet',
        emailPickTitle: 'Who should receive this?',
        emailSubject: 'Price sheet – {{business}}',
        emailDraftTitle: 'Saved the PDF?',
        emailDraftBody: 'Open the email to {{to}} and attach the PDF you just saved.',
        emailDraftOpen: 'Open email',
        emailDraftClose: 'Close',
        emailBody: 'Hi {{name}},\n\nSharing our current price sheet (PDF attached).\n\nBest,\n{{business}}',
        generateForClientBtn: 'Generate price sheet',
        preparedFor: 'Prepared for',
        sheetTitle: 'Price Sheet',
        additionalCharges: 'Additional charges',
        printBtn: 'Print / Save as PDF',
        generatedOn: 'Generated on',
        allStatesLabel: 'All states',
        genericSheet: 'General pricing',
        customizeBtn: 'Customize',
        customizeTitle: 'Customize price sheet',
        accentColorLabel: 'Accent color',
        designLabel: 'Design',
        layoutHint: 'Use your invoice design, or pick another template just for the price sheet.',
        matchInvoice: 'Match my invoice',
        accentLabel: 'Color',
        accentReset: 'Use the template color',
        accentFromLayout: "The template's color",
        accentInvoiceNote: '"Match my invoice" keeps your invoice colors.',
        showLabel: 'Show on sheet',
        showCompany: "Customer's company (under the state)",
        showContact: 'Contact name ("Prepared for")',
        showDate: 'Date generated',
        validEnable: 'Enable price valid date',
        validFor: 'Valid for',
        validDaysUnit: 'days',
        footerNoteLabel: 'Note at the bottom',
        footerNotePlaceholder: 'e.g. Prices subject to change',
        sectionOrderLabel: 'Section order',
        sectionOrderHint: 'Use the arrows to reorder the categories.',
        reorderSections: 'Reorder sections',
        reorderHint: 'Press and hold a price to move it. This order also shows on invoices.',
        savingOrder: 'Saving order...',
        excludeSection: 'Leave off the printed sheet',
        includeSection: 'Include on the printed sheet',
        sectionEmpty: 'No prices in this section.',
      },
      navigation: {
        subtitle: 'Choose which apps appear in the bottom bar.',
        title: 'Navigation bar',
        intro: 'Pick up to {{max}} apps for the bottom bar and drag to reorder them. Home and More are always shown.',
        inBarLabel: 'In the bar',
        availableLabel: 'Available',
        reorderHint: 'Press and hold an app, then drag to reorder.',
        inicioLabel: 'Home',
        masLabel: 'More',
        fixedBadge: 'Fixed',
        maxNote: 'Up to {{max}} custom apps',
        maxReached: 'You can pick up to {{max}} apps. Remove one to add another.',
        minReached: 'You must keep at least one app.',
        savedError: "Couldn't save. Please try again.",
      },
      employeesSection: {
        title: 'Employee fields',
        subtitle: 'Configure custom fields for your employees.',
        customFieldsSubtitle: 'Extra fields shown on every employee form.',
      },
      jobsSection: {
        title: 'Job fields',
        subtitle: 'Reorder fields, mark which are required, and add custom ones.',
      },
      invoicesSection: {
        title: 'Invoice fields',
        subtitle: 'Reorder fields, mark which are required, and add custom ones.',
      },
      crewMode: {
        heading: 'Crew mode',
        subtitle: 'Lets leads assign a crew and record their hours. Turn off if you work solo: hides the lead, crew and driver pickers on jobs.',
        saveBtn: 'Save crew mode',
        saveSuccess: 'Crew mode saved.',
        saveError: 'Could not save.',
      },
      itemTypes: {
        heading: 'Materials & labor',
        subtitle: 'Shows the Materials & Labor section (with Labor / Material / Equipment / Other tags) on jobs. Turn off to hide the section entirely — for businesses that don’t itemize. Proposals always keep it.',
        toggleLabel: 'Show section',
        saveSuccess: 'Saved',
        saveError: 'Could not save',
      },
      crewFinderToggle: {
        heading: 'Suggest crew',
        subtitle: 'Shows a “Suggest crew” button on the job form that ranks your team by distance to the job and who’s free that day. Turn off if you just assign your own team.',
        toggleLabel: 'Show button',
        saveSuccess: 'Saved',
        saveError: 'Could not save',
      },
      privateOnInvoice: {
        heading: 'Private after invoicing',
        subtitle: 'Automatically switches jobs to private (hidden from the crew) as soon as they are invoiced. Applies everywhere: job detail, invoice generation and imports.',
        toggleLabel: 'Automatically switch jobs to private after invoice',
      },
      jobAlerts: {
        heading: 'Upcoming-job alerts',
        subtitle: "Highlight jobs whose start date is approaching so you know which ones still need to be scheduled.",
        enabledLabel: 'Enable alerts',
        enabledHint: 'When on, each scheduled job shows a colored border on the list depending on the level it matches.',
        levelsHeading: 'Alert levels',
        levelsEmpty: 'Add at least one level to highlight job cards.',
        daysLabel: 'Days before',
        colorLabel: 'Color',
        daysSuffixOne: 'day before',
        daysSuffixMany: 'days before',
        addLevelBtn: 'Add level',
        removeLevelLabel: 'Remove level',
        overdueHeading: 'Overdue indicator',
        overdueSubtitle: 'Flag jobs in red when they\'re past their scheduled date and not yet completed.',
        overdueBadge: 'Overdue',
        colors: {
          red: 'Red',
          orange: 'Orange',
          yellow: 'Yellow',
          blue: 'Blue',
          purple: 'Purple',
        },
        saveBtn: 'Save alerts',
        saveSuccess: 'Saved!',
        saveError: 'Save error.',
      },
      assignmentFieldsSection: {
        title: 'Per-worker fields',
        subtitle: 'Fields the lead fills out for each worker.',
      },
      contactsStats: {
        heading: 'Contacts summary',
        clientsLabel: 'Clients',
        contactsLabel: 'Contact persons',
        totalLabel: 'Total',
        googleHint: 'Clients and their contact persons sync to Google Contacts when sync is enabled.',
      },
      unsavedChangesTitle: 'Unsaved changes',
      unsavedChangesMessage: 'Discard your changes? This cannot be undone.',
      discardBtn: 'Discard',
      fieldTypes: {
        text: 'Text',
        note: 'Note (long text)',
        number: 'Number',
        date: 'Date',
        boolean: 'Yes / No',
        select: 'Dropdown list',
      },
      pipelineSteps: {
        proposal: { label: 'Estimate', description: 'Initial estimate phase' },
        sent: { label: 'Sent', description: 'Estimate sent to client' },
        accepted: { label: 'Accepted', description: 'Estimate accepted by client' },
        scheduled: { label: 'Scheduled', description: 'Job scheduled with a date' },
        in_progress: { label: 'In progress', description: 'Job currently in execution' },
        completed: { label: 'Completed', description: 'Job finished' },
        invoiced: { label: 'Invoiced', description: 'Invoice generated for the job' },
      },
      business: {
        heading: 'Business info',
        subtitle: 'Basic information about your company.',
        nameLabel: 'Business name',
        logoLabel: 'Logo',
        logoUploadBtn: 'Upload logo',
        logoChangeBtn: 'Change logo',
        logoRemoveBtn: 'Remove logo',
        logoRemoveConfirm: 'Remove the logo? It will be permanently deleted.',
        logoUploading: 'Uploading…',
        logoError: "Couldn't upload the logo. Try again.",
        logoSizeError: 'Image exceeds the 2 MB limit.',
        cropper: {
          title: 'Adjust logo',
          hint: 'Zoom and drag so the logo fills the box. "Auto-fit" trims the empty space around it.',
          zoomLabel: 'Zoom',
          autoFitBtn: 'Auto-fit',
          resetBtn: 'Reset',
          applyBtn: 'Use this crop',
        },
        contactHeading: 'Contact',
        emailLabel: 'Email',
        phoneLabel: 'Phone',
        websiteLabel: 'Website',
        addressHeading: 'Address',
        addressLabel: 'Street address',
        cityLabel: 'City',
        stateLabel: 'State',
        zipLabel: 'ZIP code',
        legalHeading: 'Tax & legal',
        policyAgentsHeading: 'Insurance agent',
        policyAgentsHint: 'Used to email your agent a COI / workers comp request for a client (the "Email policy" button on the client).',
        coiAgentLabel: 'COI agent',
        workcompAgentLabel: 'Workers Comp agent',
        agentNameLabel: 'Agent name',
        agentEmailLabel: 'Agent email',
        workcompFallbackHint: 'Leave blank if it is the same agent as the COI.',
        taxIdLabel: 'Tax ID / EIN',
        licenseLabel: 'License number',
        invoiceHeading: 'Invoicing',
        invoiceNotesLabel: 'Default invoice notes',
        invoiceNotesPlaceholder: 'Payment terms, transfer instructions, etc.',
        operatingHoursHeading: 'Operating hours',
        operatingHoursSub: 'Set your hours to get a heads-up when a job is scheduled outside them.',
        closedLabel: 'Closed',
        openTimeLabel: 'Opens',
        closeTimeLabel: 'Closes',
        days: {
          mon: 'Monday',
          tue: 'Tuesday',
          wed: 'Wednesday',
          thu: 'Thursday',
          fri: 'Friday',
          sat: 'Saturday',
          sun: 'Sunday',
        },
        saveError: 'Save error.',
        saveSuccess: 'Saved!',
      },
      pipeline: {
        heading: 'Process stages',
        subtitle: "Disable the stages you don't use in your workflow. Disabled stages won't appear in the jobs pipeline.",
        saveBtn: 'Save configuration',
        saveError: 'Save error.',
        saveSuccess: 'Saved!',
      },
      requiredFields: {
        heading: 'Required fields',
        subtitle: 'Choose which fields are required when creating or editing a client.',
        saveBtn: 'Save preferences',
        saveError: 'Save error.',
        saveSuccess: 'Saved!',
      },
      invoices: {
        heading: 'Default configuration',
        subtitle: 'Default terms and custom fields for your invoices.',
        defaultLanguageLabel: 'Default invoice language',
        defaultLanguageHint: 'The language new invoices start in. You can still change it per invoice.',
        emailDeliveryLabel: 'Email delivery',
        emailDeliveryHint: 'What to include when you email an invoice.',
        emailDeliveryPdf: 'Attach PDF only',
        emailDeliveryLink: 'Link only',
        emailDeliveryBoth: 'PDF + link',
        emailLinkMissingWarning: 'Delivery includes a link, but your message has no {{link}} placeholder — the client won\'t get the link. Add {{link}} to the message or switch to "Attach PDF only".',
        emailLinkUnusedWarning: 'Delivery is "Attach PDF only", but your message has a {{link}} placeholder — it will be removed and no link is sent. Switch to "Link only" or "PDF + link" to include it, or remove {{link}}.',
        dueDaysLabel: 'Default due window (days)',
        dueDaysHint: 'When you create an invoice, the due date is auto-set this many days from the issue date. Leave empty to use the default of 30 days (Net 30).',
        taxRateLabel: 'Default tax rate (%)',
        taxRateHint: 'Applied to new invoices; adjustable per invoice. Leave empty or 0 for no tax. Existing invoices are unchanged.',
        qtyFieldLabel: 'Quantity field',
        qtyFieldHint: 'When a job has no Materials & Labor, use this custom field\'s value (e.g. "Total ft") as the line quantity. Set to "None" to use 1.',
        qtyFieldNone: 'None (quantity 1)',
        startNumberLabel: 'Starting invoice number',
        startNumberHint: 'Your first invoice uses this number and the rest are numbered in order (INV-1000, INV-1001…). Existing invoices are unchanged.',
        notesLabel: 'Default notes / terms',
        notesPlaceholder: 'Payment terms, transfer instructions, etc.',
        emailHeading: 'Send-invoice email',
        emailSubtitle: 'Customizes the email opened by "Send invoice". It does not change the invoice document.',
        emailSubjectLabel: 'Email subject',
        emailBodyLabel: 'Email message',
        emailVarsHint: 'Tap a variable to insert it at the cursor. Leave empty to use the standard message.',
        saveError: 'Save error.',
        saveSuccess: 'Saved!',
        confirmDeleteField: 'Delete this field? Data on existing invoices will be lost.',
        design: {
          title: 'Invoice design',
          subtitle: 'Pick a template and customize it. Applies to the view, the PDF, and the public link.',
          defaultLanguage: 'Default invoice language',
          defaultLanguageHint: 'New invoices are created in this language. You can change it on each invoice.',
          layout: 'Layout',
          layoutModes: { structured: 'Structured', freeform: 'Freeform' },
          builderHint: 'Drag a section to move it, and use the corner handle to resize.',
          builderMobileHint: 'Freeform layout is edited on the web. Here you can preview the result.',
          preset: 'Template',
          presets: {
            classic: 'Theme 1', band: 'Theme 2', sidebar: 'Theme 3', split: 'Theme 4',
            stamp: 'Theme 5', leftbar: 'Theme 6', centered: 'Theme 7', minimal: 'Theme 8',
            hero: 'Theme 9', ledger: 'Theme 10', masthead: 'Theme 11', boutique: 'Theme 12',
            wave: 'Theme 13', fresh: 'Theme 14', orbit: 'Theme 15', prism: 'Theme 16',
          },
          presetGroups: {},
          browseThemes: 'Browse templates',
          themesTitle: 'Choose a template',
          useTheme: 'Use this template',
          currentTheme: 'Current template',
          archetype: 'Header style',
          archetypeHint: 'Change the header structure without switching template.',
          archetypes: {
            classic: 'Classic', band: 'Band', centered: 'Centered', sidebar: 'Sidebar', minimal: 'Minimal',
          },
          accent: 'Accent color',
          font: 'Font',
          fonts: { sans: 'Sans serif', helvetica: 'Helvetica', gillsans: 'Gill Sans', futura: 'Futura', avenir: 'Avenir', optima: 'Optima', trebuchet: 'Trebuchet', verdana: 'Verdana', serif: 'Serif (Georgia)', times: 'Times', palatino: 'Palatino', baskerville: 'Baskerville', didot: 'Didot', hoefler: 'Hoefler', typewriter: 'American Typewriter', copperplate: 'Copperplate', mono: 'Monospace', courier: 'Courier' },
          density: 'Density',
          densities: { comfortable: 'Comfortable', compact: 'Compact' },
          showLogo: 'Show logo',
          logoSize: 'Logo size',
          logoSizes: { sm: 'Small', md: 'Medium', lg: 'Large' },
          sections: 'Sections',
          sectionNames: {
            header: 'Header', billTo: 'Bill to', lineItems: 'Line items', totals: 'Totals',
            customFields: 'Custom fields', notes: 'Notes', paymentInstructions: 'Payment instructions', footer: 'Footer',
          },
          columns: 'Columns',
          columnNames: { qty: 'Qty', rate: 'Rate', total: 'Total' },
          textBlocks: 'Text blocks',
          headerNote: 'Header note',
          paymentInstructionsField: 'Payment instructions',
          footerField: 'Footer',
          preview: 'Preview',
          elements: {
            addText: 'Text',
            addField: 'Field',
            addLogo: 'Logo',
            addShape: 'Shape',
            addIcon: 'Icon',
            shapeKinds: { rectangle: 'Rectangle', ellipse: 'Circle' },
            fillColor: 'Fill',
            opacity: 'Opacity',
            cornerRadius: 'Corners',
            selectField: 'Pick a field…',
            textContent: 'Text',
            fontSize: 'Size',
            color: 'Color',
            align: 'Align',
            deleteEl: 'Delete',
            empty: 'Drag elements to place them. Tap one to edit it.',
          },
          decoration: 'Decoration',
          decorations: { none: 'None', corners: 'Corners', wave: 'Wave', arc: 'Arc' },
          pageTint: 'Background tint',
          fields: {
            businessName: 'Business name', businessContact: 'Business contact',
            invoiceTitle: 'Title (Invoice)', invoiceNumber: 'Invoice number', status: 'Status',
            issueDate: 'Issue date', dueDate: 'Due date',
            billToLabel: '"Bill to" label', billToName: 'Client name', billToContact: 'Client contact',
            lineItems: 'Line-items table', subtotal: 'Subtotal', tax: 'Tax', total: 'Total',
            notes: 'Notes', paymentInstructions: 'Payment instructions',
            headerNote: 'Header note', footer: 'Footer',
          },
          elementFont: 'Font',
          undo: 'Undo',
          redo: 'Redo',
          copyTheme: 'Start from a template',
          copyThemeTitle: 'Start from a template',
          blankTheme: 'Blank',
        },
      },
      customFields: {
        heading: 'Custom fields',
        subtitle: "Extra fields that appear in each client's form.",
        addBtn: 'Add',
        emptyState: 'No custom fields.',
        requiredBadge: 'Required',
        addModalTitle: 'New custom field',
        editModalTitle: 'Edit custom field',
        fieldNameLabel: 'Field name *',
        fieldNamePlaceholder: 'e.g. Contract number',
        fieldNameLabelEs: 'Name (Español)',
        fieldNameLabelEn: 'Name (English)',
        translationHint: 'Fill at least one. Each user sees the name in their language; if missing, the other is used.',
        keyLabel: 'Key',
        fieldTypeLabel: 'Field type',
        optionsLabel: 'Options',
        optionsHint: '(one per line)',
        optionsPlaceholder: 'Option 1\nOption 2\nOption 3',
        requiredToggleLabel: 'Required field',
        integerOnlyToggleLabel: 'Whole numbers only',
        integerOnlyHint: 'No decimals (e.g. 5, not 5.5)',
        thousandsToggleLabel: 'Thousands separator',
        thousandsHint: 'Shows 1,000 instead of 1000',
        multiToggleLabel: 'Allow multiple options',
        multiHint: 'Several can be selected at once',
        addFieldBtn: 'Add field',
        updateFieldBtn: 'Update field',
        errorNameRequired: 'Field name is required',
        errorDuplicate: 'A field with that name already exists',
        errorSave: 'Save error.',
        confirmDelete: 'Delete this field? Data in existing clients will be lost.',
      },
      account: {
        danger: {
          heading: 'Danger zone',
          deleteAccount: 'Delete my account',
          deleteAccountBody: 'Your access ends today and your data is deleted in 30 days. Sign in before then to restore it.',
          deleteBusiness: 'Delete this business',
          deleteBusinessBody: 'Deletes the business and ALL of its data (clients, jobs, invoices) for the whole team. Their own accounts stay.',
          blockedTitle: 'Sort out your businesses first',
          blockedBody: 'You own a business that still has other people in it. Transfer it to another admin, or delete the business, before deleting your account.',
          blockedMember: '{{name}} · {{count}} other member(s)',
          blockedDismiss: 'Got it',
          confirmTitle: 'Delete for good?',
          confirmBody: "We'll cancel your subscription today. Your data is deleted on {{date}} and can't be recovered after that.",
          confirmBusinessBody: "{{name}}'s data will be deleted on {{date}} for the whole team. The subscription is cancelled today.",
          typeToConfirm: 'Type {{word}} to confirm',
          confirmWord: 'DELETE',
          confirmBtn: 'Delete',
          cancelBtn: 'Cancel',
          scheduled: 'Your account will be deleted on {{date}}.',
          scheduledBusiness: 'The business will be deleted on {{date}}.',
          failed: "That didn't go through. Try again.",
          pendingTitle: 'Your account is scheduled for deletion',
          pendingBody: "It's deleted on {{date}} ({{days}} days from now). You can restore it until then.",
          pendingBusinessBanner: 'This business will be deleted on {{date}}.',
          restoreBusinessBtn: 'Cancel deletion',
          restoreBusinessFailed: "That didn't go through. Try again.",
          paywallLink: 'Delete business or account',
          paywallHint: 'You do not need a plan to delete your data.',
          restoreBtn: 'Restore account',
          restoreNote: 'Your subscription was already cancelled — you will need to pick a plan again.',
          signOutBtn: 'Sign out',
        },
        heading: 'Account',
        subtitle: 'Your sign-in information.',
        emailLabel: 'Email',
        roleLabel: 'Role',
        firstNameLabel: 'First name',
        lastNameLabel: 'Last name',
        saveNameBtn: 'Save name',
        nameSaveSuccess: 'Name updated.',
        nameSaveError: "Couldn't save your name.",
        businessesHeading: 'Your businesses',
        businessesSubtitle: 'Businesses you belong to and your role in each one.',
        businessesEmpty: 'You are not a member of any business yet.',
        logoutConfirm: 'Are you sure you want to sign out?',
      },
      language: {
        heading: 'Language',
        subtitle: 'Choose your interface display language.',
        label: 'Interface language',
        savedNote: 'Changes apply instantly.',
        autoOption: 'Automatic',
        autoHint: "Follows your phone's language",
      },
      password: {
        heading: 'Change password',
        subtitle: 'Update your sign-in password.',
        currentPasswordLabel: 'Current password',
        currentPasswordPlaceholder: 'Your current password',
        newPasswordLabel: 'New password',
        newPasswordPlaceholder: 'At least 8 characters',
        showPassword: 'Show password',
        hidePassword: 'Hide password',
        saveBtn: 'Update password',
        errorMinLength: 'At least 8 characters',
        errorWeak: 'Must include an uppercase letter, a lowercase letter, a number and a symbol (e.g. Sun#2026home)',
        errorPwned: 'That password appeared in a known data breach. Pick a different one.',
        errorSamePassword: 'The new password must be different from the current one.',
        errorCurrentRequired: 'Enter your current password.',
        errorCurrentWrong: 'Your current password is incorrect.',
        errorPrefix: 'Error: {{message}}',
        requirementsHint: 'At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.',
        successMsg: 'Password updated!',
      },
      support: {
        heading: 'Support & feedback',
        subtitle: 'Got a problem or an idea? Email us and we\'ll help.',
        contactBtn: 'Email us',
        bugHeading: 'Report a problem',
        bugBody: 'Shake your phone on any screen to report something that did not work.',
        bugBtn: 'Report a problem',
        shakeToggle: 'Shake to report',
        shakeToggleHint: 'Turn this off if it opens on its own.',
        emailSubject: 'Amixos — Support / Feedback',
        noMailApp: "Couldn't open your mail app. Email us at {{email}}.",
        legalHeading: 'Legal',
        privacy: 'Privacy policy',
        terms: 'Terms of service',
        accessibility: 'Accessibility',
        legalHint: 'These open in your browser.',
      },
      google: {
        heading: 'Google',
        subtitle: 'Sync your clients to Google Contacts and send emails from your Gmail.',
        scopeNote: 'This connection is per business. Active business: {{name}}',
        statusCheckError: "Couldn't check the connection. Check your internet or the API configuration.",
        connectBtn: 'Connect Google',
        reconnectBtn: 'Reconnect Google',
        gmailTitle: 'Send emails from Gmail',
        gmailHint: 'Send invoices, estimates and reminders from your own Gmail with the PDF attached. They show in your Sent folder and replies come to you.',
        gmailSendingFrom: 'Sending from {{email}}',
        gmailConnectBtn: 'Connect Gmail',
        gmailBusinessToggle: 'Use this Gmail for the whole business',
        gmailBusinessToggleHint: 'Everyone who can send emails sends from this account, and replies come here.',
        gmailBusinessActive: 'This business sends email from {{email}} (business account, set by the owner).',
        gmailBusinessReconnect: 'The business Gmail needs to be reconnected. Ask the owner to reconnect it; until then your mail app is used.',
        contactsSyncLabel: 'Google Contacts',
        contactsSyncHint: 'When you add a client, they\'re also saved to your Google Contacts so their name shows up when they call you.',
        contactsConnectBtn: 'Connect Google Contacts',
        connectBothBtn: 'Connect Contacts + Gmail',
        onlyContactsBtn: 'Only Contacts',
        onlyGmailBtn: 'Only Gmail',
        contactsOff: 'Off',
        turnOffBtn: 'Turn off',
        disconnectAllBtn: 'Disconnect Google',
        disconnectAllHint: 'Stops contacts sync and Gmail sending for this business.',
        disconnectBtn: 'Disconnect',
        forceSyncBtn: 'Force manual sync',
        connected: 'Connected',
        disconnected: 'Not connected',
        reconnectNeeded: 'Reconnect required',
        contactGroupLabel: 'Contact group',
        contactGroupNoneOption: 'My Contacts (default)',
        lastSyncedAt: 'Last synced',
        lastSyncError: 'Last error',
        connectError: 'Couldn\'t connect to Google. Try again.',
        cancelled: 'Connection cancelled.',
        disconnectTitle: 'Disconnect Google Contacts',
        disconnectBody: "Your Amixos clients won't sync to Google anymore.",
        disconnectCountGeneric: 'What about the contacts Amixos added to Google?',
        disconnectCountWithNumber: 'What about the {{count}} contacts Amixos added to Google?',
        disconnectKeepBtn: 'Keep in Google',
        disconnectDeleteBtn: 'Remove from Google',
        backfillTitle: 'Sync existing clients',
        backfillBody: "You have {{count}} clients in Amixos that aren't in Google yet. Add them to your Google contacts now?",
        backfillSyncBtn: 'Yes, sync them',
        backfillSkipBtn: 'No thanks',
        backfillProgress: 'Syncing {{count}} contacts...',
        backfillDoneTitle: 'Sync complete!',
        backfillDoneBody: '{{created}} added, {{linked}} linked.',
        backfillFailedToast: "Couldn't complete the sync.",
        templateTitle: 'Notes template',
        templateHint: 'Customize the Google Contacts "Notes" field. Some custom fields don\'t appear on devices that don\'t use Google Contacts natively. Use {{Field Label}} to insert a value. Lines with empty fields are skipped automatically.',
        templatePlaceholder: 'e.g.\nPivot Brand: {{Pivot Brand}}\nGrain Bin Brand: {{Grain Bin Brand}}',
        templateAvailable: 'Available',
        templateSaveBtn: 'Save template',
        templateSaving: 'Saving…',
        templateSaved: 'Template saved. It applies on the next sync.',
        templateSaveError: "Couldn't save the template. Try again.",
        templateReapplyBtn: 'Apply to existing contacts',
        templateReapplyEmpty: "No synced contacts to apply the template to yet.",
        templateReapplyConfirmTitle: 'Apply template to existing contacts?',
        templateReapplyConfirmBody: '{{count}} synced Google contacts will be updated. Takes a few minutes. You can cancel anytime.',
        templateReapplyConfirmBtn: 'Apply',
      },
      team: {
        heading: 'Team',
        subtitle: 'Invite your team and manage their permissions',
        membersHeading: 'Members',
        invitesHeading: 'Pending invites',
        inviteBtn: 'Invite member',
        inviteModalTitle: 'Invite a member',
        emailLabel: 'Email',
        emailPlaceholder: 'name@example.com',
        roleLabel: 'Role',
        sendInviteBtn: 'Send invite',
        sending: 'Sending...',
        copyLinkBtn: 'Copy link',
        linkCopied: 'Link copied',
        pendingBadge: 'Pending',
        expiredBadge: 'Expired',
        acceptedBadge: 'Accepted',
        revokeBtn: 'Revoke',
        removeBtn: 'Remove',
        verComoBtn: 'View as',
        verComoNotAllowed: "You can't view this user's account.",
        verComoNotMember: 'This user is no longer a member.',
        verComoOtherBusiness: "You can't use “View as” for someone who also belongs to another business.",
        verComoFailed: 'Could not start “View as”. Please try again.',
        changeRoleBtn: 'Change role',
        youSuffix: '(you)',
        ownerSuffix: '(owner)',
        noMembersYet: 'No members yet besides you.',
        noPendingInvites: 'No pending invites.',
        inviteSentToast: 'Invite sent to {{email}}.',
        inviteFailedToast: 'Could not send invite.',
        inviteEmailFailed: 'Invite created, but we could not send the email. Copy the link and share it.',
        confirmRemove: 'Remove {{name}} from the business?',
        confirmRevoke: 'Revoke the invite for {{email}}?',
        errorInviteSelf: "You can't invite yourself.",
        errorAlreadyMember: 'This person is already a member.',
        errorSeatLimit: 'Your plan allows {{limit}} members and you already have them. Upgrade to add someone else.',
        errorAlreadyInvited: 'There is already a pending invite for this email.',
      },
      activity: {
        heading: 'Activity',
        subtitle: 'Log of important changes in this business',
        emptyState: 'No activity recorded yet.',
        loadMore: 'Load more',
        unknownUser: 'Unknown user',
        searchPlaceholder: 'Search by person, action, or detail...',
        noResults: 'No changes match your search.',
        timeJustNow: 'just now',
        timeMinutesAgo: '{{n}} min ago',
        timeHoursAgo: '{{n}} h ago',
        timeDaysAgo: '{{n}} d ago',
      },
      store: {
        heading: 'Module Store',
        subtitle: 'Enable or disable modules for your business.',
        statusAvailable: 'Available',
        statusComingSoon: 'Coming soon',
        enabledBadge: 'Active',
        enable: 'Enable',
        disable: 'Disable',
        enableConfirmTitle: 'Enable {{name}}?',
        enableConfirmBody: "These modules aren't required — they add extra features for your business. You can disable it anytime.",
        disableConfirmTitle: 'Disable {{name}}?',
        disableConfirmBody: "You'll lose access to this module's features. Your data stays and you can turn it back on whenever you want.",
        searchPlaceholder: 'Search modules...',
        categoryAll: 'All',
        categoryTools: 'Tools',
        categoryIndustry: 'Industry',
        noResults: 'No modules found.',
        moreComingTitle: 'More modules in progress',
        moreComingBody: "We're building more. Write to us and tell us what your industry needs.",
      },
    },
    modules: {
      placeholder: {
        heading: 'Coming soon',
        body: "This module is still in development. You'll be able to use it here shortly.",
      },
      crash: {
        title: "This module couldn't open",
        body: 'The rest of the app is still working. Try again, or come back later.',
        retry: 'Try again',
        details: 'Show technical details',
      },
      list: {
        map:          { name: 'Map',          description: 'See clients, jobs, and employees on a map' },
        mechanic:     { name: 'Mechanic',     description: 'Work orders, VIN, parts, diagnostics' },
        salon:        { name: 'Salon',        description: 'Appointments, stylist commissions, service menu' },
        landscaping:  { name: 'Landscaping',  description: 'Properties, seasonal scheduling, equipment' },
        restaurant:   { name: 'Restaurant',   description: 'Tables, menu, orders, kitchen inventory' },
        cleaning:     { name: 'Cleaning',     description: 'Routes, task lists, supplies' },
        construction: { name: 'Construction', description: 'Permits, blueprints, measurements, subcontractors' },
        rentals:      { name: 'Rental Properties', description: 'Tenants, payments, leases, work-order requests' },
        loyalty:      { name: 'Loyalty Program',   description: 'Track customer loyalty points and rewards' },
        trainer:      { name: 'Trainer',           description: 'Workout and meal plans for your clients' },
        files:        { name: 'Files',             description: 'Manuals and documents your team can open (upload files or paste links)' },
        fundraising:  { name: 'Fundraising',       description: 'For nonprofits: track goals and money raised' },
        equipment:    { name: 'Equipment',         description: 'Trucks, cars, heavy equipment, and everything else your business owns' },
        inventory:    { name: 'Inventory',         description: 'Products, parts, and materials with stock counts' },
        wedding:      { name: 'Wedding Planner',   description: 'Guest counts, event schedule, and planning' },
        dealership:   { name: 'Car Dealership',    description: 'Vehicle inventory and lot sales' },
        messaging:    { name: 'SMS Messaging',     description: 'Text your clients using your own Twilio or ClickSend account' },
      },
      messaging: {
        title: 'SMS Messaging',
        subtitle: 'Connect your provider and text clients right from Amixos.',
        connectTitle: 'Connect a provider',
        providerLabel: 'Provider',
        providerHint: 'Use your own Twilio or ClickSend account.',
        twilio: 'Twilio',
        clicksend: 'ClickSend',
        accountSidLabel: 'Account SID',
        authTokenLabel: 'Auth Token',
        usernameLabel: 'Username',
        apiKeyLabel: 'API Key',
        fromNumberLabel: 'From number',
        fromNumberHint: 'The number texts are sent from (+1... format).',
        saveBtn: 'Connect',
        verifying: 'Verifying…',
        connected: 'Connected',
        connectedVia: 'Connected with {{provider}}',
        fromShown: 'From {{number}}',
        change: 'Change',
        disconnect: 'Disconnect',
        composeTitle: 'Send a message',
        clientLabel: 'Client',
        selectClient: 'Select a client',
        manualNumber: 'Manual number',
        toLabel: 'To',
        toPlaceholder: '+1 555 123 4567',
        messageLabel: 'Message',
        messagePlaceholder: 'Type your message...',
        sendBtn: 'Send SMS',
        sending: 'Sending…',
        sentToast: 'Message sent!',
        onlyWriters: 'Only the owner or admins can connect the provider.',
        notConfigured: 'Connect a provider to start sending messages.',
        errors: {
          invalid_credentials: 'Invalid credentials. Double-check your details.',
          missing_credentials: 'Missing account details.',
          not_configured: 'No provider connected.',
          network_error: 'Could not reach the provider.',
          generic: 'Something went wrong. Try again.',
        },
      },
      map: {
        loadError: {
          title: "The map couldn't load",
          keyRejected: "Google Maps rejected the API key for this site ({{origin}}). Usually the key's allowed websites don't include this address (Google Cloud → Credentials). The browser console shows Google's exact error.",
          scriptFailed: "Couldn't reach Google Maps. Check your connection and reload the page.",
        },
        layers: {
          clients: 'Clients',
          jobs: 'Jobs',
          employees: 'Employees',
        },
        searchPlaceholder: 'Search by name, city, state...',
        searchNoResults: 'No results.',
        searchResultsCount: '{{count}} results',
        placeNoPins: 'Showing {{place}} — no pins here. Showing all your pins so you can see what is nearby.',
        placeSearching: 'Finding that place…',
        layerToggleHint: 'Tap to show / hide',
        resetView: 'View all pins',
        noPinsYet: 'No pins to show yet.',
        geocodeMissing: '{{count}} clients without coordinates. Tap to locate them.',
        geocodeRunning: 'Locating clients...',
        geocodeDone: 'Done. {{count}} clients located.',
        geocodeProgress: 'Locating: {{done}} of {{total}}…',
        geocodeBreakdown: '{{noAddr}} no address · {{unresolved}} not found · {{pending}} pending',
        geocodeBreakdownNoAddress: '{{count}} no address',
        geocodeBreakdownUnresolved: '{{count}} not found',
        geocodeBreakdownPending: '{{count}} pending',
        geocodeNoneLeft: 'No clients left to locate.',
        geocodeListTitle: 'Clients without coordinates',
        geocodeListSectionNoAddress: 'No address',
        geocodeListSectionUnresolved: 'Not found',
        geocodeListSectionPending: 'Pending',
        geocodeListEmpty: 'No clients without coordinates.',
        geocodeListNoAddressHint: 'Add street, city, and state on the client detail page.',
        geocodeListUnresolvedHint: 'Google could not find this address. Verify and correct the fields.',
        geocodeListRetryBtn: 'Retry pending',
        geocodeListOpenClient: 'Open client',
        geocodeListUnnamed: 'Unnamed',
        geocodeIgnoreBtn: 'Permanently ignore',
        geocodeRestoreBtn: 'Restore',
        ignoredSectionTitle: 'Ignored clients',
        ignoredSectionSubtitle: 'Restore a client so it counts toward the map again.',
        outreachModeOn: 'Outreach mode',
        outreachModeOff: 'Clear outreach',
        outreachModeBadge: 'Contacted within {{days}} days are marked with ✓',
        outreachDaysLabel: 'Contact follow-up',
        outreachDaysSubtitle: 'Days a client counts as contacted in outreach mode.',
        outreachDaysValue: '{{days}} days',
        settingsTitle: 'Map settings',
        mapTypeLabel: 'Map type',
        mapTypeStandard: 'Standard',
        mapTypeSatellite: 'Satellite',
        mapTypeHybrid: 'Hybrid',
        mapTypeTerrain: 'Terrain',
        clusteringLabel: 'Cluster nearby pins',
        clusteringSubtitle: 'Group pins that overlap into a single bubble.',
        pinSizeLabel: 'Pin size',
        pinSizeSmall: 'Small',
        pinSizeMedium: 'Medium',
        pinSizeLarge: 'Large',
        pinRulesHeading: 'Layer styles',
        pinRulesSubtitle: 'Color and shape based on a field value.',
        pinLayerClients: 'Clients',
        pinLayerJobs: 'Jobs',
        pinLayerEmployees: 'Employees',
        defaultStyleLabel: 'Default style',
        colorByFieldLabel: 'Color by field',
        noFieldOption: 'No rule (use default style)',
        addRuleBtn: 'Add rule',
        rulesEmpty: 'No rules yet. Add one to color by value.',
        ruleValueLabel: 'Value',
        ruleValuePlaceholder: 'e.g. Valley',
        pinShapePin: 'Pin',
        pinShapeCircle: 'Circle',
        pinShapeSquare: 'Square',
        pinShapeTriangle: 'Triangle',
        pinShapeStar: 'Star',
        modeLabel: 'Mode',
        modeNoRule: 'No rule',
        modeCustom: 'Custom rule',
        applyRuleToLabel: 'Apply rule to field',
        ruleFieldPlaceholder: 'Choose a field',
        editStylePinHint: 'Edit style',
        stylePickerTitle: 'Color and icon',
        colorLabel: 'Pin color',
        iconColorLabel: 'Icon color',
        iconLabel: 'Icon',
        iconCategories: {
          location: 'Location',
          buildings: 'Buildings',
          agriculture: 'Agriculture',
          weather: 'Weather',
          tools: 'Tools',
          vehicles: 'Vehicles',
          people: 'People',
          status: 'Status',
          commerce: 'Commerce',
          tech: 'Tech',
        },
        iconSearchPlaceholder: 'Search icon… (e.g. tornado, droplets)',
        iconSearchNoResults: 'No icons match.',
        ruleMatchCount: '{{count}} matches',
        ruleMatchCountSingle: '1 match',
        ruleMatchCountZero: 'No matches',
        operatorEquals: 'Equals',
        operatorNotEquals: 'Not equals',
        operatorHasValue: 'Has any value',
        operatorContains: 'Contains',
        operatorGt: 'Greater than',
        operatorGte: 'Greater than or equal',
        operatorLt: 'Less than',
        operatorLte: 'Less than or equal',
        anyValuePlaceholder: '(any value)',
        ruleHideTooltip: 'Hide matching pins',
        ruleHiddenCount: '{{count}} hidden',
        ruleHiddenCountSingle: '1 hidden',
        ruleOrderNote: 'Order matters: the first matching rule wins.',
        saveBtn: 'Save',
        saveSuccess: 'Settings saved.',
        saveError: 'Could not save settings.',
        openRecord: 'Open',
        noClient: 'No client',
        noAddress: 'No address',
        assignedToJob: 'Assigned to',
        weather: {
          sectionTitle: 'Weather alerts',
          sectionSubtitle: 'Turn on to show active NWS alerts (api.weather.gov) on the map.',
          enabledLabel: 'Enable weather alerts',
          enabledSubtitle: "Active alerts matching your event types will be shown.",
          retentionLabel: 'Alert retention (days)',
          retentionSubtitle: 'Expired alerts are kept in the cache for this many days before being deleted.',
          proximityRadiusLabel: 'Focus radius (miles)',
          proximityRadiusSubtitle: 'Distance used to filter clients/jobs/employees near an alert when the map’s "Storm focus" mode is on.',
          focusModeOn: 'Storm focus',
          focusModeOff: 'Clear focus',
          focusModeBadge: 'Showing pins near storms only',
          excludedStatesLabel: 'Excluded states',
          excludedStatesPlaceholder: 'e.g. AK, HI, CA',
          eventsHeading: 'Alert types',
          eventsSubtitle: 'Only alerts whose "event" matches this list are shown.',
          addEventBtn: 'Add Alert',
          eventsEmpty: 'No alert types yet.',
          eventNameLabel: 'Event name',
          eventNamePlaceholder: 'Select a type',
          eventPickerTitle: 'Select alert type',
          eventPickerSearchPlaceholder: 'Search type...',
          eventPickerNoResults: 'No types match.',
          eventCategories: {
            severe: 'Severe storms',
            wind: 'Wind',
            flood: 'Flood',
            winter: 'Winter',
            temperature: 'Temperature',
            tropical: 'Tropical',
            fire: 'Fire & air',
            tsunami: 'Tsunami',
            general: 'General',
          },
          minWindLabel: 'Min wind (mph)',
          minWindHint: 'Optional. Filters the alert by reported gust speed.',
          layerName: 'Weather',
          layerToggleHint: 'Tap to show or hide active alerts.',
          refreshingNow: 'Refreshing alerts...',
          refreshLastAt: 'Updated {{when}}',
          refreshError: 'Could not refresh alerts.',
          alertCount: '{{count}} active alerts',
          alertCountSingle: '1 active alert',
          alertCountZero: 'No active alerts',
          pinPopupExpires: 'Expires',
          pinPopupArea: 'Area',
          pinPopupSeverity: 'Severity',
          pinPopupOpenNws: 'Open in NWS',
          pinPopupHeadline: 'Alert',
          pinPopupEvent: 'Event',
          pinPopupCity: 'County',
          pinPopupState: 'State',
          pinPopupStarts: 'Starts',
          pinPopupEnds: 'Ends',
          pinPopupSent: 'NWS sent',
          pinPopupAdded: 'Added',
          pinPopupDescription: 'Description',
          pinPopupOtherAlerts: 'Other alerts at this location',
          saveBtn: 'Save weather',
          saveSuccess: 'Weather settings saved.',
          saveError: 'Could not save weather settings.',
        },
      },
      equipment: {
        title: 'Equipment',
          subtitle: 'Trucks, cars, heavy equipment, and everything else.',
          countTotal: '{{count}} total',
          addBtn: 'Add equipment',
          searchPlaceholder: 'Search by name, make, or plate...',
          emptyTitle: 'No equipment yet',
          emptyHint: 'Add your first piece of equipment to start tracking it.',
          unassignedBadge: 'Unassigned',
          paidOffBadge: 'Paid off',
          loanBadge: 'Loan',
          plateExpiresSoon: 'Plate expires in {{days}} days',
          splitEmpty: 'Select equipment',
          plateExpired: 'Plate expired',
          mileageUnit: '{{n}} mi',
          addTitle: 'New equipment',
          editTitle: 'Edit equipment',
          basicInfoHeading: 'Basic info',
          registrationHeading: 'Registration & plate',
          ownershipHeading: 'Ownership',
          assignmentHeading: 'Assignment',
          photosHeading: 'Photos',
          nameLabel: 'Name',
          namePlaceholder: 'Truck #1, Skid Loader, etc.',
          typeLabel: 'Type',
          typePlaceholder: 'Truck, car, semi...',
          typeSuggestions: {
            truck: 'Truck',
            car: 'Car',
            van: 'Van',
            semi: 'Semi',
            trailer: 'Trailer',
            skidLoader: 'Skid loader',
            tractor: 'Tractor',
            generator: 'Generator',
            other: 'Other',
          },
          makeLabel: 'Make',
          makePlaceholder: 'Ford, Chevrolet, John Deere...',
          modelLabel: 'Model',
          modelPlaceholder: 'F-150, Silverado, S650...',
          yearLabel: 'Year',
          yearPlaceholder: '2024',
          colorLabel: 'Color',
          colorPlaceholder: 'White, black, red...',
          vinLabel: 'VIN',
          vinPlaceholder: '17 characters',
          mileageLabel: 'Mileage',
          mileagePlaceholder: '0',
          plateNumberLabel: 'Plate number',
          plateNumberPlaceholder: 'ABC-1234',
          plateExpirationLabel: 'Plate expiration',
          paidOffLabel: 'Paid off',
          loanLenderLabel: 'Lender',
          loanLenderPlaceholder: 'Bank, dealer, person...',
          assignedToLabel: 'Assigned to',
          assignedToNone: 'Unassigned',
          notesLabel: 'Notes',
          notesPlaceholder: 'Internal details, reminders...',
          photoEmpty: 'No photos yet. Add one to identify this equipment.',
          photoAddBtn: 'Add photo',
          photoTakeBtn: 'Take photo',
          photoLibraryBtn: 'Choose from library',
          photoUploading: 'Uploading...',
          photoUploadError: 'Could not upload photo.',
          photoDeleteConfirm: 'Delete this photo?',
          photoLimitHit: 'Maximum {{n}} photos per equipment.',
          saveSuccess: 'Equipment saved.',
          saveError: 'Could not save equipment.',
          deleteBtn: 'Delete equipment',
          deleteConfirmTitle: 'Delete {{name}}?',
          deleteConfirmMsg: "Its photos and all its details will be deleted. This can't be undone.",
          renewBtn: 'Renew',
          renewSaveError: "Couldn't save the date.",
          nameRequiredError: 'Name is required.',
          assignedToSearch: 'Search employee...',
          selectNoResults: 'No results',
          scanVinHint: 'Point the camera at the VIN barcode',
          scanPermissionDenied: 'Allow camera access to scan.',
          valueLabel: 'Value',
          valuePlaceholder: '0',
          loanAmountLabel: 'Loan amount',
          loanAmountPlaceholder: '0',
          detailTitle: 'Equipment details',
          editBtn: 'Edit',
          createdLabel: 'Created',
          updatedLabel: 'Last edited',
          setCoverBtn: 'Use as cover',
          coverBadge: 'Cover',
          viewAllPhotos: 'View all ({{n}})',
          serialNumberLabel: 'Serial number',
          serialNumberPlaceholder: 'Serial number',
          insuranceHeading: 'Insurance',
          insuranceCarrierLabel: 'Carrier',
          insuranceCarrierPlaceholder: 'State Farm, Progressive...',
          insurancePolicyLabel: 'Policy number',
          insurancePolicyPlaceholder: 'Policy number',
          insuranceAgentLabel: 'Agent',
          insuranceAgentPlaceholder: 'Agent name',
          insuranceAgentPhoneLabel: 'Agent phone',
          insuranceAgentPhonePlaceholder: '(555) 123-4567',
          insuranceExpirationLabel: 'Insurance expiration',
          insuranceExpired: 'Insurance expired',
          insuranceExpiresSoon: 'Expires in {{days}}d',
          purchaseDateLabel: 'Purchase date',
          warrantyExpirationLabel: 'Warranty expiration',
          locationLabel: 'Location',
          locationPlaceholder: 'Shop, job site, storage...',
          groups: {
            button: 'Group',
            title: 'Group by',
            none: 'None',
            lead: 'Assigned lead',
            type: 'Type',
            property: 'Ownership',
            expiration: 'Plate expiration',
            unassigned: 'Unassigned',
            noType: 'No type',
            paid: 'Paid off',
            financed: 'Financed',
            expired: 'Expired plates',
            expiringSoon: 'Expiring soon',
            valid: 'Current',
            noPlate: 'No plate',
          },
          filters: {
            title: 'Quick filter',
            all: 'All',
            plateExpired: 'Plate expired',
            plateExpiring: 'Plate expiring soon',
            policyExpired: 'Policy expired',
            policyExpiring: 'Policy expiring soon',
          },
          view: {
            sort: { name: 'Name', recent: 'Recently added', plate: 'Plate expiration', policy: 'Policy expiration' },
            dir: { az: 'A → Z', za: 'Z → A', newest: 'Newest first', oldest: 'Oldest first', soonest: 'Expiring soonest first', latest: 'Expiring latest first' },
            expirations: 'Expirations',
            assignment: 'Assignment',
            assigned: { any: 'Any', assigned: 'Assigned', unassigned: 'Unassigned' },
          },
        },
      rentals: {
        title: 'Rental Properties',
        subtitle: 'Tenants, rent, leases, and maintenance.',
        saveError: 'Could not save. Please try again.',
        tabs: { overview: 'Overview', properties: 'Properties', tenants: 'Tenants' },
        propertiesCount: '{{count}} properties',
        searchPlaceholder: 'Search by name or address…',
        addProperty: 'Add property',
        editProperty: 'Edit property',
        deleteConfirmTitle: 'Delete property?',
        deleteConfirmBody: 'Its leases, charges, payments, expenses, and maintenance will also be deleted. This cannot be undone.',
        emptyTitle: 'No properties yet',
        emptyHint: 'Add your first property to start tracking rent and expenses.',
        propertyForm: {
          nameLabel: 'Name',
          namePlaceholder: '5th St House, North Duplex…',
          addressLabel: 'Address',
          cityLabel: 'City',
          stateLabel: 'State',
          zipLabel: 'ZIP code',
          typeLabel: 'Type',
          unitCountLabel: 'Number of units',
          unitCountHint: 'Units or rooms rented separately (e.g. 5 rooms = 5). Leave empty if rented as a whole.',
          purchaseDateLabel: 'Purchase date',
          purchasePriceLabel: 'Purchase price',
          notesLabel: 'Notes',
          statusLabel: 'Property status',
          branchLabel: 'Branch',
        },
        propertyTypes: { house: 'House', duplex: 'Duplex', apartment: 'Apartments', commercial: 'Commercial', land: 'Land', other: 'Other' },
        propertyStatus: { active: 'Active', inactive: 'Inactive' },
        photos: {
          heading: 'Photos',
          addBtn: 'Add',
          takePhoto: 'Take photo',
          chooseFromLibrary: 'Choose from library',
          pastePhoto: 'Paste copied photo',
          pasteEmpty: 'No copied photo found.',
          uploading: 'Uploading…',
          limitHit: 'Maximum {{max}} photos per property.',
          uploadError: "Couldn't upload the photo. Try again.",
          deleteConfirm: 'Delete this photo?',
          setCoverBtn: 'Use as cover',
          coverBadge: 'Cover',
          categoryLabel: 'Category',
          catGeneral: 'General',
          catBefore: 'Before',
          catAfter: 'After',
        },
        detailTabs: { overview: 'Overview', leases: 'Leases', ledger: 'Payments', expenses: 'Expenses', maintenance: 'Maintenance', photos: 'Photos' },
        tenants: {
          title: 'Tenants',
          addBtn: 'Add tenant',
          editTitle: 'Edit tenant',
          empty: 'No tenants yet.',
          deleteConfirmTitle: 'Delete tenant?',
          deleteConfirmBody: 'Their leases and payment history will also be deleted. This cannot be undone.',
          copyFromClient: 'Copy from client',
          activeLease: 'Active lease',
          detail: {
            contactHeading: 'Contact',
            emergencyHeading: 'Emergency contact',
            notesHeading: 'Notes',
            leasesHeading: 'Leases',
            noLeases: 'No leases yet.',
            statLeases: 'Leases',
            statTotalPaid: 'Total paid',
            statBalance: 'Outstanding',
            addedOn: 'Added on {{date}}',
            editedOn: 'Last edited {{date}}',
          },
          form: {
            firstNameLabel: 'First name',
            lastNameLabel: 'Last name',
            phoneLabel: 'Phone',
            emailLabel: 'Email',
            emergencyNameLabel: 'Emergency contact',
            emergencyPhoneLabel: 'Emergency phone',
            emergencyRelationLabel: 'Relationship',
            emergencyRelationPlaceholder: 'Mother, spouse, friend…',
            notesLabel: 'Notes',
          },
        },
        leases: {
          title: 'Leases',
          addBtn: 'New lease',
          editTitle: 'Edit lease',
          empty: 'No leases on this property.',
          endBtn: 'End lease',
          renewBtn: 'Renew',
          renewTitle: 'Renew lease',
          endConfirmTitle: 'End lease?',
          endConfirmBody: 'The lease will be marked as ended and will no longer generate rent charges.',
          deleteConfirmTitle: 'Delete lease?',
          deleteConfirmBody: 'Its charges, payments, and documents will also be deleted. This cannot be undone.',
          monthToMonth: 'Month to month',
          endsInDays: 'Ends in {{days}} days',
          endedBadge: 'Ended',
          depositHeading: 'Deposit',
          depositHeld: 'Held',
          depositReturned: 'Returned on {{date}}',
          depositWithheldLabel: 'Amount withheld for damages',
          depositNoteLabel: 'Note',
          depositNotePlaceholder: 'Wall damage, cleaning…',
          returnDepositBtn: 'Record return',
          returnDepositTitle: 'Return deposit',
          returnDateLabel: 'Return date',
          undoReturnBtn: 'Undo return',
          signHeading: 'Tenant signature',
          signedBadge: 'Signed',
          unsignedBadge: 'Awaiting signature',
          signLinkBtn: 'Create signing link',
          copyLinkBtn: 'Copy link',
          linkCopied: 'Link copied',
          signInPersonBtn: 'Sign in person',
          viewSignatureBtn: 'View signature',
          signedBy: 'Signed by {{name}} on {{date}}',
          signPadHint: 'Sign with your finger or mouse',
          signerNameLabel: "Signer's name",
          signSubmitBtn: 'Sign lease',
          expiredBadge: 'Expired',
          form: {
            tenantLabel: 'Tenant',
            tenantPlaceholder: 'Select a tenant',
            unitLabel: 'Unit',
            unitPlaceholder: 'Apt 2, Unit B… (optional)',
            startLabel: 'Lease start',
            endLabel: 'Lease end',
            endHint: 'Leave empty for month to month.',
            rentLabel: 'Monthly rent',
            dueDayLabel: 'Due day',
            dueDayHint: 'Day of the month rent is due.',
          lateFeeHeading: 'Late fee',
          lateFeeAmountLabel: 'Fee amount',
          lateFeeGraceLabel: 'Grace days',
          lateFeeGraceHint: 'Days after the due date before the fee applies.',
          lateFeeSinceHint: 'Only applies to rent due on or after {{date}}.',
          prorateLabel: 'Prorate partial months',
          prorateHint: 'Charge only the days occupied in the first and last month.',
            depositLabel: 'Deposit',
            notesLabel: 'Notes',
          },
          docs: {
            heading: 'Lease documents',
            addBtn: 'Upload document',
            empty: 'No documents. Upload the signed lease (PDF or photo).',
            uploading: 'Uploading…',
            tooLarge: 'File exceeds the 50 MB limit.',
            limitHit: 'Maximum {{max}} documents per lease.',
            deleteConfirm: 'Delete this document?',
          },
        },
        ledger: {
          title: 'Rent history',
          balanceLabel: 'Outstanding balance',
          markAllPaidBtn: 'Mark all paid',
          markAllConfirmTitle: 'Mark all paid',
          markAllConfirmBody: 'This will record full payment for {{count}} months totaling {{total}}, dated each month\'s due date. Continue?',
          unmarkAllPaidBtn: 'Unmark all',
          unmarkAllConfirmTitle: 'Remove payments',
          unmarkAllConfirmBody: 'This will remove {{count}} payments totaling {{total}}. Continue?',
          depositLabel: 'Deposit',
          statusPaid: 'Paid',
          statusPartial: 'Partial',
          statusUnpaid: 'Due',
          statusLate: 'Late',
          daysLate: '{{days}} days late',
          recordPaymentBtn: 'Record payment',
          editChargeTitle: 'Edit charge',
          kindRent: 'Rent',
          kindLateFee: 'Late fee',
          kindOther: 'Other charge',
          addChargeBtn: 'Add charge',
          addChargeTitle: 'New charge',
          chargeKindLabel: 'Type',
          chargeDueLabel: 'Due date',
          chargeNoteLabel: 'Description',
          chargeNotePlaceholder: 'Water, wall damage…',
          waiveBtn: 'Waive late fee',
          waiveConfirmTitle: 'Waive late fee',
          waiveConfirmBody: 'The fee drops to $0 and stops counting toward the balance. Continue?',
          waivedBadge: 'Waived',
          deleteChargeConfirmTitle: 'Delete charge',
          deleteChargeConfirmBody: 'This deletes the charge and any payments recorded against it. Continue?',
          autoLateFeeNote: 'Automatic late fee',
          chargeAmountLabel: 'Charge amount',
          noCharges: 'No charges generated yet.',
          paidOfAmount: '{{paid}} of {{total}}',
        },
        payments: {
          recordTitle: 'Record payment',
          editTitle: 'Edit payment',
          amountLabel: 'Amount',
          fullAmountBtn: 'Full amount',
          methodLabel: 'Payment method',
          methodPlaceholder: 'Cash, Zelle, check #1024…',
          dateLabel: 'Payment date',
          photoLabel: 'Payment photo',
          addPhoto: 'Add photo (e.g. check)',
          changePhoto: 'Change',
          removePhoto: 'Remove',
          noteLabel: 'Note',
          recordBtn: 'Record payment',
          deleteConfirmTitle: 'Delete payment?',
          deleteConfirmBody: 'The amount will become due on the charge again.',
        },
        expenses: {
          title: 'Expenses',
          addBtn: 'Add expense',
          editTitle: 'Edit expense',
          empty: 'No expenses recorded.',
          totalLabel: 'Total',
          deleteConfirmTitle: 'Delete expense?',
          deleteConfirmBody: 'This cannot be undone.',
          fromMaintenance: 'From maintenance',
          form: {
            dateLabel: 'Date',
            amountLabel: 'Amount',
            categoryLabel: 'Category',
            vendorLabel: 'Vendor',
            vendorPlaceholder: 'García Plumbing, utility co…',
            noteLabel: 'Note',
            receiptLabel: 'Receipt',
            addReceipt: 'Add receipt photo',
            changeReceipt: 'Change',
            removeReceipt: 'Remove',
          },
          categories: {
            repairs: 'Repairs',
            utilities: 'Utilities',
            property_tax: 'Property tax',
            insurance: 'Insurance',
            mortgage: 'Mortgage',
            hoa: 'HOA',
            management: 'Management',
            other: 'Other',
          },
        },
        maintenance: {
          title: 'Maintenance',
          addBtn: 'Add',
          editTitle: 'Edit maintenance',
          empty: 'No maintenance records.',
          deleteConfirmTitle: 'Delete record?',
          deleteConfirmBody: 'This cannot be undone.',
          statusOpen: 'Open',
          statusInProgress: 'In progress',
          statusDone: 'Done',
          createExpenseToggle: 'Record as expense',
          createExpenseHint: 'When done, the cost is added to the property\'s expenses.',
          form: {
            titleLabel: 'Issue',
            titlePlaceholder: 'Bathroom leak, water heater…',
            descriptionLabel: 'Description',
            statusLabel: 'Status',
            reportedLabel: 'Reported on',
            completedLabel: 'Completed on',
            costLabel: 'Cost',
            fixedByLabel: 'Fixed by',
            fixedByPlaceholder: 'Name or company',
            employeeLabel: 'Employee',
          },
        },
        overview: {
          monthTitle: '{{month}} rent',
          todayBtn: 'Today',
          billedLabel: 'Billed',
          overdueAmountLabel: 'Overdue',
          depositsHeldLabel: 'Deposits held',
          ytdHeading: 'Year to date',
          ytdIncomeLabel: 'YTD income',
          ytdExpensesLabel: 'YTD expenses',
          ytdNetLabel: 'YTD net',
          trendHeading: 'Income vs expenses (12 months)',
          trendHint: 'Income = payments received that month.',
          agingHeading: 'Past-due balances',
          agingCurrent: 'Not yet due',
          aging1_30: '1–30 days',
          aging31_60: '31–60 days',
          aging60plus: '60+ days',
          agingTotal: 'Total',
          agingEmpty: 'Nobody owes rent. All caught up!',
          attentionHeading: 'Needs attention',
          expiringSoon: '{{count}} lease(s) end within 60 days',
          vacantUnits: '{{count}} vacant unit(s)',
          monthToMonth: '{{count}} month-to-month lease(s)',
          allGood: 'Nothing pending right now.',
          propertiesHeading: 'Property performance',
          unitsColumn: 'Units',
          rentRollColumn: 'Monthly rent',
          collectedColumn: 'Collected',
          outstandingColumn: 'Outstanding',
          ytdNetColumn: 'YTD net',
          exportCsvBtn: 'Export CSV',
          statementBtn: 'Owner statement',
          statementTitle: 'Owner statement · {{month}}',
          statementIncomeHeading: 'Income by property',
          statementExpensesHeading: 'Expenses by category',
          statementCategoryColumn: 'Category',
          statementAmountColumn: 'Amount',
          statementTotalIncome: 'Total income',
          statementTotalExpenses: 'Total expenses',
          statementNet: 'Net',
          statementGeneratedOn: 'Generated on {{date}}',
          collectedLabel: 'Collected',
          outstandingLabel: 'Outstanding',
          overdueLabel: 'Overdue',
          occupancyLabel: 'Occupancy',
          occupiedOf: '{{occupied}} of {{capacity}} units',
          incomeLabel: 'Income',
          expensesLabel: 'Expenses',
          netLabel: 'Net',
          noLeases: 'No active leases this month.',
          propertyColumn: 'Property',
          tenantColumn: 'Tenant',
          rentColumn: 'Rent',
          statusColumn: 'Status',
        },
      },
    },
    assistant: {
      title: 'Ami',
      subtitle: 'Your business assistant',
      consent: {
        title: 'Before you use Ami',
        intro: 'Ami is an artificial intelligence assistant. To answer you, it needs to share information with third-party AI services.',
        sends: 'It sends your question and the business information needed to answer it: clients, jobs, employees and hours worked.',
        providers: 'Answers are generated by Anthropic (Claude). If Ami answers out loud, the text is turned into audio by Google.',
        notTraining: 'Your information is not used to train AI models.',
        changeLater: 'You can change this any time in Settings → Account.',
        allow: 'Allow and continue',
        decline: 'Not now',
        settingTitle: 'Ami (AI assistant)',
        settingHint: 'Lets Ami share your question and the business information it needs with Anthropic (and Google for the voice) to answer you. Turn it off to hide Ami.',
        settingOn: 'On',
        settingOff: 'Off — Ami’s button is hidden',
        settingUnasked: 'Ami will ask for permission the first time you open it',
      },
      placeholder: 'Message Ami…',
      send: 'Send',
      editingHint: 'Editing your message — Ami will reply again from here',
      listening: 'Listening…',
      micUnavailable: 'Dictation not available in this browser',
      thinking: 'Ami is thinking…',
      emptyTitle: "Hi! I'm Ami 👋",
      emptyState: 'Ask me about your business or tell me what to add.',
      suggestion1: 'What jobs did I add this week?',
      suggestion2: 'Who worked yesterday?',
      suggestion3: 'Add a new job for today',
      draftTitle: 'Job draft',
      updateTitle: 'Job update',
      updated: 'Job updated',
      invoiceUpdateTitle: 'Invoice change',
      actionTitle: 'To confirm',
      done: 'Done',
      viewClient: 'View client',
      undone: 'Done, I undid it.',
      nothingToUndo: "I don't have a recent change to undo.",
      invoiceUpdated: 'Invoice updated',
      viewInvoice: 'View invoice',
      timeLabel: 'Time',
      allDayLabel: 'All day',
      confirm: 'Confirm',
      confirming: 'Creating…',
      created: 'Job created',
      viewJob: 'View job',
      unresolvedClient: 'No client match',
      errorMsg: "Ami couldn't respond. Try again.",
      clientLabel: 'Client',
      dateLabel: 'Date',
      hoursLabel: 'Hours',
      crewLabel: 'Crew',
      leadBadge: 'Lead',
      driverLabel: 'Driver',
      notesLabel: 'Notes',
      newChat: 'New conversation',
      callButton: 'Talk to Ami',
      callListening: "I'm listening…",
      callThinking: 'Thinking…',
      callSpeaking: 'Speaking…',
      callInterrupt: 'Speak or tap to interrupt',
      callThinkingHint: 'One moment — looking that up.',
      callConnecting: 'Connecting…',
      callEnd: 'End',
      callHint: 'Speak now · tap the mic to mute yourself',
      callMinimize: 'Minimize — keep talking while you use the app',
      callExpand: 'Open chat',
      callMute: 'Mute mic',
      liveMute: 'Mute',
      widgetToday: 'Today',
      widgetJobs: 'jobs',
      widgetDone: 'done',
      widgetNext: 'Next',
      widgetNoJobs: 'No jobs today',
      widgetUnassigned: 'no crew',
      widgetOverdue: 'overdue',
      widgetTalk: 'Talk to Ami',
      widgetMoney: 'Collections',
      widgetPaidMonth: 'collected this month',
      widgetOwed: 'overdue',
      widgetNoAccess: 'Owners and admins only',
      widgetOpenApp: 'Open Amixos to load',
      liveUnmute: 'Unmute',
      liveMuted: 'Muted',
      callUnmute: 'Unmute mic',
      callMuted: 'Muted · tap the mic to talk',
      callDraftHint: 'Draft ready — say "yes" to confirm or open the chat',
      statusLabel: 'Status',
      archivedLabel: 'Archive',
      archivedYes: 'Archived',
      archivedNo: 'Active',
      jobStatus: { scheduled: 'Scheduled', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled', other: '—' },
      callMicDenied: 'Ami needs microphone permission for the call.',
    },
    crewFinder: {
      openButton: 'Suggest crew',
      title: 'Suggested crew',
      subtitle: 'Nearest and available first',
      distanceMi: '{{n}} mi',
      noLocation: 'No location',
      basisCurrentJob: 'On current job',
      basisJob: 'From their job',
      basisHome: 'From home',
      freeOnDate: 'Free this day',
      busyNextFree: 'Busy — free {{date}}',
      busyNoFree: 'Busy',
      nearbyNote: 'Nearby: {{miles}} mi on {{day}}',
      add: 'Add',
      added: 'Added',
      scheduleThatDay: 'Schedule {{day}}',
      geocoding: 'Locating employees…',
      needsAddresses: '{{n}} without address',
      targetNoCoords: 'This job has no location (add an address or client).',
      empty: 'No employees to suggest',
      offline: 'Offline — can\'t suggest',
      close: 'Close',
    },
    reports: {
      payroll: {
        title: 'Payroll',
        subtitle: 'Hours and pay per worker',
        entry: 'Payroll',
        prevPeriod: 'Previous period',
        pickPeriod: 'Choose pay period',
        currentPeriod: 'Current',
        olderPeriods: 'Show older periods',
        nextPeriod: 'Next period',
        freqLabel: 'Frequency',
        freqWeekly: 'Weekly',
        freqCustom: 'Custom',
        customDaysLabel: 'Days per period (e.g. 3)',
        settingsTitle: 'Payroll settings',
        componentsHeading: 'Pay components',
        otEnable: 'Pay overtime',
        otThresholdLabel: 'Regular hours per week',
        otMultiplierLabel: 'Multiplier (e.g. 1.5)',
        otEligibleHeading: 'Who gets overtime',
        otEligibleHint: 'Hourly workers only. Changes save instantly.',
        driverHeading: 'Driver pay',
        driverSame: 'Same rate',
        driverRate: 'Hourly rate',
        driverFlat: 'Flat per trip',
        driverRateLabel: 'Rate per driven hour ($)',
        driverFlatLabel: 'Amount per trip ($)',
        formulaHeading: 'Pay calculation',
        formulaStandardHint: 'Standard calculation: hours × rate, plus overtime and driver pay.',
        formulaCreate: 'Create custom formula',
        formulaRemove: 'Use standard calculation',
        formulaBuildHint: 'The formula computes gross pay for hourly workers. Tap a chip to remove it.',
        formulaEmpty: 'Tap variables, operators and numbers to build the formula.',
        formulaInvalid: 'Incomplete formula — check parentheses and operators.',
        formulaVarsHeading: 'Variables',
        formulaEmpFieldsHeading: 'Team fields',
        formulaJobFieldsHeading: 'Job fields',
        formulaJobFieldHint: 'Job fields are summed across each worker\'s jobs in the period.',
        formulaNumberPlaceholder: 'Number',
        formulaAddNumber: 'Add',
        formulaClear: 'Clear all',
        formulaVarNames: {
          pay_rate: 'Pay rate',
          worked_hours: 'Worked hours',
          driven_hours: 'Driven hours',
          total_hours: 'Total hours',
          normal_hours: 'Normal hours',
          overtime_hours: 'Overtime hours',
          normal_pay: 'Normal pay',
          overtime_pay: 'Overtime pay',
          driver_pay: 'Driver pay',
          standard_pay: 'Standard pay',
        },
        formulaVarDescs: {
          pay_rate: 'The worker\'s rate based on their pay type (hourly, daily or salary).',
          worked_hours: 'Work hours in the period: logged timesheets + total hours of jobs they\'re assigned to.',
          driven_hours: 'Driving hours in the period: driver hours of jobs where they\'re listed as a driver.',
          total_hours: 'Worked hours + driven hours.',
          normal_hours: 'Hours up to the overtime threshold (e.g. 40 per week, scaled to the period). If the worker doesn\'t have overtime enabled, this is all their hours.',
          overtime_hours: 'Hours above the threshold. 0 if the worker doesn\'t have overtime enabled.',
          normal_pay: 'Normal hours × rate. Excludes overtime and driver pay.',
          overtime_pay: 'Overtime hours × rate × multiplier (e.g. 1.5). 0 when it doesn\'t apply.',
          driver_pay: 'Driver pay per the chosen mode (rate per driven hour or amount per trip). 0 in "same rate" mode.',
          standard_pay: 'The full standard calculation: normal pay + overtime pay + driver pay.',
        },
        formulaEcfDesc: 'Uses this field\'s value from the worker\'s record.',
        formulaJcfDesc: 'Sums this field across the worker\'s jobs in the period.',
        formulaEcfMatchDesc: '1 if the worker\'s field has this answer, 0 otherwise.',
        formulaJcfCountDesc: 'Counts the worker\'s jobs in the period where this field has this answer.',
        historyTitle: 'Payment history',
        historyEmpty: 'No payments recorded yet. Mark someone as paid and it will be saved here.',
        historyBonus: 'Bonus',
        historySearchPlaceholder: 'Search name, check or amount…',
        historyNoResults: 'No results for this search.',
        historyFrom: 'From',
        historyTo: 'To',
        historySelect: 'Select',
        historyCancelSelect: 'Cancel',
        historySelectedCount: '{{count}} selected',
        historyDeleteBtn: 'Delete',
        historyDeleteConfirm: 'Delete {{count}} payment(s) from history? This cannot be undone.',
        historyTotalLabel: 'Shown total',
        historyPaymentsCount: '{{count}} payments',
        compare: { btn: 'Compare', list: 'Payments', all: 'Everyone', monthly: 'Monthly', yearly: 'Yearly', vsPrevMonth: 'vs last month', vsPrevYear: 'vs last year', yearTotal: 'Year total', empty: 'No saved payments yet.', searchWorker: 'Search worker…', noMatch: 'No matches', byPeriod: 'By pay period', vsPrevPeriod: 'vs last period', difference: 'Difference', workers: 'workers', maxWorkers: 'Up to {{n}} workers', done: 'Done', mismatch: "Don't match", total: 'Total', diffHint: 'highest − lowest between workers' },
        historyPresets: {
          thisPeriod: 'This pay period',
          lastPeriod: 'Last pay period',
          thisWeek: 'This week',
          lastWeek: 'Last week',
          last2Weeks: 'Last 2 weeks',
          thisMonth: 'This month',
          lastMonth: 'Last month',
          thisYear: 'This year',
          lastYear: 'Last year',
        },
        amountLabel: 'Amount to pay',
        partialLabel: 'Partial',
        hoursCoveredLabel: 'Hours this payment covers',
        alreadyPaidLabel: 'Previous payments',
        paidSoFarLabel: 'Paid',
        paidTag: 'paid',
        paidDiffersNote: 'The amount paid does not match this period\'s calculation.',
        manualPayBtn: 'Record payment',
        manualWorkerLabel: 'Employee',
        manualSelectWorker: 'Select employee',
        manualPeriodLabel: 'Pay period',
        paidOnLabel: 'Paid on',
        unpaidBannerOne: '{{period}}: 1 worker earned pay but no payment is recorded',
        unpaidBannerMany: '{{period}}: {{count}} workers earned pay but no payment is recorded',
        unpaidReview: 'Review',
        unpaidMore: '+{{count}} more periods',
        unpaidSummaryOne: '1 past pay period has unrecorded pay',
        unpaidSummaryMany: '{{count}} past pay periods have unrecorded pay',
        clearPaymentsLabel: 'Void all payments',
        clearPaymentsConfirm: 'Void all payments for {{name}} in this period? They stay in Payment history marked as voided.',
        totalPending: 'Pending to pay',
        ofTotal: 'of {{total}}',
        bonusLabel: 'Bonus (optional)',
        loanTitle: 'Loan',
        loanOwed: 'owed',
        loanDeductLabel: 'Deduct from this check',
        loanNetToPay: 'Net to pay',
        deductBtn: 'Deduct',
        deductAmountLabel: 'Amount to deduct',
        deductReasonPlaceholder: 'Reason (e.g. cash advance)',
        deductReasonDefault: 'Cash advance',
        addBtn: 'Add',
        addAmountLabel: 'Amount to add',
        addReasonPlaceholder: 'Reason (e.g. paid a worker $200 cash)',
        adjustDeducted: '−{{amount}} deducted',
        adjustAdded: '+{{amount}} added',
        loanNoteFromCheckNum: 'Deducted from check #{{n}}',
        loanNoteFromCheck: 'Deducted from check',
        loanNoteFromWire: 'Deducted from wire',
        loanNoteFromCash: 'Deducted from cash payment',
        addLoanBtn: 'Add loan',
        loanAmountPlaceholder: 'Loan amount',
        loanNotePlaceholder: 'Note (optional)',
        loanViewBtn: 'View loans',
        loanHistoryTitle: 'Loans',
        loanDateLabel: 'Date',
        loanGivenLabel: 'Loan',
        loanPaymentLabel: 'Payment',
        loanEmpty: 'No loan entries yet',
        loanDeleteConfirm: 'Delete this entry?',
        loanNewTitle: 'New loan',
        loanEditTitle: 'Edit entry',
        loanSaveBtn: 'Save',
        loanSearchPlaceholder: 'Search worker…',
        loanNoWorkerFound: 'No worker found',
        loanPickHint: 'Tap a worker to view or add a loan',
        recordPaymentBtn: 'Record payment',
        loanPaymentNewTitle: 'Record payment',
        loanPickTitle: 'Select worker',
        otShort: 'OT',
        driveShort: 'driving',
        freqBiweekly: 'Biweekly',
        freqMonthly: 'Monthly',
        anchorLabel: 'Pay start date',
        anchorHint: 'Pay periods are calculated from this date.',
        colWorker: 'Worker',
        colHours: 'Hours',
        colPay: 'Pay',
        totalHours: 'Total hours',
        totalPay: 'Total pay',
        paidSummary: '{{paid}} of {{total}} paid',
        markPaid: 'Mark paid',
        paidBadge: 'Paid',
        undo: 'Undo',
        methodHeading: 'Payment method',
        methodCash: 'Cash',
        methodCheck: 'Check',
        methodWire: 'Wire',
        checkNumberLabel: 'Check number',
        checkNumberPlaceholder: 'Optional',
        confirmBtn: 'Confirm',
        saveBtn: 'Save changes',
        removePayment: 'Remove payment',
        voidPayment: 'Void payment',
        voidConfirm: 'Void this payment? {{name}} · {{amount}}{{check}}. It stays in Payment history marked as voided and stops counting toward totals.',
        voidedTag: 'Voided',
        voidedOn: 'Voided on {{date}}',
        checkPrefix: 'Check #',
        empty: 'No workers with hours.',
        breakdownHours: 'Hours breakdown',
        hoursWorked: 'Worked',
        hoursDriven: 'Driven',
        hoursLogged: 'Logged',
        projectsHeading: 'Jobs',
        untitledJob: 'Untitled job',
        noBreakdown: 'No hours this period.',
      },
      title: 'Reports',
      subtitle: 'Analyze your business performance',
      ranges: {
        month: 'This month',
        last_month: 'Last month',
        quarter: 'Last 3 months',
        half: 'Last 6 months',
        year: 'This year',
        last_year: 'Last year',
        all: 'All time',
      },
      customRange: 'Custom',
      kpis: {
        revenueCollected: 'Billed & paid',
        pendingToCollect: 'Pending to collect',
        avgJobValue: 'Avg. job value',
        hoursLogged: 'Hours logged',
        paidInvoicesCountSingle: '{{count}} paid invoice',
        paidInvoicesCountPlural: '{{count}} paid invoices',
        noPaidInvoices: 'No paid invoices',
        overdueSuffix: '{{amount}} overdue',
        completedJobsCount: '{{count}} completed jobs',
        estPayrollSub: 'Est. payroll: {{amount}}',
        payroll: 'Estimated payroll',
        payrollWorkersSub: '{{count}} workers',
        grossMargin: 'Gross margin est.',
        grossMarginSub: '{{percent}}% margin',
      },
      sections: {
        revenueByMonth: 'Revenue by month',
        invoiceStatus: 'Invoice status',
        jobsByStatus: 'Jobs by status',
        hoursByEmployee: 'Hours by employee',
        newClients: 'New clients',
        financialSummary: 'Financial summary',
        inventory: 'Inventory',
      },
      chart: {
        revenueSeries: 'Revenue',
        jobsSeries: 'Jobs',
      },
      empty: {
        revenue: 'No revenue data for this period.',
        invoices: 'No invoices in this period.',
        jobs: 'No jobs in this period.',
        hours: 'No hours logged in this period.',
      },
      pieStatuses: {
        paid: 'Paid',
        sent: 'Sent',
        draft: 'Draft',
        overdue: 'Overdue',
        cancelled: 'Cancelled',
      },
      invoicePie: {
        total: 'Total',
      },
      jobsBreakdown: {
        seriesName: 'Jobs',
        totalJobs: 'Total jobs',
        completionRate: 'Completion rate',
      },
      employees: {
        hoursSuffix: '{{hours}}h',
        totalEstimatedPayroll: 'Total estimated payroll',
        manualWorker: 'Manual',
      },
      byLocation: {
        title: 'By location',
        jobs: 'jobs',
        unassigned: 'No location',
      },
      newClientsBlock: {
        newCount: 'new clients',
        totalAccumulated: '{{count}} total accumulated',
      },
      financial: {
        revenueCollected: 'Billed & paid',
        pending: 'Outstanding',
        overdue: 'Overdue',
        estPayroll: 'Estimated payroll',
        grossMarginEst: 'Gross margin est.',
      },
      inventoryBlock: {
        totalValueLabel: 'total inventory value',
        totalItems: 'Total items',
        lowStock: 'Low stock',
        outOfStock: 'Out of stock',
      },
    },
    files: {
      title: 'Files',
      subtitle: 'Manuals and documents for your team',
      empty: 'No files yet',
      emptyHint: 'Ask your office to upload manuals and documents.',
      newCategory: 'New category',
      newSection: 'New section',
      addEntry: 'Add file',
      categoryNameLabel: 'Category name',
      categoryNamePlaceholder: 'e.g. Manuals, Safety, Contracts',
      sectionNameLabel: 'Section name',
      sectionNamePlaceholder: 'e.g. Tractors, Pumps',
      entryTitleLabel: 'Title',
      entryTitlePlaceholder: 'e.g. Operator manual',
      crewVisibleLabel: 'Visible to the team',
      crewVisibleHint: 'When off, only the office sees this category.',
      officeOnlyBadge: 'Office only',
      crewBadge: 'Team',
      kindFile: 'Upload file',
      kindLink: 'Paste link',
      uploadBtn: 'Upload',
      uploading: 'Uploading…',
      chooseFile: 'Choose file',
      linkUrlLabel: 'Link',
      linkUrlPlaceholder: 'https://… (Drive, Dropbox, YouTube)',
      linkBadge: 'Link',
      listView: 'View as list',
      gridView: 'View as grid',
      coverLabel: 'Cover',
      coverAdd: 'Add cover',
      coverChange: 'Change',
      coverRemove: 'Remove',
      coverLinkNote: 'Links do not get an automatic cover. Upload an image to see one in the grid.',
      coverFileNote: 'Generated from the PDF\'s first page. Upload an image only if you want a different one.',
      coverUploading: 'Uploading cover...',
      coverPaste: 'Paste copied photo',
      selectButton: 'Select',
      folderCoverNote: 'Pick an image for this folder. Without one, the icon is shown.',
      coverDragHint: 'Drag the image to choose which part shows.',
      openBtn: 'Open',
      noSections: 'No sections yet',
      noEntries: 'No files yet',
      deleteCategoryConfirm: 'Delete this category and everything in it?',
      deleteSectionConfirm: 'Delete this section and its files?',
      deleteEntryConfirm: 'Delete this file?',
      tooBig: 'File exceeds the 50 MB limit. Use a link instead.',
      sectionsCount: '{{count}} sections',
      filesCount: '{{count}} files',
      selectedCount: '{{count}} selected',
      moveBtn: 'Move',
      moveTitle: 'Move to…',
      moveHere: 'Move here',
      moveFolderTitle: 'Move folder to…',
      moveHint: 'Tap a folder to move there · ›  to open it',
      itemsOne: '1 item',
      itemsMany: '{{count}} items',
      itemsEmpty: 'Empty',
      selectPrompt: 'Select files or folders to move',
      newFolder: 'New folder',
      folderNameLabel: 'Folder name',
      folderNamePlaceholder: 'e.g. Tractors, Corner, Manuals',
      deleteFolderConfirm: 'Delete this folder and everything in it?',
      emptyFolder: 'This folder is empty',
      visibilityLabel: 'Visibility',
      visInherit: 'Inherit',
      clearSelectionBtn: 'Clear selection', goUpBtn: 'Go up one level',
    },
    dateLocale: 'en-US',
  },
};
