import { TranslationKeys } from '../../types/i18n';

/**
 * German (Deutsch) Translations
 *
 * Status: COMPLETE
 * Coverage: 100% - All user-facing text translated
 *
 * Translation Strategy:
 * - Informal "du" form for friendly tone
 * - Motivational and encouraging language throughout
 * - Tutorial content falls back to English (onboarding UI elements translated)
 */

const de: Partial<TranslationKeys> = {
  // Navigation
  tabs: {
    home: 'Home',
    habits: 'Routine',
    journal: 'Tagebuch',
    goals: 'Ziele',
    settings: 'Menü',
  },

  // Home screen
  home: {
    forYou: {
      title: 'Für dich',
      write: 'Aufschreiben',
      another: 'Anderer Vorschlag',
      position: '{{index}} von {{count}}',
    },
    insights: {
      title: 'Einblicke',
      period_one: 'Letzte Woche',
      period_other: 'Letzte {{count}} Wochen',
      trendUp_one: '{{count}} Punkt besser',
      trendUp_other: '{{count}} Punkte besser',
      trendUpText: 'Du schaffst mehr von dem, was du planst, als in den zwei Wochen davor.',
      strongest: 'Stärkste Routine',
      strongestText: '{{name}} – {{rate}} % von dem, was du geplant hast.',
      focus: 'Einen Blick wert',
      focusText: '{{name}} liegt bei {{rate}} %. Ein leichterer Plan könnte helfen.',
    },
    stats: {
      title: 'Deine Routinen',
      periodDays_one: '{{count}} Tag',
      periodDays_other: '{{count}} Tage',
      periodYear: 'Jahr',
      sameAsWeek: 'Wie die Woche davor',
      betterThanWeek_one: '{{count}} Punkt besser als die Woche davor',
      betterThanWeek_other: '{{count}} Punkte besser als die Woche davor',
      lowerThanWeek: 'Ruhiger als die Woche davor',
      sameAsDays: 'Wie die {{days}} Tage davor',
      betterThanDays_one: '{{count}} Punkt besser als die {{days}} Tage davor',
      betterThanDays_other: '{{count}} Punkte besser als die {{days}} Tage davor',
      lowerThanDays: 'Ruhiger als die {{days}} Tage davor',
      completed: 'Erledigt',
      ofPlanned: '{{done}} von {{planned}}',
      bonusCount_one: '{{count}} Bonus',
      bonusCount_other: '{{count}} Bonus',
      restDay: 'Nichts geplant',
      activeDays_one: '{{active}} von {{count}} Tag aktiv',
      activeDays_other: '{{active}} von {{count}} Tagen aktiv',
      less: 'Weniger',
      more: 'Mehr',
    },
    journalCard: {
      frozen: 'Serie eingefroren',
      warming: 'Wird aufgewärmt…',
      entriesToday: '{{count}} von {{goal}} Einträgen heute',
      entriesTodayBonus_one: '{{goal}} von {{goal}} + {{count}} Bonus',
      entriesTodayBonus_other: '{{goal}} von {{goal}} + {{count}} Bonus',
      writeEntry: 'Eintrag schreiben',
    },
    hero: {
      encouragement: {
        allDone: 'Alle Routinen für heute erledigt. Sei stolz auf dich.',
        freshStart: 'Ein neuer Anfang. Wähle einen kleinen Schritt.',
        remaining_one: 'Noch eine. Du schaffst das.',
        remaining_other: 'Noch {{count}}. Du schaffst das.',
      },
      habitsDone_one: '{{done}} von {{count}} Routine erledigt',
      habitsDone_other: '{{done}} von {{count}} Routinen erledigt',
      doneLabel_one: 'Routine erledigt',
      doneLabel_other: 'Routinen erledigt',
      toLevel: '{{xp}} XP bis Level {{level}}',
      arcHint: 'Streiche über den Bogen, drehe den Kristall',
      markerDone: 'Heute erledigt',
      markerOpen: 'Noch offen',
      xpToday: '+{{xp}} XP heute',
      nothingPlanned: 'Heute ist nichts geplant. Genieß den freien Tag.',
    },
    sunrise: {
      habits: 'Alle Routinen für heute geschafft.',
      journal: 'Drei für heute geschafft.',
    },
    subline: 'Ein kleiner Schritt pro Tag.',
    greeting: {
      morning: 'Guten Morgen',
      afternoon: 'Guten Tag',
      evening: 'Guten Abend',
    },
    journalStreak: 'Serie',
    streakActive: 'Serie aktiv',
    startToday: 'Heute beginnen',
    today: 'Heute',
    // Habit Statistics Dashboard
    habitStats: {
      bestDay: 'Bester Tag',
    },
    todayHabits: 'Heutige Routinen',
    // Daily Quote
    dailyQuote: 'Tägliche Inspiration',
    quoteCategories: {
      motivation: 'Motivation',
      gratitude: 'Dankbarkeit',
      habits: 'Routinen',
      goals: 'Ziele',
      achievement: 'Erfolg',
      level: 'Level',
      streak: 'Serie',
      consistency: 'Beständigkeit',
      growth: 'Wachstum',
    },
    // Recommendation Card Content
    recommendationCards: {
      habits: {
        adjustSchedule: {
          title: 'Zeitplan anpassen',
          description: '{{habitName}} zeigt {{completionRate}}% Erfüllung. Erwäge die Häufigkeit zu reduzieren.',
          action: 'Zeitplan anpassen',
        },
        levelUp: {
          title: 'Eine Stufe höher',
          description: 'Du rockst {{habitName}} mit {{completionRate}}%! Bereit für eine neue Herausforderung?',
          action: 'Herausforderung hinzufügen',
        },
        addNewHabit: {
          title: 'Neue Routine hinzufügen',
          description: 'Du machst das großartig mit deinen Routinen! {{successfulDays}} sind deine stärksten Tage.',
          action: 'Routine erstellen',
        },
      },
      journal: {
        buildStreak: {
          title: 'Bau deine Serie auf',
          description: 'Regelmäßiges Schreiben fördert Achtsamkeit. Drei Einträge am Tag halten deine Serie.',
          prompt: 'Was hat dich heute zum Lächeln gebracht?',
        },
        onFire: {
          title: 'Du bist richtig in Fahrt!',
          description: 'Deine Beständigkeit beim Tagebuchschreiben ist beeindruckend. Halte den Schwung!',
          prompt: 'Reflektiere, wie das Tagebuchschreiben diese Woche deine Denkweise beeinflusst hat.',
        },
        trySelfPraise: {
          title: 'Versuch es mit Selbstlob',
          description: 'Balance Dankbarkeit mit Selbstanerkennung. Was hast du heute gut gemacht?',
          prompt: 'Welche persönliche Eigenschaft hat dir heute zum Erfolg verholfen?',
        },
      },
      goals: {
        startProgress: {
          title: 'Mach den ersten Schritt',
          description: '{{goalTitle}} braucht Aufmerksamkeit. Fange an, Fortschritte zu machen!',
          action: 'Fortschritt eintragen',
        },
        almostThere: {
          title: 'Fast geschafft!',
          description: '{{goalTitle}} ist zu {{progressPercent}}% abgeschlossen. Gib den letzten Schub!',
          action: 'Letzter Schub',
        },
        timelineCheck: {
          title: 'Termin prüfen',
          description_one: '{{goalTitle}} benötigt möglicherweise eine Zeitplananpassung. Noch {{count}} Tag.',
          description_other: '{{goalTitle}} benötigt möglicherweise eine Zeitplananpassung. Noch {{count}} Tage.',
          action: 'Termin anpassen',
        },
        setNewGoal: {
          title: 'Neues Ziel setzen',
          description: 'Ziele geben Richtung und Motivation. Was möchtest du erreichen?',
          action: 'Ziel erstellen',
        },
      },
    },
    // Home Customization
    // One goal as a row under today's habits
    goalRow: 'Dein Ziel',
    goalRowNoXp: 'XP gibt es morgen wieder',
    customization: {
      hint: 'Ziehen, um die Reihenfolge zu ändern. Dein Tag bleibt immer oben.',
      title: 'Startseite anpassen',
      resetToDefaults: 'Auf Standard zurücksetzen',
      errors: {
        visibilityFailed: 'Deine Änderung an der Startseite wurde nicht gespeichert.',
      },
      componentNames: {
        journalStreak: 'Tagebuch-Serie',
        quickActions: 'Schnellaktionen',
        monthlyChallenges: 'Monatliche Herausforderung',
      },
    },
    quickActions: {
      addHabit: 'Neue Routine',
      gratitude: 'Dankbarkeit',
      selfPraise: 'Selbstlob',
      addGoal: 'Neues Ziel',
    },
  } as any,

  // Levels & Navigation screens
  screens: {
    trophyRoom: {
      title: 'Trophäenhalle',
    },
  },

  // Common labels
  common: {
    locale: 'de-DE',
    quoted: '„{{text}}“',
    ok: 'OK',
    cancel: 'Abbrechen',
    save: 'Speichern',
    edit: 'Bearbeiten',
    delete: 'Löschen',
    tryAgain: 'Erneut versuchen',
    add: 'Hinzufügen',
    error: 'Fehler',
    close: 'Schließen',
    back: 'Zurück',
    startFresh: 'Neu beginnen',
    dates: {
      today: 'Heute',
      yesterday: 'Gestern',
      tomorrow: 'Morgen',
      nextDay: 'Nächsten {{dayName}}',
      lastDay: 'Letzten {{dayName}}',
    },
    errors: {
      goals: {
        failedToSave: 'Speichern fehlgeschlagen',
      },
      habits: {
        failedToSave: 'Speichern fehlgeschlagen',
      },
      gratitude: {
        failedToSave: 'Dein Eintrag wurde nicht gespeichert. Was du geschrieben hast, ist noch da.',
      },
    },
  },

  // Global errors
  errors: {
    notFound: {
      title: 'Diese Seite gibt es nicht',
      text: 'Der Link ist vielleicht veraltet. Alles andere ist da, wo du es gelassen hast.',
      button: 'Zurück zu heute',
    },
    database: {
      title: 'Etwas ist schiefgelaufen',
      message: 'SelfRise konnte die lokale Datenbank nicht öffnen. Deine Daten sind auf diesem Gerät sicher — die App braucht nur einen weiteren Versuch, um sie zu laden.',
      retry: 'Erneut versuchen',
      hint: 'Wenn das Problem weiterhin besteht, starte die App neu oder gib Speicherplatz auf deinem Gerät frei.',
    },
  },

  // UI Labels
  ui: {
    dismiss: 'Schließen',
    retrying: 'Neuer Versuch…',
    skipIntro: 'Intro überspringen',
    continue: 'Weiter',
    retry: 'Nochmal',
    dragToReorder: 'Zum Neuordnen ziehen',
  },

  // Habits screen
  habits: {
    // New look (migration E5)
    list: {
      subline: 'Kleine Schritte, die bleiben.',
      ofPlan: 'von {{total}}',
      left_one: 'Heute noch {{count}}',
      left_other: 'Heute noch {{count}}',
      onlyLeft: 'Noch offen: {{habit}}',
      allDone: 'Alle Routinen erledigt',
      freeDay: 'Heute ist frei',
      doneOf_one: '{{count}} von {{total}} erledigt',
      doneOf_other: '{{count}} von {{total}} erledigt',
      bonusSection: 'Bonus – heute nicht geplant',
      bonusHint: 'Abhaken bringt Bonus-XP – oder holt einen verpassten Tag dieser Woche nach.',
      pausedFor_zero: 'Heute pausiert – zählt nie als verpasst',
      pausedFor_one: 'Seit {{count}} Tag pausiert – zählt nie als verpasst',
      pausedFor_other: 'Seit {{count}} Tagen pausiert – zählt nie als verpasst',
      resume: 'Fortsetzen',
      makeupCovers: 'Nachgeholt · ersetzt {{day}}',
      more: 'Mehr',
    },
    schedule: {
      everyDay: 'Jeden Tag',
      weekdays: 'Werktags',
      weekends: 'Wochenende',
    },
    actions: {
      calendarStats: 'Kalender & Statistik',
      pause: 'Pausieren',
    },
    // New look (migration E6)
    detail: {
      currentStreak: 'Aktuelle Serie',
      bestStreak: 'Beste Serie',
      rate: 'Erfüllung',
      previousMonth: 'Vorheriger Monat',
      nextMonth: 'Nächster Monat',
      tapHint: 'Tippe auf einen Tag, um zu sehen, was passiert ist',
    },
    dayStatus: {
      done: 'Erledigt',
      makeup: 'Nachgeholt – ersetzt {{day}}',
      covered: 'Verpasst – nachgeholt am {{day}}',
      bonus: 'Bonus – ein zusätzlicher Tag',
      paused: 'Pausiert – zählt nie als verpasst',
      planned: 'Geplant',
      todayOpen: 'Heute – noch offen',
      none: 'Nicht geplant',
    },
    composer: {
      title: 'Neue Routine',
      editTitle: 'Routine bearbeiten',
      placeholder: 'Was möchtest du tun?',
      previewName: 'Deine neue Routine',
      ideas: 'Mit einer Idee starten',
      create: 'Routine erstellen',
    },
    reorderMode: {
      hint: 'Halte einen Griff und ziehe. Die neue Reihenfolge gilt überall.',
    },
    colors: {
      red: 'Rot',
      blue: 'Blau',
      green: 'Grün',
      yellow: 'Gelb',
      purple: 'Lila',
      orange: 'Orange',
      pink: 'Rosa',
      teal: 'Türkis',
    },
    addHabit: 'Neue Routine',
    addNewHabit: 'Neue Routine',
    done: 'Fertig',
    reorder: 'Neu ordnen',
    bonus: 'Bonus',
    accessibility: {
      markComplete: 'Routine als erledigt markieren',
      markIncomplete: 'Routine als nicht erledigt markieren',
    },
    confirmDelete: 'Routine löschen',
    deleteMessage: 'Bist du sicher, dass du diese Routine löschen möchtest? Diese Aktion kann nicht rückgängig gemacht werden.',
    delete: 'Löschen',
    form: {
      name: 'Name der Routine',
      color: 'Farbe wählen',
      icon: 'Symbol wählen',
      scheduledDays: 'Geplante Tage',
      description: 'Beschreibung (Optional)',
      descriptionPlaceholder: 'Füge eine Beschreibung für deine Routine hinzu...',
      errors: {
        nameRequired: 'Name der Routine ist erforderlich',
        nameTooShort: 'Der Name der Routine muss mindestens 2 Zeichen lang sein',
        nameTooLong: 'Der Name der Routine muss weniger als 50 Zeichen lang sein',
        daysRequired: 'Bitte wähle mindestens einen Tag aus',
        descriptionTooLong: 'Beschreibung muss weniger als 200 Zeichen lang sein',
        submitFailed: 'Routine konnte nicht gespeichert werden. Bitte versuche es erneut.',
      },
    },
    emptyStateWithCompletion: {
      title: 'Noch keine Routinen erstellt',
      subtitle: 'Tippe auf +, um deine erste Routine anzulegen.',
    },
    calendar: {
      legendScheduled: 'Geplant',
      legendCompleted: 'Abgeschlossen',
      legendMissed: 'Verpasst',
      legendMakeup: 'Nachgeholt',
      bonus: 'Bonus',
      legendPaused: 'Pausiert',
    },
    // Error messages
    errors: {
      deleteFailed: 'Die Routine wurde nicht gelöscht. Sie ist noch in deiner Liste.',
      updateFailed: 'Die Änderung wurde nicht gespeichert. Die Routine bleibt, wie sie war.',
      reorderFailed: 'Die neue Reihenfolge wurde nicht gespeichert.',
      checkFailed: 'Der Haken wurde nicht gespeichert. Der Tag bleibt, wie er war.',
    },
  } as any,

  // Journal screen
  journal: {
    calendar: {
      legendComplete: '{{goal}}+ Einträge',
      legendBonus: 'Bonustag',
      legendPartial: 'Begonnen',
      legendPaid: 'Serie gerettet',
      paidDay: 'Eingefrorener Tag – die Serie wurde gerettet und lief weiter',
    },
    historyPage: {
      previousDay: 'Vorheriger Tag',
      nextDay: 'Nächster Tag',
      clearSearch: 'Suche löschen',
    },
    subline: 'Drei gute Dinge am Tag.',
    write: {
      gratitudeHint: 'Etwas Gutes heute',
      selfPraiseHint: 'Etwas, das du gut gemacht hast',
    },
    bonusRoad: {
      title: 'Bonusweg',
      toNext_one: 'Noch {{count}} bis',
      toNext_other: 'Noch {{count}} bis',
      allCollected: 'Alle Meilensteine des Tages gesammelt.',
    },
    entryCount_one: '{{count}} Eintrag',
    entryCount_other: '{{count}} Einträge',
    writingLocked: 'Schreiben geht wieder, sobald deine Serie aufgewärmt ist.',
    composer: {
      anotherPrompt: 'Andere Frage',
    },
    quote: {
      another: 'Anderes Zitat',
    },
    iconNames: {
      star: 'Stern',
      flame: 'Flamme',
      crown: 'Krone',
    },
    streakDaysUnit_one: 'Tag',
    streakDaysUnit_other: 'Tage',
    streakMoment: {
      overline: 'Tagebuch-Serie',
      days_one: '{{count}} Tag in Folge',
      days_other: '{{count}} Tage in Folge',
    },
    title: 'Tagebuch',
    empty: {
      title: 'Was ist heute gut gelaufen?',
      body: 'Schreibe drei kleine Dinge auf, für die du dankbar bist, oder etwas, das dir gelungen ist. Das dauert eine Minute — und drei pro Tag halten deine Serie am Leben.',
    },
    bonusGratitude: 'Bonus',
    currentStreak: 'Aktuelle Serie',
    longestStreak: 'Längste Serie',
    frozenStreak: 'Gefrorene Serie',
    history: 'Historie',
    statistics: 'Statistiken',
    // Daily Progress Display
    progress: {
      bonusAmazing: 'Alles Weitere ist Bonus',
      waitsForFlame: 'Wartet auf die Flamme',
      dailyComplete: 'Deine Serie wächst',
      entriesNeeded_one: 'Heute noch {{count}}',
      entriesNeeded_other: 'Heute noch {{count}}',
      ofDay: '{{count}} von {{total}} heute',
    },
    // --- BONUS MILESTONE SYSTEM ---
    bonusMilestone1_title: 'Erster Bonus-Eintrag!',
    bonusMilestone1_text: 'Ein Stern für den vierten Eintrag heute. Beim achten wartet die Flamme.',
    bonusMilestone5_title: 'Fünfter Bonus-Eintrag!',
    bonusMilestone5_text: 'Eine Flamme für den achten Eintrag heute. Beim dreizehnten wartet die Krone.',
    bonusMilestone10_title: 'Zehnter Bonus-Eintrag!',
    bonusMilestone10_text: 'Eine Krone für den dreizehnten Eintrag heute. Damit hast du alle Meilensteine des Tages.',
    // Pro hlavní 'SelfRise Streak'
    streakMilestone_generic_title: 'Weiterer Meilenstein!',
    streakMilestone_generic_text: 'Herzlichen Glückwunsch zu {{days}} Tagen in Folge!',
    streakMilestone7_title: 'Eine Woche stark!',
    streakMilestone7_text: '7 Tage in Folge! Du baust Schwung auf und bildest eine kraftvolle Gewohnheit. Mach weiter!',
    streakMilestone14_title: 'Zwei Wochen stark!',
    streakMilestone14_text: '14 Tage Hingabe! Du beweist dir selbst, dass Beständigkeit möglich ist. Halte die Dynamik aufrecht!',
    streakMilestone21_title: 'Eine Gewohnheit entsteht!',
    streakMilestone21_text: '21 Tage in Folge! Du baust eine starke Gewohnheit positiver Selbstreflexion auf. Mach weiter!',
    streakMilestone30_title: 'Ein Monat stark!',
    streakMilestone30_text: '30 Tage in Folge! Ein ganzer Monat, in dem du das Gute in deinem Leben bemerkst. Das ist echte Hingabe.',
    streakMilestone100_title: 'Willkommen im 100er-Club!',
    streakMilestone100_text: 'Einhundert Tage Beständigkeit. Das ist jetzt ein Lebensstil. Du bist eine große Inspiration!',
    streakMilestone365_title: 'Ein Jahr Selbstwachstum!',
    streakMilestone365_text: 'Unglaublich. Ein ganzes Jahr Disziplin und positives Denken. Schau zurück auf die riesige Reise, die du zurückgelegt hast.',
    streakMilestone1000_title: 'LEGENDÄR!',
    streakMilestone1000_text: '1000 Tage. Du hast ein Ziel erreicht, das unglaubliche Willenskraft beweist. Du bist eine SelfRise-Legende.',

    errors: {
      deleteFailed: 'Der Eintrag wurde nicht gelöscht. Er ist noch in deinem Tagebuch.',
    },

    // Journal UI text
    searchPlaceholder: 'Tagebucheinträge durchsuchen...',
    editPlaceholder: 'Bearbeite deinen Tagebucheintrag...',
    historyTitle: 'Tagebuch-Verlauf',
    today: 'Heute',
    searchResults_one: '{{count}} Ergebnis gefunden für „{{term}}“',
    searchResults_other: '{{count}} Ergebnisse gefunden für „{{term}}“',
    noSearchResults: 'Keine Ergebnisse gefunden für „{{term}}“',
    emptyHistory: 'Keine Tagebucheinträge für {{date}}.',

    // Delete confirmation
    deleteConfirm: {
      title: 'Tagebucheintrag löschen',
      message: 'Bist du sicher, dass du diesen {{type}}-Eintrag löschen möchtest? Diese Aktion kann nicht rückgängig gemacht werden.',
      gratitude: 'Dankbarkeits',
      selfPraise: 'Selbstlob',
    },

    // Journal stats
    stats: {
      milestoneStar: '4. Eintrag eines Tages',
      milestoneFlame: '8. Eintrag eines Tages',
      milestoneCrown: '13. Eintrag eines Tages',
      lastDays_one: 'Letzter {{count}} Tag',
      lastDays_other: 'Letzte {{count}} Tage',
      chartAtGoal: 'von {{total}} Tagen mit Tagesziel',
      chartAvg: 'Ø {{avg}} Einträge pro Tag',
      chartHint: 'Tippe oder streiche über die Balken',
      dailyGoal: 'Tagesziel',
      title: 'Tagebuch-Statistiken',
      totalEntries: 'Gesamteinträge',
      allTime: 'Aller Zeiten',
      activeDays: 'Aktive Tage',
      daysWithEntries_one: '{{count}} Tag mit Einträgen',
      daysWithEntries_other: '{{count}} Tage mit Einträgen',
      currentStreak: 'Aktuelle Serie',
      dailyAverage: 'Täglicher Durchschnitt',
      entriesPerDay: 'Einträge pro aktivem Tag',
      milestoneBadges: 'Meilenstein-Abzeichen',
      startToday: 'Starte heute deine Serie!',
      personalBest: 'Persönliche Bestleistung!',
      best_one: 'Beste: {{count}} Tag',
      best_other: 'Beste: {{count}} Tage',
      motivationTitle: 'Weiter so!',
      motivationNoStreak: "Jede Reise beginnt mit einem einzigen Schritt. Starte heute deine Tagebuch-Serie!",
      motivationDay1: "Toller Start! Ein Tag geschafft, viele weitere folgen. Bleib dran!",
      motivationDays: 'Fantastische {{days}}-Tage-Serie! Du baust eine starke Routine auf.',
      entryTypes: 'Eintragstypen',
    },

    // Gratitude Input Component
    input: {
      // Header titles
      addGratitudeTitle: 'Dankbarkeit hinzufügen',
      addSelfPraiseTitle: 'Selbstlob hinzufügen',

      // Entry type labels (used in list and edit modal)
      typeGratitude: 'Dankbarkeit',
      typeSelfPraise: 'Selbstlob',

      // Error messages
      emptyError: 'Schreib zuerst ein paar Worte.',
      minLengthError: 'Schreib mindestens {{min}} Zeichen.',

      // Fallback placeholder
      defaultPlaceholder: 'Wofür bist du heute dankbar?',
      // Optional suffix for bonus entries
      optional: '(optional)',

      // Gratitude placeholders (rotating)
      gratitudePlaceholders: [
        'Was hat dich heute zum Lächeln gebracht?',
        'Wem bist du gerade jetzt dankbar?',
        'Was für eine kleine Sache hat dir Freude bereitet?',
        'Was für etwas Schönes hast du heute gesehen?',
        'Für welche Fähigkeit bist du dankbar?',
        'Für welchen Teil deines Tages bist du am dankbarsten?',
        'Worauf freust du dich?',
        'Für welches Essen bist du heute dankbar?',
        'Welches Lied hat deinen Tag besser gemacht?',
        'Welches einfache Vergnügen hast du genossen?',
      ],

      // Self-praise placeholders (rotating)
      selfPraisePlaceholders: [
        'Welche Herausforderung hast du heute gemeistert?',
        'Was hast du heute gut gemacht?',
        'Was hast du heute getan, auf das du stolz bist?',
        'Wie bist du deinen Zielen näher gekommen?',
        'Welche gute Entscheidung hast du getroffen?',
        'Wann warst du heute diszipliniert?',
        'Wie hast du Freundlichkeit zu dir selbst gezeigt?',
        'Was hast du heute gelernt?',
        'Auf welche Anstrengung bist du stolz, unabhängig vom Ergebnis?',
        'Was hast du heute nur für dich selbst getan?',
      ],
    },

    // Warm-up modals
    warmUp: {
      frozenMessage_zero: 'Alle Werbungen angesehen – deine Serie wärmt sich auf.',
      title: 'Wärme deine Serie auf',
      frozenMessage_one: 'Deine Serie ist eingefroren. Eine kurze Werbung wärmt sie wieder auf.',
      frozenMessage_other: 'Deine Serie ist eingefroren. {{count}} kurze Werbungen – eine pro verpasstem Tag – wärmen sie wieder auf.',
      adsProgress: '{{watched}}/{{total}} Werbungen',
      warmUpComplete: 'Aufwärmen abgeschlossen',
      warmUpButton: 'Aufwärmen ({{current}}/{{total}})',

      startFresh: {
        title: 'Neu beginnen?',
        message: 'Dies setzt deine aktuelle Serie dauerhaft auf 0 zurück. Du kannst neu beginnen, ohne deine eingefrorene Serie aufzuwärmen. Diese Aktion kann nicht rückgängig gemacht werden.',
      },
    },

    // Streak rescue modals
    rescue: {
      resetFailed: {
        message: 'Deine Serie wurde nicht zurückgesetzt. Es hat sich nichts geändert.',
      },
      adDismissed: {
        message: 'Die Werbung lief nicht bis zum Ende – der Tag bleibt eingefroren.',
      },
      adLoadFailed: {
        message: 'Gerade ist keine Werbung verfügbar. Deine Serie bleibt eingefroren und sicher.',
      },
      adError: {
        message: 'Etwas hat die Werbung unterbrochen. Deine Serie bleibt eingefroren und sicher.',
      },
    },
  } as any,

  // Goals screen
  goals: {
    kind: {
      count: 'Hochzählen',
      countHint: 'Nach und nach addieren – Bücher, Geld, Stunden',
      measure: 'Messen',
      measureHint: 'Messwert eintragen – Gewicht, Kontostand, Zeit',
    },
    composer: {
      start: 'Start',
      now: 'Jetzt',
      title: 'Neues Ziel',
      create: 'Ziel erstellen',
      previewTitle: 'Dein neues Ziel',
      paceHint: 'Das sind etwa {{amount}} pro Woche',
      ideas: 'Mit einer Idee starten',
      deadline: 'Termin',
      presetMonths_one: '{{count}} Monat',
      presetMonths_other: '{{count}} Monate',
      presetYear: 'Jahresende',
      presetPick: 'Datum wählen',
      inDays_zero: 'heute',
      inDays_one: 'morgen',
      inDays_other: 'in {{count}} Tagen',
    },
    detail: {
      neededPerWeek: '{{amount}} pro Woche nötig',
      yourPerWeek: 'bisher {{amount}} pro Woche',
      finish: 'In diesem Tempo: {{date}}',
      paceTitle: 'Du und der Plan',
      plan: 'Plan',
      you: 'Du',
      chartHint: 'Tippe oder streiche über die Linie',
      milestones: 'Meilensteine',
      reached: 'erreicht am {{date}}',
      bonusFrom: 'XP ab {{date}}',
    },
    errors: {
      entryDeleteFailed: 'Der Eintrag wurde nicht gelöscht. Er ist noch im Verlauf des Ziels.',
      saveFailed: 'Das Ziel wurde nicht gespeichert. Versuch es noch einmal.',
      logFailed: 'Der Fortschritt wurde nicht gespeichert. Das Ziel bleibt, wie es war.',
      undoFailed: 'Der Eintrag ließ sich nicht rückgängig machen. Er bleibt im Verlauf des Ziels.',
      deleteFailed: 'Das Ziel wurde nicht gelöscht. Nichts ist verloren.',
      reorderFailed: 'Die neue Reihenfolge wurde nicht gespeichert.',
    },
    subline: 'Große Dinge, Schritt für Schritt.',
    pace: {
      onPace: 'Im Plan',
      ahead_one: '{{count}} Tag voraus',
      ahead_other: '{{count}} Tage voraus',
      behind_one: '{{count}} Tag zurück',
      behind_other: '{{count}} Tage zurück',
      overdue: 'Termin verstrichen',
      daysLeft_zero: 'Heute fällig',
      daysLeft_one: 'noch {{count}} Tag',
      daysLeft_other: 'noch {{count}} Tage',
    },
    card: {
      by: 'bis {{date}}',
      noDeadline: 'Ohne Termin',
      other: 'Andere',
    },
    log: {
      logReading: 'Messwert eintragen',
      reading: 'Heutiger Messwert',
      readingRequired: 'Gib den heutigen Messwert ein.',
      otherDate: 'Anderes Datum',
      undo: 'Rückgängig',
      logged: '{{amount}} eingetragen',
      milestone25: 'Ein Viertel ist geschafft',
      milestone50: 'Die Hälfte ist geschafft',
      milestone75: 'Drei Viertel sind geschafft',
      noXpLeft: 'Gespeichert. XP für dieses Ziel gibt es morgen wieder.',
    },
    deadlines: {
      next_zero: 'Als Nächstes: {{title}} heute',
      next_one: 'Als Nächstes: {{title}} morgen',
      next_other: 'Als Nächstes: {{title}} in {{count}} Tagen',
    },
    title: 'Meine Ziele',
    addGoal: 'Neues Ziel',
    editGoal: 'Ziel bearbeiten',
    deleteGoal: 'Ziel löschen',
    noGoals: 'Noch keine Ziele. Beginne mit der Erstellung deines ersten Ziels!',
    noGoalsHint: 'Tippe auf +, um ein fertiges Ziel zu wählen oder ein eigenes zu schreiben.',

    // Error states
    error: 'Fehler',
    deleteMessage: 'Bist du sicher, dass du dieses Ziel löschen möchtest? Diese Aktion kann nicht rückgängig gemacht werden.',
    delete: 'Löschen',
    stats: {
      overview: 'Übersicht',
    },

    form: {
      title: 'Zieltitel',
      description: 'Beschreibung (optional)',
      unit: 'Einheit',
      targetValue: 'Zielwert',
      category: 'Kategorie',
      placeholders: {
        title: 'Was ist dein Ziel?',
        description: 'Beschreibe dein Ziel genauer...',
      },
      errors: {
        startRequired: 'Gib deinen aktuellen Wert ein – er muss sich vom Ziel unterscheiden.',
        targetRequiredMeasure: 'Gib den Zielwert ein (0 ist erlaubt).',
        titleRequired: 'Zieltitel ist erforderlich',
        titleTooShort: 'Zieltitel muss mindestens 2 Zeichen lang sein',
        titleTooLong: 'Zieltitel muss weniger als 100 Zeichen lang sein',
        unitRequired: 'Einheit ist erforderlich',
        unitTooLong: 'Einheit muss weniger als 20 Zeichen lang sein',
        targetValueRequired: 'Zielwert muss größer als 0 sein',
        targetValueTooLarge: 'Diese Zahl ist zu groß',
        descriptionTooLong: 'Beschreibung muss weniger als 300 Zeichen lang sein',
      },
    },

    progress: {
      addProgress: 'Fortschritt hinzufügen',
      setTo: 'Auf {{value}} gesetzt',
      progressHistory: 'Fortschrittsverlauf',
      noProgress: 'Noch keine Fortschrittseinträge',
      confirmDelete: 'Fortschrittseintrag löschen',
      deleteMessage: 'Bist du sicher, dass du diesen Fortschrittseintrag löschen möchtest? Diese Aktion kann nicht rückgängig gemacht werden.',
      form: {
        note: 'Notiz (Optional)',
        date: 'Datum',
        submit: 'Fortschritt hinzufügen',
        placeholders: {
          note: 'Füge eine Notiz zu deinem Fortschritt hinzu...',
          date: 'JJJJ-MM-TT',
        },
        types: {
          add: 'Hinzufügen',
          subtract: 'Abziehen',
          set: 'Setzen auf',
        },
        errors: {
          valueRequired: 'Wert muss größer als 0 sein',
          valueTooLarge: 'Diese Zahl ist zu groß',
          noteTooLong: 'Notiz muss weniger als 200 Zeichen lang sein',
          invalidDate: 'Gib das Datum als JJJJ-MM-TT ein',
          futureDate: 'Das Datum darf nicht in der Zukunft liegen',
          submitFailed: 'Fortschritt konnte nicht hinzugefügt werden. Bitte versuche es erneut.',
        },
      },
    },

    category: {
      health: 'Gesundheit',
      financial: 'Finanziell',
      learning: 'Lernen',
      career: 'Karriere',
      personal: 'Persönlich',
      other: 'Sonstiges',
    },

    templates: {

      loseWeight: 'Abnehmen',
      loseWeightDescription: 'Setze ein Ziel für gesunden Gewichtsverlust mit Fortschrittsverfolgung.',

      saveMoney: 'Geld sparen',
      saveMoneyDescription: 'Baue deine Ersparnisse mit einem bestimmten Zielbetrag auf.',
      payDebt: 'Schulden tilgen',
      payDebtDescription: 'Verfolge den Fortschritt beim vollständigen Schuldenabbau.',

      readBooks: 'Bücher lesen',
      readBooksDescription: 'Setze dir das Ziel, eine bestimmte Anzahl von Büchern dieses Jahr zu lesen.',
      learnLanguage: 'Sprache lernen',
      learnLanguageDescription: 'Verfolge die Stunden, die du mit dem Lernen einer neuen Sprache verbringst.',
      onlineCourse: 'Kurs beenden',
      onlineCourseDescription: 'Schließe Lektionen oder Module in einem Online-Kurs ab.',

      jobApplications: 'Bewerbungen',
      jobApplicationsDescription: 'Verfolge die Anzahl der eingereichten Bewerbungen.',
      networking: 'Professionelles Networking',
      networkingDescription: 'Baue dein professionelles Netzwerk mit neuen Kontakten aus.',

      meditation: 'Tägliche Meditation',
      meditationDescription: 'Verfolge die Minuten, die du täglich mit Meditation verbringst.',

      artProjects: 'Kunstprojekte',
      artProjectsDescription: 'Schließe kreative Kunstprojekte im Laufe des Jahres ab.',
      cookingRecipes: 'Neue Rezepte ausprobieren',
      cookingRecipesDescription: 'Erweitere deine Kochfähigkeiten, indem du neue Rezepte ausprobierst.',
    },

    units: {
      kg: 'kg',
      currency: '€',
      books: 'Bücher',
      hours: 'Stunden',
      lessons: 'Lektionen',
      applications: 'Bewerbungen',
      connections: 'Kontakte',
      minutes: 'Minuten',
      projects: 'Projekte',
      recipes: 'Rezepte',
    },

    dashboard: {
      activeGoals: 'Aktive Ziele',
      completedGoals: 'Abgeschlossene Ziele',
      onTrack: 'Im Plan',
      deadlines: 'Fristen',
      active: 'Aktiv',
      completed: 'Erledigt',
      complete: 'Erledigt',
    },

    sections: {
      activeGoals: 'Aktiv',
      completedGoals: 'Erledigt',
    },

    actions: {
      reorder: 'Sortieren',
      done: 'Fertig',
    },

    detailsCard: {
      target: 'Ziel',
    },

    // Goal Completion Modal
    completion: {
      doneIn_one: 'erreicht in {{count}} Tag',
      doneIn_other: 'erreicht in {{count}} Tagen',
      steps_one: '{{count}} Schritt, der erste am {{date}}.',
      steps_other: '{{count}} Schritte, der erste am {{date}}.',
      noBonusYoung: 'Den Abschlussbonus gibt es, sobald ein Ziel eine Woche alt ist. Deine XP für Fortschritte bleiben dir.',
      noBonusLimit: 'Mehr als drei Abschlussboni pro Tag gibt es nicht. Dieses Ziel zählt trotzdem.',
      continue: 'Weiter',
      title: 'Ziel Erreicht!',
      statusComplete: 'Abgeschlossen',
      statusCompleted: 'Abgeschlossen',
      message1: 'Du hast es dir vorgenommen – und geschafft.',
      message2: 'Das kann dir niemand mehr nehmen.',
    },
  } as any,

  // Monthly Challenge
  monthlyChallenge: {
    // Section title
    title: 'Monatliche Herausforderung',

    // The Home card (E17, new look) — the card's states before its challenge (L-7)
    card: {
      // The journal's "33+ characters" in words people count in; the detail has the exact rule.
      fullEntries: 'Schreibe Einträge ab etwa 6 Wörtern (die ersten 3 am Tag zählen)',
      overline: '{{month}}-Herausforderung',
      count: '{{done}} von {{target}}',
      day: 'Tag {{day}} von {{days}}',
      done: 'Geschafft',
      loadingLabel: 'Die Herausforderung dieses Monats wird geladen',
      preparingTitle: 'Deine Herausforderung ist unterwegs',
      preparingText: 'Sie wird aus deiner letzten Aktivität zusammengestellt und erscheint hier von selbst.',
      errorTitle: 'Die Herausforderung dieses Monats wurde nicht geladen',
      errorText: 'Dein Fortschritt ist sicher. Versuch es gleich noch einmal.',
      retry: 'Erneut versuchen',
      retrying: 'Wird geladen…',
      measuring: 'Balance wird gemessen…',
    },
    // The detail — one page grown out of the card (E17, R-36)
    moments: {
      milestoneNote: '{{percent}} % geschafft',
      milestonesTwo: '{{first}} % und {{second}} % geschafft',
      milestonesThree: '{{first}}, {{second}} und {{third}} % geschafft',
      congratulations: 'Glückwunsch!',
      yourStone: 'Dein {{stone}} für den {{month}}',
      warmUpDone: 'Dein Aufwärmen ist geschafft. Deine Sterne steigen mit den vollen Herausforderungen.',
      total: 'Gesamt',
      warmUpStepDown_one: 'Deine dritte Aufwärm-Herausforderung in Folge, deshalb gehen deine Herausforderungen für {{category}} auf {{count}} Stern · {{name}} zurück. Die nächsten passen besser zu dir.',
      warmUpStepDown_other: 'Deine dritte Aufwärm-Herausforderung in Folge, deshalb gehen deine Herausforderungen für {{category}} auf {{count}} Sterne · {{name}} zurück. Die nächsten passen besser zu dir.',
      recapTitle: 'Du hast {{percent}} % des Weges geschafft.',
      starKept_one: 'Deine Stufe für {{category}} bleibt: {{count}} Stern · {{name}}.',
      starKept_other: 'Deine Stufe für {{category}} bleibt: {{count}} Sterne · {{name}}.',
      starLost_one: 'Deine Stufe für {{category}} sinkt vorerst auf {{count}} Stern · {{name}}. Zwei Herausforderungen dieses Bereichs in Folge haben nicht gereicht.',
      starLost_other: 'Deine Stufe für {{category}} sinkt vorerst auf {{count}} Sterne · {{name}}. Zwei Herausforderungen dieses Bereichs in Folge haben nicht gereicht.',
      streakReset: 'Deine Monatsserie beginnt neu.',
      newChallenge: 'Neu · {{month}}-Herausforderung',
      recapButton: '{{month}} starten',
    },
    detail: {
      daysLeft_one: 'Letzter Tag',
      daysLeft_other: 'Noch {{count}} Tage',
      done: 'Geschafft',
      pace: {
        done: 'Geschafft. Der Rest des Monats gehört dir.',
        onTrack_one: 'Du liegst im Plan. Noch {{left}} in {{count}} Tag.',
        onTrack_other: 'Du liegst im Plan. Noch {{left}} in {{count}} Tagen.',
        behind_one: 'Etwas im Rückstand. Noch {{left}} in {{count}} Tag – mit etwa {{perDay}} pro Tag schaffst du es.',
        behind_other: 'Etwas im Rückstand. Noch {{left}} in {{count}} Tagen – mit etwa {{perDay}} pro Tag schaffst du es.',
        out_one: 'Die volle Herausforderung ist diesen Monat nicht mehr zu schaffen. Noch {{toKeep}} in {{count}} Tag und deine Sterne-Stufe bleibt.',
        out_other: 'Die volle Herausforderung ist diesen Monat nicht mehr zu schaffen. Noch {{toKeep}} in {{count}} Tagen und deine Sterne-Stufe bleibt.',
        outSafe: 'Die volle Herausforderung ist diesen Monat nicht mehr zu schaffen, aber deine Sterne-Stufe ist sicher.',
        outFar: 'Die volle Herausforderung ist diesen Monat nicht mehr zu schaffen. Jeder weitere Tag zählt trotzdem.',
        inARow_one: 'Bleib dran: noch {{count}} Tag in Folge.',
        inARow_other: 'Bleib dran: noch {{count}} Tage in Folge.',
        level: 'Jetzt {{now}}. Das Ziel ist {{target}}.',
        measuring_one: 'Deine Balance wird gemessen: noch {{count}} aktiver Tag, dann zählt der Wert.',
        measuring_other: 'Deine Balance wird gemessen: noch {{count}} aktive Tage, dann zählt der Wert.',
      },
      requirements: 'Was es braucht',
      measuring: 'Wird gemessen',
      milestone: '{{percent}} % · +{{xp}} XP',
      reached: 'erreicht',
      calendar: 'Dein Monat',
      less: 'Weniger',
      more: 'Mehr',
      reward: 'Was du bekommst',
      earned: 'Was du bekommen hast',
      starChallenge_one: '{{count}}-Stern-Herausforderung',
      starChallenge_other: '{{count}}-Sterne-Herausforderung',
      streak_one: '{{count}} Monat in Folge · +{{percent}} %',
      streak_other: '{{count}} Monate in Folge · +{{percent}} %',
      streakHint: 'Schaffe zwei Monate in Folge für einen Bonus.',
      levelRises_one: 'Schaffst du sie, steigt deine Stufe für {{category}} auf {{count}} Stern.',
      levelRises_other: 'Schaffst du sie, steigt deine Stufe für {{category}} auf {{count}} Sterne.',
      topLevel: 'Du bist auf der höchsten Stufe. Halte sie.',
      warmUp: 'Eine Aufwärm-Herausforderung, bewusst leicht. Sie erhöht deine Sterne-Stufe nicht.',
      starUp: 'Deine Stufe für {{category}}: {{stars}} Sterne · {{name}}',
      levels: 'Deine Herausforderungs-Stufen',
      categoryName: {
        habits: 'Routinen',
        journal: 'Tagebuch',
        goals: 'Ziele',
        consistency: 'Beständigkeit',
      },
    },

    // Actions

    // Labels


    // Warm-Up Challenge (for users with < 14 days of activity)
    warmUpPrefix: 'Aufwärmen',
    starsLabel: '{{count}} von 5 Sternen',

    // Categories
    categories: {
      habits: 'ROUTINEN',
      journal: 'TAGEBUCH',
      goals: 'ZIELE',
      consistency: 'BESTÄNDIGKEIT',
      mastery: 'MEISTERSCHAFT',
      special: 'BESONDERS',
    },

    // Requirement tooltips for complex tracking keys

    // Calendar

    // Progress

    // Completion



    // Star level names
    starLevels: {
      novice: 'Anfänger',
      explorer: 'Entdecker',
      challenger: 'Herausforderer',
      expert: 'Experte',
      master: 'Meister',
    },
  } as any,

  // Settings screen - Language section (PRIORITY 1)
  settings: {
    title: 'Menü',
    subline: 'Mach sie zu deiner App.',

    // Appearance
    appearance: 'Aussehen',
    lightMode: 'Hell',
    darkMode: 'Dunkel',
    systemAuto: 'Auto',

    // Language
    language: 'Sprache',
    languageEnglish: 'English',
    languageGerman: 'Deutsch',
    languageSpanish: 'Español',

    // Feedback (haptics, sound, etc.)
    feedback: 'Feedback',
    hapticFeedback: 'Haptisches Feedback',
    hapticFeedbackDescription: 'Vibration beim Antippen von Routinen, beim Abschluss von Herausforderungen und bei anderen Interaktionen',
    sounds: 'Töne',
    soundsDescription: 'Ein leiser Ton bei den großen Momenten: ein geschaffter Tag, ein neues Level, eine Trophäe. Der Lautlos-Modus hat immer Vorrang.',
    checkSound: 'Ton beim Abhaken',
    checkSoundDescription: 'Ein sehr leises Ticken, wenn du eine Routine abhakst. Dafür müssen die Töne an sein.',

    // Notifications
    notifications: 'Mitteilungen',
    reminders: {
      changeTime: 'Uhrzeit ändern',
      loadFailed: 'Die Erinnerungseinstellungen wurden nicht geladen.',
      permissionTitle: 'Erinnerungen in den Einstellungen erlauben',
      permissionMessage: 'Dein Handy blockiert Mitteilungen von SelfRise, deshalb erreichen dich keine Erinnerungen. Du kannst sie in den Einstellungen deines Handys erlauben.',
      openSettings: 'Einstellungen öffnen',
      notNow: 'Jetzt nicht',
      askFailed: 'Die Erlaubnis für Mitteilungen konnte nicht angefragt werden. Deine Erinnerungen bleiben, wie sie waren.',
      openSettingsFailed: 'Die Einstellungen deines Handys haben sich nicht geöffnet. Du findest SelfRise dort unter Mitteilungen.',
      afternoonFailed: 'Die Nachmittagserinnerung wurde nicht geändert. Sie bleibt, wie sie war.',
      eveningFailed: 'Die Abenderinnerung wurde nicht geändert. Sie bleibt, wie sie war.',
      timeFailed: 'Die Uhrzeit wurde nicht gespeichert. Die Erinnerung bleibt bei {{time}}.',
    },

    // About
    version: 'Version',
    privacyPolicy: 'Datenschutzrichtlinie',

    // Privacy
    privacy: 'Datenschutz',
    privacyPolicyDescription: 'Wie SelfRise mit deinen Daten umgeht',
    privacySettings: 'Datenschutz-Einstellungen',
    privacySettingsDescription: 'Deine Einwilligung zu Werbung und Daten ändern',

    // Tutorial & Onboarding
    tutorial: 'Tutorial',
    tutorialReset: 'Tutorial neustarten',
    tutorialResetDescription: 'Tutorial von vorne beginnen',
    howItWorks: 'So funktioniert SelfRise',
    howItWorksDescription: 'Die Dinge, die man nicht auf den ersten Blick sieht',
    tutorialResetConfirmTitle: 'Tutorial neustarten?',
    tutorialResetConfirmMessage: 'Du gehst die Einführung noch einmal durch. Nichts wird gelöscht: Deine Routinen, dein Tagebuch, deine Ziele und Trophäen bleiben, wie sie sind.',
    tutorialResetFailed: 'Das Tutorial wurde nicht neu gestartet. Deine Routinen und Einträge sind unberührt.',

    // Common
    reset: 'Neustarten',
  } as any,

  // Achievements - All 78 achievements translated to German
  achievements: {
    // The Trophy Room (E19) — one room, its own words
    room: {
      subline: 'Alles, was du dir verdient hast, in einem Raum.',
      unlocked: 'Freigeschaltet',
      xpEarned: '{{xp}} XP verdient',
      recent: 'Zuletzt',
      recentEmpty: 'Deine erste Trophäe wartet. Jede Routine, jeder Eintrag und jedes Ziel zählt.',
      months: 'Deine Monate',
      monthsFirst: 'Schaffe den {{month}}, und sein {{stone}} leuchtet hier auf.',
      monthDone: 'Geschafft',
      monthRunning: 'Schaffe die Herausforderung, und dieser Stein leuchtet auf.',
      monthUnfinished: 'Dieser Monat blieb unvollendet.',
      monthsSubline: 'Jeder Monat hat seinen Stein. Schaffe den Monat, und er leuchtet auf.',
      monthsAll: 'Alle ansehen',
      monthNow: 'Jetzt',
      monthAhead: 'Kommt noch',
      stoneCount_one: '{{count}} Stein',
      stoneCount_other: '{{count}} Steine',
      fullYear: 'Ganzes Jahr',
      stones: {
        garnet: 'Granat',
        amethyst: 'Amethyst',
        aquamarine: 'Aquamarin',
        diamond: 'Diamant',
        emerald: 'Smaragd',
        moonstone: 'Mondstein',
        ruby: 'Rubin',
        peridot: 'Peridot',
        sapphire: 'Saphir',
        opal: 'Opal',
        topaz: 'Topas',
        turquoise: 'Türkis',
      },
      comingUp: 'Als Nächstes',
      collections: 'Sammlungen',
      collectionCount: '{{have}} von {{total}}',
      collectionReward: '+{{xp}} XP für das ganze Set',
      collectionComplete: 'Set komplett · +{{xp}} XP',
      collectionNote: 'Tippe auf eine Trophäe, um zu sehen, wie du sie bekommst.',
      loyalty: 'Deine Tage mit SelfRise',
      activeDays_one: 'aktiver Tag',
      activeDays_other: 'aktive Tage',
      nextLoyalty_one: 'Noch 1 aktiver Tag bis {{name}}',
      nextLoyalty_other: 'Noch {{count}} aktive Tage bis {{name}}',
      nextLoyaltySecret: 'Weiter vorn auf dem Weg wartet eine geheime Trophäe.',
      loyaltyAllDone: 'Alle Treue-Trophäen gehören dir.',
      wall: 'Alle Trophäen',
      shown: '{{count}} angezeigt',
      search: 'Trophäen suchen',
      filter: 'Filter',
      unlockedOnly: 'Nur freigeschaltete',
      rarity: 'Seltenheit',
      allRarities: 'Alle',
      sortBy: 'Sortieren nach',
      sortCategory: 'Kategorie',
      sortRarity: 'Seltenheit',
      sortRecent: 'Neueste',
      sortName: 'A–Z',
      noResults: 'Keine passenden Trophäen',
      noResultsHint: 'Versuch ein anderes Wort oder weniger Filter.',
      clearFilters: 'Filter zurücksetzen',
      clearSearch: 'Suche löschen',
      secret: 'Geheime Trophäe',
      secretHint: 'Manches entdeckt man besser selbst. Mach weiter.',
      progress: 'Fortschritt',
      percent: '{{percent}} %',
      whenToday: 'Heute freigeschaltet',
      whenYesterday: 'Gestern freigeschaltet',
      whenDays_one: 'Vor {{count}} Tag freigeschaltet',
      whenDays_other: 'Vor {{count}} Tagen freigeschaltet',
      whenWeeks_one: 'Vor einer Woche freigeschaltet',
      whenWeeks_other: 'Vor {{count}} Wochen freigeschaltet',
      whenDate: 'Freigeschaltet am {{date}}',
      whenUnknown: 'Freigeschaltet',
      shortToday: 'Heute',
      shortYesterday: 'Gestern',
      shortDays_one: 'Vor {{count}} Tag',
      shortDays_other: 'Vor {{count}} Tagen',
      shortWeeks_one: 'Vor 1 Woche',
      shortWeeks_other: 'Vor {{count}} Wochen',
      a11yLocked: '{{name}}, gesperrt',
      a11yUnlocked: '{{name}}, freigeschaltet',
      a11ySecret: 'Geheime Trophäe, gesperrt',
      loadError: 'Deine Trophäen wurden nicht geladen.',
      retry: 'Erneut versuchen',
    },
    title: 'Trophäen',

    // Categories
    categories: {
      all: 'Alle',
      habits: 'Routinen',
      journal: 'Tagebuch',
      goals: 'Ziele',
      consistency: 'Beständigkeit',
      mastery: 'Meisterschaft',
      social: 'Sozial',
      special: 'Besonders',
    },

    // Category metadata (for constants)
    categoryMeta: {
      habits: {
        name: 'Routinen',
        description: 'Konsistente tägliche Routinen aufbauen',
      },
      journal: {
        name: 'Tagebuch',
        description: 'Reflektieren und Dankbarkeit ausdrücken',
      },
      goals: {
        name: 'Ziele',
        description: 'Deine Träume verwirklichen',
      },
      consistency: {
        name: 'Konsistenz',
        description: 'Jeden Tag auftauchen',
      },
      mastery: {
        name: 'Meisterschaft',
        description: 'Die beste Version von dir selbst werden',
      },
      special: {
        name: 'Besonders',
        description: 'Zeitlich begrenzte und einzigartige Erfolge',
      },
    },

    // Rarity metadata (for constants)
    rarityMeta: {
      common: 'Gewöhnlich',
      rare: 'Selten',
      epic: 'Episch',
      legendary: 'Legendär',
    },

    // Achievement Card
    card: {
      xpReward: '+{{xp}} XP',
    },

    // Celebration Modal
    celebration: {
      announcement: '{{rarity}} Erfolg freigeschaltet: {{name}}! Du hast {{xp}} Erfahrungspunkte verdient.',
      continue_button: 'Weiter',
      rarity_common: 'Trophäe freigeschaltet!',
      rarity_rare: 'Seltene Trophäe!',
      rarity_epic: 'Epische Trophäe!',
      rarity_legendary: 'Legendäre Trophäe!',
      // One action, one moment (migration E8)
      alsoUnlocked: 'Außerdem freigeschaltet',
      trophiesUnlocked_one: '{{count}} Trophäe freigeschaltet',
      trophiesUnlocked_other: '{{count}} Trophäen freigeschaltet',
      opensTrophyRoom: 'Öffnet die Trophäenhalle',
      xp_earned: 'XP verdient',
    },


    // HABITS ACHIEVEMENTS (8 achievements)
    first_habit: {
      name: 'Erste Schritte',
      description: 'Erstelle deine allererste Routine und beginne deine Reise zur Selbstverbesserung'
    },
    habit_builder: {
      name: 'Routinen-Baumeister',
      description: 'Erstelle 5 verschiedene Routinen, um deine persönliche Entwicklung zu diversifizieren'
    },
    century_club: {
      name: 'Hunderter-Club',
      description: 'Schließe 100 Routinen ab – tritt den Elite-Reihen der konsequenten Leistungsträger bei'
    },
    consistency_king: {
      name: 'König der Beständigkeit',
      description: 'Schließe 1000 Routinen ab – du bist der Meister der Beständigkeit'
    },
    streak_champion: {
      name: 'Routinen-Serien-Champion',
      description: 'Erreiche eine 21-Tage-Serie mit einer beliebigen Routine – baue dauerhafte Veränderung auf'
    },

    // JOURNAL ACHIEVEMENTS (33 achievements)
    first_journal: {
      name: 'Erste Reflexion',
      description: 'Schreibe deinen ersten Dankbarkeitstagebuch-Eintrag und beginne mit der Achtsamkeitspraxis'
    },
    deep_thinker: {
      name: 'Tiefgründiger Denker',
      description: 'Schreibe einen Tagebuch-Eintrag mit mindestens 200 Zeichen – zeige deine Nachdenklichkeit'
    },
    journal_enthusiast: {
      name: 'Tagebuch-Enthusiast',
      description: 'Schreibe 200 Tagebuch-Einträge – du baust eine wunderbare Gewohnheit der Reflexion auf'
    },
    gratitude_guru: {
      name: 'Dankbarkeits-Guru',
      description: 'Erreiche eine 45-Tage-Serie beim Tagebuch-Schreiben – du bist ein Meister der täglichen Reflexion'
    },
    eternal_gratitude: {
      name: 'Ewige Dankbarkeit',
      description: 'Halte eine 150-Tage-Tagebuch-Serie aufrecht – deine Dankbarkeitspraxis ist legendär'
    },
    journal_streaker: {
      name: 'Dankbarkeits-Wächter',
      description: 'Schreibe 25 aufeinanderfolgende Tage in dein Tagebuch'
    },
    triple_crown: {
      name: 'Dreifache Krone',
      description: 'Erreiche eine 14-Tage-Serie bei einer Routine, im Tagebuch und beim Fortschritt an Zielen'
    },
    first_star: {
      name: 'Erster Stern',
      description: 'Hol dir deinen ersten Stern – ein Tag mit 4 oder mehr Tagebucheinträgen'
    },
    flame_achiever: {
      name: 'Flammen-Erreicher',
      description: 'Erhalte 3 Flammen (Tage mit 8+ Einträgen) – Tage intensiver Dankbarkeit und Reflexion'
    },
    golden_bonus_streak: {
      name: 'Goldene Bonus-Serie',
      description: 'Mindestens 3 Bonus-Einträge am Tag, 18 Tage in Folge – Wochen tiefer Reflexion'
    },
    star_collector: {
      name: 'Stern-Sammler',
      description: 'Sammle 25 Sterne (Tage mit 4+ Einträgen) – die Extrameile wird zur Gewohnheit'
    },
    star_champion: {
      name: 'Stern-Champion',
      description: 'Sammle 100 Sterne (Tage mit 4+ Einträgen) – zusätzliche Dankbarkeit gehört zu dir'
    },
    star_legend: {
      name: 'Stern-Legende',
      description: 'Sammle 200 Sterne (Tage mit 4+ Einträgen) – eine Legende der zusätzlichen Dankbarkeit'
    },
    flame_accumulator: {
      name: 'Flammen-Akkumulator',
      description: 'Sammle 10 Flammen (Tage mit 8+ Einträgen) – außergewöhnliche Tage der Dankbarkeit'
    },
    flame_champion: {
      name: 'Flammen-Champion',
      description: 'Sammle 50 Flammen (Tage mit 8+ Einträgen) – Champion der tiefen Reflexion'
    },
    crown_achiever: {
      name: 'Kronen-Erreicher',
      description: 'Erhalte 3 Kronen (Tage mit 13+ Einträgen) – königliche Tage der Reflexion'
    },
    crown_master: {
      name: 'Kronen-Meister',
      description: 'Sammle 10 Kronen (Tage mit 13+ Einträgen) – Meister der königlichen Reflexion'
    },
    crown_champion: {
      name: 'Kronen-Champion',
      description: 'Sammle 25 Kronen (Tage mit 13+ Einträgen) – Champion der königlichen Dankbarkeitstage'
    },

    // GOALS ACHIEVEMENTS (8 achievements)
    first_goal: {
      name: 'Erste Vision',
      description: 'Setze dein erstes Ziel und definiere, wohin deine Reise führen soll'
    },
    goal_getter: {
      name: 'Ziel-Erreicher',
      description: 'Schließe ein Ziel ab, das mindestens eine Woche alt ist – dein erster großer Erfolg'
    },
    goal_champion: {
      name: 'Ziel-Champion',
      description: 'Schließe 5 Ziele ab, jedes mindestens eine Woche alt – du wirst zum Meister der Leistung'
    },
    progress_tracker: {
      name: 'Fortschritts-Tracker',
      description: 'Mache 12 aufeinanderfolgende Tage Fortschritte bei Zielen – Beständigkeit führt zum Erfolg'
    },
    goal_achiever: {
      name: 'Traum-Erfüller',
      description: 'Schließe 3 Ziele ab, jedes mindestens eine Woche alt – du verwandelst Träume in Realität'
    },

    // CONSISTENCY ACHIEVEMENTS (6 achievements)
    weekly_warrior: {
      name: 'Wöchentlicher Krieger',
      description: 'Halte eine 7-Tage-Serie mit einer beliebigen Routine – beweise deine Hingabe'
    },
    monthly_master: {
      name: 'Monatlicher Meister',
      description: 'Erreiche eine 30-Tage-Serie mit einer beliebigen Routine – du baust wirklich dauerhafte Gewohnheiten auf'
    },
    hundred_days: {
      name: 'Zenturio',
      description: 'Erreiche eine 100-Tage-Serie mit einer beliebigen Routine – tritt in die Elite der Routinen-Meister ein'
    },
    perfect_month: {
      name: 'Perfekter Monat',
      description: 'Hake eine Routine ab, schreib ins Tagebuch und trag Fortschritt bei einem Ziel ein – alles am selben Tag, an 28 Tagen innerhalb eines Monats'
    },

    // MASTERY ACHIEVEMENTS (9 achievements)
    level_up: {
      name: 'Levelaufstieg',
      description: 'Erreiche Level 10 „Anfänger V“'
    },
    selfrise_expert: {
      name: 'SelfRise-Experte',
      description: 'Erreiche Level 25 „Adept V“ – du hast die Grundlagen gemeistert'
    },
    selfrise_master: {
      name: 'SelfRise-Meister',
      description: 'Erreiche Level 50 „Spezialist V“ – du bist ein wahrer Meister der Selbstverbesserung'
    },
    balance_master: {
      name: 'Balance-Meister',
      description: 'Hake eine Routine ab, schreib ins Tagebuch und trag Fortschritt bei einem Ziel ein – alles am selben Tag, an 9 verschiedenen Tagen'
    },
    trophy_collector_basic: {
      name: 'Trophäen-Sammler',
      description: 'Schalte 15 Trophäen frei'
    },
    trophy_collector_master: {
      name: 'Trophäen-Meister',
      description: 'Schalte 30 Trophäen frei – deine Trophäenhalle ist legendär'
    },
    ultimate_selfrise_legend: {
      name: 'Ultimative SelfRise-Legende',
      description: 'Erreiche Level 100 „Mythos V“ – du hast die ultimative Meisterschaft der Selbstverbesserung erreicht'
    },

    // SPECIAL ACHIEVEMENTS (14 achievements)
    grateful_heart: {
      name: 'Dankbares Herz',
      description: 'Halte eine 10-Tage-Tagebuchschreib-Serie aufrecht – Beständigkeit baut Dankbarkeit auf'
    },
    achievement_unlocked: {
      name: 'Erfolg Freigeschaltet',
      description: 'Schließe 10 Ziele ab, jedes mindestens eine Woche alt – du bist ein legendärer Ziel-Erreicher'
    },
    persistence_pays: {
      name: 'Beharrlichkeit Zahlt Sich Aus',
      description: 'Komm nach 3 oder mehr Tagen Pause zurück und schließe 7 Aktivitäten ab – Comeback-Champion'
    },
    legendary_master: {
      name: 'SelfRise-Legende',
      description: 'Erreiche Meisterschaft in allen Bereichen: 10 abgeschlossene Ziele, 500 erledigte Routinen, 365 Tagebuch-Einträge'
    },
    loyalty_first_week: {
      name: 'Erste Woche',
      description: 'Insgesamt 7 aktive Tage – Beginn deiner Loyalitätsreise'
    },
    loyalty_two_weeks_strong: {
      name: 'Zwei Wochen Stark',
      description: 'Insgesamt 14 aktive Tage – deine Hingabe wächst'
    },
    loyalty_month_explorer: {
      name: 'Monats-Entdecker',
      description: 'Insgesamt 30 aktive Tage – erkunde dein Potenzial'
    },
    loyalty_two_month_veteran: {
      name: 'Zwei-Monats-Veteran',
      description: 'Insgesamt 60 aktive Tage – erfahren in persönlichem Wachstum'
    },
    loyalty_century_user: {
      name: 'Jahrhundert-Nutzer',
      description: 'Insgesamt 100 aktive Tage – unter den Elite-Nutzern'
    },
    loyalty_half_year_hero: {
      name: 'Halbjahres-Held',
      description: 'Insgesamt 183 aktive Tage – dein Engagement ist legendär'
    },
    loyalty_year_legend: {
      name: 'Jahres-Legende',
      description: 'Insgesamt 365 aktive Tage – du hast legendären Status erreicht'
    },
    loyalty_master: {
      name: 'Loyalitäts-Meister',
      description: 'Insgesamt 1000 aktive Tage – du hast ultimative Loyalität erreicht'
    },
  } as any,

  // Gamification System
  gamification: {
    chapter: {
      overline: 'Neues Kapitel',
      line: 'Dein Kristall hat eine neue Form.\nDas waren deine kleinen Schritte.',
    },
    levelPanel: {
      inLevel: '{{xp}} von {{size}} XP',
      total: 'Insgesamt',
      reasonHarmony: 'Für {{count}} Tage mit Routinen, Tagebuch und Zielen',
      reasonCombo: 'Für {{count}} Trophäen an einem Tag',
      reasonChallenge: 'Für die geschaffte Monats-Herausforderung',
      reasonComeback: 'Weil du wieder da bist',
      close: 'Level-Details schließen',
      allLevels: 'Alle Level',
      multiplier: '{{factor}} XP-Multiplikator',
      timeLeftHours_one: 'noch {{count}} Std.',
      timeLeftHours_other: 'noch {{count}} Std.',
      timeLeftMinutes_one: 'noch {{count}} Min.',
      timeLeftMinutes_other: 'noch {{count}} Min.',
      harmonyDays: '{{done}} von {{required}} Tagen',
      harmonyNext_one: 'Der nächste ab morgen',
      harmonyNext_other: 'Der nächste in {{count}} Tagen',
      partHabits: 'Routinen',
      partJournal: 'Tagebuch',
      partGoals: 'Ziele',
      partDone: '{{part}}: heute erledigt',
      partOpen: '{{part}}: heute noch offen',
      harmonyHint: 'Ein Tag zählt mit einer erledigten Routine, drei Tagebucheinträgen und einem Schritt bei einem Ziel.',
      switchOn: '{{factor}} XP für {{hours}} Std. einschalten',
      readyTitle: '{{factor}} XP ist bereit',
      noteAction: 'Einschalten',
    },
    // The level badge (migration E7)
    badge: {
      levelWithMark: 'Level {{level}}. {{mark}}',
      markRunning: '{{factor}} XP läuft',
      markReady: '{{factor}} XP bereit zum Einschalten',
      levelUpTag: 'LEVEL UP · {{level}}',
      levelUpLabel: 'Level-Up. Level {{level}}',
    },
    // Level label (used in level up modals)
    level: 'Level',

    xp: {
      amount: '{{xp}} XP',
      amountLost: '−{{xp}} XP',
    },

    // Progress and Levels
    progress: {
      xpToLevel: 'Noch {{xp}} XP bis Level {{level}}',

    },

    levels: {
      rank: {
        novice: 'Novize',
        beginner: 'Anfänger',
        learner: 'Lernender',
        apprentice: 'Lehrling',
        adept: 'Adept',
        seeker: 'Sucher',
        adventurer: 'Abenteurer',
        practitioner: 'Praktiker',
        pathfinder: 'Pfadfinder',
        specialist: 'Spezialist',
        veteran: 'Veteran',
        expert: 'Experte',
        guardian: 'Wächter',
        warden: 'Hüter',
        challenger: 'Herausforderer',
        master: 'Meister',
        elite: 'Elite',
        champion: 'Champion',
        grandmaster: 'Großmeister',
        mythic: 'Mythos',
      },
      journey: {
        title: 'Dein Weg',
        ofTotal: 'von {{total}}',
        range: 'Level {{from}}–{{to}}',
        reached_one: '{{count}} von {{size}} erreicht',
        reached_other: '{{count}} von {{size}} erreicht',
        allReached: 'Alle erreicht',
        ahead: 'Liegt noch vor dir',
        here: 'Du bist hier',
        milestone: 'Meilenstein · Level {{level}}',
        milestoneTrophy: 'Meilenstein · Trophäe „{{name}}“',
        toGo_one: 'Noch {{count}} Level',
        toGo_other: 'Noch {{count}} Level',
        nextMilestone: 'Nächster Meilenstein: Level {{level}}',
        back: 'Zurück zu {{rank}}',
        top: 'Du hast den Gipfel erreicht.',
      },

      // Level Overview Screen
      overview: {
        rarity: {
          mythic: 'Mythisch',
          legendary: 'Legendär',
          epic: 'Episch',
          rare: 'Selten',
          growing: 'Wachsend',
          beginner: 'Start',
        },
      },
    },

    // XP Multiplier
    multiplier: {
      activatedLine: 'Du hast Routinen, Tagebuch und Ziele jeden Tag genutzt. Alles, was du jetzt verdienst, zählt {{factor}}.',
      harmonyOverline_one: 'Harmonie-Serie · {{count}} Tag',
      harmonyOverline_other: 'Harmonie-Serie · {{count}} Tage',
      boostTitle_one: '{{factor}}× XP für {{count}} Stunde',
      boostTitle_other: '{{factor}}× XP für {{count}} Stunden',
      welcomeBack: 'Willkommen zurück',
      boostLine_one: '{{factor}}× XP für die nächste {{count}} Stunde',
      boostLine_other: '{{factor}}× XP für die nächsten {{count}} Stunden',
      factorTag: '{{factor}}× XP',
      continue: 'Weiter',
      harmonyActivated: 'Harmonie-Serie aktiviert!',
      achievementUnlocked: '🎯 Erfolg freigeschaltet!',
      harmonyStreakLabel: 'Tage Harmonie-Serie',
      bonusXP: 'Bonus-XP',
      duration: 'Multiplikator-Dauer',
      activated: '🚀 MULTIPLIKATOR AKTIVIERT!',

      // XP Multiplier Indicator
      harmonyStreak: 'Harmonie-Serie',
      multiplierValue: '{{multiplier}}x XP',
      multiplierActivatedMessage: 'Multiplikator aktiviert! {{multiplier}}x XP für {{hours}} Stunden',

      // Modal Content
      achievementDescription: 'Du hast alle drei Funktionen (Routinen, Tagebuch, Ziele) täglich für {{days}} aufeinanderfolgende Tage genutzt! Genieße doppelte XP-Belohnungen für die nächsten 24 Stunden.',
      shareButton: '🎉 Teilen',
      shareAccessibility: 'Teile deinen Erfolg',

      // Service-level messages
      errors: {
        alreadyActive: 'Multiplikator bereits aktiv',
        alreadyRunning: '{{source}} Multiplikator läuft bereits',
        needHarmonyStreak: '{{days}} Tage Harmonie-Serie erforderlich (aktuell: {{current}})',
        onCooldown: 'Harmonie-Multiplikator ist auf Abklingzeit',
        cannotActivate: 'Kann Harmonie-Multiplikator nicht aktivieren',
        cannotActivateInactive: 'Kann Inaktiv-Benutzer-Boost nicht aktivieren',
        userInactiveButActive: 'Benutzer ist inaktiv, aber Multiplikator bereits aktiv',
        userNotInactive: 'Benutzer ist nicht inaktiv ({{days}} Tage seit letzter Aktivität, 4+ benötigt)',
        challengeCooldownActive: 'Herausforderungs-Multiplikator ist auf Abklingzeit, versuche es später erneut',
      },
      descriptions: {
        harmonyStreak: 'Harmonie-Serie: {{multiplier}}x XP ({{hours}}h verbleibend)',
        challengeReward: 'Herausforderungsbelohnung: {{multiplier}}x XP ({{hours}}h verbleibend)',
        achievementBonus: 'Erfolgs-Bonus: {{multiplier}}x XP ({{hours}}h verbleibend)',
        specialEvent: 'Spezielles Event: {{multiplier}}x XP ({{hours}}h verbleibend)',
        welcomeBack: 'Willkommen zurück! {{multiplier}}x XP ({{hours}}h verbleibend)',
        default: '{{multiplier}}x XP-Multiplikator ({{hours}}h verbleibend)',
        welcomeBackBoost: 'Willkommen zurück! 2x XP für {{hours}} Stunden',
        xpFor: '2x XP für {{hours}} Stunden',
        comebackBonus: 'Comeback-Bonus: {{days}} Tage abwesend',
        achievementCombo: 'Erfolgs-Combo: {{multiplier}}x XP ({{hours}}h verbleibend)',
      },
      notifications: {
        oneMoreDay: 'Noch ein Tag ausgewogener Aktivität, um den 2x XP-Multiplikator freizuschalten!',
        moreDays: 'Noch {{days}} Tage ausgewogener Aktivität, um den 2x XP-Multiplikator freizuschalten!',
      },
    },

    // Level tier descriptions
    levelTiers: {
      common: 'Gewöhnlich – Aufbau der Grundlage deiner persönlichen Wachstumsreise.',
      rare: 'Selten – Entwicklung von Konsistenz und tieferem Verständnis deiner Routinen.',
      epic: 'Episch – Meisterung der Kunst der Selbstverbesserung mit fortgeschrittenen Techniken.',
      legendary: 'Legendär – Außergewöhnliches Wachstum erreichen und andere inspirieren.',
      mythic: 'Mythisch – Gewöhnliche Grenzen überschreiten und ein wahrer Meister werden.',
      default: 'Fortsetzung deiner Reise des persönlichen Wachstums und der Selbstverbesserung.',
    },

    // XP Source descriptions
    xpSources: {
      habitCompletion: 'Geplante Routine abgeschlossen',
      habitBonus: 'Routine an nicht geplantem Tag abgeschlossen',
      habitStreakMilestone: 'Routinen-Serie: Meilenstein erreicht',
      journalEntry: 'Tagebucheintrag erstellt',
      journalBonus: 'Bonus-Tagebucheintrag erstellt',
      journalBonusMilestone: 'Tagebuch-Bonus-Meilenstein erreicht',
      journalStreakMilestone: 'Tagebuch-Serie-Meilenstein erreicht',
      goalProgress: 'Fortschritt zum Ziel hinzugefügt',
      goalCompletion: 'Ziel abgeschlossen',
      goalMilestone: 'Ziel-Meilenstein erreicht',
      achievementUnlock: 'Erfolg freigeschaltet',
      monthlyChallenge: 'Monatliche Herausforderung abgeschlossen',
      xpMultiplierBonus: 'XP-Multiplikator-Bonus angewendet',
    },

    // Validierungsmeldungen
    validation: {
      xpMustBePositive: 'EP-Betrag muss positiv sein',
      xpSubtractMustBePositive: 'Abzuziehender EP-Betrag muss positiv sein',
    },
  } as any,

  // Help system
  help: {
    // Help rules of the new look (migration E6, 7.10) — one source for the sheet and the rules page
    topics: {
      pace: 'So wird das Tempo berechnet',
      journalDay: 'So funktioniert der Tagebuch-Tag',
      frozen: 'So funktioniert eine eingefrorene Serie',
      multiplier: 'So funktioniert der XP-Multiplikator',
      makeUp: 'So werden verpasste Tage ausgeglichen',
      stars: 'So funktionieren die Sterne der Herausforderung',
    },
    rules: {
      pace: {
        title: 'Dein Tempo, in klaren Worten',
        text: 'Ein Ziel mit Termin vergleicht dein Tempo mit der geraden Linie bis dahin und sagt dir, ob du es schaffst.',
      },
      three: {
        title: 'Drei Einträge halten deine Serie',
        text: 'Schreib drei am Tag und die Serie wächst um eins. Jeder der drei bringt {{perEntry}} XP.',
      },
      bonus: {
        title: 'Mehr schreiben bringt einen Bonus',
        text: 'Die Einträge 4, 8 und 13 eines Tages bringen +{{star}}, +{{flame}} und +{{crown}} XP. Die Einträge 4 bis 13 bringen je {{each}} XP.',
      },
      frozen: {
        title: 'Ein verpasster Tag friert die Serie ein',
        text: 'Sie bricht nicht ab. Sieh dir für jeden verpassten Tag eine kurze Werbung an, bis zu {{maxDays}} Tage, und sie geht weiter. Oder fang neu an. Neue Einträge warten, bis du dich entscheidest.',
      },
      harmony: {
        title: '{{days}} Tage mit allen dreien = {{factor}} XP',
        text: 'Ein Tag zählt mit einer erledigten Routine, drei Tagebucheinträgen und einem Schritt bei einem Ziel. Nach {{days}} Tagen in Folge schaltest du ihn am Level-Abzeichen ein: {{hours}} Stunden lang bringt alles {{factor}} XP. Der nächste ist {{cooldownDays}} Tage später möglich.',
      },
      makeUp: {
        title: 'Ein zusätzlicher Tag gleicht einen verpassten aus',
        text: 'Du hast eine Routine an einem ungeplanten Tag erledigt? Sie gleicht einen verpassten geplanten Tag derselben Woche aus, Montag bis Sonntag, eins zu eins. Der gerettete Tag erscheint als Ring, verbunden mit dem Tag, der ihn nachgeholt hat.',
      },
      stars: {
        title: 'Sterne pro Bereich',
        text: 'Jeder Bereich hat 1 bis 5 Sterne. Mehr Sterne heißen eine größere Herausforderung und eine größere Belohnung. Schaffst du eine, bekommt ihr Bereich einen Stern dazu. Bleiben zwei in Folge offen, verliert er einen – außer du hast bei der zweiten {{keepPercent}} % erreicht.',
      },
      warmUp: {
        title: 'Erst Aufwärmen',
        text: 'Mit weniger als {{activeDays}} aktiven Tagen bekommst du leichte Aufwärm-Herausforderungen. Sie ändern deine Sterne nicht – nach {{inRow}} in Folge geht aber dein stärkster Bereich um einen zurück, damit die nächsten passen.',
      },
      habitXp: {
        title: 'Jeder Haken bringt XP',
        text: '{{planned}} XP für einen geplanten Tag, {{extra}} XP für einen zusätzlichen.',
      },
      long: {
        title: 'Lange Serien bringen XP',
        text: 'Bei {{days}} Tagen in Folge.',
      },
      goalXp: {
        title: 'Fortschritt zahlt sich aus',
        text: 'Jeder Eintrag bringt {{perLog}} XP. Ein Ziel zahlt bis zu {{perDay}}-mal am Tag XP, Meilensteine eingeschlossen.',
      },
      goalMilestones: {
        title: 'Meilensteine bringen mehr',
        text: '25, 50 und 75 % bringen {{m25}}, {{m50}} und {{m75}} XP. Ein geschafftes Ziel bringt mindestens {{done}} XP, sobald es eine Woche alt ist – für bis zu {{perDay}} Ziele pro Tag.',
      },
      badge: {
        title: 'Ein Abzeichen, auf jedem Bildschirm',
        text: 'Deine XP landen im Level-Abzeichen oben. Tipp darauf, um dein Level, die XP von heute und den Rest bis zum nächsten zu sehen.',
      },
      crystal: {
        title: 'Dein Kristall wächst mit deinen Leveln',
        text: 'Mit jedem Level wird er ein Stück größer. Bei Level {{levels}} bekommt er eine neue Form.',
      },
      combo: {
        title: '{{count}} Trophäen an einem Tag = {{factor}} XP',
        text: 'Hol dir {{count}} Trophäen in 24 Stunden, und {{hours}} Stunden lang bringt alles {{factor}} XP. Das startet von selbst, höchstens einmal in {{cooldownDays}} Tagen.',
      },
      made: {
        title: 'Eine Herausforderung im Monat, für dich gemacht',
        text: 'Sie kommt aus einem Bereich – Routinen, Tagebuch, Ziele oder Beständigkeit – und richtet sich danach, wie es bisher lief.',
      },
      challengeXp: {
        title: 'Meilensteine und Monate in Folge',
        text: '25, 50 und 75 % bringen {{m25}}, {{m50}} und {{m75}} XP. Geschaffte Monate in Folge erhöhen die Belohnung.',
      },
      rarity: {
        title: 'Vier Seltenheiten',
        text: 'Gewöhnliche und seltene Trophäen kommen leise neben dem Abzeichen; epische und legendäre bekommen den großen Moment. Sie bringen {{common}}, {{rare}}, {{epic}} und {{legendary}} XP.',
      },
    },
    allRules: 'Alle Regeln',
    // "How SelfRise works" (E22): the page around the rules above
    page: {
      title: 'So funktioniert SelfRise',
      intro: 'Die Regeln hinter deinen XP, Serien und Sternen – was im Hintergrund passiert.',
      footer: 'Alles, was du auf dem Bildschirm siehst, funktioniert so, wie es aussieht.',
      and: 'und',
      sections: {
        habits: 'Routinen',
        journal: 'Tagebuch',
        goals: 'Ziele',
        levels: 'XP und Level',
        multiplier: 'XP-Multiplikator',
        challenge: 'Monatliche Herausforderung',
        trophies: 'Trophäen',
      },
    },
    // sit here. TrophyRoomStats reads `achievements.trophyRoom.*`, never
    // `help.achievements.trophyRoom.*`, so this copy existed only in DE/ES and was dead.
    challenges: {
      templates: {
        // HABITS templates
        habits_consistency_master: {
          title: 'Beständigkeits-Meister',
          description: 'Schließe deine geplanten Routinen den ganzen Monat über beständig ab',
          requirement: 'Schließe geplante Routinen ab',
        },
        habits_variety_champion: {
          title: 'Vielfalts-Champion',
          description: 'Erledige jede Woche möglichst viele verschiedene Routinen',
          requirement: 'Schließe jede Woche verschiedene Routinen ab',
        },
        habits_streak_builder: {
          title: 'Serien-Baumeister',
          description: 'Halte beständige Routinen-Serien den ganzen Monat über aufrecht',
          requirement: 'Tage in Folge mit einer erledigten Routine',
        },
        habits_bonus_hunter: {
          title: 'Bonus-Jäger',
          description: 'Geh mit Bonus-Routinen über deinen Plan hinaus',
          requirement: 'Schließe Bonus-Routinen über deinen Plan hinaus ab',
        },
        // JOURNAL templates
        journal_reflection_expert: {
          title: 'Reflexions-Experte',
          description: 'Schreibe Einträge mit einem echten Gedanken dahinter',
          requirement: 'Schreibe Einträge mit 33+ Zeichen (es zählen die ersten 3 Einträge eines Tages)',
        },
        journal_gratitude_guru: {
          title: 'Dankbarkeits-Guru',
          description: 'Schreibe so viele Einträge wie möglich, Bonus-Einträge zählen mit',
          requirement: 'Schreibe Tagebuch-Einträge, Bonus-Einträge zählen mit',
        },
        journal_consistency_writer: {
          title: 'Beständigkeits-Schreiber',
          description: 'Halte eine tägliche Tagebuch-Serie aufrecht',
          descriptionDynamic_one: 'Schreibe jeden Tag mindestens 1 Eintrag, ohne Lücke',
          descriptionDynamic_other: 'Schreibe jeden Tag mindestens {{count}} Einträge, ohne Lücke',
          requirement: 'Tage in Folge mit deinen Tageseinträgen',
        },
        journal_depth_explorer: {
          title: 'Tiefen-Entdecker',
          description: 'Schreibe längere Einträge, als du es gewohnt bist',
          requirement: 'Schreibe Einträge mit {{length}}+ Zeichen (bis zu 3 pro Tag zählen)',
        },
        // GOALS templates
        goals_progress_champion: {
          title: 'Fortschritts-Champion',
          description: 'Mache beständigen täglichen Fortschritt auf deine Ziele zu',
          requirement: 'Tage mit Fortschritt bei einem Ziel',
        },
        goals_completion_master: {
          title: 'Ziel-Vollender',
          description: 'Schließe mehrere Ziele im Laufe des Monats ab',
          requirement: 'Schließe Ziele ab (ein Ziel zählt, sobald es eine Woche alt ist)',
        },
        // CONSISTENCY templates
        consistency_triple_master: {
          title: 'Dreifach-Meister',
          description: 'Nutze Routinen, Tagebuch und Ziele am selben Tag, an möglichst vielen Tagen',
          requirement: 'Tage mit einer Routine, einem Eintrag und Zielfortschritt',
        },
        consistency_perfect_month: {
          title: 'Perfekter Monat',
          description: 'Sammle Tage mit 1+ Routine und 3+ Tagebuch-Einträgen',
          requirement: 'Tage mit 1+ Routine und 3+ Tagebuch-Einträgen',
        },
        consistency_xp_champion: {
          title: 'XP-Champion',
          description: 'Sammle den ganzen Monat XP mit Routinen, Tagebuch und Zielen',
          requirement: 'Sammle XP mit Routinen, Tagebuch und Zielen (Belohnungen zählen nicht)',
        },
        consistency_balance_expert: {
          title: 'Balance-Experte',
          description: 'Verteile deine XP so, dass kein Bereich mehr als die Hälfte bringt',
          requirement: 'Balance-Wert aus Routinen, Tagebuch und Zielen (von 100)',
        }
      },
    },
  } as any,

  onboarding: {
    skip: 'Überspringen',
    welcome: {
      title: 'Willkommen bei SelfRise',
      tagline: 'Bau dir ein besseres Leben, jeden Tag ein kleiner Schritt.',
      promise: 'In einer Minute steht dein erster Tag: eine Routine, ein Ziel und ein paar gute Worte. Ändern kannst du später alles.',
      cta: 'Los geht’s',
    },
    progressA11y: 'Schritt {{current}} von {{total}}',
    // E21: "Your first day" — the header and its five slots.
    day: 'Dein erster Tag',
    slots: {
      start: 'Start',
      habit: 'Routine',
      goal: 'Ziel',
      gratitude: 'Dank',
      check: 'Abhaken',
    },
    customize: 'Anpassen',
    languageA11y: 'Sprache: {{value}}. Tippen zum Ändern.',
    themeA11y: 'Aussehen: {{value}}. Tippen zum Ändern.',

    habit: {
      title: 'Was möchtest du regelmäßig tun?',
      subtitle: 'Wähle etwas so Kleines, dass du es heute schaffst. Du kannst es jederzeit ändern.',
      customTile: 'Etwas anderes',
      nameLabel: 'Name der Routine',
      namePlaceholder: 'z.\u00A0B. Spazieren gehen',
      daysLabel: 'An welchen Tagen?',
      colorLabel: 'Farbe wählen',
      iconLabel: 'Symbol wählen',
      cta: 'Routine erstellen',
    },

    habitPresets: {
      water: 'Wasser trinken',
      exercise: 'Sport treiben',
      read: 'Lesen',
      meditate: 'Meditieren',
      sleep: 'Rechtzeitig schlafen gehen',
      eatHealthy: 'Gesund essen',
    },

    goal: {
      title: 'Was möchtest du erreichen?',
      subtitle: 'Wähle ein Ziel. Die Zahl ist nur ein Vorschlag.',
      customTile: 'Etwas anderes',
      nameLabel: 'Zielname',
      namePlaceholder: 'z.\u00A0B. Einen Halbmarathon laufen',
      targetLabel: 'Zielwert',
      unitLabel: 'Einheit',
      cta: 'Ziel erstellen',
    },

    gratitude: {
      hint: 'Ein paar Worte genügen.',
      private: 'Deine Worte bleiben auf deinem Handy.',
    },

    done: {
      title: 'Noch ein letzter Schritt',
      body: 'Hake deine Routine ab und sieh zu, wie deine XP wachsen.',
      askTitleNamed: 'Letzter Schritt: Hake „{{habit}}“ ab',
      askBodyNamed: 'Tippe auf den Kreis daneben, sobald du es heute erledigt hast.',
      later: 'Mache ich später',
      dayOneTitle: 'Tag 1 geschafft',
      dayOneBody: 'Kleine Schritte lassen ihn leuchten. Bis\u00A0morgen.',
      laterTitle: 'Heute beginnt deine Reise',
      laterBodyNamed: 'Hake „{{habit}}“ ab, sobald du es heute erledigt hast. Das ist dein Tag 1.',
      laterBody: 'Hake deine Routine ab, sobald du sie heute erledigt hast. Das ist dein Tag 1.',
      laterReminder: 'Wir erinnern dich daran.',
      statLevel: 'Level {{level}}',
      crystalLine: 'Das ist dein Kristall. Er\u00A0wächst\u00A0mit\u00A0dir.',
      noHabitBody: 'Lege deine erste Routine an, wenn du bereit bist. Das ist dein Tag 1.',
      cta: "Packen wir’s an",
      learnMore: 'Wie alles funktioniert →',
    },
  },

  // Notifications
  notifications: {
    priming: {
      title: 'Sollen wir dich erinnern?',
      // Over the question, for who went on to "How it all works".
      thenPage: 'Nur eine kurze Frage, dann zeigen wir dir, wie alles funktioniert.',
      message: 'Einmal am Nachmittag, einmal am Abend. In den Einstellungen jederzeit änderbar.',
      change: 'In den Einstellungen jederzeit änderbar.',
      afternoon: 'Nachmittag',
      evening: 'Abend',
      allow: 'Ja, erinnere mich',
      later: 'Jetzt nicht',
    },
    disabled: 'Mitteilungen deaktiviert',
    enablePrompt: 'Aktiviere Mitteilungen, um Erinnerungen zu erhalten.',
    settingsPrompt: 'Öffne die Systemeinstellungen, um Mitteilungen zu aktivieren.',
    afternoonReminder: 'Nachmittag',
    afternoonDescription: 'Ein kurzer Anstoß mitten am Tag',
    eveningReminder: 'Abend',
    eveningDescription: 'Was heute noch offen ist',
    // Android-Benachrichtigungskanäle
    channels: {
      reminders: {
        name: 'Erinnerungen',
        description: 'Tägliche Erinnerungen',
      },
    },
    reminders: {
      afternoon: {
        variant1: {
          title: 'SelfRise Check-in ☀️',
          body: 'Wie läuft dein Tag? Vergiss nicht deine Ziele und Routinen! 🚀',
        },
        variant2: {
          title: 'Nachmittags-Motivation 💪',
          body: 'Du hast noch Zeit! Prüfe deine Routinen und Ziele 💪',
        },
        variant3: {
          title: 'Fortschrittszeit 🎯',
          body: 'Nachmittags-Check-in: Wie läuft es mit deinen Zielen? 🎯',
        },
        variant4: {
          title: 'Mikro-Erfolgs-Moment ✨',
          body: 'Zeit für einen Mikro-Erfolg! Kannst du noch eine Routine abschließen? 🏃‍♂️',
        },
      },
      evening: {
        incomplete_habits: {
          title: 'Du hast noch Routinen zu erledigen! 🏃‍♂️',
          body_one: 'Du hast noch 1 Routine zu erledigen. Los geht’s!',
          body_other: 'Du hast noch {{count}} Routinen zu erledigen. Los geht’s!',
        },
        missing_journal: {
          title: 'Abendreflexionszeit 📝',
          body_one: 'Vergiss nicht, noch 1 Tagebuch-Eintrag zu schreiben!',
          body_other: 'Vergiss nicht, noch {{count}} Tagebuch-Einträge zu schreiben!',
        },
        bonus_opportunity: {
          title: 'Bonus-Gelegenheit! ⭐',
          body: 'Du hast noch Zeit für Bonus-Einträge! (aktuell {{count}}/10)',
        },
        goal_progress: {
          title: 'Deine Ziele warten 🎯',
          body: 'Du hast heute bei keinem Ziel Fortschritt gemacht. Mach einen kleinen Schritt!',
        },
        fallback: {
          title: 'Abend-Check-in 🌙',
          body: 'Zeit für Abendreflexion! Was hast du heute erreicht? 📝',
        },
        // Generische Nachrichten für zukünftige Tage (keine spezifischen Zahlen - immer wahrheitsgemäß)
        generic: {
          variant1: {
            title: 'Abend-Check-in 🌙',
            body: 'Wie war dein Tag? Überprüfe deine Routinen und dein Tagebuch! 📝',
          },
          variant2: {
            title: 'Zeit für Reflexion ✨',
            body: 'Vergiss nicht, deine Routinen zu überprüfen und einen Tagebucheintrag hinzuzufügen!',
          },
          variant3: {
            title: 'Täglicher Fortschritt 🎯',
            body: 'Hast du heute deine Routinen erledigt? Nimm dir einen Moment zum Nachdenken.',
          },
          variant4: {
            title: 'Abendeinnnerung 💫',
            body: 'Deine Routinen und dein Tagebuch warten! Beende den Tag stark.',
          },
        },
      },
    },
  } as any,

  social: {
    achievements_trophies: {
      habitMastery: 'Alle gewohnheitsbezogenen Erfolge freigeschaltet',
      journalMastery: 'Meistern aller Aspekte des reflektierenden Tagebuchschreibens',
      goalMastery: 'Meisterschaft in Zielsetzung und -erreichung',
      legendaryCollector: 'Alle legendären Errungenschaften sammeln',
      epicCollector: 'Alle epischen Errungenschaften freigeschaltet',
      universalBeginning: 'Erste Schritte in allen Bereichen',
      consistencyMaster: 'Meistern der Kunst der Beständigkeit',
    },
    trophy_combinations: {
      collections: {
        'habits-master': 'Routinen-Meister',
        'journal-sage': 'Tagebuch-Weiser',
        'goal-champion': 'Ziel-Champion',
        'legendary-collector': 'Legendärer Sammler',
        'epic-hunter': 'Epischer Jäger',
        'first-steps': 'Grundsteinleger',
        'consistency-king': 'König der Beständigkeit',
      },
    },
    loyalty_progress: {
      level: 'Stufe',
      levels: {
        newcomer: {
          name: 'Neuling',
          description: 'Beginne deine Reise'
        },
        explorer: {
          name: 'Entdecker',
          description: 'Entdecke dein Potenzial'
        },
        veteran: {
          name: 'Veteran',
          description: 'Erfahren im Wachstum'
        },
        legend: {
          name: 'Legende',
          description: 'Legendäre Hingabe'
        },
        master: {
          name: 'Loyalitätsmeister',
          description: 'Ultimative Hingabe'
        }
      }
    },
  } as any,

  // Challenges
  challenges: {
    guidance: {
      habitsTarget: '🎯 Ziel: {{target}} erledigte Routinen diesen Monat (ca. {{daily}} pro Tag)',
      habitsTip: '💡 Tipp: Beginne mit 1–2 Routinen und baue Konsistenz auf, bevor du mehr hinzufügst',
      journalTarget: '📝 Ziel: {{target}} Tagebucheinträge diesen Monat (ca. {{daily}} pro Tag)',
      journalTip: '💡 Tipp: Auch kurze Einträge zählen - konzentriere dich auf die Gewohnheit des täglichen Schreibens',
      goalsTarget: '🎯 Ziel: {{target}} Tage mit Zielfortschritt diesen Monat',
      goalsTip: '💡 Tipp: Mache täglich Fortschritte, selbst wenn du nur deine Ziele aktualisierst',
      consistencyTarget: '⭐ Ziel: {{target}} konsistente Aktivitätstage diesen Monat',
      consistencyTip: '💡 Tipp: Versuche, mehrere Funktionen täglich zu nutzen für maximale Konsistenz',
      checkProgress: '📊 Überprüfe deinen Fortschritt wöchentlich, um auf Kurs zu bleiben',
      buildHabit: '🎉 Denk daran: Dieser erste Monat geht um den Aufbau der Gewohnheit, nicht um Perfektion',
    },
  } as any,

  // Gratitude/Journal
  gratitude: {
    edit: {
      title: 'Tagebucheintrag bearbeiten',
    },
    bonus: {
      label: 'BONUS',
    },
  } as any,


  // Accessibility
  accessibility: {
    continueWithMultiplier: 'App mit aktivem Multiplikator weiter verwenden',
    multiplierCelebration: 'XP Multiplikator Aktivierungsfeier',
  },

};

export default de;
