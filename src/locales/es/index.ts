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
      nothingPlanned: 'Hoy no hay nada programado. Disfruta del día libre.',
    },
    subline: 'Un pequeño paso al día.',
    greeting: {
      morning: 'Buenos días',
      afternoon: 'Buenas tardes',
      evening: 'Buenas noches',
    },
    journalStreak: 'Mi Racha de Diario',
    streakActive: 'Racha activa',
    startToday: 'Comenzar hoy',
    today: 'Hoy',
    // Habit Statistics Dashboard
    habitStats: {
      bestDay: 'Mejor día',
    },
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
      resetToDefaults: 'Restaurar valores predeterminados',
      errors: {
        visibilityFailed: 'Tu cambio en Inicio no se guardó.',
      },
      componentNames: {
        journalStreak: 'Racha del diario',
        quickActions: 'Acciones rápidas',
        monthlyChallenges: 'Desafío mensual',
      },
    },
    quickActions: {
      addHabit: 'Añadir hábito',
      gratitude: 'Gratitud',
      selfPraise: 'Autoelogio',
      addGoal: 'Añadir meta',
    },
  } as any,

  // Levels & Navigation screens
  screens: {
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
    edit: 'Editar',
    delete: 'Eliminar',
    tryAgain: 'Reintentar',
    add: 'Añadir',
    error: 'Error',
    close: 'Cerrar',
    startFresh: 'Empezar de nuevo',
    dates: {
      today: 'Hoy',
      yesterday: 'Ayer',
      tomorrow: 'Mañana',
      nextDay: 'Próximo {{dayName}}',
      lastDay: 'Pasado {{dayName}}',
    },
    errors: {
      goals: {
        failedToSave: 'No se pudo guardar el objetivo',
      },
      habits: {
        failedToSave: 'No se pudo guardar el hábito',
      },
      gratitude: {
        failedToSave: 'Tu entrada no se guardó. Lo que escribiste sigue ahí.',
      },
    },
  },

  // Global errors
  errors: {
    notFound: {
      title: 'Esta página no está aquí',
      text: 'Puede que el enlace esté desactualizado. Todo lo demás sigue donde lo dejaste.',
      button: 'Volver a hoy',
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
    skipIntro: 'Saltar la introducción',
    continue: 'Continuar',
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
    addHabit: 'Añadir Hábito',
    addNewHabit: 'Añadir Nuevo Hábito',
    done: 'Hecho',
    reorder: 'Reordenar',
    bonus: 'Bonificación',
    accessibility: {
      markComplete: 'Marcar hábito como completado',
      markIncomplete: 'Marcar hábito como no completado',
    },
    confirmDelete: 'Confirmar Eliminación',
    deleteMessage: '¿Estás seguro de que quieres eliminar este hábito? Esta acción no se puede deshacer.',
    delete: 'Eliminar',
    form: {
      name: 'Nombre del Hábito',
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
    calendar: {
      legendScheduled: 'Programado',
      legendCompleted: 'Completado',
      legendMissed: 'Perdido',
      legendMakeup: 'Recuperado',
      bonus: 'Bonificación',
      legendPaused: 'En pausa',
    },
    // Error messages
    errors: {
      deleteFailed: 'El hábito no se eliminó. Sigue en tu lista.',
      updateFailed: 'El cambio no se guardó. El hábito sigue como estaba.',
      reorderFailed: 'El nuevo orden no se guardó.',
      checkFailed: 'La marca no se guardó. El día sigue como estaba.',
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

    errors: {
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
    emptyHistory: 'No hay entradas del diario para {{date}}.',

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
      frozenMessage_one: 'Tu racha está congelada. Un anuncio corto la vuelve a calentar.',
      frozenMessage_other: 'Tu racha está congelada. {{count}} anuncios cortos —uno por cada día perdido— la vuelven a calentar.',
      adsProgress: '{{watched}}/{{total}} anuncios',
      warmUpComplete: 'Calentamiento completado',
      warmUpButton: 'Calentar ({{current}}/{{total}})',

      startFresh: {
        title: '¿Empezar de nuevo?',
        message: 'Esto restablecerá permanentemente tu racha actual a 0. Puedes empezar de nuevo sin calentar tu racha congelada. Esta acción no se puede deshacer.',
      },
    },

    // Streak rescue modals
    rescue: {
      resetFailed: {
        message: 'Tu racha no se reinició. No ha cambiado nada.',
      },
      adDismissed: {
        message: 'El anuncio no terminó, así que este día sigue congelado.',
      },
      adLoadFailed: {
        message: 'Ahora mismo no hay anuncios. Tu racha sigue congelada y a salvo.',
      },
      adError: {
        message: 'Algo interrumpió el anuncio. Tu racha sigue congelada y a salvo.',
      },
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
    deleteMessage: '¿Estás seguro de que quieres eliminar esta meta? Esta acción no se puede deshacer.',
    delete: 'Eliminar',
    stats: {
      overview: 'Resumen',
    },

    form: {
      title: 'Título de la Meta',
      description: 'Descripción (opcional)',
      unit: 'Unidad',
      targetValue: 'Valor objetivo',
      category: 'Categoría',
      placeholders: {
        title: 'Introduce el título de tu meta...',
        description: 'Describe tu meta con más detalle...',
        targetValue: '100',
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
      },
    },

    progress: {
      addProgress: 'Añadir progreso',
      progressHistory: 'Historial de progreso',
      noProgress: 'Aún no hay entradas de progreso',
      confirmDelete: 'Eliminar entrada de progreso',
      deleteMessage: '¿Estás seguro de que quieres eliminar esta entrada de progreso? Esta acción no se puede deshacer.',
      form: {
        note: 'Nota (Opcional)',
        date: 'Fecha',
        submit: 'Añadir progreso',
        placeholders: {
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

    category: {
      health: 'Salud',
      financial: 'Financiero',
      learning: 'Aprendizaje',
      career: 'Carrera',
      personal: 'Personal',
      other: 'Otro',
    },

    templates: {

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
      activeGoals: 'Metas activas',
      completedGoals: 'Metas completadas',
      onTrack: 'A buen ritmo',
      deadlines: 'Fechas límite',
      active: 'Activo',
      completed: 'Completado',
      complete: 'Completar',
    },

    sections: {
      activeGoals: 'Metas activas',
      completedGoals: 'Metas completadas',
    },

    actions: {
      reorder: 'Reordenar',
      done: 'Hecho',
    },

    detailsCard: {
      target: 'Objetivo',
    },

    // Goal Completion Modal
    completion: {
      doneIn_one: 'alcanzada en {{count}} día',
      doneIn_other: 'alcanzada en {{count}} días',
      continue: 'Continuar',
      title: '¡Meta Completada!',
      statusComplete: 'Completada',
      statusCompleted: 'Completada',
      message1: '¡Felicidades! ¡Has alcanzado tu meta!',
      message2: '¡Trabajo increíble! ¡Meta completada con éxito!',
      message3: '¡Fantástico! ¡Has llegado a tu objetivo!',
      message4: '¡Bien hecho! ¡Tu dedicación dio frutos!',
      message5: '¡Excelente! ¡Otra meta conquistada!',
    },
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
    moments: {
      milestoneNote: '{{percent}} % del camino',
      milestonesTwo: '{{first}} % y {{second}} % del camino',
      milestonesThree: '{{first}}, {{second}} y {{third}} % del camino',
      completeOverline: 'Reto completado',
      total: 'Total',
      warmUpStepDown_one: 'Es tu tercer reto de calentamiento seguido, así que tus retos de {{category}} bajan a {{count}} estrella · {{name}}. Los próximos te irán mejor.',
      warmUpStepDown_other: 'Es tu tercer reto de calentamiento seguido, así que tus retos de {{category}} bajan a {{count}} estrellas · {{name}}. Los próximos te irán mejor.',
      recapTitle: 'Has recorrido el {{percent}} % del camino.',
      starKept_one: 'Tu nivel de {{category}} se mantiene: {{count}} estrella · {{name}}.',
      starKept_other: 'Tu nivel de {{category}} se mantiene: {{count}} estrellas · {{name}}.',
      starLost_one: 'Tu nivel de {{category}} baja por ahora a {{count}} estrella · {{name}}. Dos meses seguidos se quedaron cortos.',
      starLost_other: 'Tu nivel de {{category}} baja por ahora a {{count}} estrellas · {{name}}. Dos meses seguidos se quedaron cortos.',
      streakReset: 'Tu racha de meses empieza de nuevo.',
      newChallenge: 'Nuevo · Reto de {{month}}',
      recapButton: 'Empezar {{month}}',
    },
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

    // Actions

    // Labels


    // Warm-Up Challenge (for users with < 14 days of activity)
    warmUpPrefix: 'Calentamiento',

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

    // Calendar

    // Progress

    // Completion

    // Fallback challenge (shown when generation has issues)
    fallback: {
      titlePrefix: '🔧 Respaldo',
      descriptionSuffix: '⚠️ Este es un desafío simplificado debido a problemas de generación.',
    },


    // Star level names
    starLevels: {
      novice: 'Principiante',
      explorer: 'Explorador',
      challenger: 'Retador',
      expert: 'Experto',
      master: 'Maestro',
    },
  } as any,

  // Settings screen - Language section (PRIORITY 1)
  settings: {
    title: 'Ajustes',
    subline: 'Hazla tuya.',

    // Appearance
    appearance: 'Apariencia',
    lightMode: 'Modo Claro',
    darkMode: 'Modo Oscuro',
    systemAuto: 'Sistema Auto',

    // Language
    language: 'Idioma',
    languageEnglish: 'English',
    languageGerman: 'Deutsch',
    languageSpanish: 'Español',

    // Feedback (haptics, sound, etc.)
    feedback: 'Feedback',
    hapticFeedback: 'Vibración Háptica',
    hapticFeedbackDescription: 'Vibración al marcar hábitos, completar desafíos y otras interacciones',
    sounds: 'Sonidos',
    soundsDescription: 'Un sonido suave en los grandes momentos: trofeos, nuevos capítulos, un desafío completado. El modo silencio siempre manda.',

    // Notifications
    notifications: 'Notificaciones',
    reminders: {
      changeTime: 'Cambiar la hora',
      loadFailed: 'Los ajustes de recordatorios no se cargaron.',
      permissionTitle: 'Permite los recordatorios en Ajustes',
      permissionMessage: 'Tu teléfono bloquea las notificaciones de SelfRise, así que los recordatorios no pueden llegarte. Puedes permitirlas en los ajustes del teléfono.',
      openSettings: 'Abrir Ajustes',
      notNow: 'Ahora no',
      askFailed: 'No se pudo pedir el permiso de notificaciones. Tus recordatorios siguen como estaban.',
      openSettingsFailed: 'Los ajustes del teléfono no se abrieron. Busca SelfRise allí, en Notificaciones.',
      afternoonFailed: 'El recordatorio de la tarde no cambió. Sigue como estaba.',
      eveningFailed: 'El recordatorio de la noche no cambió. Sigue como estaba.',
      timeFailed: 'La hora no se guardó. El recordatorio sigue a las {{time}}.',
    },

    // About
    version: 'Versión',
    privacyPolicy: 'Política de Privacidad',

    // Privacy
    privacy: 'Privacidad',
    privacyPolicyDescription: 'Cómo trata SelfRise tus datos',
    privacySettings: 'Ajustes de privacidad',
    privacySettingsDescription: 'Cambia tu consentimiento para anuncios y datos',

    // Tutorial & Onboarding
    tutorial: 'Tutorial',
    tutorialReset: 'Reiniciar Tutorial',
    tutorialResetDescription: 'Reiniciar el tutorial desde el principio',
    howItWorks: 'Cómo funciona SelfRise',
    howItWorksDescription: 'Lo que no se ve a simple vista',
    tutorialResetConfirmTitle: '¿Reiniciar Tutorial?',
    tutorialResetConfirmMessage: 'Esto reiniciará el tutorial desde el principio. Esta acción no se puede deshacer.',
    tutorialResetFailed: 'El tutorial no se reinició. Tus hábitos y entradas siguen intactos.',

    // Common
    reset: 'Reiniciar',
  } as any,

  // Achievements - All 78 achievements translated to Spanish
  achievements: {
    // The Trophy Room (E19) — one room, its own words
    room: {
      subline: 'Todo lo que has ganado, en una sala.',
      unlocked: 'Desbloqueados',
      xpEarned: '{{xp}} XP ganados',
      recent: 'Recientes',
      recentEmpty: 'Tu primer trofeo te espera. Cada hábito, entrada y meta cuenta.',
      comingUp: 'Lo próximo',
      collections: 'Colecciones',
      collectionCount: '{{have}} de {{total}}',
      collectionReward: '+{{xp}} XP por el set completo',
      collectionComplete: 'Set completo · +{{xp}} XP',
      collectionNote: 'Toca un trofeo para ver cómo conseguirlo.',
      loyalty: 'Camino de lealtad',
      activeDays_one: 'día activo',
      activeDays_other: 'días activos',
      nextLoyalty_one: 'Falta 1 día activo para {{name}}',
      nextLoyalty_other: 'Faltan {{count}} días activos para {{name}}',
      nextLoyaltySecret: 'Más adelante en el camino te espera un trofeo secreto.',
      loyaltyAllDone: 'Todos los trofeos de lealtad son tuyos.',
      wall: 'Todos los trofeos',
      ofTotal: '{{count}} de {{total}}',
      search: 'Buscar trofeos',
      filter: 'Filtros',
      unlockedOnly: 'Solo desbloqueados',
      rarity: 'Rareza',
      allRarities: 'Todas',
      sortBy: 'Ordenar por',
      sortCategory: 'Categoría',
      sortRarity: 'Rareza',
      sortRecent: 'Más recientes',
      sortName: 'A–Z',
      noResults: 'Ningún trofeo coincide',
      noResultsHint: 'Prueba otra palabra o menos filtros.',
      clearFilters: 'Quitar filtros',
      clearSearch: 'Borrar búsqueda',
      secret: 'Trofeo secreto',
      secretHint: 'Algunas cosas es mejor descubrirlas. Sigue así.',
      progress: 'Progreso',
      percent: '{{percent}} %',
      whenToday: 'Desbloqueado hoy',
      whenYesterday: 'Desbloqueado ayer',
      whenDays_one: 'Desbloqueado hace {{count}} día',
      whenDays_other: 'Desbloqueado hace {{count}} días',
      whenWeeks_one: 'Desbloqueado hace una semana',
      whenWeeks_other: 'Desbloqueado hace {{count}} semanas',
      whenDate: 'Desbloqueado el {{date}}',
      whenUnknown: 'Desbloqueado',
      shortToday: 'Hoy',
      shortYesterday: 'Ayer',
      shortDays_one: 'Hace {{count}} día',
      shortDays_other: 'Hace {{count}} días',
      shortWeeks_one: 'Hace 1 semana',
      shortWeeks_other: 'Hace {{count}} semanas',
      a11yLocked: '{{name}}, bloqueado',
      a11yUnlocked: '{{name}}, desbloqueado',
      a11ySecret: 'Trofeo secreto, bloqueado',
      loadError: 'Tus trofeos no se cargaron.',
      retry: 'Reintentar',
    },
    title: 'Sala de Trofeos',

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
      xpReward: '+{{xp}} XP',
    },

    // Celebration Modal
    celebration: {
      announcement: '¡Logro {{rarity}} desbloqueado: {{name}}! Has ganado {{xp}} puntos de experiencia.',
      continue_button: 'Continuar',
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
    },

    progress: {
      xpToLevel: 'Faltan {{xp}} XP para el nivel {{level}}',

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

      // Level Overview Screen
      overview: {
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

      // XP Multiplier Indicator
      harmonyStreak: 'Racha de armonía',
      multiplierValue: '{{multiplier}}x XP',
      multiplierActivatedMessage: '¡Multiplicador activado! {{multiplier}}x XP por {{hours}} horas',

      // Modal Content
      achievementDescription: '¡Has usado las tres funciones (Hábitos, Diario, Metas) diariamente durante {{days}} días consecutivos! Disfruta de recompensas de XP dobles durante las próximas 24 horas.',
      shareButton: '🎉 Compartir',
      shareAccessibility: 'Compartir tu logro',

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
        welcomeBackBoost: '¡Hola de nuevo! 2x XP por {{hours}} horas',
        xpFor: '2x XP por {{hours}} horas',
        comebackBonus: 'Bonus de regreso: {{days}} días ausente',
        achievementCombo: 'Combo de Logros: {{multiplier}}x XP ({{hours}}h restantes)',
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
      habitXp: {
        title: 'Cada check da XP',
        text: '{{planned}} XP por un día programado, {{extra}} XP por uno extra.',
      },
      long: {
        title: 'Las rachas largas dan XP',
        text: 'Al llegar a {{days}} días seguidos.',
      },
      goalXp: {
        title: 'El progreso tiene premio',
        text: 'Cada registro da {{perLog}} XP. Una meta da XP hasta {{perDay}} veces al día, hitos incluidos.',
      },
      goalMilestones: {
        title: 'Los hitos dan más',
        text: 'Llegar al 25, 50 y 75 % suma {{m25}}, {{m50}} y {{m75}} XP. Terminar una meta suma al menos {{done}} XP.',
      },
      badge: {
        title: 'Una insignia, en cada pantalla',
        text: 'Tus XP llegan a la insignia de nivel de arriba. Tócala para ver tu nivel, los XP de hoy y lo que falta para el siguiente.',
      },
      chapters: {
        title: 'Seis capítulos',
        text: 'Los niveles se agrupan en seis capítulos, cada uno con su color. Cada capítulo nuevo se celebra: cinco veces en total.',
      },
      made: {
        title: 'Un reto al mes, hecho para ti',
        text: 'Viene de un área —hábitos, diario, metas o constancia— y se ajusta a cómo te fue antes.',
      },
      challengeXp: {
        title: 'Hitos y meses seguidos',
        text: 'El 25, 50 y 75 % dan {{m25}}, {{m50}} y {{m75}} XP. Los meses completados seguidos aumentan la recompensa.',
      },
      rarity: {
        title: 'Cuatro rarezas',
        text: 'Los trofeos comunes y raros llegan en silencio junto a la insignia; los épicos y legendarios tienen su gran momento. Dan {{common}}, {{rare}}, {{epic}} y {{legendary}} XP.',
      },
    },
    allRules: 'Todas las reglas',
    // "How SelfRise works" (E22): the page around the rules above
    page: {
      title: 'Cómo funciona SelfRise',
      intro: 'Las reglas detrás de tus XP, rachas y estrellas: lo que pasa sin que se vea.',
      footer: 'Todo lo que ves en pantalla funciona tal como parece.',
      and: 'y',
      sections: {
        habits: 'Hábitos',
        journal: 'Diario',
        goals: 'Metas',
        levels: 'XP y niveles',
        multiplier: 'Multiplicador de XP',
        challenge: 'Reto mensual',
        trophies: 'Trofeos',
      },
    },
    // sit here. TrophyRoomStats reads `achievements.trophyRoom.*`, never
    // `help.achievements.trophyRoom.*`, so this copy existed only in DE/ES and was dead.
    challenges: {
      templates: {
        // HABITS templates
        habits_consistency_master: {
          title: 'Maestro de Consistencia',
          description: 'Completa tus hábitos programados consistentemente durante todo el mes',
          requirement: 'Completa tareas de hábitos programados',
        },
        habits_variety_champion: {
          title: 'Campeón de Variedad',
          description: 'Explora diferentes hábitos cada semana para construir una rutina diversa',
          requirement: 'Completa diferentes hábitos cada semana',
        },
        habits_streak_builder: {
          title: 'Constructor de Rachas',
          description: 'Mantén rachas de hábitos consistentes durante todo el mes',
          requirement: 'Mantén rachas de hábitos por días consecutivos',
        },
        habits_bonus_hunter: {
          title: 'Cazador de Bonus',
          description: 'Ve más allá de tus hábitos programados con completaciones bonus',
          requirement: 'Completa hábitos bonus por encima de tu horario',
        },
        // JOURNAL templates
        journal_reflection_expert: {
          title: 'Experto en Reflexión',
          description: 'Escribe entradas de diario diarias durante todo el mes',
          requirement: 'Escribe entradas de diario en el número objetivo de días',
        },
        journal_gratitude_guru: {
          title: 'Gurú de Gratitud',
          description: 'Enfócate en entradas de diario con tema de gratitud',
          requirement: 'Escribe entradas de diario enfocadas en gratitud',
        },
        journal_consistency_writer: {
          title: 'Escritor Consistente',
          description: 'Mantén racha de escritura diaria en el diario',
          descriptionDynamic_one: 'Escribe en el diario cada día con 1 entrada al día para construir un hábito inquebrantable',
          descriptionDynamic_other: 'Escribe en el diario cada día con {{count}} entradas al día para construir un hábito inquebrantable',
          requirement: 'Escribe entradas de diario consecutivamente',
        },
        journal_depth_explorer: {
          title: 'Explorador de Profundidad',
          description: 'Escribe entradas de diario detalladas y reflexivas',
          requirement: 'Escribe entradas detalladas (200+ caracteres)',
        },
        // GOALS templates
        goals_progress_champion: {
          title: 'Campeón de Progreso',
          description: 'Haz progreso diario consistente hacia tus metas',
          requirement: 'Haz progreso en metas en el número objetivo de días',
        },
        goals_completion_master: {
          title: 'Logro Desbloqueado',
          description: 'Completa múltiples metas durante todo el mes',
          requirement: 'Completa el número objetivo de metas',
        },
        // CONSISTENCY templates
        consistency_triple_master: {
          title: 'Maestro Triple',
          description: 'Usa las tres funciones (hábitos, diario, metas) cada día',
          requirement: 'Usa hábitos, diario y metas diariamente',
        },
        consistency_perfect_month: {
          title: 'Mes Perfecto',
          description: 'Alcanza mínimos diarios (1+ hábitos, 3+ entradas de diario) consistentemente',
          requirement: 'Cumple con los requisitos mínimos diarios consistentemente',
        },
        consistency_xp_champion: {
          title: 'Campeón de XP',
          description: 'Acumula XP total a través de compromiso mensual consistente',
          requirement: 'Acumula XP a través de todas las actividades de la app mensualmente',
        },
        consistency_balance_expert: {
          title: 'Experto en Equilibrio',
          description: 'Mantén fuentes de XP equilibradas (ninguna fuente >60% del total)',
          requirement: 'Mantén uso equilibrado de funciones',
        }
      },
    },
  } as any,

  onboarding: {
    skip: 'Omitir',
    welcome: {
      title: 'Bienvenido a SelfRise',
      tagline: 'Construye una vida mejor, un pequeño paso cada día.',
      promise: 'En un minuto tendrás listo tu primer día: un hábito, una meta y unas pocas palabras buenas. Podrás cambiarlo todo después.',
      cta: 'Vamos',
    },
    progressA11y: 'Paso {{current}} de {{total}}',
    // E21: "Your first day" — the header and its five slots.
    day: 'Tu primer día',
    slots: {
      start: 'Inicio',
      habit: 'Hábito',
      goal: 'Meta',
      gratitude: 'Gratitud',
      check: 'Marcar',
    },
    customize: 'Hazlo tuyo',
    languageA11y: 'Idioma: {{value}}. Toca para cambiarlo.',
    themeA11y: 'Aspecto: {{value}}. Toca para cambiarlo.',

    habit: {
      title: '¿Qué quieres hacer con regularidad?',
      subtitle: 'Elige algo lo bastante pequeño para hacerlo hoy. Puedes cambiarlo cuando quieras.',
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

    gratitude: {
      hint: 'Unas pocas palabras bastan.',
    },

    done: {
      title: 'Un último paso',
      body: 'Marca tu hábito y observa cómo crece tu XP.',
      askTitleNamed: 'Último paso: marca «{{habit}}»',
      askBodyNamed: 'Toca el círculo de al lado cuando lo hayas hecho hoy.',
      later: 'Lo haré más tarde',
      dayOneTitle: 'Día 1 completado',
      dayOneBodyReminders: 'Así es SelfRise: un pequeño paso cada día. Vuelve mañana, te lo recordaremos por la tarde.',
      dayOneBodyNoReminders: 'Así es SelfRise: un pequeño paso cada día. Vuelve mañana y haz crecer tu racha.',
      laterTitle: 'Tu viaje empieza hoy 🌱',
      laterBodyNamed: 'Marca «{{habit}}» cuando lo hayas hecho hoy. Ese será tu Día 1.',
      laterBody: 'Marca tu hábito cuando lo hayas hecho hoy. Ese será tu Día 1.',
      laterReminder: 'Te lo recordaremos.',
      statXp: '+{{xp}} XP hoy',
      statLevel: 'Nivel {{level}}',
      statStreak: 'Racha de 1 día',
      trophiesEarned_one: '1 trofeo ganado',
      trophiesEarned_other: '{{count}} trofeos ganados',
      noHabitBody: 'Añade tu primer hábito cuando estés listo. Ese será tu Día 1.',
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
    enablePrompt: 'Activa las notificaciones para recibir recordatorios.',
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
      level: 'Nivel',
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
    edit: {
      title: 'Editar entrada del diario',
    },
    bonus: {
      label: 'BONUS',
    },
  } as any,


  // Accessibility
  accessibility: {
    continueWithMultiplier: 'Continúa usando la aplicación con multiplicador activo',
    multiplierCelebration: 'Celebración de activación del multiplicador de XP',
  },

};

export default es;
