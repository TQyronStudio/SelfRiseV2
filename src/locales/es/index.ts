import { TranslationKeys } from '../../types/i18n';

/**
 * Spanish (Español) Translations
 *
 * Status: COMPLETE
 * Coverage: 100% - All user-facing text translated
 *
 * Translation Strategy:
 * - Informal "tú" form for friendly tone
 * - Motivational and encouraging language throughout
 * - Tutorial content falls back to English (onboarding UI elements translated)
 */

const es: Partial<TranslationKeys> = {
  // Navigation
  tabs: {
    home: 'Inicio',
    habits: 'Hábitos',
    journal: 'Mi Diario',
    goals: 'Metas',
    achievements: 'Logros',
    settings: 'Ajustes',
  },

  // Home screen
  home: {
    forYou: {
      title: 'Para ti',
      write: 'Escríbelo',
      another: 'Otra sugerencia',
      position: '{{index}} de {{count}}',
    },
    insights: {
      title: 'Lo que destaca',
      period_one: 'La última semana',
      period_other: 'Últimas {{count}} semanas',
      trendUp_one: '{{count}} punto más',
      trendUp_other: '{{count}} puntos más',
      trendUpText: 'Cumples más de lo que planeas que en las dos semanas anteriores.',
      strongest: 'Tu hábito más sólido',
      strongestText: '{{name}} — {{rate}} % de lo que planeaste.',
      focus: 'Vale la pena revisarlo',
      focusText: '{{name}} va al {{rate}} %. Un horario más ligero podría ayudar.',
    },
    stats: {
      title: 'Tus hábitos',
      periodDays_one: '{{count}} día',
      periodDays_other: '{{count}} días',
      periodYear: 'Año',
      sameAsWeek: 'Igual que la semana anterior',
      betterThanWeek_one: '{{count}} punto más que la semana anterior',
      betterThanWeek_other: '{{count}} puntos más que la semana anterior',
      lowerThanWeek_one: '{{count}} punto menos que la semana anterior',
      lowerThanWeek_other: '{{count}} puntos menos que la semana anterior',
      sameAsDays: 'Igual que los {{days}} días anteriores',
      betterThanDays_one: '{{count}} punto más que los {{days}} días anteriores',
      betterThanDays_other: '{{count}} puntos más que los {{days}} días anteriores',
      lowerThanDays_one: '{{count}} punto menos que los {{days}} días anteriores',
      lowerThanDays_other: '{{count}} puntos menos que los {{days}} días anteriores',
      completed: 'Completados',
      ofPlanned: '{{done}} de {{planned}}',
      bonusCount_one: '{{count}} extra',
      bonusCount_other: '{{count}} extras',
      restDay: 'Nada programado',
      activeDays_one: '{{active}} de {{count}} día activo',
      activeDays_other: '{{active}} de {{count}} días activos',
      less: 'Menos',
      more: 'Más',
    },
    journalCard: {
      frozen: 'Racha congelada',
      warming: 'Calentándose…',
      entriesToday: '{{count}} de {{goal}} entradas hoy',
      writeEntry: 'Escribir una entrada',
    },
    hero: {
      encouragement: {
        allDone: 'Todo hecho por hoy. ¡Qué orgullo!',
        freshStart: 'Un nuevo comienzo. Elige un pequeño paso.',
        remaining_one: 'Solo queda uno. Tú puedes.',
        remaining_other: 'Quedan {{count}}. Tú puedes.',
      },
      habitsDone_one: '{{done}} de {{count}} hábito completado',
      habitsDone_other: '{{done}} de {{count}} hábitos completados',
      arcHint: 'Toca o desliza a lo largo del arco',
      markerDone: 'Hecho hoy',
      markerOpen: 'Pendiente',
      xpToday: '+{{xp}} XP hoy',
      xpTodayLost: '−{{xp}} XP hoy',
      nothingPlanned: 'Hoy no hay nada programado. Disfruta del día libre.',
    },
    subline: 'Un pequeño paso al día.',
    greeting: {
      morning: 'Buenos días',
      afternoon: 'Buenas tardes',
      evening: 'Buenas noches',
    },
    title: '¡Hola de nuevo!',
    journalStreak: 'Mi Racha de Diario',
    habitStatistics: 'Estadísticas de Hábitos',
    weeklyProgress: 'Progreso Semanal',
    monthlyProgress: 'Progreso Mensual',
    dayDetail: 'Detalle del Día',
    // Streak display
    day: 'día',
    days: 'días',
    frozen: 'congelada',
    streakActive: 'Racha activa',
    startToday: 'Comenzar hoy',
    bestStreak: 'Mejor',
    canRecover: 'Recuperar con anuncio',
    streakFrozen: 'Racha Congelada - Calienta para Continuar ❄️🔥',
    streakFrozenTap_one: '❄️ Racha Congelada: {{count}} día - Toca para calentar',
    streakFrozenTap_other: '❄️ Racha Congelada: {{count}} días - Toca para calentar',
    // Streak visualization
    recentActivity: 'Actividad Reciente',
    completed: 'Completado',
    bonus: 'Bonus',
    today: 'Hoy',
    // Streak history graph
    journalHistory: 'Mi Historial de Diario',
    last30Days: 'Últimos 30 días - entradas por día',
    todayCount: 'Hoy',
    peakDay: 'Día Pico',
    completeDays: 'Completo',
    bonusDays: 'Bonus',
    // Habit Statistics Dashboard
    habitStats: {
      weeklyChart: 'Finalización Semanal de Hábitos',
      monthlyOverview: 'Resumen Mensual',
      performanceIndicators: 'Rendimiento',
      trendAnalysis: 'Tendencias - Hábitos',
      totalHabits: 'Hábitos Totales',
      activeHabits: 'Hábitos Activos',
      completedToday: 'Completados Hoy',
      weeklyAverage: 'Promedio Semanal',
      monthlyAverage: 'Promedio Mensual',
      bestDay: 'Mejor día',
      improvingTrend: 'Tendencia al alza',
      decliningTrend: 'Tendencia a la baja',
      steadyProgress: 'Progreso estable',
      noData: 'No hay datos de hábitos disponibles',
      chartToggle: 'Vista',
      week: 'Semana',
      month: 'Mes',
    },
    // Streak sharing
    shareStreak: 'Compartir Mi Racha',
    shareSubtitle: '¡Muestra tu viaje en el diario!',
    sharePreview: 'Vista Previa del Mensaje',
    copyText: 'Copiar Texto',
    shareNow: 'Compartir Ahora',
    sharing: 'Compartiendo...',
    shareTitle: 'Mi Racha de Diario',
    shareStreakText: '¡Tengo una racha de {{current}} días escribiendo en mi diario! 🔥',
    shareBestStreak: 'Mi mejor racha: {{best}} días',
    shareBadges: 'Logros',
    shareAppPromo: '#Diario #SelfRise #CrecimientoPersonal',
    copiedToClipboard: '¡Copiado al portapapeles!',
    shareError: 'Error al compartir. Por favor, inténtalo de nuevo.',
    copyError: 'Error al copiar. Por favor, inténtalo de nuevo.',
    todayHabits: 'Hábitos de hoy',
    // Daily Quote
    dailyQuote: 'Inspiración diaria',
    quoteCategories: {
      motivation: 'Motivación',
      gratitude: 'Gratitud',
      habits: 'Hábitos',
      goals: 'Metas',
      achievement: 'Logro',
      level: 'Nivel',
      streak: 'Racha',
      consistency: 'Consistencia',
      growth: 'Crecimiento',
    },
    // Personalized Recommendations
    recommendations: 'Para Ti',
    noRecommendations: '¡Buen trabajo! Estás al día con todo.',
    journalPrompt: 'Prueba esta sugerencia',
    // Recommendation Card Content
    recommendationCards: {
      habits: {
        adjustSchedule: {
          title: 'Ajustar horario',
          description: '{{habitName}} muestra {{completionRate}}% de cumplimiento. Considera reducir la frecuencia.',
          action: 'Ajustar horario',
        },
        levelUp: {
          title: 'Subir de Nivel',
          description: '¡Estás arrasando con {{habitName}} al {{completionRate}}%! ¿Listo para un nuevo desafío?',
          action: 'Añadir desafío',
        },
        addNewHabit: {
          title: 'Añadir un nuevo hábito',
          description: '¡Lo estás haciendo genial con los hábitos existentes! {{successfulDays}} son tus días más fuertes.',
          action: 'Crear hábito',
        },
      },
      journal: {
        buildStreak: {
          title: 'Construye tu racha',
          description: 'El diario regular desarrolla la atención plena. Comienza con solo 3 entradas hoy.',
          prompt: '¿Qué te hizo sonreír hoy?',
        },
        onFire: {
          title: '¡Estás en Racha!',
          description: 'Tu consistencia en el diario es impresionante. ¡Mantén el impulso!',
          prompt: 'Reflexiona sobre cómo el diario ha impactado tu mentalidad esta semana.',
        },
        trySelfPraise: {
          title: 'Prueba el autoelogio',
          description: 'Equilibra la gratitud con el autoreconocimiento. ¿Qué hiciste bien hoy?',
          prompt: '¿Qué cualidad personal te ayudó a tener éxito hoy?',
        },
      },
      goals: {
        startProgress: {
          title: 'Empieza a avanzar',
          description: '{{goalTitle}} necesita atención. ¡Empieza a hacer progreso!',
          action: 'Registrar progreso',
        },
        almostThere: {
          title: '¡Casi lo logras!',
          description: '{{goalTitle}} está {{progressPercent}}% completado. ¡Dale el empujón final!',
          action: 'Empujón final',
        },
        timelineCheck: {
          title: 'Revisión de plazos',
          description_one: '{{goalTitle}} puede necesitar ajuste de plazos. {{count}} día restante.',
          description_other: '{{goalTitle}} puede necesitar ajuste de plazos. {{count}} días restantes.',
          action: 'Ajustar plazos',
        },
        setNewGoal: {
          title: 'Establecer nueva meta',
          description: 'Las metas proporcionan dirección y motivación. ¿Qué te gustaría lograr?',
          action: 'Crear meta',
        },
      },
    },
    // Home Customization
    customization: {
      hint: 'Arrastra para cambiar el orden. Tu día siempre queda arriba.',
      title: 'Personalizar Inicio',
      components: 'Componentes de Inicio',
      componentsDescription: 'Elige qué secciones mostrar en tu pantalla de inicio',
      order: 'Posición {{order}}',
      actions: 'Acciones',
      resetToDefaults: 'Restaurar valores predeterminados',
      resetTitle: 'Restaurar Diseño de Inicio',
      resetMessage: 'Esto restaurará el diseño de pantalla de inicio predeterminado. ¿Estás seguro?',
      errors: {
        visibilityFailed: 'Tu cambio en Inicio no se guardó.',
      },
      componentNames: {
        xpProgressBar: 'Progreso de XP',
        xpMultiplier: 'Multiplicador de XP',
        journalStreak: 'Racha del diario',
        quickActions: 'Acciones rápidas',
        recommendations: 'Para Ti',
        streakHistory: 'Historial de Rachas',
        habitStats: 'Estadísticas de Hábitos',
        habitPerformance: 'Rendimiento',
        habitTrends: 'Tendencias',
        monthlyChallenges: 'Desafío mensual',
      },
    },
    // Habit Performance Indicators
    habitPerformance: {
      noHabitsDescription: 'Añade hábitos para ver indicadores de rendimiento',
      vsLastWeek: 'vs. {{percent}}% la semana pasada',
      thisWeek: 'Esta Semana',
      buildingHabit: '{{name}} (en construcción)',
      monthlyFocus: 'Enfoque de {{month}}',
    },
    // Habit Trend Analysis
    habitTrends: {
      noDataDescription: 'Completa hábitos durante algunas semanas para ver el análisis de tendencias',
      overallProgress: '🚀 Progreso General',
      improvedByPercent: 'Mejorado en {{percent}}% durante 4 semanas. ¡Sigue así!',
      needsAttention: '⚠️ Necesita Atención',
      droppedByPercent: 'Bajó {{percent}}% recientemente. Revisa tu rutina.',
      steadyProgress: '📈 Progreso Constante',
      consistencyStable: 'Consistencia estable en {{percent}}% promedio.',
      buildingNewHabits: '🌱 Construyendo Nuevos Hábitos',
      newHabitsProgress: '¡{{completions}} en {{habits}}! ¡Excelente comienzo!',
      newHabitsCompletions_one: '{{count}} finalización',
      newHabitsCompletions_other: '{{count}} finalizaciones',
      newHabitsCount_one: '{{count}} nuevo hábito',
      newHabitsCount_other: '{{count}} nuevos hábitos',
      earlyMomentum: '🚀 Impulso Inicial',
      earlyMomentumDescription: '{{percent}}% tasa promedio de finalización en hábitos en construcción. ¡Estás estableciendo patrones fuertes!',
      starPerformer: '🏆 Mejor Rendimiento',
      streakChampions: '🔥 Campeones de Rachas',
      streakChampionsDescription_one: '¡{{count}} hábito con rachas de 7+ días!',
      streakChampionsDescription_other: '¡{{count}} hábitos con rachas de 7+ días!',
      excellentWeek: '🎯 Excelente Semana',
      excellentWeekDescription: '{{percent}}% de finalización esta semana. ¡Increíble!',
      last4Weeks: 'Últimas 4 semanas',
    },
    // Monthly Habit Overview
    monthlyOverview: {
      title: 'Últimos 30 Días',
      activeDays: '{{active}}/{{total}} días activos',
      perActiveDay: 'por día activo',
      dailyProgress: 'Progreso Diario (Últimos 30 Días)',
      topPerformer: '🏆 Mejor Rendimiento',
      needsFocus: '💪 Necesita Enfoque',
      greatMonth: '¡Excelente mes! Sigue con el gran trabajo.',
      reviewHabits: 'Considera revisar tus hábitos y metas.',
      noDataDescription: 'Añade algunos hábitos para ver tu resumen mensual',
    },
    // XP Multiplier Section
    xpMultiplier: {
      sectionTitle: '⚡ Multiplicador de XP',
      activeTitle: '¡{{multiplier}}x XP Activo! {{time}}',
      harmonyReward: 'Recompensa de Racha de Armonía',
      multiplierActive: 'Multiplicador Activo',
      activeDescription: 'Todas las ganancias de XP se multiplican por {{multiplier}} mientras este multiplicador está activo',
      harmonyStreak: 'Racha de Armonía: {{current}}/7',
      readyToActivate: '¡Listo para activar 2x XP!',
      moreDays_one: '{{count}} día más para 2x XP',
      moreDays_other: '{{count}} días más para 2x XP',
      activateButton: 'Activar 2x XP',
      timeRemaining: {
        hoursMinutes: '({{hours}}h {{minutes}}m restantes)',
        hoursOnly: '({{hours}}h restantes)',
        minutesOnly: '({{minutes}}m restantes)',
        secondsOnly: '({{seconds}}s restantes)',
      },
    },
    // Monthly 30 Day Chart
    monthly30Day: {
      title30: 'Finalización de los Últimos 30 Días',
      titleCustom: 'Finalización de los Últimos {{days}} Días',
      completionRate: '{{completed}}/{{total}} ({{percent}}%)',
      bonus: '{{count}} bonus',
      completed: 'Completado',
      missed: 'Perdido',
      bonusLabel: 'Bonus',
    },
    // Weekly Habit Chart
    weeklyChart: {
      title7: 'Finalización de los Últimos 7 Días',
      titleCustom: 'Finalización de los Últimos {{days}} Días',
      completionRate: '{{completed}}/{{total}} ({{percent}}%)',
      bonus: '{{count}} bonus',
      completed: 'Completado',
      missed: 'Perdido',
      bonusLabel: 'Bonus',
    },
    // Quick Actions
    quickActionsTitle: 'Acciones Rápidas',
    quickActions: {
      addHabit: 'Añadir hábito',
      gratitude: 'Gratitud',
      selfPraise: 'Autoelogio',
      addGoal: 'Añadir meta',
    },
    // Yearly Habit Overview
    yearlyOverview: {
      title365: 'Resumen de los Últimos 365 Días',
      titleCustom: 'Resumen de los Últimos {{days}} Días',
      activeDays: '{{active}}/{{total}} días activos',
      yearlyAverage: 'Promedio Anual',
      dailyAverage: 'Promedio Diario',
      perActiveDay: 'por día activo',
      excellentYear: '🔥 Excelente Año',
      excellentYearDescription: '¡Rendimiento anual sobresaliente! Sigue así.',
      roomForImprovement: '📈 Margen de Mejora',
      noDataDescription: 'Añade algunos hábitos para ver tu resumen anual',
      loading: 'Cargando estadísticas anuales...',
    },
    // Habit Stats Dashboard
    habitStatsDashboard: {
      week: 'Semana',
      month: 'Mes',
      year: 'Año',
    },
    // Premium Trophy Icon
    premiumTrophy: {
      label: 'Trofeos',
    },
    // Screen labels
    streakHistoryLoading: 'Cargando...',
    // Level Progress
    yourProgress: 'Tu Progreso',
    currentLevelSummary: 'Actualmente estás en el nivel {{currentLevel}} de 100 niveles',
    keepEarningXp: '¡Sigue ganando XP para desbloquear niveles superiores!',
    // Habit Feedback Messages (from habitCalculations.ts)
    habitFeedback: {
      buildingMomentum: {
        title: '🌱 Construyendo Impulso',
        description: '¡Gran comienzo con {{habitName}}! Sigue así para establecer el patrón.',
      },
      excellentEarlyProgress: {
        title: '🚀 Excelente Progreso Inicial',
        description: '¡{{completionRate}}% de cumplimiento! Estás construyendo una base sólida.',
      },
      goodEarlyPattern: {
        title: '📈 Buen Patrón Inicial',
        description: '{{completionRate}}% de cumplimiento. ¡Vas por buen camino!',
      },
      earlyLearningPhase: {
        title: '💪 Fase de Aprendizaje Inicial',
        description: '{{completionRate}}% de cumplimiento. ¡Cada paso cuenta al construir hábitos!',
      },
      exceptionalPerformance: {
        title: '⭐ Rendimiento Excepcional',
        description: '¡{{completionRate}}% de tasa de cumplimiento! Tu dedicación a {{habitName}} es extraordinaria.',
      },
      outstandingPerformance: {
        title: '🏆 Rendimiento Sobresaliente',
        description: '{{completionRate}}% de cumplimiento con esfuerzo extra. ¡Excelente constancia!',
      },
      strongConsistency: {
        title: '✅ Fuerte Constancia',
        description: '{{completionRate}}% de tasa de cumplimiento. ¡Bien hecho manteniendo {{habitName}}!',
      },
      steadyProgress: {
        title: '📊 Progreso Constante',
        description: '{{completionRate}}% de cumplimiento. Considera pequeños ajustes para mejorar la constancia.',
      },
      focusOpportunity: {
        title: '💪 Oportunidad de Enfoque',
        description: '{{completionRate}}% de cumplimiento para {{habitName}}. Intenta dividirlo en pasos más pequeños.',
      },
      progressTracking: {
        title: '📈 Seguimiento de Progreso',
        description: '{{completionRate}}% de tasa de cumplimiento.',
      },
    },
  } as any,

  // Levels & Navigation screens
  screens: {
    levelOverview: 'Descripción General de Niveles',
    levelsLoading: 'Cargando niveles...',
    goBack: 'Atrás',
    howItWorks: 'Como funciona SelfRise',
    backNavigation: 'Inicio',
    habitStats: {
      activeHabits: 'Hábitos Activos',
      inactiveHabits: 'Hábitos Inactivos',
      noHabitsFound: 'No se encontraron hábitos',
      noHabitsSubtext: 'Crea algunos hábitos primero para ver sus estadísticas',
    },
    goalStats: {
      loading: 'Cargando...',
    },
    trophyRoom: {
      title: 'Sala de Trofeos',
    },
  },

  // Common labels
  common: {
    locale: 'es-ES',
    ok: 'OK',
    cancel: 'Cancelar',
    save: 'Guardar',
    saving: 'Guardando...',
    edit: 'Editar',
    delete: 'Eliminar',
    retry: 'Reintentar',
    tryAgain: 'Reintentar',
    add: 'Añadir',
    create: 'Crear',
    update: 'Actualizar',
    confirm: 'Confirmar',
    confirmAction: 'Confirmar acción',
    error: 'Error',
    success: 'Éxito',
    done: 'Hecho',
    back: 'Atrás',
    next: 'Siguiente',
    skip: 'Saltar',
    close: 'Cerrar',
    continue: 'Continuar',
    yes: 'Sí',
    no: 'No',
    copy: 'Copiar',
    share: 'Compartir',
    startFresh: 'Empezar de nuevo',
    level: 'Nivel',
    totalXP: 'XP Total',
    achievements: 'Logros',
    category: 'Categoría',
    rarity: 'Rareza',
    xpReward: 'Recompensa XP',
    // Uppercase labels for celebration badges
    dayUppercase: 'DÍA',
    daysUppercase: 'DÍAS',
    bonusUppercase: 'BONO',
    bonusesUppercase: 'BONOS',
    levelUppercase: 'NIVEL',
    createdLabel: 'Creado',
    daysCount: '{{count}} días',
    completed: '{{completed}} de {{total}} completado',
    loading: {
      default: 'Cargando...',
      levels: 'Cargando niveles...',
      habits: 'Cargando hábitos...',
      progress: 'Cargando progreso...',
    },
    dates: {
      today: 'Hoy',
      yesterday: 'Ayer',
      tomorrow: 'Mañana',
      nextDay: 'Próximo {{dayName}}',
      lastDay: 'Pasado {{dayName}}',
    },
    modals: {
      errorTitle: 'Error',
      confirmTitle: 'Confirmar Acción',
      confirm: 'Confirmar',
      closeButton: 'Cerrar',
    },
    errors: {
      goals: {
        failedToSave: 'No se pudo guardar el objetivo',
        failedToDelete: 'No se pudo eliminar el objetivo',
        failedToReorder: 'No se pudieron reordenar los objetivos',
        failedToAddProgress: 'No se pudo agregar el progreso',
        failedToDeleteProgress: 'No se pudo eliminar el progreso',
        noProgressData: 'Sin datos de progreso aún. Agregue algo de progreso para ver estadísticas.',
      },
      habits: {
        failedToSave: 'No se pudo guardar el hábito',
        failedToDelete: 'No se pudo eliminar el hábito',
        failedToUpdate: 'No se pudo actualizar el hábito',
        failedToReorder: 'No se pudieron reordenar los hábitos',
        failedToToggleCompletion: 'No se pudo cambiar la finalización',
        loadingHabits: 'Cargando hábitos...',
        activeHabits: 'Hábitos Activos',
        inactiveHabits: 'Hábitos Inactivos',
        noHabitsFound: 'No se encontraron hábitos',
        createHabitsFirst: 'Cree algunos hábitos primero para ver sus estadísticas',
      },
      gratitude: {
        failedToSave: 'Tu entrada no se guardó. Lo que escribiste sigue ahí.',
      },
      social: {
        failedToLoadHeroes: 'No se pudieron cargar los héroes diarios',
      },
    },
    celebration: {
      general_announcement: '¡Felicidades por tu logro!',
      modal: 'Celebración de logro',
      default_title: '¡Felicidades!',
      default_message: '¡Buen trabajo!',
    },
    help: 'Ayuda',
    helpNotAvailable: 'Información de ayuda no disponible para esta función.',
  },

  // Global errors
  errors: {
    notFound: {
      title: '¡Ups!',
      message: 'Esta pantalla no existe.',
      goHome: '¡Ir a inicio!',
    },
    database: {
      title: 'Algo salió mal',
      message: 'SelfRise no pudo abrir su base de datos local. Tus datos están seguros en este dispositivo — la aplicación solo necesita otro intento para cargarlos.',
      retry: 'Intentar de nuevo',
      hint: 'Si esto sigue ocurriendo, reinicia la aplicación o libera espacio de almacenamiento en tu dispositivo.',
    },
  },

  // UI Labels
  ui: {
    dismiss: 'Cerrar',
    retrying: 'Reintentando…',
    continue: 'Continuar',
    next: 'Siguiente',
    edit: 'Editar',
    delete: 'Eliminar',
    retry: 'Reintentar',
    dragToReorder: 'Arrastra para reordenar',
  },

  // Habits screen
  habits: {
    // New look (migration E5)
    list: {
      subline: 'Pequeños pasos que perduran.',
      week: 'Esta semana',
      doneOf_one: '{{count}} de {{total}} completado',
      doneOf_other: '{{count}} de {{total}} completados',
      bonusSection: 'Bonificación — fuera del plan de hoy',
      bonusHint: 'Marca uno para ganar XP de bonificación — o para recuperar un día perdido esta semana.',
      pausedFor_zero: 'En pausa desde hoy — nunca cuenta como perdido',
      pausedFor_one: 'En pausa desde hace {{count}} día — nunca cuenta como perdido',
      pausedFor_other: 'En pausa desde hace {{count}} días — nunca cuenta como perdido',
      resume: 'Reanudar',
      makeupCovers: 'Recuperación · cubre el {{day}}',
      more: 'Más opciones',
    },
    schedule: {
      everyDay: 'Todos los días',
      weekdays: 'Entre semana',
      weekends: 'Fines de semana',
    },
    actions: {
      calendarStats: 'Calendario y estadísticas',
      pause: 'Pausar',
    },
    // New look (migration E6)
    detail: {
      currentStreak: 'Racha actual',
      bestStreak: 'Mejor racha',
      rate: 'Cumplimiento',
      previousMonth: 'Mes anterior',
      nextMonth: 'Mes siguiente',
      tapHint: 'Toca un día para ver qué pasó',
    },
    dayStatus: {
      done: 'Hecho',
      makeup: 'Recuperación — cubre el {{day}}',
      covered: 'Perdido — recuperado el {{day}}',
      bonus: 'Bonificación — un día extra',
      paused: 'En pausa — nunca cuenta como perdido',
      planned: 'Programado',
      todayOpen: 'Hoy — aún pendiente',
      none: 'No programado',
    },
    composer: {
      title: 'Nuevo hábito',
      editTitle: 'Editar hábito',
      placeholder: '¿Qué vas a hacer?',
      previewName: 'Tu nuevo hábito',
      ideas: 'Empieza con una idea',
      create: 'Crear hábito',
    },
    reorderMode: {
      hint: 'Mantén presionada el asa y arrastra. El nuevo orden se ve en todas las pantallas.',
    },
    colors: {
      red: 'Rojo',
      blue: 'Azul',
      green: 'Verde',
      yellow: 'Amarillo',
      purple: 'Morado',
      orange: 'Naranja',
      pink: 'Rosa',
      teal: 'Turquesa',
    },
    title: 'Mis Hábitos',
    addHabit: 'Añadir Hábito',
    editHabit: 'Editar Hábito',
    deleteHabit: 'Eliminar Hábito',
    activeHabits: 'Hábitos Activos',
    inactiveHabits: 'Hábitos Inactivos',
    addNewHabit: 'Añadir Nuevo Hábito',
    done: 'Hecho',
    reorder: 'Reordenar',
    bonus: 'Bonificación',
    scheduled: 'Programado',
    habitName: 'Nombre del Hábito',
    habitNamePlaceholder: 'Introduce el nombre del hábito...',
    selectColor: 'Seleccionar Color',
    selectIcon: 'Seleccionar Icono',
    scheduledDays: 'Días Programados',
    markCompleted: 'Marcar como Completado',
    accessibility: {
      markComplete: 'Marcar hábito como completado',
      markIncomplete: 'Marcar hábito como no completado',
    },
    viewCalendar: 'Ver Calendario',
    confirmDelete: 'Confirmar Eliminación',
    deleteMessage: '¿Estás seguro de que quieres eliminar este hábito? Esta acción no se puede deshacer.',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    save: 'Guardar',
    form: {
      name: 'Nombre del Hábito',
      namePlaceholder: 'Introduce el nombre del hábito...',
      color: 'Seleccionar Color',
      icon: 'Seleccionar Icono',
      scheduledDays: 'Días Programados',
      description: 'Descripción (Opcional)',
      descriptionPlaceholder: 'Añade una descripción para tu hábito...',
      errors: {
        nameRequired: 'El nombre del hábito es obligatorio',
        nameTooShort: 'El nombre del hábito debe tener al menos 2 caracteres',
        nameTooLong: 'El nombre del hábito debe tener menos de 50 caracteres',
        daysRequired: 'Por favor, selecciona al menos un día',
        descriptionTooLong: 'La descripción debe tener menos de 200 caracteres',
        submitFailed: 'No se pudo guardar el hábito. Por favor, inténtalo de nuevo.',
      },
    },
    emptyStateWithCompletion: {
      title: 'Aún no se han creado hábitos',
      subtitle: 'Toca + para añadir tu primer hábito.',
    },
    emptyStateTracker: {
      title: 'No hay hábitos activos',
      subtitle: '¡Crea tu primer hábito para empezar a rastrear!',
    },
    stats: {
      activeHabits: 'Hábitos activos',
    },
    calendar: {
      legendScheduled: 'Programado',
      legendCompleted: 'Completado',
      legendMissed: 'Perdido',
      legendMakeup: 'Recuperado',
      bonus: 'Bonificación',
      legendPaused: 'En pausa',
    },
    // Habit list summary
    days: 'Días',
    // Error messages
    errors: {
      failedToSave: 'No se pudo guardar el hábito',
      failedToDelete: 'No se pudo eliminar el hábito',
      failedToUpdate: 'No se pudo actualizar el hábito',
      failedToReorder: 'No se pudieron reordenar los hábitos',
      failedToToggle: 'No se pudo cambiar el estado de finalización',
    },
  } as any,

  // Journal screen
  journal: {
    calendar: {
      legendComplete: '{{goal}}+ entradas',
      legendBonus: 'Día de bonificación',
      legendPartial: 'Empezado',
      legendPaid: 'Salvado con un anuncio',
      paidDay: 'Día congelado: salvado con un anuncio, la racha siguió',
    },
    historyPage: {
      previousDay: 'Día anterior',
      nextDay: 'Día siguiente',
      clearSearch: 'Borrar búsqueda',
    },
    subline: 'Tres cosas buenas al día.',
    write: {
      gratitudeHint: 'Algo bueno de hoy',
      selfPraiseHint: 'Algo que hiciste bien',
    },
    bonusRoad: {
      title: 'Camino de bonificación',
      toNext_one: 'Falta {{count}} para',
      toNext_other: 'Faltan {{count}} para',
      allCollected: 'Todos los hitos del día conseguidos.',
    },
    entryCount_one: '{{count}} entrada',
    entryCount_other: '{{count}} entradas',
    writingLocked: 'Podrás volver a escribir en cuanto tu racha esté caliente.',
    composer: {
      anotherPrompt: 'Otra pregunta',
    },
    quote: {
      another: 'Otra cita',
    },
    iconNames: {
      star: 'estrella',
      flame: 'llama',
      crown: 'corona',
    },
    streakDaysUnit_one: 'día',
    streakDaysUnit_other: 'días',
    streakMoment: {
      overline: 'Racha del diario',
      days_one: '{{count}} día seguido',
      days_other: '{{count}} días seguidos',
    },
    title: 'Mi Diario',
    addGratitude: 'Añadir Gratitud',
    addGratitudeButton: '+ Añadir Gratitud',
    addSelfPraiseButton: '+ Añadir Autoelogio',
    gratitudePlaceholder: '¿Por qué estás agradecido hoy?',
    minimumRequired: 'Escribe al menos 3 entradas para mantener tu racha',
    empty: {
      title: '¿Qué salió bien hoy?',
      body: 'Escribe tres cosas pequeñas por las que estés agradecido, o algo que hayas hecho bien. Lleva un minuto, y tres al día mantienen viva tu racha.',
    },
    bonusGratitude: 'Entrada de bonificación',
    currentStreak: 'Racha actual',
    longestStreak: 'Racha más larga',
    frozenStreak: 'Racha congelada',
    history: 'Historial',
    statistics: 'Estadísticas',
    // Daily Progress Display
    progress: {
      title: 'Progreso del Diario Hoy',
      complete: 'Completo ✓',
      bonusAmazing: 'Cada entrada extra es una bonificación.',
      dailyComplete: 'Las tres de hoy, hechas: tu racha crece.',
      entriesNeeded_one: '{{count}} entrada más requerida',
      entriesNeeded_other: '{{count}} entradas más requeridas',
    },
    // --- BONUS MILESTONE SYSTEM ---
    bonusMilestone1_title: '¡Primera Entrada Bonus!',
    bonusMilestone1_text: '¡Increíble! ¡Has escrito tu primera entrada bonus hoy! ¡Sigue así!',
    bonusMilestone5_title: '¡Quinta Entrada Bonus!',
    bonusMilestone5_text: '¡Increíble! Has escrito 5 entradas bonus hoy. ¡Estás en llamas!',
    bonusMilestone10_title: '¡Décima Entrada Bonus!',
    bonusMilestone10_text: '¡Legendario! Has escrito 10 entradas bonus hoy. ¡Eres un campeón del diario!',
    // Pro hlavní 'SelfRise Streak'
    streakMilestone_generic_title: '¡Otro Hito!',
    streakMilestone_generic_text: '¡Felicidades por alcanzar {{days}} días seguidos!',
    streakMilestone7_title: '¡Una Semana Fuerte!',
    streakMilestone7_text: '¡7 días seguidos! Estás construyendo impulso y formando un hábito poderoso. ¡Sigue adelante!',
    streakMilestone14_title: '¡Dos Semanas Fuerte!',
    streakMilestone14_text: '¡14 días de dedicación! Te estás demostrando a ti mismo que la consistencia es posible. ¡Mantén el impulso!',
    streakMilestone21_title: '¡Se Está Formando un Hábito!',
    streakMilestone21_text: '¡21 días seguidos! Estás construyendo un hábito fuerte de autorreflexión positiva. ¡Sigue adelante!',
    streakMilestone30_title: '¡Un mes entero!',
    streakMilestone30_text: '¡30 días seguidos! Un mes entero fijándote en lo bueno de tu vida. Eso es compromiso de verdad.',
    streakMilestone100_title: '¡Bienvenido al Club de los 100!',
    streakMilestone100_text: 'Cien días de consistencia. Esto ya es un estilo de vida. ¡Eres una gran inspiración!',
    streakMilestone365_title: '¡Un Año de Autocrecimiento!',
    streakMilestone365_text: 'Increíble. Un año completo de disciplina y pensamiento positivo. Mira hacia atrás el enorme viaje que has recorrido.',
    streakMilestone1000_title: '¡LEGENDARIO!',
    streakMilestone1000_text: '1000 días. Has alcanzado una meta que demuestra una fuerza de voluntad increíble. Eres una leyenda de SelfRise.',
    streakLost: {
      title: 'Racha Perdida',
      message: 'Tu racha se ha roto. ¿Qué te gustaría hacer?',
      reset: 'Reiniciar Racha',
      recover: 'Recuperar con Anuncio',
    },

    celebration: {
      daily_complete_announcement: '¡Felicidades! ¡Has completado tu práctica diaria de diario!',
      streak_milestone_announcement: '¡Increíble! ¡Has alcanzado un hito de racha de {{days}} días!',
      bonus_milestone_announcement: '¡Excelente! ¡Has completado {{count}} entradas bonus de diario!',
      epic_crown_announcement: '¡Logro legendario! ¡Has alcanzado el hito bonus definitivo número 10 con celebración de corona real!',
      daily_complete_modal: 'Celebración de finalización del diario diario',
      streak_milestone_modal: 'Celebración del hito de racha de {{days}} días',
      bonus_milestone_modal: 'Celebración de {{count}} entradas bonus',
      epic_crown_modal: 'Celebración épica de corona real por el logro del hito bonus número 10',
      streak_badge_accessibility: 'Insignia de logro de racha de {{days}} días',
      bonus_badge_accessibility: 'Insignia de logro de {{count}} entrada{{#eq count 1}}{{else}}s{{/eq}} bonus',
      // Fallback strings for CelebrationModal (when i18n keys are missing)
      daily_complete_title: '¡Felicidades! 🎉',
      daily_complete_message: '¡Has completado tu práctica diaria de diario!',
      level_up_title: '¡Subes de Nivel! 🎉',
      level_up_message: '¡Felicidades por alcanzar un nuevo nivel!',
      default_title: '¡Felicidades!',
      default_message: '¡Bien hecho!',
      xp_earned: 'XP Ganado',
      rewards_title: 'Nuevas Recompensas:',
      milestone_suffix: ' ¡Hito!',
      unlocked_prefix: 'Has desbloqueado',
      milestone_first: 'Primero',
      milestone_fifth: 'Quinto',
      milestone_tenth: 'Décimo',
    },

    export: {
      title: 'Exportación de Diario - Formato {{format}}',
      truncated: '[Contenido truncado para visualización]',
      error: 'No se pudieron exportar los datos del diario',
      modalTitle: 'Exportar Diario',
      description: 'Exporta tus entradas de diario y estadísticas. Los datos se mostrarán en una ventana emergente para que puedas copiarlos y guardarlos.',
      textFormat: 'Formato de Texto',
      textFormatDescription: 'Formato legible perfecto para compartir y leer',
      jsonFormat: 'Formato JSON',
      jsonFormatDescription: 'Formato de datos estructurado para respaldo o uso técnico',
      exporting: 'Exportando tu diario...',
      formatText: 'Texto',
      formatJson: 'JSON',
      content: {
        title: 'Mi Exportación de Diario',
        generatedOn: 'Generado el',
        statistics: 'ESTADÍSTICAS',
        totalEntries: 'Total de entradas',
        activeDays: 'Días activos',
        averagePerDay: 'Promedio por día',
        currentStreak: 'Racha actual',
        longestStreak: 'Racha más larga',
        journalEntries: 'ENTRADAS DEL DIARIO',
        bonus: 'BONO',
      },
    },

    errors: {
      searchFailed: 'La búsqueda no funcionó esta vez.',
      deleteFailed: 'La entrada no se eliminó. Sigue en tu diario.',
    },

    // Journal UI text
    searchPlaceholder: 'Buscar entradas del diario...',
    editPlaceholder: 'Edita tu entrada del diario...',
    historyTitle: 'Historial del diario',
    today: 'Hoy',
    searchResults_one: 'Se encontró {{count}} resultado para "{{term}}"',
    searchResults_other: 'Se encontraron {{count}} resultados para "{{term}}"',
    noSearchResults: 'No se encontraron resultados para "{{term}}"',
    emptySearch: 'No hay entradas del diario que coincidan con tu búsqueda.',
    emptyHistory: 'No hay entradas del diario para {{date}}.',
    loadingStats: 'Cargando estadísticas...',

    // Delete confirmation
    deleteConfirm: {
      title: 'Eliminar entrada del diario',
      message: '¿Estás seguro de que quieres eliminar esta entrada de {{type}}? Esta acción no se puede deshacer.',
      gratitude: 'gratitud',
      selfPraise: 'autoelogio',
    },

    // Journal stats
    stats: {
      milestoneStar: '4.ª entrada del día',
      milestoneFlame: '8.ª entrada del día',
      milestoneCrown: '13.ª entrada del día',
      lastDays_one: 'Último {{count}} día',
      lastDays_other: 'Últimos {{count}} días',
      chartAtGoal: 'de {{total}} días con el objetivo diario',
      chartAvg: '{{avg}} entradas al día en promedio',
      chartHint: 'Toca o desliza sobre las barras',
      dailyGoal: 'Objetivo diario',
      title: 'Estadísticas del diario',
      totalEntries: 'Total de entradas',
      allTime: 'De todos los tiempos',
      activeDays: 'Días activos',
      daysWithEntries_one: '{{count}} día con entradas',
      daysWithEntries_other: '{{count}} días con entradas',
      currentStreak: 'Racha actual',
      dailyAverage: 'Promedio diario',
      entriesPerDay: 'entradas por día activo',
      milestoneBadges: 'Insignias de hitos',
      bestStreak_one: 'Mejor racha: {{count}} día',
      bestStreak_other: 'Mejor racha: {{count}} días',
      startToday: '¡Comienza tu racha hoy!',
      personalBest: '¡Mejor marca personal!',
      best_one: 'Mejor: {{count}} día',
      best_other: 'Mejor: {{count}} días',
      motivationTitle: '¡Sigue así!',
      motivationNoStreak: "Todo viaje comienza con un solo paso. ¡Comienza tu racha de diario hoy!",
      motivationDay1: "¡Buen comienzo! Un día completado, muchos más por venir. ¡Mantén el impulso!",
      motivationDays: "¡Increíble racha de {{days}} días! Estás construyendo un hábito poderoso.",
      entryTypes: 'Tipos de entradas',
    },

    // Gratitude Input Component
    input: {
      // Header titles
      addGratitudeTitle: 'Agregar gratitud',
      addSelfPraiseTitle: 'Agregar autoelogio',

      // Entry type labels (used in list and edit modal)
      typeGratitude: 'Gratitud',
      typeSelfPraise: 'Autoelogio',

      // Error messages
      emptyError: 'Escribe unas palabras primero.',
      minLengthError: 'Escribe al menos {{min}} caracteres.',
      frozenStreakError_one: 'Tu racha está congelada desde hace {{count}} día. ¡Caliéntala en la pantalla de Inicio y luego continúa escribiendo! 🔥',
      frozenStreakError_other: 'Tu racha está congelada desde hace {{count}} días. ¡Caliéntala en la pantalla de Inicio y luego continúa escribiendo! 🔥',

      // Fallback placeholder
      defaultPlaceholder: '¿Por qué estás agradecido hoy?',
      // Optional suffix for bonus entries
      optional: '(opcional)',

      // Gratitude placeholders (rotating)
      gratitudePlaceholders: [
        '¿Qué te hizo sonreír hoy?',
        '¿A quién le agradeces ahora mismo?',
        '¿Qué pequeña cosa te trajo alegría?',
        '¿Qué cosa hermosa viste hoy?',
        '¿Qué habilidad agradeces tener?',
        '¿Por qué parte de tu día estás más agradecido?',
        '¿Qué es algo que esperas con ansias?',
        '¿Qué comida agradeces hoy?',
        '¿Qué canción mejoró tu día?',
        '¿Qué placer simple disfrutaste?',
      ],

      // Self-praise placeholders (rotating)
      selfPraisePlaceholders: [
        '¿Qué desafío superaste hoy?',
        '¿Qué cosa hiciste bien hoy?',
        '¿Qué hiciste hoy de lo que te sientes orgulloso?',
        '¿Cómo diste un paso hacia tus metas?',
        '¿Qué buena decisión tomaste?',
        '¿Cuándo fuiste disciplinado hoy?',
        '¿Cómo mostraste amabilidad contigo mismo?',
        '¿Qué aprendiste hoy?',
        '¿De qué esfuerzo te sientes orgulloso, sin importar el resultado?',
        '¿Qué hiciste hoy solo para ti?',
      ],
    },

    // Warm-up modals
    warmUp: {
      frozenMessage_zero: 'Anuncios vistos: tu racha se está calentando.',
      title: 'Calienta tu racha',
      frozenDays: 'Días congelados',
      frozenMessage_one: 'Tu racha está congelada. Un anuncio corto la vuelve a calentar.',
      frozenMessage_other: 'Tu racha está congelada. {{count}} anuncios cortos —uno por cada día perdido— la vuelven a calentar.',
      streakWarmedUp: '¡Racha calentada! ¡Ve al Diario y continúa tu viaje! ✨',
      warmingUp: 'Calentando: {{current}}/{{total}} 🔥',
      warmingProgress: 'Progreso de calentamiento',
      adsProgress: '{{watched}}/{{total}} anuncios',
      loadingAd: 'Cargando anuncio...',
      warmUpComplete: 'Calentamiento completado',
      warmUpButton: 'Calentar ({{current}}/{{total}})',
      infoText: 'Primero calienta tu racha congelada viendo anuncios. Después de que tu racha esté caliente, puedes escribir entradas de diario normalmente sin ver más anuncios.',

      adFailed: {
        title: 'Anuncio fallido',
        message: 'No se pudo cargar el anuncio. Por favor, inténtalo de nuevo.',
        ok: 'OK',
      },

      error: {
        title: 'Error',
        message: 'Algo salió mal. Por favor, inténtalo de nuevo.',
        ok: 'OK',
      },

      confirmation: {
        title: 'Ver anuncio para calentar racha',
        message: 'Esto mostraría un anuncio real. ¿Continuar con la simulación del anuncio?',
        cancel: 'Cancelar',
        confirm: 'Ver anuncio',
      },

      startFresh: {
        title: '¿Empezar de nuevo?',
        message: 'Esto restablecerá permanentemente tu racha actual a 0. Puedes empezar de nuevo sin calentar tu racha congelada. Esta acción no se puede deshacer.',
      },

      modals: {
        success: {
          title: '¡Éxito!',
          message: 'Operación completada exitosamente.',
          button: 'OK',
        },
        error: {
          title: 'Error',
          message: 'Algo salió mal. Por favor, inténtalo de nuevo.',
          button: 'OK',
        },
        confirmation: {
          title: 'Confirmación',
          message: '¿Estás seguro de que quieres continuar?',
          confirm: 'Confirmar',
          cancel: 'Cancelar',
        },
        issue: {
          title: 'Problema detectado',
          message: 'Hay un problema. Elige cómo quieres proceder.',
          primaryAction: 'Intentar de nuevo',
          secondaryAction: 'Calentamiento rápido',
        },
        quickWarmUp: {
          title: 'Calentamiento rápido',
          message: 'Esto calentará tu racha congelada sin ver anuncios. Tu racha continuará normalmente. ¿Continuar?',
          confirm: 'Calentar',
          cancel: 'Cancelar',
        },
      },
    },

    // Streak rescue modals
    rescue: {
      congratulations: {
        title: '🎉 ¡Racha rescatada!',
        message: '¡Felicidades! Tu racha ha sido rescatada exitosamente. Ahora puedes escribir entradas de diario normalmente.',
        continue: 'Continuar',
      },
      autoFixed: {
        title: '¡Racha rescatada!',
        message: '¡Tu racha ha sido rescatada exitosamente! Hubo un problema técnico pero lo arreglamos automáticamente.',
      },
      issueResolved: {
        title: 'Problema resuelto',
        message: 'Pedimos disculpas por el problema técnico. Tu racha ha sido rescatada exitosamente y ahora puedes continuar escribiendo entradas normalmente.',
      },
      noDebt: {
        title: 'Sin deuda',
        message: 'Tu racha parece estar ya rescatada. Actualizando tus datos de racha...',
      },
      technicalIssue: {
        title: 'Problema técnico',
        message: 'Viste todos los anuncios requeridos pero encontramos un problema técnico. Tu rescate de racha está completo, por favor reinicia la aplicación si es necesario.',
      },
      technicalIssueRetry: {
        title: 'Problema técnico',
        message: 'Encontramos un problema técnico al completar tu rescate de racha (intento {{attempt}}/2). Por favor, inténtalo de nuevo.',
      },
      criticalError: {
        title: 'Error crítico',
        message: 'Encontramos un problema técnico crítico. Por favor reinicia la aplicación. Tus datos están seguros.',
      },
      resetFailed: {
        title: 'Reinicio fallido',
        message: 'Tu racha no se reinició. No ha cambiado nada.',
      },
      adDismissed: {
        title: 'Anuncio no completado',
        message: 'El anuncio no terminó, así que este día sigue congelado.',
      },
      adLoadFailed: {
        title: 'Anuncio no disponible',
        message: 'Ahora mismo no hay anuncios. Tu racha sigue congelada y a salvo.',
      },
      adError: {
        title: 'Error de anuncio',
        message: 'Algo interrumpió el anuncio. Tu racha sigue congelada y a salvo.',
      },
    },

    // Fallback messages
    fallback: {
      success: '¡Éxito!',
      operationComplete: 'Operación completada con éxito.',
      error: 'Error',
      errorMessage: 'Algo salió mal. Por favor, inténtalo de nuevo.',
      congratulations: '¡Felicidades! 🎉',
      debtCleared: '¡Tu deuda ha sido liquidada con éxito!',
    },
  } as any,

  // Goals screen
  goals: {
    kind: {
      count: 'Sumar',
      countHint: 'Suma poco a poco: libros, dinero, horas',
      measure: 'Medir',
      measureHint: 'Anota una medición: peso, saldo, tiempo',
    },
    composer: {
      start: 'Inicio',
      now: 'Ahora',
      title: 'Nueva meta',
      create: 'Crear meta',
      previewTitle: 'Tu nueva meta',
      paceHint: 'Son unos {{amount}} {{unit}} por semana',
      ideas: 'Empieza con una idea',
      deadline: 'Fecha límite',
      presetMonths_one: '{{count}} mes',
      presetMonths_other: '{{count}} meses',
      presetYear: 'Fin de año',
      presetPick: 'Elegir fecha',
      inDays_zero: 'hoy',
      inDays_one: 'mañana',
      inDays_other: 'en {{count}} días',
    },
    detail: {
      neededPerWeek: 'Hacen falta {{amount}} por semana',
      yourPerWeek: '{{amount}} por semana hasta ahora',
      finish: 'A este ritmo: {{date}}',
      paceTitle: 'Tú frente al plan',
      plan: 'Plan',
      you: 'Tú',
      chartHint: 'Toca o desliza a lo largo de la línea',
      milestones: 'Hitos',
      reached: 'alcanzado el {{date}}',
    },
    errors: {
      entryDeleteFailed: 'La entrada no se eliminó. Sigue en el historial de la meta.',
      saveFailed: 'La meta no se guardó. Inténtalo de nuevo.',
      logFailed: 'El progreso no se guardó. La meta sigue como estaba.',
      undoFailed: 'No se pudo deshacer la entrada. Sigue en el historial de la meta.',
      deleteFailed: 'La meta no se eliminó. No se perdió nada.',
      reorderFailed: 'El nuevo orden no se guardó.',
    },
    subline: 'Cosas grandes, paso a paso.',
    pace: {
      onPace: 'A buen ritmo',
      ahead_one: '{{count}} día de adelanto',
      ahead_other: '{{count}} días de adelanto',
      behind_one: '{{count}} día de retraso',
      behind_other: '{{count}} días de retraso',
      overdue: 'Fecha límite superada',
      daysLeft_zero: 'Vence hoy',
      daysLeft_one: 'Queda {{count}} día',
      daysLeft_other: 'Quedan {{count}} días',
    },
    card: {
      by: 'para el {{date}}',
      noDeadline: 'Sin fecha límite',
      other: 'Otra',
    },
    log: {
      logReading: 'Anotar medición',
      reading: 'Medición de hoy',
      readingRequired: 'Indica la medición de hoy.',
      otherDate: 'Otra fecha',
      undo: 'Deshacer',
      logged: 'Registrado: {{amount}}',
      milestone: '{{percent}} % — hito alcanzado',
      noXpLeft: 'Guardado. Mañana vuelves a ganar XP con esta meta.',
    },
    deadlines: {
      next_zero: 'Próxima: {{title}}, hoy',
      next_one: 'Próxima: {{title}}, mañana',
      next_other: 'Próxima: {{title}}, en {{count}} días',
    },
    title: 'Mis metas',
    addGoal: 'Añadir meta',
    editGoal: 'Editar meta',
    deleteGoal: 'Eliminar meta',
    noGoals: 'Aún no hay metas. ¡Comienza creando tu primera meta!',
    noGoalsHint: 'Toca + para elegir una meta lista o escribir la tuya.',

    // Error states
    error: 'Error',
    goalNotFound: 'Meta no encontrada',
    goalTitleLabel: 'Título de la Meta',
    goalTitlePlaceholder: 'Introduce tu meta...',
    unitLabel: 'Unidad',
    unitPlaceholder: 'ej., €, kg, horas...',
    targetValueLabel: 'Valor Objetivo',
    addProgressButton: 'Añadir Progreso',
    progressValue: 'Valor de Progreso',
    progressNote: 'Nota',
    progressNotePlaceholder: 'Añade una nota sobre tu progreso...',
    completed: 'Completado',
    progressLabel: 'Progreso',
    confirmDelete: 'Confirmar Eliminación',
    deleteMessage: '¿Estás seguro de que quieres eliminar esta meta? Esta acción no se puede deshacer.',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    save: 'Guardar',
    selectTargetDate: 'Seleccionar Fecha Objetivo',

    selectYear: 'Seleccionar Año',
    selectMonth: 'Seleccionar Mes',
    selectDay: 'Seleccionar Día',

    useTemplate: 'Usar Plantilla',
    stats: {
      overview: 'Resumen',
      trends: 'Tendencias',
      predictions: 'Predicciones',
      sectionStatistics: 'Estadísticas',
      labelEntries: 'Entradas',
      labelDaysActive: 'Días Activos',
      labelAvgDaily: 'Promedio Diario',
      labelTimelineStatus: 'Estado del Cronograma',
      sectionPredictions: 'Predicciones',
      labelEstimatedCompletion: 'Finalización Estimada:',
    },

    form: {
      title: 'Título de la Meta',
      description: 'Descripción (opcional)',
      unit: 'Unidad',
      targetValue: 'Valor objetivo',
      category: 'Categoría',
      targetDate: 'Fecha Objetivo (Recomendado)',
      targetDateHint: 'Toca para abrir el selector de fecha paso a paso',
      targetDatePlaceholder: 'Seleccionar fecha objetivo (opcional)',
      placeholders: {
        title: 'Introduce el título de tu meta...',
        description: 'Describe tu meta con más detalle...',
        unit: 'ej., €, kg, horas, libros...',
        targetValue: '100',
        targetDate: 'AAAA-MM-DD',
      },
      errors: {
        startRequired: 'Indica dónde estás ahora: tiene que ser distinto del objetivo.',
        targetRequiredMeasure: 'Indica el valor que quieres alcanzar (0 también vale).',
        titleRequired: 'El título de la meta es obligatorio',
        titleTooShort: 'El título de la meta debe tener al menos 2 caracteres',
        titleTooLong: 'El título de la meta debe tener menos de 100 caracteres',
        unitRequired: 'La unidad es obligatoria',
        unitTooLong: 'La unidad debe tener menos de 20 caracteres',
        targetValueRequired: 'El valor objetivo debe ser mayor que 0',
        targetValueTooLarge: 'Este número es demasiado grande',
        descriptionTooLong: 'La descripción debe tener menos de 300 caracteres',
        submitFailed: 'No se pudo guardar la meta. Por favor, inténtalo de nuevo.',
        pastDate: 'La fecha seleccionada no puede estar en el pasado',
      },
    },

    progress: {
      addProgress: 'Añadir progreso',
      progressHistory: 'Historial de progreso',
      noProgress: 'Aún no hay entradas de progreso',
      confirmDelete: 'Eliminar entrada de progreso',
      deleteMessage: '¿Estás seguro de que quieres eliminar esta entrada de progreso? Esta acción no se puede deshacer.',
      form: {
        progressType: 'Tipo de Progreso',
        value: 'Valor',
        note: 'Nota (Opcional)',
        date: 'Fecha',
        preview: 'Vista Previa',
        submit: 'Añadir progreso',
        placeholders: {
          value: '0',
          note: 'Añade una nota sobre tu progreso...',
          date: 'AAAA-MM-DD',
        },
        types: {
          add: 'Añadir',
          subtract: 'Restar',
          set: 'Establecer en',
        },
        errors: {
          valueRequired: 'El valor debe ser mayor que 0',
          valueTooLarge: 'Este número es demasiado grande',
          noteTooLong: 'La nota debe tener menos de 200 caracteres',
          invalidDate: 'Escribe la fecha como AAAA-MM-DD',
          futureDate: 'La fecha no puede estar en el futuro',
          submitFailed: 'No se pudo añadir el progreso. Por favor, inténtalo de nuevo.',
        },
      },
    },

    details: {
      predictions: 'Predicciones de Finalización',
    },

    categories: {
      personal: 'Personal',
      health: 'Salud',
      learning: 'Aprendizaje',
      career: 'Carrera',
      financial: 'Financiero',
      other: 'Otro',
    },

    category: {
      health: 'Salud',
      financial: 'Financiero',
      learning: 'Aprendizaje',
      career: 'Carrera',
      personal: 'Personal',
      other: 'Otro',
    },

    templates: {
      title: 'Plantillas de Metas',
      searchPlaceholder: 'Buscar plantillas...',
      footerText: 'Selecciona una plantilla para comenzar rápidamente con detalles de meta precompletados.',
      all: 'Todas',
      target: 'Objetivo',
      noTemplates: 'No se encontraron plantillas que coincidan con tu búsqueda.',

      loseWeight: 'Perder Peso',
      loseWeightDescription: 'Establece una meta de pérdida de peso saludable con seguimiento de progreso.',

      saveMoney: 'Ahorrar Dinero',
      saveMoneyDescription: 'Construye tus ahorros con una cantidad objetivo específica.',
      payDebt: 'Pagar Deuda',
      payDebtDescription: 'Rastrea el progreso hacia la eliminación completa de la deuda.',

      readBooks: 'Leer Libros',
      readBooksDescription: 'Establece una meta para leer un número específico de libros este año.',
      learnLanguage: 'Aprender Idioma',
      learnLanguageDescription: 'Rastrea las horas dedicadas a aprender un nuevo idioma.',
      onlineCourse: 'Completar Curso Online',
      onlineCourseDescription: 'Termina lecciones o módulos en un curso online.',

      jobApplications: 'Solicitudes de Empleo',
      jobApplicationsDescription: 'Rastrea el número de solicitudes de empleo enviadas.',
      networking: 'Networking Profesional',
      networkingDescription: 'Construye tu red profesional con nuevas conexiones.',

      meditation: 'Meditación Diaria',
      meditationDescription: 'Rastrea los minutos dedicados a la práctica diaria de meditación.',

      artProjects: 'Proyectos de Arte',
      artProjectsDescription: 'Completa proyectos de arte creativos durante el año.',
      cookingRecipes: 'Probar Nuevas Recetas',
      cookingRecipesDescription: 'Amplía tus habilidades culinarias probando nuevas recetas.',
    },

    units: {
      kg: 'kg',
      currency: '€',
      books: 'libros',
      hours: 'horas',
      lessons: 'lecciones',
      applications: 'solicitudes',
      connections: 'contactos',
      minutes: 'minutos',
      projects: 'proyectos',
      recipes: 'recetas',
    },

    dashboard: {
      overview: 'Resumen',
      activeGoals: 'Metas activas',
      completedGoals: 'Metas completadas',
      completionRate: 'Tasa de Finalización',
      onTrack: 'A buen ritmo',
      deadlines: 'Fechas límite',
      overdue: 'Atrasado',
      dueThisWeek: 'Vence Esta Semana',
      dueThisMonth: 'Vence Este Mes',
      behindSchedule: 'Detrás del Horario',
      categories: 'Categorías',
      active: 'Activo',
      completed: 'Completado',
      completion: 'Finalización',
      quickActions: 'Acciones Rápidas',
      complete: 'Completar',
      wayAhead: 'Muy Adelantado',
      ahead: 'Adelantado',
      behind: 'Atrasado',
      wayBehind: 'Muy Atrasado',
    },

    sections: {
      activeGoals: 'Metas activas',
      completedGoals: 'Metas completadas',
      otherGoals: 'Otras Metas',
    },

    actions: {
      reorder: 'Reordenar',
      done: 'Hecho',
    },

    status: {
      active: 'Activo',
      paused: 'Pausado',
      archived: 'Archivado',
    },

    detailsCard: {
      title: 'Detalles de la Meta',
      status: 'Estado:',
      progress: 'Progreso:',
      category: 'Categoría:',
      targetDate: 'Fecha Objetivo:',
      target: 'Objetivo',
      completion: 'Finalización',
    },

    analysis: {
      progressTrend: 'Tendencia de Progreso',
      progressChart: 'Gráfico de Progreso',
      statistics: 'Estadísticas',
      insights: 'Perspectivas',
      totalEntries: 'Entradas Totales',
      currentProgress: 'Progreso Actual',
      avgDaily: 'Promedio Diario',
      noData: 'No hay datos de progreso disponibles para análisis.',
      recentProgress: 'Progreso Reciente',
      positiveProgress: '¡Gran progreso! Aumento diario promedio del {{rate}}%.',
      negativeProgress: 'El progreso ha disminuido un {{rate}}% diariamente. Considera revisar tu enfoque.',
      upwardTrend: 'Tu progreso reciente muestra una tendencia ascendente. ¡Sigue así!',
      downwardTrend: 'El progreso reciente está disminuyendo. Es hora de reenfocar tu meta.',
      completionPrediction: 'A este ritmo, completarás tu meta en {{days}} días.',
    },

    predictions: {
      title: 'Predicciones de Finalización de Metas',
      methods: 'Métodos de Predicción',
      insights: 'Perspectivas',
      estimatedDate: 'Fecha Estimada',
      daysRemaining: 'Días Restantes',
      confidence: 'Confianza',
      high: 'Alta',
      medium: 'Media',
      low: 'Baja',
      basicMethod: 'Estimación Básica',
      linearMethod: 'Progresión Lineal',
      trendMethod: 'Tendencia Reciente',
      targetMethod: 'Fecha Objetivo',
      acceleratedMethod: 'Progreso Acelerado',
      noDataTitle: 'Datos Insuficientes',
      noDataDescription: 'Añade más entradas de progreso para obtener predicciones precisas.',
      highConfidenceTitle: 'Predicción de Alta Confianza',
      highConfidenceDescription: 'Basado en {{method}}, completarás tu meta el {{date}} con un {{confidence}}% de confianza.',
      inconsistentTitle: 'Predicciones Inconsistentes',
      inconsistentDescription: 'Las predicciones varían en {{difference}} días. Considera añadir más datos de progreso.',
      behindScheduleTitle: 'Detrás del Horario',
      behindScheduleDescription: 'Estás {{days}} días detrás de tu fecha objetivo. Considera aumentar tu tasa de progreso.',
      aheadScheduleTitle: 'Adelantado al Horario',
      aheadScheduleDescription: '¡Buen trabajo! Estás {{days}} días adelantado a tu fecha objetivo.',
      increaseRateTitle: 'Aumentar Tasa de Progreso',
      increaseRateDescription: 'Necesitas {{required}} {{unit}} diarios vs. tus {{current}} {{unit}} diarios actuales para cumplir tu objetivo.',
    },

    sharing: {
      title: 'Compartir Meta',
      shareOptions: 'Opciones de Compartir',
      copyOptions: 'Opciones de Copiar',
      quickSummary: 'Resumen Rápido',
      quickSummaryDescription: 'Comparte un breve resumen del progreso de tu meta.',
      detailedReport: 'Informe Detallado',
      detailedReportDescription: 'Comparte detalles de progreso completos y perspectivas.',
      dataExport: 'Exportar Datos',
      dataExportDescription: 'Exporta datos de meta en formato JSON para respaldo o análisis.',
      copyToClipboard: 'Copiar Resumen',
      copyToClipboardDescription: 'Copia el resumen de la meta a tu portapapeles.',
      copyDetailed: 'Copiar Detallado',
      copyDetailedDescription: 'Copia el informe de progreso detallado al portapapeles.',
      copyJson: 'Copiar JSON',
      copyJsonDescription: 'Copia los datos de la meta en formato JSON al portapapeles.',
      footerText: 'Comparte tu progreso con otros o exporta tus datos para respaldo.',
      complete: 'Completado',
      summary: 'Meta: {{title}}\nProgreso: {{completion}}% ({{current}}/{{target}} {{unit}})\nDías Activos: {{daysActive}}\nPromedio Diario: {{averageDaily}} {{unit}}',
      progressEntry: '{{date}}: {{type}} {{value}} {{unit}} - {{note}}',
      noNote: 'Sin nota',
      onTrack: '✅ En camino para cumplir la fecha objetivo',
      estimatedCompletion: '📅 Finalización estimada: {{date}}',
      noRecentProgress: 'No hay entradas de progreso recientes.',
      noInsights: 'No hay perspectivas disponibles.',
      detailedReportTemplate: 'INFORME DE PROGRESO DE META\n\n{{summary}}\n\nPROGRESO RECIENTE:\n{{recentProgress}}\n\nPERSPECTIVAS:\n{{insights}}',
      summaryTitle: 'Resumen de Meta: {{title}}',
      detailedTitle: 'Informe de Meta: {{title}}',
      jsonTitle: 'Datos de Meta: {{title}}',
      exportError: 'No se pudieron exportar los datos de la meta. Por favor, inténtalo de nuevo.',
      copied: '¡Contenido copiado al portapapeles!',
      copyError: 'No se pudo copiar el contenido. Por favor, inténtalo de nuevo.',
    },

    // Goal Completion Modal
    completion: {
      doneIn_one: 'alcanzada en {{count}} día',
      doneIn_other: 'alcanzada en {{count}} días',
      continue: 'Continuar',
      title: '¡Meta Completada!',
      bonus: 'Bonus de Meta Completada',
      statusComplete: 'Completada',
      statusCompleted: 'Completada',
      message1: '¡Felicidades! ¡Has alcanzado tu meta!',
      message2: '¡Trabajo increíble! ¡Meta completada con éxito!',
      message3: '¡Fantástico! ¡Has llegado a tu objetivo!',
      message4: '¡Bien hecho! ¡Tu dedicación dio frutos!',
      message5: '¡Excelente! ¡Otra meta conquistada!',
    },

    // Target Date Confirmation Modal
    targetDateConfirmation: {
      title: '¿Añadir Fecha Objetivo?',
      message: 'Una meta sin fecha es solo un sueño. Establecer una fecha objetivo te ayudará a mantenerte motivado y en el camino.',
      addDate: 'Añadir Fecha',
      continueWithout: 'Continuar Sin Fecha',
    },

    // No progress data messages
    noProgressStats: 'Aún no hay datos de progreso. Añade progreso para ver estadísticas.',
    noProgressPredictions: 'Aún no hay datos de progreso. Añade progreso para ver predicciones.',
  } as any,

  // Monthly Challenge
  monthlyChallenge: {
    // Section title
    title: 'Desafío Mensual',

    // The Home card (E17, new look) — the card's states before its challenge (L-7)
    card: {
      overline: 'Reto de {{month}}',
      count: '{{done}} de {{target}}',
      day: 'Día {{day}} de {{days}}',
      done: 'Hecho',
      loadingLabel: 'Cargando el reto de este mes',
      preparingTitle: 'Tu reto está en camino',
      preparingText: 'Se prepara a partir de tu actividad reciente y aparecerá aquí solo.',
      errorTitle: 'El reto de este mes no se cargó',
      errorText: 'Tu progreso está a salvo. Inténtalo de nuevo en un momento.',
      retry: 'Intentar de nuevo',
      retrying: 'Cargando…',
    },
    // The detail — one page grown out of the card (E17, R-36)
    detail: {
      daysLeft_one: 'Último día',
      daysLeft_other: 'Quedan {{count}} días',
      done: 'Hecho',
      pace: {
        done: 'Hecho. El resto del mes es tuyo.',
        onTrack_one: 'Vas bien. Faltan {{left}} en {{count}} día.',
        onTrack_other: 'Vas bien. Faltan {{left}} en {{count}} días.',
        behind_one: 'Vas un poco atrás. Faltan {{left}} en {{count}} día: con unos {{perDay}} al día lo logras.',
        behind_other: 'Vas un poco atrás. Faltan {{left}} en {{count}} días: con unos {{perDay}} al día lo logras.',
        out_one: 'El reto completo ya no se puede lograr este mes. {{toKeep}} más en {{count}} día mantienen tu nivel de estrellas.',
        out_other: 'El reto completo ya no se puede lograr este mes. {{toKeep}} más en {{count}} días mantienen tu nivel de estrellas.',
        outSafe: 'El reto completo ya no se puede lograr este mes, pero tu nivel de estrellas está a salvo.',
        outFar: 'El reto completo ya no se puede lograr este mes. Cada día que sumes sigue contando.',
        inARow_one: 'Sigue así: {{count}} día más seguido.',
        inARow_other: 'Sigue así: {{count}} días más seguidos.',
        level: 'Ahora {{now}}. La meta es {{target}}.',
      },
      requirements: 'Lo que hace falta',
      milestone: '{{percent}} % · +{{xp}} XP',
      reached: 'logrado',
      calendar: 'Tu mes',
      less: 'Menos',
      more: 'Más',
      reward: 'Lo que ganas',
      earned: 'Lo que ganaste',
      starChallenge_one: 'Reto de {{count}} estrella',
      starChallenge_other: 'Reto de {{count}} estrellas',
      streak_one: '{{count}} mes seguido · +{{percent}} %',
      streak_other: '{{count}} meses seguidos · +{{percent}} %',
      streakHint: 'Completa dos meses seguidos y ganarás un bonus.',
      levelRises_one: 'Complétalo y tu nivel de {{category}} sube a {{count}} estrella.',
      levelRises_other: 'Complétalo y tu nivel de {{category}} sube a {{count}} estrellas.',
      topLevel: 'Estás en el nivel más alto. Mantenlo.',
      warmUp: 'Un reto de calentamiento, fácil a propósito. No sube tu nivel de estrellas.',
      starUp: 'Tu nivel de {{category}}: {{stars}} estrellas · {{name}}',
      levels: 'Tus niveles de reto',
      categoryName: {
        habits: 'Hábitos',
        journal: 'Diario',
        goals: 'Metas',
        consistency: 'Constancia',
      },
    },

    // States
    loading: 'Cargando desafío...',
    preparing: '🗓️ Preparando tu desafío mensual...',
    noActiveChallenge: 'Sin desafío activo',
    challengePreparing: '⏳ Desafío en preparación',
    errorLoading: 'Error al cargar el desafío',
    failedToLoad: 'No se pudo cargar el desafío mensual',
    retry: 'Reintentar',

    // Actions
    view: 'Ver',
    close: 'Cerrar',
    awesome: '¡Increíble!',
    continueJourney: 'Continuar el Viaje',

    // Labels
    complete: 'Completado',
    completePercentage: 'Completo',
    daysLeft: 'Días restantes',
    daysLeftCompact: 'd rest.',
    level: 'Nivel',
    difficulty: 'Dificultad',
    difficultyLabel: 'Dificultad',
    activeDays: 'Días Activos',
    maxXP: 'XP Máx.',
    milestones: 'Hitos',
    requirements: 'Requisitos',

    // Milestone celebration modal
    milestone: {
      title: '{{milestone}}% Hito Alcanzado!',
      xpBonus: 'Bonus de Hito',
      motivation_25: '¡Gran comienzo! Has completado un cuarto de tu desafío. ¡Sigue así!',
      motivation_50: '¡A mitad de camino! Estás mostrando verdadera dedicación. ¡La meta está a la vista!',
      motivation_75: '¡Casi lo logras! Solo un poco más de esfuerzo y completarás todo el desafío!',
      accessibility: '{{milestone}} por ciento de hito alcanzado para {{title}}',
    },

    // Warm-Up Challenge (for users with < 14 days of activity)
    warmUpPrefix: 'Calentamiento',
    warmUpDescription: '¡Esta es tu introducción a los desafíos mensuales! Lo hemos hecho extra alcanzable para ayudarte a ganar confianza.',

    // Categories
    categories: {
      habits: 'HÁBITOS',
      journal: 'DIARIO',
      goals: 'METAS',
      consistency: 'CONSISTENCIA',
      mastery: 'MAESTRÍA',
      special: 'ESPECIAL',
    },

    // Requirement tooltips for complex tracking keys
    requirementTooltips: {
      balance_score: 'Mide qué tan equilibrado es tu uso de todas las funciones (hábitos, diario, metas). Usa todas las funciones regularmente para mejorar tu puntuación.',
    },

    // Calendar
    calendar: {
      title: 'Calendario de Progreso Mensual',
      dailyProgress: 'Progreso Diario',
      weeklyBreakdown: 'Desglose Semanal',
      week: 'Semana {{number}}',
      noActivity: 'Sin Actividad (<10%)',
      someActivity: 'Algo de Actividad (10-50%)',
      goodProgress: 'Buen Progreso (51-90%)',
      perfectDay: 'Día Perfecto (91%+)',
      weekDays: {
        mon: 'Lun',
        tue: 'Mar',
        wed: 'Mié',
        thu: 'Jue',
        fri: 'Vie',
        sat: 'Sáb',
        sun: 'Dom',
      },
      active: 'activo',
      some: 'algo',
      good: 'bueno',
      perfect: 'perfecto',
    },

    // Progress
    monthlyProgress: 'Progreso Mensual',
    monthStreak: 'Racha Mensual',
    yourChallengeLevels: 'Tus Niveles de Desafío',

    // Completion
    monthComplete: '✓ Mes Completo',
    completed: '¡Desafío Mensual Completado! 🎉',
    endsDate: 'Termina: {{date}}',

    // Fallback challenge (shown when generation has issues)
    fallback: {
      titlePrefix: '🔧 Respaldo',
      descriptionSuffix: '⚠️ Este es un desafío simplificado debido a problemas de generación.',
    },

    // Star rarity labels
    rarity: {
      common: 'Común',
      rare: 'Raro',
      epic: 'Épico',
      legendary: 'Legendario',
      master: 'Maestro',
      unknown: 'Desconocido',
    },

    // Star level names
    starLevels: {
      novice: 'Principiante',
      explorer: 'Explorador',
      challenger: 'Retador',
      expert: 'Experto',
      master: 'Maestro',
    },

    // Star level change modal
    starChange: {
      promotionTitle: '¡Nivel de Estrella Subió!',
      demotionTitle: 'Nivel de Estrella Cambiado',
      promotionMotivation: '¡Tu dedicación dio sus frutos! Estrellas más altas significan desafíos más difíciles y mayores recompensas el próximo mes.',
      demotionMotivation: '¡No te preocupes! El próximo mes es un nuevo comienzo. Enfócate en la constancia y volverás a subir.',
      buttonPromotion: '¡Genial!',
      buttonDemotion: '¡Vamos!',
      reason: {
        doubleFail: 'Dos desafíos consecutivos por debajo del 70% de completitud.',
        warmupPenalty: 'Tres desafíos de calentamiento consecutivos activaron un ajuste de estrellas.',
        default: 'Tu nivel de estrellas se ha ajustado según tu rendimiento reciente.',
      },
      accessibility: {
        promotion: 'Nivel de estrellas aumentado a {{stars}} estrellas, rango {{level}}, en la categoría {{category}}',
        demotion: 'Nivel de estrellas disminuido a {{stars}} estrellas, rango {{level}}, en la categoría {{category}}',
      },
    },

    // Completion Modal
    completionModal: {
      subtitle: 'Desafío Mensual',
      finalResults: 'Resultados Finales',

      // Completion titles
      titles: {
        perfect: '¡Finalización Perfecta!',
        outstanding: '¡Logro Sobresaliente!',
        great: '¡Gran Progreso!',
        completed: '¡Desafío Completado!',
        progress: '¡Progreso del Mes!',
      },

      // Completion messages
      messages: {
        perfect: '¡Increíble! Has logrado una finalización perfecta en este desafío {{rarity}} de {{category}}. ¡Tu dedicación es verdaderamente inspiradora!',
        outstanding: '¡Trabajo increíble! Casi has dominado este desafío {{rarity}} de {{category}} con una consistencia sobresaliente.',
        great: '¡Excelente progreso! Has mostrado gran compromiso con este desafío {{rarity}} de {{category}} este mes.',
        completed: '¡Bien hecho! Has completado exitosamente este desafío {{rarity}} de {{category}} y ganado tus recompensas.',
        progress: '¡Buen esfuerzo! Has hecho un progreso significativo en este desafío {{rarity}} de {{category}} este mes.',
      },

      progressStats: {
        requirements: 'Requisitos',
        activeDays: 'Días Activos',
        milestones: 'Hitos',
      },

      // Rewards
      rewards: {
        title: 'Recompensas de XP Ganadas',
        baseXP: 'XP Base del Desafío',
        streakBonus: 'Bonificación de Racha Mensual 🔥',
        totalEarned: 'Total de XP Ganado',
      },

      // Star progression
      starProgression: {
        title: '¡Progresión de Nivel de Estrellas! 🌟',
        previous: 'Anterior',
        newLevel: 'Nuevo Nivel',
        description: '¡Tu próximo desafío mensual será más difícil con mayores recompensas de XP!',
      },

      // Streak
      streak: {
        title: 'Racha Mensual 🔥',
        month_one: 'Mes',
        month_other: 'Meses',
        description: '¡Mantén el impulso! Cada mes consecutivo aumenta tus bonificaciones de racha.',
      },

      // Next month
      nextMonth: {
        title: '¿Listo para el Próximo Mes?',
        description: 'Tu próximo desafío se generará automáticamente el día 1.',
        descriptionWithLevel: 'Tu próximo desafío se generará automáticamente el día 1. ¡Con tu nuevo nivel de estrellas, espera un desafío mayor y mejores recompensas!',
        continue: 'Continuar',
      },
    },

    // Failure Modal
    failureModal: {
      title: 'Desafío finalizado',
      subtitle: 'Desafío Mensual',

      messages: {
        partial: 'Alcanzaste el {{percentage}}% en este desafío de {{category}}. ¡Casi lo logras — sigue adelante el próximo mes!',
        failure: 'Alcanzaste el {{percentage}}% en este desafío de {{category}}. ¡No te rindas — cada mes es un nuevo comienzo!',
      },

      progressStats: {
        completion: 'Completado',
        requirements: 'Requisitos cumplidos',
        activeDays: 'Días activos',
      },

      starImpact: {
        title: 'Impacto en estrellas',
        noChange: 'Tu nivel de estrellas se mantiene en {{stars}}★. Sin penalización por completado parcial.',
        warning: 'Primer desafío incompleto. Un fallo más reducirá tu nivel de estrellas.',
        demotion: 'Tu nivel de estrellas bajó de {{oldStars}}★ a {{newStars}}★ por desafíos incompletos consecutivos.',
      },

      streakReset: {
        title: 'Racha reiniciada',
        description: '¡Tu racha de {{previousStreak}} meses se ha reiniciado. Empieza a construir una nueva!',
      },

      motivation: {
        title: 'El próximo mes te espera',
        message: '¡Un nuevo desafío te espera. Usa lo que aprendiste este mes para volver más fuerte!',
      },

      button: 'Continuar',
    },

    // Detail Modal
    detailModal: {
      strategyDescription: 'Este es un desafío de dificultad {{rarity}} ({{stars}}★) diseñado para ayudarte a crecer consistentemente.',
      strategyDescriptionAdvance: '¡Completa este desafío para avanzar al siguiente nivel de estrellas y desbloquear mayores recompensas de XP!',
      strategyStarSystem: '⭐ Sistema de Estrellas: 100% = +1 estrella. Dos fallos consecutivos (<100%) en misma categoría = -1 estrella.',
      strategyWarmUp: '🔥 Desafíos completos se desbloquean tras 20+ días activos. 3 calentamientos consecutivos = -1 estrella.',
      rewardTitle: '{{xp}} Puntos de Experiencia',
      streakBonus: '🔥 Bonificación de Racha: +{{bonus}} XP por {{count}} meses de racha',

      // Category-specific tips
      tips: {
        habits: [
          'Concéntrate en construir hábitos sostenibles que se alineen con tu estilo de vida.',
          'Comienza con hábitos más fáciles y aumenta gradualmente la dificultad.',
          'Rastrea tus hábitos diariamente para mantener la responsabilidad.',
          'Celebra las pequeñas victorias para mantenerte motivado durante todo el mes.',
          'Usa el apilamiento de hábitos para vincular nuevos hábitos con rutinas existentes.',
        ],
        journal: [
          'Reserva tiempo dedicado cada día para el journaling.',
          'Escribe auténticamente sobre tus experiencias y sentimientos.',
          'Usa indicaciones de journaling cuando te sientas atascado.',
          'Revisa entradas pasadas para rastrear tu crecimiento.',
          'Experimenta con diferentes estilos de journaling para encontrar lo que funciona.',
        ],
        goals: [
          'Divide metas grandes en hitos más pequeños y accionables.',
          'Revisa y ajusta tus metas semanalmente.',
          'Concéntrate en el progreso, no en la perfección.',
          'Documenta las lecciones aprendidas en el camino.',
          'Celebra los logros de hitos para mantener el impulso.',
        ],
        consistency: [
          'Preséntate cada día, incluso si el progreso parece pequeño.',
          'Construye rutinas que apoyen tus objetivos de consistencia.',
          'Rastrea tus actividades diarias para identificar patrones.',
          'Usa recordatorios y herramientas de responsabilidad.',
          'Recuerda que la consistencia se compone con el tiempo.',
        ],
        default: [
          'Mantente enfocado en tus objetivos durante todo el mes.',
          'Rastrea tu progreso diariamente para mantener el impulso.',
          'Celebra los hitos en el camino.',
          'Ajusta tu enfoque si es necesario, pero sigue avanzando.',
          'Recuerda por qué empezaste cuando surjan desafíos.',
        ],
      },
    },

    // Star Progress Indicator
    starProgress: {
      title: 'Progresión de Estrellas',
      categoryProgress: 'Progreso de {{category}}',
      loadingProgress: 'Cargando progreso...',

      // Empty state
      emptyState: {
        noChallengeHistory: 'Sin historial de desafíos aún',
        noCategoryHistory: 'Sin historial de desafíos de {{category}} aún',
        completeToSeeProgress: 'Completa desafíos mensuales para ver tu progreso',
      },

      // Performance Analysis
      performanceAnalysis: {
        title: 'Análisis de Rendimiento',
        overallRating: 'Calificación General',
        trend: 'Tendencia',
        successRate: 'Tasa de Éxito',
        strongest: 'Más Fuerte',
      },

      // Trend labels
      trends: {
        improving: 'mejorando',
        declining: 'decreciendo',
        stable: 'estable',
      },

      // Progress display
      percentageCompleted: '{{percentage}}% completado',
    },
  } as any,

  // Settings screen - Language section (PRIORITY 1)
  settings: {
    title: 'Ajustes',

    // Appearance
    appearance: 'Apariencia',
    theme: 'Tema',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    themeSystem: 'Sistema Auto',
    themeDescription: 'Elige tu esquema de color preferido',
    themeSystemDescription: 'Coincide con la configuración de tu dispositivo',
    lightMode: 'Modo Claro',
    darkMode: 'Modo Oscuro',
    systemAuto: 'Sistema Auto',
    systemAutoDescription: 'Coincide con la configuración de tu dispositivo',

    // Language
    language: 'Idioma',
    languageDescription: 'Selecciona tu idioma preferido',
    languageEnglish: 'English',
    languageGerman: 'Deutsch',
    languageSpanish: 'Español',

    // Feedback (haptics, sound, etc.)
    feedback: 'Feedback',
    hapticFeedback: 'Vibración Háptica',
    hapticFeedbackDescription: 'Vibración al marcar hábitos, completar desafíos y otras interacciones',

    // Notifications
    notifications: 'Notificaciones',
    morningNotification: 'Notificación Matutina',
    eveningNotification: 'Notificación Nocturna',
    notificationSettings: {
      errors: {
        loadFailed: 'No se pudo cargar la configuración de notificaciones',
        permissionsTitle: 'Permisos Requeridos',
        permissionsMessage: 'Se necesitan permisos de notificaciones para enviarte recordatorios. Puedes habilitarlos en la configuración del sistema.',
        permissionsFailed: 'No se pudieron solicitar permisos de notificaciones',
        settingsFailed: 'No se pudo abrir la configuración del sistema',
        afternoonUpdateFailed: 'No se pudo actualizar el recordatorio de la tarde',
        eveningUpdateFailed: 'No se pudo actualizar el recordatorio de la noche',
        afternoonTimeFailed: 'No se pudo actualizar la hora del recordatorio de la tarde',
        eveningTimeFailed: 'No se pudo actualizar la hora del recordatorio de la noche',
      },
      buttons: {
        openSettings: 'Abrir Configuración',
      },
    },

    // Analytics
    habitAnalytics: 'Análisis de Hábitos',
    individualHabitStats: 'Estadísticas Individuales de Hábitos',

    // Account
    account: 'Cuenta',
    login: 'Iniciar Sesión',
    register: 'Registrarse',
    logout: 'Cerrar Sesión',

    // About
    about: 'Acerca de',
    version: 'Versión',
    privacyPolicy: 'Política de Privacidad',
    termsOfService: 'Términos de Servicio',

    // Privacy
    privacy: 'Privacidad',
    privacyPolicyDescription: 'Cómo trata SelfRise tus datos',
    privacySettings: 'Ajustes de privacidad',
    privacySettingsDescription: 'Cambia tu consentimiento para anuncios y datos',

    // Tutorial & Onboarding
    tutorial: 'Tutorial',
    tutorialReset: 'Reiniciar Tutorial',
    tutorialResetDescription: 'Reiniciar el tutorial desde el principio',
    howItWorks: 'Como funciona SelfRise',
    howItWorksDescription: 'Lo que no se ve a simple vista',
    tutorialResetConfirmTitle: '¿Reiniciar Tutorial?',
    tutorialResetConfirmMessage: 'Esto reiniciará el tutorial desde el principio. Esta acción no se puede deshacer.',

    // Common
    cancel: 'Cancelar',
    reset: 'Reiniciar',
    success: 'Éxito',
    errorTitle: 'Error',
    resetting: 'Reiniciando...',
  } as any,

  // Days of week
  days: {
    monday: 'Lunes',
    tuesday: 'Martes',
    wednesday: 'Miércoles',
    thursday: 'Jueves',
    friday: 'Viernes',
    saturday: 'Sábado',
    sunday: 'Domingo',
    short: {
      monday: 'Lun',
      tuesday: 'Mar',
      wednesday: 'Mié',
      thursday: 'Jue',
      friday: 'Vie',
      saturday: 'Sáb',
      sunday: 'Dom',
    },
    shortest: {
      monday: 'L',
      tuesday: 'M',
      wednesday: 'M',
      thursday: 'J',
      friday: 'V',
      saturday: 'S',
      sunday: 'D',
    },
  } as any,

  // Achievements - All 78 achievements translated to Spanish
  achievements: {
    title: 'Sala de Trofeos',
    subtitle: 'Tu salón personal de la fama',

    // View mode toggle
    viewModeTrophyRoom: '🏠 Sala de Trofeos',
    viewModeBrowseAll: '🏆 Explorar Todos',

    // Loading states
    loadingTitle: 'Cargando Sala de Trofeos',
    loadingText: 'Puliendo tus logros...',

    // Overview Statistics
    overview: {
      unlockedCount: 'Desbloqueados',
      totalCount: 'Total',
      completionRate: 'Progreso',
      totalXP: 'XP Total',
      recentUnlocks: 'Recientes',
      nextToUnlock: 'Próximos',
      noAchievements: 'Aún no hay logros desbloqueados',
      getStarted: '¡Comienza a completar hábitos, escribe en tu diario y alcanza metas para desbloquear tu primer logro!',
      accessibilityLabel: 'Resumen de logros: {{unlocked}} de {{total}} logros desbloqueados, {{percent}}% completado, {{xp}} XP total ganado',
    },

    // Achievement Spotlight
    spotlight: {
      title: 'Destacado de Logros',
      titleWithEmoji: '🌟 Destacado de Logros',
      subtitle: 'Celebrando Tu Éxito',
      emptyTitle: 'Destacado de Logros',
      emptySubtitle: '¡Desbloquea logros para verlos destacados aquí con historias inspiradoras!',
      featuredAchievement: '✨ Logro Destacado ✨',
      rotationText: 'Rota cada 30 segundos',

      // Inspirational stories by rarity
      stories: {
        common1: 'Cada gran viaje comienza con un solo paso. Este logro marca el inicio de tu transformación.',
        common2: 'Pequeñas victorias conducen a grandes triunfos. Has dado un primer paso importante.',
        common3: 'La base del éxito se construye logro a logro. ¡Bien hecho!',

        rare1: 'La dedicación y la constancia te han traído hasta aquí. Este logro refleja tu creciente compromiso.',
        rare2: 'Estás desarrollando los hábitos de un campeón. Este logro raro prueba tu determinación.',
        rare3: 'La excelencia no es un acto, sino un hábito. Este logro muestra que estás construyendo ese hábito.',

        epic1: 'Los logros extraordinarios requieren esfuerzos extraordinarios. Has demostrado que tienes lo necesario.',
        epic2: 'Este logro épico te coloca entre los pocos dedicados que superan sus límites.',
        epic3: 'La grandeza no se da, se gana. Este logro es prueba de tu compromiso excepcional.',

        legendary1: 'Las leyendas no nacen, se forjan a través de la búsqueda incansable de la excelencia. Eres legendario.',
        legendary2: 'Este logro representa el pináculo de la dedicación. Te has unido a las filas de los extraordinarios.',
        legendary3: 'La historia recordará a quienes se atrevieron a ser grandes. Este logro legendario es tu huella en la eternidad.',
      },
    },

    // Categories
    categories: {
      all: 'Todos',
      habits: 'Hábitos',
      journal: 'Diario',
      goals: 'Metas',
      consistency: 'Consistencia',
      mastery: 'Maestría',
      social: 'Social',
      special: 'Especial',
    },

    // Rarity levels
    rarity: {
      common: 'Común',
      rare: 'Raro',
      epic: 'Épico',
      legendary: 'Legendario',
    },

    // Category metadata (for constants)
    categoryMeta: {
      habits: {
        name: 'Hábitos',
        description: 'Construir rutinas diarias consistentes',
      },
      journal: {
        name: 'Diario',
        description: 'Reflexionar y expresar gratitud',
      },
      goals: {
        name: 'Metas',
        description: 'Alcanzar tus sueños',
      },
      consistency: {
        name: 'Consistencia',
        description: 'Presentarte cada día',
      },
      mastery: {
        name: 'Maestría',
        description: 'Convertirte en la mejor versión de ti mismo',
      },
      special: {
        name: 'Especial',
        description: 'Logros únicos y de tiempo limitado',
      },
    },

    // Rarity metadata (for constants)
    rarityMeta: {
      common: 'Común',
      rare: 'Raro',
      epic: 'Épico',
      legendary: 'Legendario',
    },

    // Achievement Card
    card: {
      locked: 'Bloqueado',
      unlocked: 'Desbloqueado',
      unlockedOn: 'Desbloqueado el {{date}}',
      progress: 'Progreso: {{current}}/{{target}}',
      xpReward: '+{{xp}} XP',
      viewDetails: 'Ver Detalles',
      almostThere: '¡Casi lo logras!',
      keepGoing: '¡Sigue adelante!',
      accessibility_label: '{{name}}, logro de rareza {{rarity}}. Estado: {{status}}. {{description}}',
      accessibility_hint: 'Toca para ver más detalles sobre este logro',
    },

    // Celebration Modal
    celebration: {
      announcement: '¡Logro {{rarity}} desbloqueado: {{name}}! Has ganado {{xp}} puntos de experiencia.',
      continue_button: 'Continuar',
      continue_hint: 'Cerrar celebración de logro y volver a la app',
      rarity_common: '¡Trofeo desbloqueado!',
      rarity_rare: '¡Trofeo raro!',
      rarity_epic: '¡Trofeo épico!',
      rarity_legendary: '¡Trofeo legendario!',
      // One action, one moment (migration E8)
      alsoUnlocked: 'También desbloqueaste',
      trophiesUnlocked_one: '{{count}} trofeo desbloqueado',
      trophiesUnlocked_other: '{{count}} trofeos desbloqueados',
      opensTrophyRoom: 'Abre la Sala de Trofeos',
      xp_earned: 'XP Ganado',
    },

    // Achievement Detail Modal
    detail: {
      unlockedYesterday: 'Desbloqueado ayer',
      unlockedDaysAgo: 'Desbloqueado hace {{days}} días',
      unlockedWeeksAgo: 'Desbloqueado hace {{weeks}} semanas',
      unlockedRecently: 'Desbloqueado recientemente',
      recentlyUnlocked: 'Desbloqueado recientemente',
      titleUnlocked: '¡Logro Desbloqueado!',
      titleDetails: 'Detalles del Logro',
      detailsSection: 'Detalles del Logro',
      categoryLabel: 'Categoría:',
      rarityLabel: 'Rareza:',
      xpRewardLabel: 'Recompensa XP:',
      xpPointsUnit: 'puntos',
      progressToUnlock: 'Progreso para Desbloquear',
      progressLoading: 'Cargando progreso...',
      progressPercent: '{{percent}}% completado',
      howToUnlock: 'Cómo Desbloquear',
      estimatedDays: 'Estimado: {{days}} días restantes',
      lockedMessage: 'Este logro está bloqueado. ¡Sigue usando la app para desbloquearlo!',
      requirementFallback: 'Requisito del logro',
      actionHint: '¡Sigue trabajando hacia este objetivo!',
      closeButton: 'Cerrar detalles del logro',
      shareButton: 'Compartir logro',
      rarityCommon: 'COMÚN',
      rarityRare: 'RARO',
      rarityEpic: 'ÉPICO',
      rarityLegendary: 'LEGENDARIO',
      // Accessibility announcements
      accessibilityUnlocked: 'Detalles del logro: {{name}}. Este logro {{rarity}} está desbloqueado.',
      accessibilityLocked: 'Detalles del logro: {{name}}. Este logro {{rarity}} está bloqueado. Información de progreso disponible.',
    },

    // Achievement Preview System
    preview: {
      // Completion date formatting
      recentlyUnlocked: 'Desbloqueado recientemente',
      justNow: 'Justo ahora',
      daysAgo_one: 'Hace {{count}} día',
      daysAgo_other: 'Hace {{count}} días',
      hoursAgo_one: 'Hace {{count}} hora',
      hoursAgo_other: 'Hace {{count}} horas',
      minutesAgo_one: 'Hace {{count}} minuto',
      minutesAgo_other: 'Hace {{count}} minutos',

      // Time to complete
      achievedThroughDedication: 'Logrado con dedicación',
      achievedInDays_one: 'Logrado en {{count}} día',
      achievedInDays_other: 'Logrado en {{count}} días',
      achievedInWeeks_one: 'Logrado en {{count}} semana',
      achievedInWeeks_other: 'Logrado en {{count}} semanas',
      achievedInMonths_one: 'Logrado en {{count}} mes',
      achievedInMonths_other: 'Logrado en {{count}} meses',

      // Difficulty levels
      difficultyEasy: 'Fácil',
      difficultyMedium: 'Medio',
      difficultyHard: 'Difícil',
      difficultyLegendary: 'Legendario',
      difficultyUnknown: 'Desconocido',

      // Progress tips by category and level
      tips: {
        habits: {
          starting: 'Comienza creando y completando hábitos diariamente',
          building: 'Enfócate en la consistencia con tus hábitos existentes',
          advancing: '¡Estás construyendo un gran impulso de hábitos!',
          nearly_there: '¡Tan cerca de este logro de hábitos!',
        },
        journal: {
          starting: 'Comienza con entradas diarias de gratitud',
          building: 'Mantén tu práctica de escritura de diario',
          advancing: '¡Tu práctica de gratitud está creciendo fuerte!',
          nearly_there: '¡Casi desbloqueas este logro de diario!',
        },
        goals: {
          starting: 'Comienza estableciendo y trabajando en tus metas',
          building: 'Sigue haciendo progreso en tus metas',
          advancing: '¡Excelente progreso en metas!',
          nearly_there: '¡Casi completas este logro de metas!',
        },
        consistency: {
          starting: 'Enfócate en construir consistencia diaria',
          building: '¡Tu consistencia está mejorando!',
          advancing: '¡Gran racha de consistencia en construcción!',
          nearly_there: '¡Tan cerca de dominar la consistencia!',
        },
        mastery: {
          starting: 'Explora todas las funciones para ganar maestría',
          building: '¡Estás aprendiendo bien la app!',
          advancing: '¡Convirtiéndote en un verdadero experto de SelfRise!',
          nearly_there: '¡Casi alcanzas el nivel de maestría!',
        },
        special: {
          starting: 'Explora las funciones especiales de la app',
          building: '¡Buen uso de las funciones especiales!',
          advancing: '¡Desbloqueando capacidades especiales!',
          nearly_there: '¡Casi ganas este logro especial!',
        },
      },

      // Motivational messages
      motivation: {
        starting: '¡Cada viaje comienza con un solo paso!',
        building: '¡Estás construyendo un gran impulso!',
        advancing: '¡Excelente progreso - sigue así!',
        nearly_there: '¡Tan cerca de desbloquear este logro!',
      },

      // Action advice
      advice: {
        habits: 'Completa hábitos diariamente para progresar',
        journal: 'Escribe entradas de diario regularmente',
        goals: 'Establece y trabaja hacia tus metas',
        consistency: 'Mantén rachas diarias',
        mastery: 'Gana XP y sube de nivel',
        special: 'Explora todas las funciones de la app',
      },

      // Effort estimates
      effort: {
        almostThere: '¡Casi lo logras!',
        fewMoreDays: 'Unos días más',
        oneToTwoWeeks: '~1-2 semanas',
        twoToFourWeeks: '~2-4 semanas',
        severalWeeks: 'Varias semanas de esfuerzo',
      },

      // Default fallbacks
      default: {
        progress: 'Seguimiento de progreso...',
        action: '¡Sigue trabajando hacia esta meta!',
      },
    },
    history: {
      justNow: 'Justo ahora',
      today: 'Hoy',
      yesterday: 'Ayer',
      thisWeek: 'Esta semana',
      lastWeek: 'La semana pasada',
      thisMonth: 'Este mes',
      aWhileAgo: 'Hace un tiempo',
    },

    // Trophy Room Stats
    trophyRoom: {
      totalTrophies: 'Total de Trofeos',
      collected: 'Recogidos',
      completionRate: 'Tasa de Finalización',
      overallProgress: 'Progreso General',
      showingResults: 'Mostrando {{filtered}} de {{total}} Logros',
    },

    // Sorting
    sort: {
      byName: 'Nombre',
      byUnlockDate: 'Fecha de Desbloqueo',
      byRarity: 'Rareza',
      byCategory: 'Categoría',
      byProgress: 'Progreso',
      ascending: 'A-Z',
      descending: 'Z-A',
    },

    // Achievement Details Modal
    details: {
      title: 'Detalles del Logro',
      description: 'Descripción',
      category: 'Categoría',
      rarity: 'Rareza',
      xpReward: 'Recompensa XP',
      unlockCondition: 'Cómo Desbloquear',
      progress: 'Tu Progreso',
      unlockedDate: 'Fecha de Desbloqueo',
      timeToUnlock: 'Tiempo para Desbloquear',
      tips: 'Consejos',
      close: 'Cerrar',
      shareAchievement: 'Compartir Logro',
    },

    // Interactive Features
    interactive: {
      celebrationHistory: 'Celebraciones Recientes',
      achievementSpotlight: 'Logro Destacado',
      featuredAchievement: 'Logro Destacado',
      dailyChallenge: 'Desafío de Hoy',
      progressPreview: 'Vista Previa de Progreso',
      upcomingRewards: 'Recompensas Próximas',
    },

    // Statistics Panel
    stats: {
      title: 'Estadísticas de Logros',
      breakdown: 'Desglose por Categoría',
      rarityDistribution: 'Distribución de Rareza',
      unlockTimeline: 'Línea de Tiempo de Desbloqueos',
      averageTimeToUnlock: 'Tiempo Promedio para Desbloquear',
      totalXPEarned: 'XP Total de Logros',
      achievementRate: 'Tasa de Logros',
      consistencyScore: 'Puntuación de Consistencia',
      nextMilestone: 'Próximo Hito',
      daysActive: '{{days}} días activos',
      thisWeek: 'Esta Semana',
      thisMonth: 'Este Mes',
      allTime: 'Todo el Tiempo',
    },

    // Empty States
    empty: {
      noAchievements: 'Aún No Hay Logros',
      noAchievementsSubtitle: '¡Completa tu primer hábito, entrada de diario o meta para comenzar a ganar logros!',
      noSearchResults: 'No Se Encontraron Resultados',
      noSearchResultsSubtitle: 'Intenta ajustar tus términos de búsqueda o filtros.',
      noCategory: 'Aún no hay logros en esta categoría.',
      noCategorySubtitle: '¡Sigue usando la app y los logros aparecerán aquí!',
    },

    // Achievement Names (will be used for individual achievements)
    names: {
      firstSteps: 'Primeros Pasos',
      habitBuilder: 'Constructor de Hábitos',
      streakMaster: 'Maestro de Rachas',
      deepThinker: 'Pensador Profundo',
      goalGetter: 'Conseguidor de Metas',
      consistent: 'Consistente',
      dedicated: 'Dedicado',
      perfectMonth: 'Mes Perfecto',
    },

    // Achievement Descriptions (will be used for individual achievements)
    descriptions: {
      firstSteps: 'Creaste tu primer hábito, entrada de diario o meta.',
      habitBuilder: 'Creaste 5 hábitos diferentes.',
      streakMaster: 'Mantuviste una racha de 30 días.',
      deepThinker: 'Escribiste una entrada de diario con más de 200 caracteres.',
      goalGetter: 'Completaste tu primera meta.',
      consistent: 'Usaste la app durante 7 días consecutivos.',
      dedicated: 'Usaste la app durante 30 días consecutivos.',
      perfectMonth: 'Completaste todas las actividades durante 30 días.',
    },

    // Sharing
    sharing: {
      shareTitle: '¡Acabo de desbloquear un logro!',
      shareText: '¡Acabo de desbloquear "{{name}}" en SelfRise! 🏆 {{description}}',
      shareError: 'Error al compartir el logro. Por favor, inténtalo de nuevo.',
      copySuccess: '¡Detalles del logro copiados al portapapeles!',
      copyError: 'Error al copiar los detalles del logro.',
    },

    // Filtering and Search
    filter: {
      showAll: 'Mostrar Todos',
      unlockedOnly: 'Solo Desbloqueados',
      lockedOnly: 'Solo Bloqueados',
      byCategory: 'Por Categoría',
      byRarity: 'Por Rareza',
      searchPlaceholder: 'Buscar logros...',
      noResults: 'No se encontraron logros',
      noResultsSubtitle: 'Intenta ajustar tus filtros o criterios de búsqueda',
      clearFilters: 'Limpiar Filtros',
    },

    // Accessibility
    accessibility: {
      achievementCard: 'Tarjeta de logro para {{name}}',
      lockedAchievement: 'Logro bloqueado: {{name}}',
      unlockedAchievement: 'Logro desbloqueado: {{name}}, obtenido el {{date}}',
      progressBar: 'Progreso: {{progress}} por ciento completo',
      categoryFilter: 'Filtrar por categoría {{category}}',
      rarityBadge: 'Logro de rareza {{rarity}}',
      searchInput: 'Buscar logros por nombre o descripción',
      sortButton: 'Ordenar logros por {{criteria}}',
      filterButton: 'Filtrar logros',
      viewDetails: 'Ver detalles para el logro {{name}}',
    },

    // Achievement Names (78 achievements)
    achievementNames: {
      'loyalty-first-week': 'Primera Semana',
      'loyalty-two-weeks-strong': 'Dos Semanas Fuerte',
      'loyalty-three-weeks-committed': 'Tres Semanas Comprometido',
      'loyalty-month-explorer': 'Explorador de Mes',
      'loyalty-two-month-veteran': 'Veterano de Dos Meses',
      'loyalty-century-user': 'Usuario del Centenario',
      'loyalty-half-year-hero': 'Héroe de Medio Año',
      'loyalty-year-legend': 'Leyenda del Año',
      'loyalty-ultimate-veteran': 'Veterano Definitivo',
      'loyalty-master': 'Maestro de Lealtad',
    },

    // Achievement Requirements (78 achievements)
    achievementRequirements: {
      'first-habit': 'Crea tu primer hábito',
      'habit-builder': 'Crea 5 hábitos diferentes',
      'century-club': 'Completa 100 tareas de hábitos',
      'consistency-king': 'Completa 1000 tareas de hábitos',
      'century-streak': 'Mantén una racha de 75 días con cualquier hábito',
      'streak-champion': 'Logra una racha de 21 días con cualquier hábito',
      'multi-tasker': 'Completa 5 hábitos diferentes en un día',
      'habit-legend': 'Alcanza el Nivel 50 "Especialista V" con XP principalmente de actividades de hábitos',
      'first-journal': 'Escribe tu primera entrada de diario de gratitud',
      'deep-thinker': 'Escribe una entrada de diario con al menos 200 caracteres',
      'journal-enthusiast': 'Escribe 100 entradas de diario',
      'grateful-heart': 'Mantén una racha de escritura de diario de 7 días',
      'gratitude-guru': 'Logra una racha de escritura de diario de 30 días',
      'eternal-gratitude': 'Mantén una racha de diario de 100 días',
      'journal-streaker': 'Logra una racha de escritura de diario de 21 días',
      'bonus-seeker': 'Escribe 50 entradas de diario bonificadas',
      'first-star': 'Gana una estrella (primera entrada bonificada del día)',
      'five-stars': 'Gana una estrella 5 veces en total',
      'flame-achiever': 'Gana una llama (5 bonificaciones en un día) por primera vez',
      'bonus-week': 'Al menos 1 bonificación cada día durante 7 días seguidos',
      'crown-royalty': 'Gana una corona (10 bonificaciones en un día) por primera vez',
      'golden-bonus-streak': 'Al menos 3 bonificaciones cada día durante 7 días seguidos',
      'bonus-century': 'Escribe 200 entradas bonificadas en total',
      'star-beginner': 'Gana una estrella 10 veces en total',
      'star-collector': 'Gana una estrella 25 veces en total',
      'star-master': 'Gana una estrella 50 veces en total',
      'star-champion': 'Gana una estrella 100 veces en total',
      'star-legend': 'Gana una estrella 200 veces en total',
      'flame-starter': 'Gana una llama 5 veces en total',
      'flame-accumulator': 'Gana una llama 10 veces en total',
      'flame-master': 'Gana una llama 25 veces en total',
      'flame-champion': 'Gana una llama 50 veces en total',
      'flame-legend': 'Gana una llama 100 veces en total',
      'crown-achiever': 'Gana una corona 3 veces en total',
      'crown-collector': 'Gana una corona 5 veces en total',
      'crown-master': 'Gana una corona 10 veces en total',
      'crown-champion': 'Gana una corona 25 veces en total',
      'crown-emperor': 'Gana una corona 50 veces en total',
      'first-goal': 'Establece tu primer objetivo',
      'goal-getter': 'Completa tu primer objetivo',
      'ambitious': 'Establece un objetivo con valor de 1000 o más',
      'goal-champion': 'Completa 5 objetivos',
      'progress-tracker': 'Avanza en objetivos durante 7 días consecutivos',
      'mega-dreamer': 'Establece un objetivo con valor de 1,000,000 o más',
      'achievement-unlocked': 'Completa 10 objetivos',
      'million-achiever': 'Completa un objetivo con valor de 1,000,000 o más',
      'weekly-warrior': 'Mantén una racha de 7 días en cualquier hábito',
      'monthly-master': 'Logra una racha de 30 días',
      'hundred-days': 'Mantén una racha de 100 días de completar hábitos',
      'daily-visitor': 'Usa la app durante 7 días consecutivos',
      'dedicated-user': 'Usa la app durante 30 días consecutivos',
      'perfect-month': 'Completa actividades en las 3 áreas durante 28+ días en un mes',
      'triple-crown': 'Mantén rachas de 7+ días en hábitos, diario y objetivos simultáneamente',
      'goal-achiever': 'Completa 3 objetivos',
      'level-up': 'Alcanza el nivel 10 "Principiante V"',
      'selfrise-expert': 'Alcanza el nivel 25 "Adepto V"',
      'selfrise-master': 'Alcanza el nivel 50 "Especialista V"',
      'ultimate-selfrise-legend': 'Alcanza el nivel 100 "Mítico V"',
      'balance-master': 'Usa las 3 funciones en un día 10 veces',
      'trophy-collector-basic': 'Desbloquea 10 logros',
      'trophy-collector-master': 'Desbloquea 25 logros',
      'lightning-start': 'Crea y completa un hábito el mismo día 3 veces',
      'seven-wonder': 'Ten 7 o más hábitos activos simultáneamente',
      'persistence-pays': 'Regresa después de un descanso de 3+ días y completa 7 actividades',
      'legendary-master': 'Logra estado de élite en 3 categorías principales',
      'loyalty-first-week': '7 días activos en total',
      'loyalty-two-weeks-strong': '14 días activos en total',
      'loyalty-three-weeks-committed': '21 días activos en total',
      'loyalty-month-explorer': '30 días activos en total',
      'loyalty-two-month-veteran': '60 días activos en total',
      'loyalty-century-user': '100 días activos en total',
      'loyalty-half-year-hero': '183 días activos en total',
      'loyalty-year-legend': '365 días activos en total',
      'loyalty-ultimate-veteran': '500 días activos en total',
      'loyalty-master': '1000 días activos en total',
    },

    // HABITS ACHIEVEMENTS (8 achievements)
    first_habit: {
      name: 'Primeros Pasos',
      description: 'Crea tu primer hábito y comienza tu viaje hacia la superación personal'
    },
    habit_builder: {
      name: 'Constructor de Hábitos',
      description: 'Crea 5 hábitos diferentes para diversificar tu desarrollo personal'
    },
    century_club: {
      name: 'Club del Siglo',
      description: 'Completa 100 tareas de hábitos - únete a las filas élite de los ejecutores consistentes'
    },
    consistency_king: {
      name: 'Rey de la Consistencia',
      description: 'Completa 1000 tareas de hábitos - eres el maestro de la consistencia'
    },
    streak_champion: {
      name: 'Campeón de Rachas',
      description: 'Alcanza una racha de 21 días con cada hábito - construye un cambio duradero'
    },
    century_streak: {
      name: 'Racha del Siglo',
      description: 'Mantén una racha de 75 días con cada hábito - acercándote al estado legendario'
    },
    multi_tasker: {
      name: 'Multitarea',
      description: 'Completa 5 hábitos diferentes en un solo día - demuestra compromiso diverso'
    },
    habit_legend: {
      name: 'Leyenda de Hábitos',
      description: 'Alcanza el nivel 50 "Especialista V" con XP ganada principalmente de actividades de hábitos - verdadera maestría'
    },

    // JOURNAL ACHIEVEMENTS (33 achievements)
    first_journal: {
      name: 'Primera Reflexión',
      description: 'Escribe tu primera entrada en el diario de gratitud y comienza la práctica de mindfulness'
    },
    deep_thinker: {
      name: 'Pensador Profundo',
      description: 'Escribe una entrada de al menos 200 caracteres - muestra tu reflexión'
    },
    journal_enthusiast: {
      name: 'Entusiasta del Diario',
      description: 'Escribe 100 entradas - estás construyendo un hábito maravilloso de reflexión'
    },
    gratitude_guru: {
      name: 'Gurú de la Gratitud',
      description: 'Alcanza una racha de 30 días escribiendo en el diario - eres un maestro de la reflexión diaria'
    },
    eternal_gratitude: {
      name: 'Gratitud Eterna',
      description: 'Mantén una racha de 100 días en el diario - tu práctica de gratitud es legendaria'
    },
    bonus_seeker: {
      name: 'Buscador de Bonos',
      description: 'Escribe 50 entradas bonus - vas más allá en tu práctica de gratitud'
    },
    journal_streaker: {
      name: 'Guardián de la Gratitud',
      description: 'Escribe en tu diario durante 21 días consecutivos'
    },
    triple_crown: {
      name: 'Triple Corona',
      description: 'Mantén rachas de 7+ días en hábitos, diario y metas simultáneamente'
    },
    lightning_start: {
      name: 'Inicio Relámpago',
      description: 'Crea y completa un hábito 3 veces el mismo día - ejecutor inmediato'
    },
    first_star: {
      name: 'Primera Estrella',
      description: 'Gana tu primera estrella (primera entrada bonus del día) - descubre la gratitud expandida'
    },
    five_stars: {
      name: 'Cinco Estrellas',
      description: 'Gana estrellas 5 veces en total - expansión regular de la práctica de gratitud'
    },
    flame_achiever: {
      name: 'Logrador de Llamas',
      description: 'Gana tu primera llama (5 bonos en un día) - un día de intensa gratitud y reflexión'
    },
    bonus_week: {
      name: 'Semana Bonus',
      description: '7 días consecutivos con al menos 1 bonus cada día - una semana de práctica expandida consistente'
    },
    crown_royalty: {
      name: 'Realeza de la Corona',
      description: 'Gana tu primera corona (10 bonos en un día) - día cumbre de reflexión con estatus real'
    },
    golden_bonus_streak: {
      name: 'Racha Dorada de Bonos',
      description: '7 días consecutivos con al menos 3 bonos cada día - una semana de reflexión profunda y expandida'
    },
    bonus_century: {
      name: 'Siglo de Bonos',
      description: 'Escribe 200 entradas bonus en total - maestro definitivo de la práctica de gratitud expandida'
    },
    star_beginner: {
      name: 'Principiante Estelar',
      description: 'Gana estrellas 10 veces en total - coleccionista inicial de experiencias bonus'
    },
    star_collector: {
      name: 'Coleccionista de Estrellas',
      description: 'Gana estrellas 25 veces en total - expansor regular de la práctica de gratitud'
    },
    star_master: {
      name: 'Maestro de Estrellas',
      description: 'Gana estrellas 50 veces en total - maestro de la reflexión diaria expandida'
    },
    star_champion: {
      name: 'Campeón de Estrellas',
      description: 'Gana estrellas 100 veces en total - campeón de la práctica expandida a largo plazo'
    },
    star_legend: {
      name: 'Leyenda de Estrellas',
      description: 'Gana estrellas 200 veces en total - maestro legendario de experiencias bonus'
    },
    flame_starter: {
      name: 'Iniciador de Llamas',
      description: 'Gana llamas 5 veces en total - maestro inicial de días intensos'
    },
    flame_accumulator: {
      name: 'Acumulador de Llamas',
      description: 'Gana llamas 10 veces en total - coleccionista de días excepcionales de gratitud'
    },
    flame_master: {
      name: 'Maestro de Llamas',
      description: 'Gana llamas 25 veces en total - maestro de días intensos sistemáticos'
    },
    flame_champion: {
      name: 'Campeón de Llamas',
      description: 'Gana llamas 50 veces en total - campeón de la reflexión diaria profunda'
    },
    flame_legend: {
      name: 'Leyenda de Llamas',
      description: 'Gana llamas 100 veces en total - maestro legendario de la práctica intensa de gratitud'
    },
    crown_achiever: {
      name: 'Logrador de Coronas',
      description: 'Gana coronas 3 veces en total - alcanza días de reflexión reales'
    },
    crown_collector: {
      name: 'Coleccionista de Coronas',
      description: 'Gana coronas 5 veces en total - coleccionista de experiencias reales de gratitud'
    },
    crown_master: {
      name: 'Maestro de Coronas',
      description: 'Gana coronas 10 veces en total - maestro de la reflexión real'
    },
    crown_champion: {
      name: 'Campeón de Coronas',
      description: 'Gana coronas 25 veces en total - campeón de días reales de gratitud'
    },
    crown_emperor: {
      name: 'Emperador de Coronas',
      description: 'Gana coronas 50 veces en total - estatus imperial en la práctica de reflexión profunda'
    },

    // GOALS ACHIEVEMENTS (8 achievements)
    first_goal: {
      name: 'Primera Visión',
      description: 'Establece tu primera meta y define hacia dónde va tu viaje'
    },
    goal_getter: {
      name: 'Conquistador de Metas',
      description: 'Completa tu primera meta - estás convirtiendo sueños en realidad'
    },
    goal_champion: {
      name: 'Campeón de Metas',
      description: 'Completa 5 metas - te estás convirtiendo en maestro del logro'
    },
    ambitious: {
      name: 'Ambicioso',
      description: 'Establece una meta con valor objetivo de 1000 o más - sueñas en grande'
    },
    progress_tracker: {
      name: 'Rastreador de Progreso',
      description: 'Haz progreso en metas durante 7 días consecutivos - la consistencia lleva al éxito'
    },
    mega_dreamer: {
      name: 'Mega Soñador',
      description: 'Establece una meta con valor objetivo de 1.000.000 o más - sueñas en millones'
    },
    million_achiever: {
      name: 'Logrador Millonario',
      description: 'Completa una meta con valor objetivo de 1.000.000 o más - conviertes sueños masivos en realidad'
    },
    goal_achiever: {
      name: 'Realizador de Sueños',
      description: 'Completa 3 metas - conviertes sueños en realidad'
    },

    // CONSISTENCY ACHIEVEMENTS (6 achievements)
    weekly_warrior: {
      name: 'Guerrero Semanal',
      description: 'Mantén una racha de 7 días en cada hábito - prueba tu dedicación'
    },
    monthly_master: {
      name: 'Maestro Mensual',
      description: 'Alcanza una racha de 30 días - realmente estás construyendo hábitos duraderos'
    },
    hundred_days: {
      name: 'Centurión',
      description: 'Alcanza 100 días de consistencia - únete a las filas élite de los maestros de hábitos'
    },
    daily_visitor: {
      name: 'Visitante Diario',
      description: 'Usa la app durante 7 días consecutivos - construye un hábito saludable'
    },
    dedicated_user: {
      name: 'Usuario Dedicado',
      description: 'Usa la app durante 30 días consecutivos - tu compromiso es inspirador'
    },
    perfect_month: {
      name: 'Mes Perfecto',
      description: 'Completa actividades en las 3 áreas (hábitos, diario, metas) durante 28+ días en cualquier mes'
    },

    // MASTERY ACHIEVEMENTS (9 achievements)
    level_up: {
      name: 'Subir de Nivel',
      description: 'Alcanza el nivel 10 "Principiante V" - te estás volviendo más fuerte'
    },
    selfrise_expert: {
      name: 'Experto SelfRise',
      description: 'Alcanza el nivel 25 "Adepto V" - has dominado los fundamentos'
    },
    selfrise_master: {
      name: 'Maestro SelfRise',
      description: 'Alcanza el nivel 50 "Especialista V" - eres un verdadero maestro de la superación personal'
    },
    balance_master: {
      name: 'Maestro del Equilibrio',
      description: 'Usa las 3 funciones (hábitos, diario, metas) en un solo día 10 veces'
    },
    trophy_collector_basic: {
      name: 'Coleccionista de Trofeos',
      description: 'Desbloquea 10 logros - estás construyendo una colección impresionante'
    },
    trophy_collector_master: {
      name: 'Maestro de Trofeos',
      description: 'Desbloquea 25 logros - tu sala de trofeos es legendaria'
    },
    ultimate_selfrise_legend: {
      name: 'Leyenda Definitiva de SelfRise',
      description: 'Alcanza el nivel 100 "Mítico V" - has logrado la maestría definitiva de la superación personal'
    },
    loyalty_ultimate_veteran: {
      name: 'Veterano Definitivo',
      description: '500 días activos en total - tu dedicación es inigualable'
    },

    // SPECIAL ACHIEVEMENTS (14 achievements)
    grateful_heart: {
      name: 'Corazón Agradecido',
      description: 'Mantén una racha de 7 días escribiendo en el diario - la consistencia construye gratitud'
    },
    achievement_unlocked: {
      name: 'Logro Desbloqueado',
      description: 'Completa 10 metas - eres un conquistador legendario de metas'
    },
    seven_wonder: {
      name: 'Séptima Maravilla',
      description: 'Ten 7 o más hábitos activos simultáneamente - maestro de la organización'
    },
    persistence_pays: {
      name: 'La Persistencia Paga',
      description: 'Reanuda la actividad después de un descanso de 3+ días y completa 7 actividades - campeón del regreso'
    },
    legendary_master: {
      name: 'Leyenda SelfRise',
      description: 'Alcanza la maestría en todas las áreas: 10 metas completadas, 500 hábitos realizados, 365 entradas en el diario'
    },
    loyalty_first_week: {
      name: 'Primera Semana',
      description: '7 días activos en total - comienzo de tu viaje de lealtad'
    },
    loyalty_two_weeks_strong: {
      name: 'Dos Semanas Fuerte',
      description: '14 días activos en total - tu dedicación está creciendo'
    },
    loyalty_three_weeks_committed: {
      name: 'Tres Semanas Comprometido',
      description: '21 días activos en total - comprometido con tu crecimiento'
    },
    loyalty_month_explorer: {
      name: 'Explorador Mensual',
      description: '30 días activos en total - explora tu potencial'
    },
    loyalty_two_month_veteran: {
      name: 'Veterano de Dos Meses',
      description: '60 días activos en total - experimentado en crecimiento personal'
    },
    loyalty_century_user: {
      name: 'Usuario del Siglo',
      description: '100 días activos en total - entre los usuarios élite'
    },
    loyalty_half_year_hero: {
      name: 'Héroe de Medio Año',
      description: '183 días activos en total - tu compromiso es legendario'
    },
    loyalty_year_legend: {
      name: 'Leyenda del Año',
      description: '365 días activos en total - has alcanzado estatus legendario'
    },
    loyalty_master: {
      name: 'Maestro de Lealtad',
      description: '1000 días activos en total - has alcanzado la lealtad definitiva'
    },

    // Achievement Progress Hints (245+ keys for progress tracking)
    progressHints: {
      // Default fallback
      default: {
        progress: 'Progreso hacia este logro',
        action: '¡Usa las funciones de la app para desbloquear este logro!'
      },

      // HABITS ACHIEVEMENTS (8 achievements = 24 keys)
      first_habit: {
        progress_incomplete: '¡Crea tu primer hábito para empezar!',
        progress_complete: '✅ ¡Primer hábito creado!',
        requirement: 'Crea tu primer hábito',
        action: '¡Ve a la pestaña de Hábitos y crea tu primer hábito!'
      },
      habit_builder: {
        progress: 'Crea 5 hábitos ({{current}}/{{target}})',
        requirement: 'Crea 5 hábitos diferentes para diversificar tu desarrollo',
        action: '¡Crea más hábitos para diversificar tu crecimiento!'
      },
      century_club: {
        progress: 'Completa 100 hábitos ({{current}}/{{target}})',
        requirement: 'Completa 100 tareas de hábitos en total',
        action: '¡Sigue completando tus hábitos diarios!'
      },
      consistency_king: {
        progress: 'Completa 1000 hábitos ({{current}}/{{target}})',
        requirement: 'Completa 1000 tareas de hábitos en total',
        action: '¡Estás construyendo una consistencia increíble!'
      },
      streak_champion: {
        progress: 'Alcanza racha de 21 días (mejor: {{current}} días)',
        requirement: 'Alcanza una racha de 21 días con un solo hábito',
        action: '¡Concéntrate en la consistencia con un hábito!'
      },
      century_streak: {
        progress: 'Alcanza racha de 75 días (mejor: {{current}} días)',
        requirement: 'Mantén una racha de 75 días con cualquier hábito',
        action: '¡Dedicación increíble! ¡Mantén la racha viva!'
      },
      multi_tasker: {
        progress: 'Completa 5 hábitos en un día (mejor: {{current}})',
        requirement: 'Completa 5 hábitos diferentes en un solo día',
        action: '¡Desafíate con múltiples hábitos hoy!'
      },
      habit_legend: {
        progress: 'Alcanza Nivel 50 con 50%+ XP de hábitos (Nivel {{level}}, {{xpPercent}}% XP de hábitos)',
        requirement: 'Alcanza Nivel 50 con 50%+ XP de actividades de hábitos',
        action: '¡Concéntrate en actividades de hábitos para aumentar tu ratio de XP!'
      },

      // JOURNAL ACHIEVEMENTS - Basic (8 achievements = 24 keys)
      first_journal: {
        progress_incomplete: '¡Escribe tu primera entrada de gratitud!',
        progress_complete: '✅ ¡Primera reflexión completada!',
        requirement: 'Escribe tu primera entrada en el diario de gratitud',
        action: '¡Ve a la pestaña de Diario y escribe tu primera entrada!'
      },
      deep_thinker: {
        progress_checking: 'Verificando tus entradas reflexivas...',
        progress_complete_one: '✅ ¡{{count}} entrada profunda escrita!',
        progress_complete_other: '✅ ¡{{count}} entradas profundas escritas!',
        progress_incomplete: 'Entrada más larga hasta ahora: {{longest}}/200 caracteres',
        requirement: 'Escribe una entrada de diario con al menos 200 caracteres',
        action: '¡Exprésate completamente en tu próxima entrada de diario!',
        action_complete: '¡Sigue escribiendo con profundidad — tus reflexiones son cada vez más ricas!',
        action_incomplete: '¡Solo {{needed}} caracteres más en una sola entrada!'
      },
      journal_enthusiast: {
        progress: 'Escribe 100 entradas de diario ({{current}}/{{target}})',
        requirement: 'Escribe 100 entradas de diario en total',
        action: '¡Sigue expresando gratitud diariamente!'
      },
      grateful_heart: {
        progress: 'Mantén racha de 7 días (actual: {{current}} días)',
        requirement: 'Mantén una racha de escritura de diario de 7 días',
        action: '¡Mantén tu racha viva con entradas diarias!'
      },
      journal_streaker: {
        progress: 'Alcanza racha de 21 días (mejor: {{current}} días)',
        requirement: 'Escribe en tu diario durante 21 días consecutivos',
        action: '¡Construyendo un hábito fuerte de gratitud!'
      },
      gratitude_guru: {
        progress: 'Alcanza racha de 30 días (mejor: {{current}} días)',
        requirement: 'Alcanza una racha de escritura de diario de 30 días',
        action: '¡Te estás convirtiendo en un maestro de la gratitud!'
      },
      eternal_gratitude: {
        progress: 'Alcanza racha de 100 días (mejor: {{current}} días)',
        requirement: 'Mantén una racha de diario de 100 días',
        action: '¡Dedicación increíble a la gratitud!'
      },
      bonus_seeker: {
        progress: 'Escribe 50 entradas bonus ({{current}}/{{target}})',
        requirement: 'Escribe 50 entradas de diario bonus',
        action: '¡Ve más allá del mínimo diario con entradas bonus!'
      },

      // JOURNAL BONUS ACHIEVEMENTS - Basic (9 achievements = 27 keys)
      first_star: {
        progress_incomplete: '¡Consigue tu primer hito bonus ⭐!',
        progress_complete: '✅ ¡Primera estrella ganada!',
        requirement: 'Escribe tu primera entrada de diario bonus para obtener una estrella',
        action: '¡Escribe 4+ entradas de diario hoy para ganar tu primera ⭐!'
      },
      five_stars: {
        progress: 'Gana 5 estrellas en total ({{current}}/{{target}})',
        requirement: 'Gana hito ⭐ 5 veces en total',
        action: '¡Sigue escribiendo entradas bonus para ganar más estrellas!'
      },
      flame_achiever: {
        progress_incomplete: '¡Consigue tu primer hito de llama 🔥!',
        progress_complete: '✅ ¡Primera llama ganada!',
        requirement: 'Escribe 5+ entradas bonus en un día para ganar una llama',
        action: '¡Desafíate con 8+ entradas de diario en un día!'
      },
      bonus_week: {
        progress: 'Racha bonus 7 días ({{current}}/{{target}})',
        requirement: 'Escribe al menos 1 entrada bonus durante 7 días consecutivos',
        action: '¡Escribe 4+ entradas diarias para mantener tu racha bonus!'
      },
      crown_royalty: {
        progress_incomplete: '¡Consigue tu primer hito de corona 👑!',
        progress_complete: '✅ ¡Primera corona ganada!',
        requirement: 'Escribe 10+ entradas bonus en un día para ganar una corona',
        action: '¡Ve por el estatus real con 13+ entradas de diario en un día!'
      },
      golden_bonus_streak: {
        progress: 'Racha bonus dorada 7 días ({{current}}/{{target}})',
        requirement: 'Escribe 3+ entradas bonus diarias durante 7 días consecutivos',
        action: '¡Escribe 6+ entradas diarias para la racha bonus definitiva!'
      },
      bonus_century: {
        progress: 'Escribe 200 entradas bonus ({{current}}/{{target}})',
        requirement: 'Escribe 200 entradas de diario bonus en total',
        action: '¡Maestría bonus definitiva - sigue escribiendo más allá del mínimo!'
      },

      // JOURNAL BONUS - Star Milestones (5 achievements = 15 keys)
      star_beginner: {
        progress: 'Gana 10 estrellas en total ({{current}}/{{target}})',
        requirement: 'Gana hito ⭐ 10 veces en total',
        action: '¡Construye tu colección de días bonus!'
      },
      star_collector: {
        progress: 'Gana 25 estrellas en total ({{current}}/{{target}})',
        requirement: 'Gana hito ⭐ 25 veces en total',
        action: '¡Te estás convirtiendo en un coleccionista de estrellas!'
      },
      star_master: {
        progress: 'Gana 50 estrellas en total ({{current}}/{{target}})',
        requirement: 'Gana hito ⭐ 50 veces en total',
        action: '¡Maestría de estrellas a la vista - sigue ganando hitos bonus!'
      },
      star_champion: {
        progress: 'Gana 75 estrellas en total ({{current}}/{{target}})',
        requirement: 'Gana hito ⭐ 75 veces en total',
        action: '¡Eres un verdadero campeón de estrellas!'
      },
      star_legend: {
        progress: 'Gana 100 estrellas en total ({{current}}/{{target}})',
        requirement: 'Gana hito ⭐ 100 veces en total',
        action: '¡Estatus legendario de coleccionista de estrellas - eres imparable!'
      },

      // JOURNAL BONUS - Flame Milestones (5 achievements = 15 keys)
      flame_starter: {
        progress: 'Gana 10 llamas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 🔥 10 veces en total',
        action: '¡Sigue teniendo esos días intensos de escritura!'
      },
      flame_accumulator: {
        progress: 'Gana 20 llamas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 🔥 20 veces en total',
        action: '¡Tu colección de llamas está creciendo!'
      },
      flame_master: {
        progress: 'Gana 35 llamas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 🔥 35 veces en total',
        action: '¡Maestro de sesiones intensas de gratitud!'
      },
      flame_champion: {
        progress: 'Gana 50 llamas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 🔥 50 veces en total',
        action: '¡Eres un campeón de llamas!'
      },
      flame_legend: {
        progress: 'Gana 75 llamas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 🔥 75 veces en total',
        action: '¡Estatus legendario de llamas - tu dedicación es inspiradora!'
      },

      // JOURNAL BONUS - Crown Milestones (5 achievements = 15 keys)
      crown_achiever: {
        progress: 'Gana 5 coronas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 👑 5 veces en total',
        action: '¡Estás alcanzando el estatus real de gratitud!'
      },
      crown_collector: {
        progress: 'Gana 10 coronas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 👑 10 veces en total',
        action: '¡Construyendo tu colección de coronas!'
      },
      crown_master: {
        progress: 'Gana 15 coronas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 👑 15 veces en total',
        action: '¡Maestro de días de diario real!'
      },
      crown_champion: {
        progress: 'Gana 25 coronas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 👑 25 veces en total',
        action: '¡Eres un campeón de coronas!'
      },
      crown_emperor: {
        progress: 'Gana 40 coronas en total ({{current}}/{{target}})',
        requirement: 'Gana hito 👑 40 veces en total',
        action: '¡Estatus imperial alcanzado - eres la realeza de la gratitud!'
      },

      // GOALS ACHIEVEMENTS (8 achievements = 24 keys)
      first_goal: {
        progress_incomplete: '¡Crea tu primera meta para empezar!',
        progress_complete: '✅ ¡Primera meta creada!',
        requirement: 'Crea tu primera meta',
        action: '¡Ve a la pestaña de Metas y establece tu primera meta!'
      },
      goal_getter: {
        progress_incomplete: 'Completa tu primera meta (0/1)',
        progress_complete: '✅ ¡Primera meta completada!',
        requirement: 'Completa tu primera meta',
        action: '¡Termina una de tus metas para ganar este trofeo!'
      },
      goal_achiever: {
        progress: 'Completa 5 metas ({{current}}/{{target}})',
        requirement: 'Completa 5 metas en total',
        action: '¡Sigue completando tus metas!'
      },
      goal_champion: {
        progress: 'Completa 20 metas ({{current}}/{{target}})',
        requirement: 'Completa 20 metas en total',
        action: '¡Eres un campeón logrando metas!'
      },
      achievement_unlocked: {
        progress: 'Completa 10 metas ({{current}}/{{target}})',
        progress_incomplete: '¡Completa tu primera meta!',
        progress_complete: '✅ ¡Primera meta completada!',
        requirement: 'Completa tu primera meta',
        action: '¡Haz progreso en tus metas activas!'
      },
      ambitious: {
        progress_incomplete: '¡Crea una meta con valor objetivo de 1000+!',
        progress_complete: '✅ ¡Meta grande creada!',
        requirement: 'Crea una meta con valor objetivo de 1000 o más',
        action: '¡Piensa en grande y establece una meta ambiciosa!'
      },
      progress_tracker: {
        progress: 'Actualiza progreso de meta durante 10 días ({{current}}/{{target}})',
        requirement: 'Actualiza progreso de meta durante 10 días consecutivos',
        action: '¡Sigue rastreando tu progreso diario de metas!'
      },
      goal_explorer: {
        progress: 'Crea metas en 3 categorías ({{current}}/{{target}})',
        requirement: 'Crea metas en 3 categorías diferentes',
        action: '¡Diversifica tus metas entre categorías!'
      },

      // CONSISTENCY ACHIEVEMENTS (8 achievements = 24 keys)
      weekly_warrior: {
        progress: 'Usa la app durante 7 días ({{current}}/{{target}})',
        requirement: 'Usa la app durante 7 días consecutivos',
        action: '¡Mantén tu racha diaria viva!'
      },
      monthly_master: {
        progress: 'Usa la app durante 30 días ({{current}}/{{target}})',
        requirement: 'Usa la app durante 30 días consecutivos',
        action: '¡Estás construyendo una consistencia increíble!'
      },
      hundred_days: {
        progress: 'Usa la app durante 100 días ({{current}}/{{target}})',
        requirement: 'Usa la app durante 100 días consecutivos',
        action: '¡Consistencia legendaria - sigue así!'
      },
      daily_visitor: {
        progress: 'Abre la app {{current}} veces',
        requirement: 'Abre la app regularmente durante {{target}} días en total',
        action: '¡Haz de la app parte de tu rutina diaria!'
      },
      dedicated_user: {
        progress: '{{current}} días activos en total',
        requirement: 'Sé activo durante {{target}} días en total (no consecutivos)',
        action: '¡Sigue volviendo y creciendo!'
      },
      perfect_month: {
        progress: 'Días perfectos este mes: {{current}}/{{target}}',
        requirement: 'Completa los tres tipos de actividad cada día durante 30 días',
        action: '¡Completa hábitos, diario y metas diariamente!'
      },
      triple_crown: {
        progress_incomplete: '¡Completa hábitos, diario y metas hoy!',
        progress_complete: '✅ ¡Triple corona ganada!',
        requirement: 'Completa al menos un hábito, entrada de diario y progreso de meta en un día',
        action: '¡Haz los tres tipos de actividad hoy para la corona!'
      },
      balance_master: {
        progress: 'Días equilibrados: {{current}}/{{target}}',
        requirement: 'Usa las tres funciones (hábitos, diario, metas) en un día, {{target}} veces en total',
        action: '¡Sigue equilibrando todas las áreas de crecimiento!'
      },

      // MASTERY ACHIEVEMENTS (9 achievements = 27 keys)
      level_up: {
        progress: 'Alcanza Nivel 10 (actual: Nivel {{current}})',
        requirement: 'Alcanza Nivel 10',
        action: '¡Sigue ganando XP a través de actividades!'
      },
      selfrise_expert: {
        progress: 'Alcanza Nivel 25 (actual: Nivel {{current}})',
        requirement: 'Alcanza Nivel 25',
        action: '¡Te estás convirtiendo en un experto de SelfRise!'
      },
      selfrise_master: {
        progress: 'Alcanza Nivel 50 (actual: Nivel {{current}})',
        requirement: 'Alcanza Nivel 50',
        action: '¡Nivel maestro acercándose - sigue creciendo!'
      },
      ultimate_selfrise_legend: {
        progress: 'Alcanza Nivel 100 (actual: Nivel {{current}})',
        requirement: 'Alcanza el Nivel 100 máximo',
        action: '¡El logro definitivo - el estatus legendario te espera!'
      },
      trophy_collector_basic: {
        progress: 'Desbloquea 10 logros ({{current}}/{{target}})',
        requirement: 'Desbloquea 10 logros en total',
        action: '¡Sigue desbloqueando logros en todas las categorías!'
      },
      trophy_collector_master: {
        progress: 'Desbloquea 30 logros ({{current}}/{{target}})',
        requirement: 'Desbloquea 30 logros en total',
        action: '¡Estatus de coleccionista maestro - encuentra todos los logros!'
      },
      balance_master_alt: {
        progress: 'Días equilibrados: {{current}}/{{target}}',
        requirement: 'Usa hábitos, diario y metas en un día durante {{target}} días',
        action: '¡Sigue usando las tres funciones diariamente!'
      },
      harmony_streak: {
        progress: 'Racha de armonía actual: {{current}} días',
        requirement: 'Mantén armonía (todas las funciones) durante {{target}} días consecutivos',
        action: '¡Completa hábitos, diario y metas cada día!'
      },

      // SPECIAL ACHIEVEMENTS (14 achievements = 42 keys)
      lightning_start: {
        progress: 'Inicios rápidos: {{current}}/{{target}}',
        requirement: 'Crea y completa un hábito el mismo día ({{target}} veces)',
        action: '¡Crea un hábito y complétalo hoy!'
      },
      seven_wonder: {
        progress: 'Hábitos activos: {{current}}/{{target}}',
        requirement: 'Ten {{target}} hábitos activos simultáneamente',
        action: '¡Crea más hábitos para alcanzar {{target}} hábitos activos!'
      },
      persistence_pays: {
        progress: 'Regresos: {{current}}/{{target}}',
        requirement: 'Regresa a la app después de 7+ días de inactividad ({{target}} veces)',
        action: '¡Incluso si tomas un descanso, volver es lo que importa!'
      },
      legendary_master: {
        progress: '{{current}}% hacia estatus legendario',
        requirement: 'Completa todos los hitos principales en todas las categorías',
        action: '¡Domina cada aspecto de SelfRise para alcanzar el estatus legendario!'
      },

      // Loyalty Achievements (10 achievements = 30 keys)
      loyalty_first_week: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '7 días activos en total',
        action: '¡Sigue usando la app diariamente!'
      },
      loyalty_two_weeks_strong: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '14 días activos en total',
        action: '¡Tu compromiso está creciendo!'
      },
      loyalty_three_weeks_committed: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '21 días activos en total',
        action: '¡Tres semanas de dedicación!'
      },
      loyalty_month_explorer: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '30 días activos en total',
        action: '¡Explorando tu potencial!'
      },
      loyalty_two_month_veteran: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '60 días activos en total',
        action: '¡Experimentado en crecimiento personal!'
      },
      loyalty_century_user: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '100 días activos en total',
        action: '¡Estatus de usuario élite acercándose!'
      },
      loyalty_half_year_hero: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '183 días activos en total',
        action: '¡Tu compromiso es legendario!'
      },
      loyalty_year_legend: {
        progress: 'Días activos: {{current}}/{{target}})',
        requirement: '365 días activos en total',
        action: '¡Estatus legendario al alcance!'
      },
      loyalty_ultimate_veteran: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '500 días activos en total',
        action: '¡Dedicación definitiva!'
      },
      loyalty_master: {
        progress: 'Días activos: {{current}}/{{target}}',
        requirement: '1000 días activos en total',
        action: '¡Maestro de lealtad - eres imparable!'
      },
    },
  } as any,


  // Gamification System
  gamification: {
    chapter: {
      overline: 'Nuevo capítulo',
      line: 'Tienes por delante los niveles {{from}}–{{to}}.',
    },
    levelPanel: {
      close: 'Cerrar detalles del nivel',
      allLevels: 'Todos los niveles',
      multiplier: 'Multiplicador de {{factor}} XP',
      timeLeftHours_one: 'Queda {{count}} h',
      timeLeftHours_other: 'Quedan {{count}} h',
      timeLeftMinutes_one: 'Queda {{count}} min',
      timeLeftMinutes_other: 'Quedan {{count}} min',
      harmonyDays: '{{done}} de {{required}} días',
      harmonyNext_one: 'El próximo, mañana',
      harmonyNext_other: 'El próximo en {{count}} días',
      partHabits: 'Hábitos',
      partJournal: 'Diario',
      partGoals: 'Metas',
      partDone: '{{part}}: hecho hoy',
      partOpen: '{{part}}: aún no hoy',
      harmonyHint: 'Un día cuenta con un hábito hecho, tres entradas en el diario y un paso en una meta.',
      switchOn: 'Activar {{factor}} XP por {{hours}} h',
      readyTitle: '{{factor}} XP está listo',
      noteAction: 'Activar',
    },
    // The level badge (migration E7)
    badge: {
      levelWithMark: 'Nivel {{level}}. {{mark}}',
      markRunning: '{{factor}} XP activado',
      markReady: '{{factor}} XP listo para activar',
      levelUpTag: 'NUEVO NIVEL · {{level}}',
      levelUpLabel: 'Subiste de nivel. Nivel {{level}}',
    },
    // Level label (used in level up modals)
    level: 'Nivel',

    xp: {
      amount: '{{xp}} XP',
      amountLost: '−{{xp}} XP',
      label: 'Puntos de Experiencia',
      short: 'EXP',
      gained: 'EXP Ganados',
      lost: 'EXP Perdidos',
      total: 'EXP Totales',
      loading: 'Cargando EXP...',

      sources: {
        habit_completion: 'Hábito Completado',
        habit_bonus: 'Bonus de Hábito',
        journal_entry: 'Entrada de Diario',
        journal_bonus: 'Bonus de Diario',
        journal_bonus_milestone: 'Hito de Bonus de Diario',
        goal_progress: 'Progreso de Meta',
        goal_completion: 'Meta Completada',
        goal_milestone: 'Hito de Meta',
        habit_streak_milestone: 'Hito de Racha de Hábito',
        journal_streak_milestone: 'Hito de Racha de Diario',
        achievement_unlock: 'Logro Desbloqueado',
        general_activity: 'Actividad',
        daily_engagement: 'Compromiso Diario',
        monthly_challenge: 'Desafío Mensual',
        xp_multiplier_bonus: 'Bonus de Multiplicador',
        loyalty_milestone: 'Hito de Lealtad',
        daily_activity: 'Actividad Diaria',
        inactive_user_return: 'Bono de Regreso',
      },



      popup: {
        gained: 'Se ganaron {{amount}} puntos de experiencia de {{source}}',
        lost: 'Se perdieron {{amount}} puntos de experiencia de {{source}}',
        amount_label: '{{sign}} {{amount}} puntos de experiencia',
      },


      // XP Notification Component - Source Names (plural forms for display)
      xpNotification: {
        sources: {
          habits: 'hábitos',
          journalEntries: 'entradas de diario',
          journalMilestones: 'hitos de diario',
          goals: 'metas',
          goalProgress: 'avances de meta',
          goalMilestones: 'hitos de meta',
          streaks: 'rachas',
          achievements: 'logros',
          monthlyChallenges: 'desafíos mensuales',
          multiplierBonuses: 'bonos de multiplicador',
          recommendations: 'recomendaciones',
          activities: 'actividades',
        },
        sources_one: {
          habits: 'hábito',
          journalEntries: 'entrada de diario',
          journalMilestones: 'hito de diario',
          goals: 'meta',
          goalProgress: 'avance de meta',
          goalMilestones: 'hito de meta',
          streaks: 'racha',
          achievements: 'logro',
          monthlyChallenges: 'desafío mensual',
          multiplierBonuses: 'bono de multiplicador',
          recommendations: 'recomendación',
          activities: 'actividad',
        },
        // Frases completas en lugar de sustantivo + un «completado» global: antes
        // decía «3 entradas de diario completado». El español además exige
        // concordancia de género y número, así que la frase entera vive aquí.
        summaries: {
          habits: { one: 'Hábito completado', other: '{{count}} hábitos completados' },
          journalEntries: { one: 'Entrada de diario escrita', other: '{{count}} entradas de diario escritas' },
          journalMilestones: { one: 'Hito de diario alcanzado', other: '{{count}} hitos de diario alcanzados' },
          goalProgress: { one: 'Meta actualizada', other: '{{count}} avances de meta registrados' },
          goals: { one: 'Meta completada', other: '{{count}} metas completadas' },
          goalMilestones: { one: 'Hito de meta alcanzado', other: '{{count}} hitos de meta alcanzados' },
          streaks: { one: 'Hito de racha alcanzado', other: '{{count}} hitos de racha alcanzados' },
          achievements: { one: 'Logro desbloqueado', other: '{{count}} logros desbloqueados' },
          monthlyChallenges: { one: 'Desafío mensual completado', other: '{{count}} desafíos mensuales completados' },
          multiplierBonuses: { one: 'Bono de multiplicador obtenido', other: '{{count}} bonos de multiplicador obtenidos' },
          activities: { one: 'Actividad completada', other: '{{count}} actividades completadas' },
        },
        messages: {
          completed: 'completado',
          balanced: 'Actividades balanceadas (sin progreso neto)',
          reversed: 'Progreso revertido',
          updated: 'Actividades actualizadas',
          and: 'y',
        },
        announcements: {
          balanced: 'No se ganaron ni perdieron puntos de experiencia netos de actividades recientes',
          decreased: 'Se perdieron {{xp}} puntos de experiencia de actividades recientes',
          single: 'Se ganaron {{xp}} puntos de experiencia al completar {{count}} {{source}}',
          multipleSame: 'Se ganaron {{xp}} puntos de experiencia al completar {{count}} {{source}}',
          multipleMixed: 'Se ganaron {{xp}} puntos de experiencia al completar múltiples actividades',
        },
        accessibility: {
          notification: 'Notificación de puntos de experiencia: {{message}}',
          amount: 'Puntos de experiencia {{type}}: {{amount}}',
          typeGained: 'ganados',
          typeLost: 'perdidos',
          typeBalanced: 'balanceados',
        },
        unit: 'EXP',
      },
    },

    progress: {
      xpToLevel: 'Faltan {{xp}} XP para el nivel {{level}}',
      level: 'Nivel',
      progress: 'Progreso',
      to_next_level: 'to Level {{level}}',
      xp_remaining: '{{xp}} EXP restantes',
      loading: 'Cargando EXP...',
      levelProgressFull: 'Level {{currentLevel}}: {{progress}}% to Level {{nextLevel}}',
      xpProgressText: '{{current}}/{{total}} EXP',
      levelProgressCompact: 'Level {{level}}: {{progress}}%',

      accessibility: {
        label: 'Nivel de experiencia {{currentLevel}}, {{levelTitle}}. {{progress}} por ciento de progreso hasta el nivel {{nextLevel}}. {{xpRemaining}} puntos de experiencia restantes.{{#isMilestone}} Este es un nivel hito.{{/isMilestone}}',
        hint: 'Tu nivel de experiencia actual y progreso hacia el siguiente nivel.{{#isMilestone}} Has alcanzado un nivel hito especial.{{/isMilestone}}',
      },



    },

    levels: {
      rank: {
        novice: 'Novato',
        beginner: 'Principiante',
        learner: 'Estudiante',
        apprentice: 'Aprendiz',
        adept: 'Adepto',
        seeker: 'Buscador',
        adventurer: 'Aventurero',
        practitioner: 'Practicante',
        pathfinder: 'Explorador',
        specialist: 'Especialista',
        veteran: 'Veterano',
        expert: 'Experto',
        guardian: 'Guardián',
        warden: 'Custodio',
        challenger: 'Retador',
        master: 'Maestro',
        elite: 'Élite',
        champion: 'Campeón',
        grandmaster: 'Gran maestro',
        mythic: 'Mítico',
      },
      journey: {
        title: 'Tu camino',
        ofTotal: 'de {{total}}',
        range: 'Niveles {{from}}–{{to}}',
        reached_one: '{{count}} de {{size}} alcanzado',
        reached_other: '{{count}} de {{size}} alcanzados',
        allReached: 'Todos alcanzados',
        ahead: 'Aún por delante',
        here: 'Estás aquí',
        milestone: 'Hito · Nivel {{level}}',
        milestoneTrophy: 'Hito · trofeo “{{name}}”',
        nextMilestone_one: 'Próximo hito: Nivel {{level}} · falta {{count}} nivel',
        nextMilestone_other: 'Próximo hito: Nivel {{level}} · faltan {{count}} niveles',
        top: 'Has llegado a la cima.',
      },
      current: 'Nivel Actual',
      next: 'Siguiente Nivel',
      milestone: 'Nivel Hito',
      rewards: 'Recompensas de Nivel',
      title: 'Título de Nivel',
      description: 'Descripción de Nivel',

      // Level Overview Screen
      overview: {
        currentBadge: 'Actual',
        xpRequiredSuffix: 'XP requeridos',
        rarity: {
          mythic: 'Mítico',
          legendary: 'Legendario',
          epic: 'Épico',
          rare: 'Raro',
          growing: 'Creciente',
          beginner: 'Principiante',
        },
      },
    },


    celebration: {
      level_up_announcement: '¡Felicidades! ¡Has alcanzado el nivel {{level}}{{#isMilestone}}, un nivel hito{{/isMilestone}}!',
      level_up_modal: 'Celebración de logro de nivel {{level}}{{#isMilestone}} hito{{/isMilestone}}',
      level_up_section_accessibility: 'Detalles de logro de nivel {{level}}{{#isMilestone}} hito{{/isMilestone}}',
      level_badge_accessibility: 'Insignia de nivel {{level}}{{#isMilestone}} hito{{/isMilestone}}',
      level_title_accessibility: 'Título de nivel: {{title}}',
      continue_button_accessibility: 'Continuar y cerrar celebración',
      continue_button_hint: 'Toca para cerrar esta celebración y volver a la aplicación',

      emoji: {
        daily_complete: 'Emoji de celebración de fiesta',
        streak_milestone: 'Emoji de celebración de trofeo',
        bonus_milestone: 'Emoji de celebración de estrella',
        level_up: 'Emoji de celebración de subida de nivel',
      },
    },

    // XP Multiplier
    multiplier: {
      activatedLine: 'Usaste hábitos, diario y metas todos los días. Todo lo que ganes ahora cuenta {{factor}}.',
      harmonyOverline_one: 'Racha de armonía · {{count}} día',
      harmonyOverline_other: 'Racha de armonía · {{count}} días',
      boostTitle_one: '{{factor}}× XP durante {{count}} hora',
      boostTitle_other: '{{factor}}× XP durante {{count}} horas',
      welcomeBack: 'Hola de nuevo',
      boostLine_one: '{{factor}}× XP durante la próxima {{count}} hora',
      boostLine_other: '{{factor}}× XP durante las próximas {{count}} horas',
      factorTag: '{{factor}}× XP',
      continue: 'Continuar',
      harmonyActivated: '¡Racha de Armonía Activada!',
      achievementUnlocked: '🎯 ¡Logro Desbloqueado!',
      harmonyStreakLabel: 'Días de Racha de Armonía',
      bonusXP: 'XP Bonificación',
      duration: 'Duración del Multiplicador',
      activated: '🚀 ¡MULTIPLICADOR ACTIVADO!',
      activateButton: 'Activar 2x XP',
      duration24h: '24 horas',

      // XP Multiplier Indicator
      harmonyStreak: 'Racha de armonía',
      harmonyStreakProgress: 'Racha de Armonía: {{current}}/7',
      activeMultiplier: 'Multiplicador de XP activo: {{multiplier}}x, {{time}} restante',
      multiplierValue: '{{multiplier}}x XP',
      progressSubtext: 'Usa las 3 funciones diariamente para desbloquear 2x XP',
      noMultiplier: 'Sin Multiplicador',

      // Activation Messages
      activatingMultiplier: 'Activando multiplicador de racha de armonía',
      multiplierActivatedMessage: '¡Multiplicador activado! {{multiplier}}x XP por {{hours}} horas',
      activationFailed: 'Activación fallida: {{error}}',
      unknownError: 'Error desconocido',

      // Accessibility Labels
      activateMultiplierAccessibility: 'Activar multiplicador de 2x XP por 24 horas. Racha de armonía actual: {{streak}} días',
      activateMultiplierHint: 'Toca dos veces para activar el multiplicador',
      harmonyProgressAccessibility: 'Progreso de racha de armonía: {{current}} de 7 días necesarios',

      // Modal Content
      achievementDescription: '¡Has usado las tres funciones (Hábitos, Diario, Metas) diariamente durante {{days}} días consecutivos! Disfruta de recompensas de XP dobles durante las próximas 24 horas.',
      shareButton: '🎉 Compartir',
      shareAccessibility: 'Compartir tu logro',


      // Countdown Timer
      timerAccessibility: 'Multiplicador de XP: {{multiplier}}x, {{time}} restante',
      noActiveMultiplier: 'Sin multiplicador de XP activo',

      // Service-level messages
      errors: {
        alreadyActive: 'Multiplicador ya activo',
        alreadyRunning: 'Multiplicador {{source}} ya está activo',
        needHarmonyStreak: 'Se requieren {{days}} días de racha de armonía (actual: {{current}})',
        onCooldown: 'El multiplicador de armonía está en enfriamiento',
        cannotActivate: 'No se puede activar el multiplicador de armonía',
        cannotActivateInactive: 'No se puede activar el boost de usuario inactivo',
        userInactiveButActive: 'El usuario está inactivo pero el multiplicador ya está activo',
        userNotInactive: 'El usuario no está inactivo ({{days}} días desde la última actividad, se necesitan 4+)',
        challengeCooldownActive: 'El multiplicador de desafío está en enfriamiento, intenta más tarde',
      },
      descriptions: {
        harmonyStreak: 'Racha de Armonía: {{multiplier}}x XP ({{hours}}h restantes)',
        challengeReward: 'Recompensa de Desafío: {{multiplier}}x XP ({{hours}}h restantes)',
        achievementBonus: 'Bonus de Logro: {{multiplier}}x XP ({{hours}}h restantes)',
        specialEvent: 'Evento Especial: {{multiplier}}x XP ({{hours}}h restantes)',
        welcomeBack: '¡Hola de nuevo! {{multiplier}}x XP ({{hours}}h restantes)',
        default: 'Multiplicador {{multiplier}}x XP ({{hours}}h restantes)',
        harmonyActivated: '¡Racha de Armonía activada! {{hours}}h de 2x XP',
        welcomeBackBoost: '¡Hola de nuevo! 2x XP por {{hours}} horas',
        xpFor: '2x XP por {{hours}} horas',
        comebackBonus: 'Bonus de regreso: {{days}} días ausente',
        achievementComboActivated: '¡Combo de Logros! {{count}} logros desbloqueados - {{hours}}h de {{multiplier}}x XP',
        achievementCombo: 'Combo de Logros: {{multiplier}}x XP ({{hours}}h restantes)',
        challengeCompletedActivated: '¡Desafío Mensual Completado! {{stars}}★ - {{hours}}h de 1.5x XP',
      },
      notifications: {
        oneMoreDay: '¡Un día más de actividad equilibrada para desbloquear el Multiplicador 2x XP!',
        moreDays: '¡{{days}} días más de actividad equilibrada para desbloquear el Multiplicador 2x XP!',
      },
    },


    // Level tier descriptions
    levelTiers: {
      common: 'Nivel Común - Construyendo la base de tu viaje de crecimiento personal.',
      rare: 'Nivel Raro - Desarrollando consistencia y comprensión más profunda de tus hábitos.',
      epic: 'Nivel Épico - Dominando el arte de la superación personal con técnicas avanzadas.',
      legendary: 'Nivel Legendario - Logrando un crecimiento extraordinario e inspirando a otros.',
      mythic: 'Nivel Mítico - Trascendiendo límites ordinarios y convirtiéndote en un verdadero maestro.',
      default: 'Continuando tu viaje de crecimiento personal y superación.',
    },


    // XP Source descriptions
    xpSources: {
      habitCompletion: 'Hábito programado completado',
      habitBonus: 'Hábito completado en día no programado',
      habitStreakMilestone: 'Hito de racha de hábito alcanzado',
      journalEntry: 'Entrada de diario creada',
      journalBonus: 'Entrada de diario bonus creada',
      journalBonusMilestone: 'Hito de bonus de diario alcanzado',
      journalStreakMilestone: 'Hito de racha de diario alcanzado',
      goalProgress: 'Progreso añadido a la meta',
      goalCompletion: 'Meta completada',
      goalMilestone: 'Hito de meta alcanzado',
      achievementUnlock: 'Logro desbloqueado',
      monthlyChallenge: 'Desafío mensual completado',
      xpMultiplierBonus: 'Bonus de multiplicador de XP aplicado',
    },


    sources: {
      habit_completion: {
        icon_description: 'Icono de persona corriendo que representa la finalización del hábito',
      },
      habit_bonus: {
        icon_description: 'Icono de persona corriendo que representa el bonus de hábito',
      },
      journal_entry: {
        icon_description: 'Icono de escritura que representa la entrada de diario',
      },
      journal_bonus: {
        icon_description: 'Icono de escritura que representa el bonus de diario',
      },
      journal_bonus_milestone: {
        icon_description: 'Icono de estrella que representa el logro de hito de bonus de diario',
      },
      goal_progress: {
        icon_description: 'Icono de objetivo que representa el progreso de meta',
      },
      goal_completion: {
        icon_description: 'Icono de objetivo que representa la finalización de meta',
      },
      goal_milestone: {
        icon_description: 'Icono de estrella que representa el hito de meta',
      },
      habit_streak_milestone: {
        icon_description: 'Icono de fuego que representa el hito de racha de hábito',
      },
      journal_streak_milestone: {
        icon_description: 'Icono de fuego que representa el hito de racha de diario',
      },
      achievement_unlock: {
        icon_description: 'Icono de trofeo que representa el desbloqueo de logro',
      },
      weekly_challenge: {
        icon_description: 'Icono de trofeo que representa la finalización del desafío semanal',
      },
      general_activity: {
        icon_description: 'Icono de destellos que representa la actividad general',
      },
      monthly_challenge: {
        icon_description: 'Icono de calendario que representa el progreso del desafío mensual',
      },
      xp_multiplier_bonus: {
        icon_description: 'Icono de rayo que representa el multiplicador de bonus de regreso',
      },
      loyalty_milestone: {
        icon_description: 'Icono de medalla que representa un hito de lealtad',
      },
      daily_activity: {
        icon_description: 'Icono de destellos que representa la actividad diaria',
      },
      inactive_user_return: {
        icon_description: 'Icono de rayo que representa el bono de regreso',
      },
    },

    // Mensajes de validación
    validation: {
      xpMustBePositive: 'La cantidad de XP debe ser positiva',
      xpSubtractMustBePositive: 'La cantidad de XP a restar debe ser positiva',
    },
  } as any,

  // Help System
  help: {
    // Help rules of the new look (migration E6, 7.10) — one source for the sheet and the rules page
    topics: {
      pace: 'Cómo se calcula el ritmo',
      journalDay: 'Cómo funciona el día del diario',
      frozen: 'Cómo funciona una racha congelada',
      multiplier: 'Cómo funciona el multiplicador de XP',
      makeUp: 'Cómo se recuperan los días perdidos',
      stars: 'Cómo funcionan las estrellas del reto',
    },
    rules: {
      pace: {
        title: 'Tu ritmo, en pocas palabras',
        text: 'Una meta con fecha límite compara tu ritmo con la línea recta hasta ella y te dice si llegarás a tiempo.',
      },
      three: {
        title: 'Tres entradas mantienen tu racha',
        text: 'Escribe tres al día y la racha crece en uno. Cada una de las tres da {{perEntry}} XP.',
      },
      bonus: {
        title: 'Escribir más tiene premio',
        text: 'Las entradas 4, 8 y 13 del día suman +{{star}}, +{{flame}} y +{{crown}} XP. De la 4 a la 13 dan {{each}} XP cada una; a partir de la 14, nada más.',
      },
      frozen: {
        title: 'Un día perdido congela la racha',
        text: 'No se rompe. Mira un anuncio corto por cada día perdido, hasta {{maxDays}} días, y la racha sigue. O empieza de nuevo. Las entradas nuevas esperan hasta que decidas.',
      },
      harmony: {
        title: '{{days}} días con las tres = {{factor}} XP',
        text: 'Un día cuenta con un hábito hecho, tres entradas en el diario y un paso en una meta. Después de {{days}} seguidos, actívalo desde la insignia de nivel: todo vale {{factor}} XP durante {{hours}} horas. El siguiente es posible {{cooldownDays}} días después.',
      },
      makeUp: {
        title: 'Un día extra recupera uno perdido',
        text: '¿Hiciste un hábito un día que no estaba programado? Cubre un día programado que perdiste en la misma semana, de lunes a domingo, uno por uno. El día salvado aparece como un anillo, unido al día que lo recuperó.',
      },
      stars: {
        title: 'Estrellas por área',
        text: 'Cada área tiene de 1 a 5 estrellas: más estrellas, reto más grande y mayor recompensa. Completar un reto suma una estrella a su área. Dos meses seguidos sin completarlo restan una si el segundo termina por debajo del {{keepPercent}} %.',
      },
      warmUp: {
        title: 'Primero, calentamiento',
        text: 'Con menos de {{activeDays}} días activos recibes retos de calentamiento fáciles. No cambian tus estrellas, pero tras {{inRow}} seguidos tu área más alta baja una para que los siguientes te encajen.',
      },
    },
    allRules: 'Todas las reglas',
    howItWorksIntro: 'Todo lo de abajo es algo que la app hace por ti sin que se vea en pantalla. Lo evidente no esta aqui.',
    sections: {
      habits: 'Habitos',
      journal: 'Mi Diario',
      goals: 'Metas',
      progress: 'XP y progreso',
    },
    habits: {
      scheduling: {
        title: 'Programación de Hábitos',
        content: '¡Tú tienes el control! Elige qué días debe estar activo tu hábito (de lunes a domingo). Por ejemplo, si tu hábito es "Ir al gimnasio" y solo quieres ir los lunes, miércoles y viernes, marca solo esos días. En otros días, el hábito no aparecerá en tu lista, por lo que no afectará tu racha ni tu XP.'
      },
      bonusConversion: {
        title: 'Conversión de Bonus',
        content: 'Completa un hábito más de una vez al día y tus finalizaciones adicionales se convierten en BONUS. Cada bonus gana +10 XP (en lugar de +25 XP), ¡pero no hay límite! ¡Cuanto más hagas, más XP ganarás!'
      },
      makeupFunction: {
        title: 'Sistema Inteligente de Recuperación',
        content: '¡La vida pasa, y te cubrimos! ✨ Cuando te saltas un día programado, las veces que completes el hábito de más pueden convertirse automáticamente en la recuperación de ese día. Busca la marca dorada ✓ en tu calendario: significa que recuperaste un día perdido con tu esfuerzo extra.'
      }
    },
    journal: {
      selfRiseStreak: {
        title: 'Racha SelfRise',
        content: 'Tu racha SelfRise rastrea días consecutivos con al menos 3 entradas de gratitud. Alcanzar 7, 14, 21, 30, 100 y más días activa celebraciones especiales y grandes recompensas de XP.'
      },
      debtRecovery: {
        title: 'Recuperación de Racha',
        content: 'Si pierdes tu racha de diario, puedes recuperar hasta 3 días perdidos viendo un anuncio por cada día. Esto puede prevenir perder semanas de progreso debido a un solo día perdido.'
      }
    },
    goals: {
      overview: {
        title: 'Visión General de Metas',
        content: 'Establece metas cuantificables con unidades (€, kg, libros, etc.) y rastrea tu progreso. Las metas pueden ser a corto plazo (ahorrar €200) o a largo plazo (leer 52 libros en un año).'
      },
      predictions: {
        title: 'Predicciones',
        content: 'Basado en tu tasa de progreso reciente, SelfRise predice cuándo completarás tu meta. Utiliza múltiples métodos (lineal, tendencia, básico) para darte perspectivas realistas.'
      },
    },
    home: {
      recommendations: {
        title: 'Recomendaciones Personalizadas',
        content: 'Tu área "Para Ti" muestra sugerencias inteligentes como: "Escribe 2 entradas bonus de diario más hoy" o "Completa Yoga para mantener tu racha". Seguir estas recomendaciones te ayuda a mantenerte en camino y ganar logros.'
      },
      quickActions: {
        title: 'Acciones Rápidas',
        content: 'Atajos a lo que más haces 🚀 Añade un hábito, anota una gratitud o un auto-elogio, o define una nueva meta — sin buscar entre las pestañas.'
      },
      xpSystem: {
        title: 'Sistema XP',
        content: 'Gana XP completando hábitos (+25 XP), escribiendo entradas de diario (+10 XP), añadiendo progreso de metas (+15 XP), alcanzando hitos de racha y desbloqueando logros. ¡Tu XP determina tu nivel!'
      },
    },
    // NOTE (Fáze 12, N-12.5): a duplicate `achievements.trophyRoom` block used to
    // sit here. TrophyRoomStats reads `achievements.trophyRoom.*`, never
    // `help.achievements.trophyRoom.*`, so this copy existed only in DE/ES and was dead.
    challenges: {
      templates: {
        // HABITS templates
        habits_consistency_master: {
          title: 'Maestro de Consistencia',
          description: 'Completa tus hábitos programados consistentemente durante todo el mes',
          requirement: 'Completa tareas de hábitos programados',
          bonus1: 'Completación perfecta (+20% de bonus)',
          bonus2: 'Continuación de racha mensual (+100 XP por mes)',
          bonus3: 'Bonus de consistencia de fin de semana (+50 XP)'
        },
        habits_variety_champion: {
          title: 'Campeón de Variedad',
          description: 'Explora diferentes hábitos cada semana para construir una rutina diversa',
          requirement: 'Completa diferentes hábitos cada semana',
          bonus1: 'Descubrimiento de nuevo hábito (+25 XP por hábito nuevo)',
          bonus2: 'Hito de variedad semanal (+30 XP por semana)',
          bonus3: 'Bonus de equilibrio de categorías (+100 XP)'
        },
        habits_streak_builder: {
          title: 'Constructor de Rachas',
          description: 'Mantén rachas de hábitos consistentes durante todo el mes',
          requirement: 'Mantén rachas de hábitos por días consecutivos',
          bonus1: 'Recompensas de hito de racha (+50 XP por racha de 7 días)',
          bonus2: 'Rachas de múltiples hábitos (+75 XP de bonus)',
          bonus3: 'Racha de mes perfecto (+200 XP)'
        },
        habits_bonus_hunter: {
          title: 'Cazador de Bonus',
          description: 'Ve más allá de tus hábitos programados con completaciones bonus',
          requirement: 'Completa hábitos bonus por encima de tu horario',
          bonus1: 'Recompensas por completación bonus (+15 XP por bonus)',
          bonus2: 'Campeón de bonus diario (+50 XP por 5+ bonus)',
          bonus3: 'Maestro de bonus mensual (+200 XP)'
        },
        // JOURNAL templates
        journal_reflection_expert: {
          title: 'Experto en Reflexión',
          description: 'Escribe entradas de diario diarias durante todo el mes',
          requirement: 'Escribe entradas de diario en el número objetivo de días',
          bonus1: 'Recompensa por reflexión diaria (+15 XP por día)',
          bonus2: 'Consistencia semanal (+60 XP por semana)',
          bonus3: 'Mes perfecto de diario (+250 XP)'
        },
        journal_gratitude_guru: {
          title: 'Gurú de Gratitud',
          description: 'Enfócate en entradas de diario con tema de gratitud',
          requirement: 'Escribe entradas de diario enfocadas en gratitud',
          bonus1: 'Bonus de entrada de gratitud (+20 XP por entrada)',
          bonus2: 'Racha de gratitud semanal (+75 XP)',
          bonus3: 'Maestro de gratitud mensual (+250 XP)'
        },
        journal_consistency_writer: {
          title: 'Escritor Consistente',
          description: 'Mantén racha de escritura diaria en el diario',
          descriptionDynamic_one: 'Escribe en el diario cada día con 1 entrada al día para construir un hábito inquebrantable',
          descriptionDynamic_other: 'Escribe en el diario cada día con {{count}} entradas al día para construir un hábito inquebrantable',
          requirement: 'Escribe entradas de diario consecutivamente',
          bonus1: 'Recompensa por racha diaria (+25 XP por día)',
          bonus2: 'Hito de racha semanal (+100 XP)',
          bonus3: 'Racha de mes ininterrumpida (+400 XP)'
        },
        journal_depth_explorer: {
          title: 'Explorador de Profundidad',
          description: 'Escribe entradas de diario detalladas y reflexivas',
          requirement: 'Escribe entradas detalladas (200+ caracteres)',
          bonus1: 'Bonus de entrada detallada (+30 XP por entrada)',
          bonus2: 'Reflexión reflexiva (+100 XP semanalmente)',
          bonus3: 'Maestro de palabras (+350 XP mensualmente)'
        },
        // GOALS templates
        goals_progress_champion: {
          title: 'Campeón de Progreso',
          description: 'Haz progreso diario consistente hacia tus metas',
          requirement: 'Haz progreso en metas en el número objetivo de días',
          bonus1: 'Logro de progreso diario (+20 XP por día)',
          bonus2: 'Consistencia semanal (+50 XP por semana)',
          bonus3: 'Mes de progreso perfecto (+200 XP)'
        },
        goals_completion_master: {
          title: 'Logro Desbloqueado',
          description: 'Completa múltiples metas durante todo el mes',
          requirement: 'Completa el número objetivo de metas',
          bonus1: 'Bonus de completación de meta (+100 XP por meta)',
          bonus2: 'Logro de múltiples metas (+150 XP por 3+ metas)',
          bonus3: 'Bonus de gran meta (+200 XP por metas de valor 1000+)'
        },
        // CONSISTENCY templates
        consistency_triple_master: {
          title: 'Maestro Triple',
          description: 'Usa las tres funciones (hábitos, diario, metas) cada día',
          requirement: 'Usa hábitos, diario y metas diariamente',
          bonus1: 'Día triple perfecto (+30 XP por día)',
          bonus2: 'Logro triple semanal (+100 XP por semana)',
          bonus3: 'Maestro triple mensual (+300 XP)'
        },
        consistency_perfect_month: {
          title: 'Mes Perfecto',
          description: 'Alcanza mínimos diarios (1+ hábitos, 3+ entradas de diario) consistentemente',
          requirement: 'Cumple con los requisitos mínimos diarios consistentemente',
          bonus1: 'Logro de día perfecto (+50 XP por día)',
          bonus2: 'Bonus de semana perfecta (+200 XP por semana)',
          bonus3: 'Mes impecable (+500 XP por 100%)'
        },
        consistency_xp_champion: {
          title: 'Campeón de XP',
          description: 'Acumula XP total a través de compromiso mensual consistente',
          requirement: 'Acumula XP a través de todas las actividades de la app mensualmente',
          bonus1: 'Logros de hito (+50 XP por hito)',
          bonus2: 'Bonos de consistencia (+100 XP por bonus)',
          bonus3: 'Completación de mes perfecto (+500 XP por alcanzar el 100%)'
        },
        consistency_balance_expert: {
          title: 'Experto en Equilibrio',
          description: 'Mantén fuentes de XP equilibradas (ninguna fuente >60% del total)',
          requirement: 'Mantén uso equilibrado de funciones',
          bonus1: 'Bonus de equilibrio perfecto (+100 XP por semana)',
          bonus2: 'Campeón de variedad (+150 XP mensualmente)',
          bonus3: 'Logro de armonía (+200 XP por equilibrio excepcional)'
        }
      },
      detail: {
        tabOverview: 'Resumen',
        tabCalendar: 'Calendario',
        tabTips: 'Consejos',
        sectionDescription: 'Descripción del Desafío',
        sectionTimeline: 'Cronograma',
        labelDaysRemaining: 'Días Restantes',
        labelActiveDays: 'Días Activos',
        labelTotalDays: 'Días Totales',
        sectionRequirements: 'Progreso de Requisitos',
        sectionTips: 'Consejos para el Éxito',
        sectionStrategy: 'Estrategia Mensual',
        sectionRewards: 'Recompensas',
        rewardDescription: '¡Completa todos los requisitos para ganar esta recompensa de XP. La finalización perfecta (100%) gana XP adicional!',
        completed: '✓ Completado',
      },
      starDifficulty: {
        title: 'Dificultad de Estrellas',
        content: 'Los desafíos se clasifican por dificultad de estrellas (⭐ a ⭐⭐⭐⭐⭐). Los desafíos de mayor dificultad ofrecen mayores recompensas de XP pero requieren más dedicación para completarse.'
      },
    },
  } as any,

  // Tutorial System
  tutorial: {
    // Onboarding preferences gate (first launch: language, theme, notifications).
    // Everything else that lived here belonged to the 25-step tour and went with it.
    languageSetup: {
      title: 'Elige tu idioma 🌍',
      subtitle: 'Selecciona tu idioma preferido. Puedes cambiarlo en cualquier momento en Ajustes.',
      confirm: 'Confirmar',
    },
    themeSetup: {
      title: 'Elige tu apariencia 🎨',
      subtitle: 'Elige un aspecto claro u oscuro. Puedes cambiarlo en cualquier momento en Ajustes.',
      light: 'Claro',
      dark: 'Oscuro',
      confirm: 'Confirmar',
    },
  },

  onboarding: {
    skip: 'Omitir',
    welcome: {
      title: 'Bienvenido a SelfRise',
      tagline: 'Construye una vida mejor, un pequeño paso cada día.',
      promise: 'En un momento configuraremos tu primer hábito y tu primera meta. Solo lleva un minuto, y podrás cambiarlo todo más tarde.',
      cta: 'Vamos',
    },
    progressA11y: 'Paso {{current}} de {{total}}',

    habit: {
      title: '¿Qué quieres hacer con regularidad?',
      subtitle: 'Elige algo para empezar. Puedes cambiarlo todo más tarde.',
      customTile: 'Otra cosa',
      nameLabel: 'Nombre del Hábito',
      namePlaceholder: 'ej., Salir a caminar',
      daysLabel: '¿Qué días?',
      colorLabel: 'Seleccionar Color',
      iconLabel: 'Seleccionar Icono',
      cta: 'Crear Hábito',
    },

    habitPresets: {
      water: 'Beber agua',
      exercise: 'Hacer ejercicio',
      read: 'Leer',
      meditate: 'Meditar',
      sleep: 'Acostarse a tiempo',
      eatHealthy: 'Comer sano',
    },

    goal: {
      title: '¿Qué quieres lograr?',
      subtitle: 'Elige una meta. El número es solo una sugerencia — cámbialo libremente.',
      customTile: 'Otra cosa',
      nameLabel: 'Nombre de la Meta',
      namePlaceholder: 'ej., Correr una media maratón',
      targetLabel: 'Objetivo',
      unitLabel: 'Unidad',
      cta: 'Crear Meta',
    },

    done: {
      title: 'Un último paso',
      body: 'Marca tu hábito y observa cómo crece tu XP.',
      askTitleNamed: 'Último paso: marca «{{habit}}»',
      askBodyNamed: 'Toca el círculo de al lado cuando lo hayas hecho hoy.',
      later: 'Lo haré más tarde',
      dayOneTitle: 'Día 1 completado 🔥',
      dayOneBodyReminders: 'Así es SelfRise: un pequeño paso cada día. Vuelve mañana, te lo recordaremos por la tarde.',
      dayOneBodyNoReminders: 'Así es SelfRise: un pequeño paso cada día. Vuelve mañana y haz crecer tu racha.',
      laterTitle: 'Tu viaje empieza hoy 🌱',
      laterBodyNamed: 'Marca «{{habit}}» cuando lo hayas hecho hoy. Ese será tu Día 1.',
      laterBody: 'Marca tu hábito cuando lo hayas hecho hoy. Ese será tu Día 1.',
      laterReminder: 'Te lo recordaremos.',
      statXp: '+{{xp}} XP hoy',
      statLevel: 'Nivel {{level}}',
      statStreak: 'Racha de 1 día',
      cta: '¡Manos a la obra!',
      learnMore: 'Cómo funciona todo →',
    },
  },

  // Notifications
  notifications: {
    priming: {
      title: 'Mantén el ritmo 🔔',
      message: 'Te enviaremos dos recordatorios suaves al día — un empujón por la tarde y un repaso por la noche — para que nunca olvides tus hábitos ni tu diario. Puedes cambiar las horas o desactivarlos cuando quieras en Ajustes.',
      allow: 'Sí, recuérdamelo',
      later: 'Ahora no',
    },
    disabled: 'Notificaciones deshabilitadas',
    enableTap: 'Toca para habilitar notificaciones',
    enablePrompt: 'Activa las notificaciones para recibir recordatorios.',
    settingsTap: 'Toca para abrir configuración del sistema',
    settingsPrompt: 'Abre la configuración del sistema para activar las notificaciones.',
    afternoonReminder: 'Recordatorio Vespertino',
    afternoonDescription: 'Chequeo motivacional',
    eveningReminder: 'Recordatorio Nocturno',
    eveningDescription: 'Recordatorio de tareas inteligente',
    // Canales de notificación Android
    channels: {
      reminders: {
        name: 'Recordatorios Diarios',
        description: 'Notificaciones para ayudarte a mantener el rumbo con tus hábitos y metas',
      },
    },
    reminders: {
      afternoon: {
        variant1: {
          title: 'Registro SelfRise ☀️',
          body: '¿Cómo va tu día? Revisa tus hábitos y añade una entrada de diario rápida sobre tu progreso.'
        },
        variant2: {
          title: 'Motivación de la Tarde 💪',
          body: '¡Ya pasaste la mitad del día! Marca algunos hábitos y reflexiona sobre tus pequeñas victorias.'
        },
        variant3: {
          title: 'Hora de Progreso 🎯',
          body: 'Un recordatorio amistoso para mantenerte en camino. Registra tus hábitos y añade cualquier progreso de metas.'
        },
        variant4: {
          title: 'Momento de Micro-victoria ✨',
          body: 'Cada pequeño paso cuenta. Abre SelfRise y registra tu progreso, sin importar cuán pequeño sea.'
        }
      },
      evening: {
        incomplete_habits: {
          title: '¡Aún tienes hábitos por completar! 🏃‍♂️',
          body_one: 'Aún tienes 1 hábito por completar. ¡Vamos!',
          body_other: 'Aún tienes {{count}} hábitos por completar. ¡Vamos!'
        },
        missing_journal: {
          title: 'Mantén tu racha de diario 📝',
          body_one: 'Escribe solo 1 entrada más para completar tu registro diario de diario.',
          body_other: 'Escribe {{count}} entradas más para completar tu registro diario de diario.'
        },
        bonus_opportunity: {
          title: '¡Oportunidad de Bonus! ⭐',
          body: '¡Has completado tu diario diario! Añade entradas bonus para ganar XP extra.'
        },
        goal_progress: {
          title: 'Tus metas te esperan 🎯',
          body: '¡Hoy no has avanzado en ninguna meta! Da un pequeño paso.'
        },
        fallback: {
          title: '¡Termina tu día fuerte! 🌟',
          body: 'Revisa tus hábitos y reflexiona sobre tu día en tu diario.'
        },
        // Mensajes genéricos para días futuros (sin números específicos - siempre veraces)
        generic: {
          variant1: {
            title: 'Check-in Nocturno 🌙',
            body: '¿Cómo fue tu día? ¡Revisa tus hábitos y diario! 📝'
          },
          variant2: {
            title: 'Tiempo de Reflexión ✨',
            body: '¡No olvides revisar tus hábitos y añadir una entrada al diario!'
          },
          variant3: {
            title: 'Progreso Diario 🎯',
            body: '¿Completaste tus hábitos hoy? Tómate un momento para reflexionar.'
          },
          variant4: {
            title: 'Recordatorio Nocturno 💫',
            body: '¡Tus hábitos y diario te esperan! Termina el día con fuerza.'
          }
        }
      }
    }
  } as any,

  social: {
    // Share feature
    share: {
      achievementUnlockedTitle: '🏆 ¡Logro Desbloqueado: {{name}}!',
    },
    // Phase 7: DailyHeroesSection
    dailyHeroes: {
      title: 'Héroes Diarios 🦸‍♀️',
      subtitle: 'Logros anónimos para inspirarte',
      loading: 'Cargando logros inspiradores...',
      tryAgain: 'Reintentar',
      noHeroes: 'No hay héroes disponibles ahora',
      noHeroesSubtitle: '¡Vuelve más tarde para nueva inspiración!',
      footer: 'Cada logro compartido aquí es del viaje real de un usuario. ¡No estás solo! 💪',
      inspiring: 'Inspirador',
      daysActive: '{{days}} días activos',
      heroLevel: 'Nivel {{level}}',
      today: '🟢 Hoy',
      yesterday: '🟡 Ayer',
      recent: '🔵 Reciente',
      heroAccessibilityLabel: 'Héroe anónimo logró {{achievement}}',
      loadError: 'Error al cargar los héroes del día',
    },
    // Phase 8: NotificationSettings & LoyaltyCard
    loyalty: {
      loadingData: 'Cargando datos de lealtad...',
      unavailableData: '⚠️ Datos de lealtad no disponibles',
      journeyTitle: '🏆 Viaje de Lealtad',
      activeDays: 'Días Activos',
      daysRemaining: 'días restantes',
      maxReached: '¡Has alcanzado la lealtad máxima!',
      daysOfDedication: 'días de dedicación',
      currentStreak: 'Racha Actual',
      longestStreak: 'Racha Más Larga',
      level: 'Nivel',
    },
    quote: {
      copy: 'Copiar',
      share: 'Compartir',
      copiedTitle: '📋 ¡Copiado!',
      copiedMessage: 'Cita copiada al portapapeles.',
      copyError: 'No se pudo copiar la cita. Por favor, inténtalo de nuevo.',
      title: '✨ Cita Motivadora',
      dailyInspiration: 'Inspiración diaria',
      personalizedJourney: 'Personalizado para tu viaje',
      sharedFrom: 'Compartido desde SelfRise - Tu Viaje de Crecimiento Personal',
    },
    achievements: {
      shareSuccessTitle: '🎉 ¡Compartido Exitosamente!',
      shareSuccessMessage: 'Tu logro ha sido compartido. ¡Sigue con el buen trabajo!',
      shareError: 'No se pudo compartir el logro. Por favor, inténtalo de nuevo.',
      copiedTitle: '📋 ¡Copiado!',
      copiedMessage: 'Detalles del logro copiados al portapapeles. ¡Ahora puedes pegarlos en cualquier lugar!',
      shareAchievementTitle: 'Compartir Logro',
      shareAchievementDescription: 'Compartir usando las opciones integradas de tu dispositivo',
      copyClipboardTitle: 'Copiar al Portapapeles',
      copyClipboardDescription: 'Copiar detalles del logro a tu portapapeles',
    },
    achievements_filters: {
      allCategories: 'Todas las Categorías',
      habitsCategory: 'Hábitos',
      journalCategory: 'Diario',
      goalsCategory: 'Metas',
      consistencyCategory: 'Consistencia',
      masteryCategory: 'Maestría',
      specialCategory: 'Especial',
      categoryLabel: 'Categoría',
      rarityLabel: 'Rareza',
      recentLabel: 'Reciente',
      alphabeticalLabel: 'A-Z',
      sortByLabel: 'Ordenar por',
      unlockedOnlyLabel: 'Solo Desbloqueados',
      allRarities: 'Todas las Rarezas',
      commonRarity: 'Común',
      rareRarity: 'Raro',
      epicRarity: 'Épico',
      legendaryRarity: 'Legendario',
    },
    achievements_trophies: {
      habitMastery: 'Completar todos los logros relacionados con hábitos',
      journalMastery: 'Dominar todos los aspectos de la reflexión en diario',
      goalMastery: 'Lograr dominio en establecimiento y cumplimiento de metas',
      legendaryCollector: 'Recopilar todos los logros legendarios',
      epicCollector: 'Desbloquear todos los logros épicos',
      universalBeginning: 'Dar tus primeros pasos en todas las áreas',
      consistencyMaster: 'Dominar el arte de la consistencia',
      timeMaster: 'Destacar en logros basados en el tiempo',
    },
    trophy_combinations: {
      title: 'Colecciones de Trofeos',
      subtitle: 'Completa conjuntos temáticos para recompensas adicionales',
      collectionsCompleted: 'Colecciones\nCompletadas',
      bonusXPEarned: 'XP Adicional\nGanado',
      collectionRate: 'Tasa de\nColección',
      collectionComplete: '🎉 ¡Colección Completada!',
      completedProgress: '{{completed}}/{{total}} completado',
      moreToUnlock: '{{count}} más para desbloquear',
      collections: {
        'habits-master': 'Maestro de Hábitos',
        'journal-sage': 'Sabio del Diario',
        'goal-champion': 'Campeón de Objetivos',
        'legendary-collector': 'Coleccionista Legendario',
        'epic-hunter': 'Cazador Épico',
        'first-steps': 'Constructor de Fundamentos',
        'consistency-king': 'Rey de la Consistencia',
        'time-master': 'Maestro del Tiempo',
      },
    },
    loyalty_progress: {
      keepGrowing: '¡Sigue creciendo!',
      level: 'Nivel',
      loadingData: 'Cargando datos de lealtad...',
      unavailableData: '⚠️ Datos de lealtad no disponibles',
      journeyTitle: '🏆 Viaje de Lealtad',
      activeDays: 'Días Activos',
      progressNext: 'Camino a {{name}}: {{days}} días activos restantes',
      daysRemaining: 'días restantes',
      maximumReached: '¡Has alcanzado la lealtad máxima!',
      daysOfDedication: 'días de dedicación',
      currentStreak: 'Serie Actual',
      longestStreak: 'Serie Más Larga',
      // Motivation messages based on days remaining
      motivation: {
        oneDay: '¡Solo 1 día activo más para desbloquear {{name}}!',
        fewDays: '{{days}} días activos para {{name}} - ¡tan cerca!',
        withinReach: '{{name}} está al alcance: ¡{{days}} días más!',
        building: 'Camino a {{name}}: {{days}} días activos restantes',
        continuing: 'Tu viaje de lealtad continúa hacia {{name}}',
      },
      levels: {
        newcomer: {
          name: 'Recién Llegado',
          description: 'Comenzando tu viaje'
        },
        explorer: {
          name: 'Explorador',
          description: 'Descubriendo tu potencial'
        },
        veteran: {
          name: 'Veterano',
          description: 'Experimentado en el crecimiento'
        },
        legend: {
          name: 'Leyenda',
          description: 'Compromiso legendario'
        },
        master: {
          name: 'Maestro de Lealtad',
          description: 'Dedicación suprema'
        }
      }
    },
    days: {
      monday: 'Lu',
      tuesday: 'Ma',
      wednesday: 'Mi',
      thursday: 'Ju',
      friday: 'Vi',
      saturday: 'Sá',
      sunday: 'Do',
    },
    // Filters - labels for header
    filterLabels: {
      category: 'Categoría',
      rarity: 'Rareza',
      sortBy: 'Ordenar por',
    },
    // Trophy combinations
    combinations: {
      collections: 'Colecciones',
      completed: 'Completado',
      earned: 'Ganado',
      collection: 'Colección',
      rate: 'Tasa',
    },
    // Achievement states
    states: {
      new: 'NUEVO',
      keepGrowing: '¡Sigue creciendo!',
      level: 'Nivel',
    },
    // Achievement History
    history: {
      newBadge: 'NUEVO',
      emptyTitle: 'Sin Trofeos Aún',
      recentVictories: 'Victorias Recientes',
      latestAchievements_one: 'Tu último {{count}} logro',
      latestAchievements_other: 'Tus últimos {{count}} logros',
      moreAchievements: 'Y {{count}} más en tu colección...',
    },
    // Achievement Tooltip
    tooltip: {
      completed: '✅ Logro Desbloqueado',
      progressAndRequirements: '📊 Progreso y Requisitos',
      requirement: 'Requisito:',
      currentProgress: 'Progreso Actual:',
      nextSteps: '💡 Próximos Pasos:',
      smartTips: '💡 Consejos Inteligentes',
    },
    // Achievement Detail Modal
    detail: {
      category: 'Categoría:',
      rarity: 'Rareza:',
      xpReward: 'Recompensa XP:',
    },
    // Trophy Room
    trophyRoom: {
      title: '🏆 Sala de Trofeos',
      subtitle: 'Tu Galería Personal de la Fama',
      qualitySection: 'Calidad del Trofeo',
      categoryProgress: '{{unlocked}} de {{total}} desbloqueados',
    },
    // Share Achievement Modal
    shareModal: {
      title: 'Compartir Logro',
      subtitle: '¡Celebra tu progreso! 🎉',
      preparing: 'Preparando tu logro... 🏆',
      messagePreview: 'Vista previa del mensaje compartido',
      sharingOptions: 'Opciones de Compartir',
      privacyProtected: 'Privacidad Protegida',
      privacyDescription: 'Tu información personal nunca se comparte. Solo se incluyen el progreso del logro y contenido motivacional en las comparticiones.',
      loadError: 'No se pueden cargar los datos del logro',
    },
  } as any,

  // Challenges
  challenges: {
    guidance: {
      habitsTarget: '🎯 Objetivo: {{target}} hábitos completados este mes (aprox. {{daily}} por día)',
      habitsTip: '💡 Consejo: Comienza con 1-2 hábitos y construye consistencia antes de añadir más',
      journalTarget: '📝 Objetivo: {{target}} entradas de diario este mes (aprox. {{daily}} por día)',
      journalTip: '💡 Consejo: Incluso las entradas cortas cuentan - enfócate en el hábito de escribir diariamente',
      goalsTarget: '🎯 Objetivo: {{target}} días de progreso en metas este mes',
      goalsTip: '💡 Consejo: Avanza diariamente, aunque solo sea actualizando tus metas',
      consistencyTarget: '⭐ Objetivo: {{target}} días de actividad consistente este mes',
      consistencyTip: '💡 Consejo: Intenta usar múltiples funciones cada día para máxima consistencia',
      checkProgress: '📊 Revisa tu progreso semanalmente para mantenerte en el camino',
      buildHabit: '🎉 Recuerda: Este primer mes es sobre construir el hábito, no la perfección',
    },
  } as any,

  // Gratitude/Journal
  gratitude: {
    daily: {
      title: 'Progreso del Diario Hoy',
    },
    export: {
      title: 'Exportar Diario',
      textFormat: 'Formato de Texto',
      jsonFormat: 'Formato JSON',
      exporting: 'Exportando tu diario...',
    },
    edit: {
      title: 'Editar entrada del diario',
    },
    bonus: {
      label: 'BONUS',
    },
  } as any,


  // Accessibility
  accessibility: {
    activateMultiplier: 'Activar multiplicador de XP 2x',
    achievementGrid: 'Cuadrícula de logros',
    closeAchievementDetails: 'Cerrar detalles del logro',
    shareAchievement: 'Compartir logro',
    shareYourAchievement: 'Comparte tu logro',
    continueWithMultiplier: 'Continúa usando la aplicación con multiplicador activo',
    multiplierCelebration: 'Celebración de activación del multiplicador de XP',
    getNewQuote: 'Obtener nueva cita',
    copyQuoteToClipboard: 'Copiar cita al portapapeles',
    shareQuote: 'Compartir cita',
    viewAllLevels: 'Ver todos los niveles',
    refreshDailyHeroes: 'Actualizar héroes del día',
    closeSharingModal: 'Cerrar modal de compartir',
    closeHelp: 'Cerrar ayuda',
    particleEffects: 'Celebración de {{type}} con efectos de partículas de intensidad {{intensity}}',
    hints: {
      openLevelOverview: 'Abre la vista general de niveles',
      doubleTapShowHelp: 'Toca dos veces para mostrar información de ayuda',
      tapForInspiration: 'Toca para ver más inspiración',
    },
  },

};

export default es;
