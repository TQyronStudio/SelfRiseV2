import type { StoneName } from '@/src/components/crystal/crystalHue';
// TypeScript definitions for i18n
export interface TranslationKeys {
  // Navigation
  tabs: {
    home: string;
    habits: string;
    journal: string;
    goals: string;
    settings: string;
  };
  
  // Home screen
  home: {
    forYou: {
      title: string;
      write: string;
      another: string;
      position: string;
    };
    insights: {
      title: string;
      period_one: string;
      period_other: string;
      trendUp_one: string;
      trendUp_other: string;
      trendUpText: string;
      strongest: string;
      strongestText: string;
      focus: string;
      focusText: string;
    };
    stats: {
      title: string;
      periodDays_one: string;
      periodDays_other: string;
      periodYear: string;
      sameAsWeek: string;
      betterThanWeek_one: string;
      betterThanWeek_other: string;
      lowerThanWeek: string;
      sameAsDays: string;
      betterThanDays_one: string;
      betterThanDays_other: string;
      lowerThanDays: string;
      completed: string;
      ofPlanned: string;
      bonusCount_one: string;
      bonusCount_other: string;
      restDay: string;
      activeDays_one: string;
      activeDays_other: string;
      less: string;
      more: string;
    };
    journalCard: {
      frozen: string;
      warming: string;
      entriesToday: string;
      entriesTodayBonus_one: string;
      entriesTodayBonus_other: string;
      writeEntry: string;
    };
    hero: {
      encouragement: {
        allDone: string;
        freshStart: string;
        remaining_one: string;
        remaining_other: string;
      };
      habitsDone_one: string;
      habitsDone_other: string;
      doneLabel_one: string;
      doneLabel_other: string;
      toLevel: string;
      arcHint: string;
      markerDone: string;
      markerOpen: string;
      xpToday: string;
      nothingPlanned: string;
    };
    sunrise: {
      habits: string;
      journal: string;
    };
    subline: string;
    greeting: {
      morning: string;
      afternoon: string;
      evening: string;
    };
    journalStreak: string;
    streakActive: string;
    startToday: string;
    today: string;
    // Habit Statistics Dashboard
    habitStats: {
      bestDay: string;
    };
    quickActions: {
      addHabit: string;
      gratitude: string;
      selfPraise: string;
      addGoal: string;
    };
    // Daily Quote
    dailyQuote: string;
    quoteCategories: {
      motivation: string;
      gratitude: string;
      habits: string;
      goals: string;
      achievement: string;
      level: string;
      streak: string;
      consistency: string;
      growth: string;
    };
    // Recommendation Cards
    recommendationCards?: {
      habits: {
        adjustSchedule: { title: string; description: string; action: string; };
        levelUp: { title: string; description: string; action: string; };
        addNewHabit: { title: string; description: string; action: string; };
      };
      journal: {
        buildStreak: { title: string; description: string; prompt: string; };
        onFire: { title: string; description: string; prompt: string; };
        trySelfPraise: { title: string; description: string; prompt: string; };
      };
      goals: {
        startProgress: { title: string; description: string; action: string; };
        almostThere: { title: string; description: string; action: string; };
        timelineCheck: { title: string; description_one: string; description_other: string; action: string; };
        setNewGoal: { title: string; description: string; action: string; };
      };
    };
    // Home Customization
    goalRow: string;
    goalRowNoXp: string;
    customization: {
      hint: string;
      title: string;
      resetToDefaults: string;
      errors: {
        visibilityFailed: string;
      };
      componentNames: {
        journalStreak: string;
        quickActions: string;
        monthlyChallenges: string;
      };
    };
    // Today's Habits
    todayHabits: string;
  };

  // Levels & Navigation screens
  screens: {
    trophyRoom: {
      title: string;
    };
  };

  // UI Labels
  ui: {
    dismiss: string;
    retrying: string;
    skipIntro: string;
    continue: string;
    retry: string;
    dragToReorder: string;
  };

  // Habits screen
  habits: {
    list: {
      subline: string;
      ofPlan: string;
      left_one: string;
      left_other: string;
      onlyLeft: string;
      allDone: string;
      freeDay: string;
      doneOf_one: string;
      doneOf_other: string;
      bonusSection: string;
      bonusHint: string;
      pausedFor_zero: string;
      pausedFor_one: string;
      pausedFor_other: string;
      resume: string;
      makeupCovers: string;
      more: string;
    };
    schedule: {
      everyDay: string;
      weekdays: string;
      weekends: string;
    };
    actions: {
      calendarStats: string;
      pause: string;
    };
    // New look (migration E6)
    detail: {
      currentStreak: string,
      bestStreak: string,
      rate: string,
      previousMonth: string,
      nextMonth: string,
      tapHint: string,
    };
    dayStatus: {
      done: string,
      makeup: string,
      covered: string,
      bonus: string,
      paused: string,
      planned: string,
      todayOpen: string,
      none: string,
    };
    composer: {
      title: string,
      editTitle: string,
      placeholder: string,
      previewName: string,
      ideas: string,
      create: string,
    };
    reorderMode: {
      hint: string,
    };
    colors: {
      red: string,
      blue: string,
      green: string,
      yellow: string,
      purple: string,
      orange: string,
      pink: string,
      teal: string,
    };
    addHabit: string;
    addNewHabit: string;
    done: string;
    reorder: string;
    bonus: string;
    accessibility: {
      markComplete: string;
      markIncomplete: string;
    };
    confirmDelete: string;
    deleteMessage: string;
    delete: string;
    form: {
      name: string;
      color: string;
      icon: string;
      scheduledDays: string;
      description: string;
      descriptionPlaceholder: string;
      errors: {
        nameRequired: string;
        nameTooShort: string;
        nameTooLong: string;
        daysRequired: string;
        descriptionTooLong: string;
        submitFailed: string;
      };
    };
    emptyStateWithCompletion: {
      title: string;
      subtitle: string;
    };
    calendar: {
      legendScheduled: string;
      legendCompleted: string;
      legendMissed: string;
      legendPaused: string;
      legendMakeup: string;
      bonus?: string;
    };
    // Error messages
    errors: {
      deleteFailed: string;
      updateFailed: string;
      reorderFailed: string;
      checkFailed: string;
    };
  };

  // Journal screen
  journal: {
    calendar: {
      legendComplete: string;
      legendBonus: string;
      legendPartial: string;
      legendPaid: string;
      paidDay: string;
    };
    historyPage: {
      previousDay: string;
      nextDay: string;
      clearSearch: string;
    };
    subline: string;
    write: {
      gratitudeHint: string;
      selfPraiseHint: string;
    };
    bonusRoad: {
      title: string;
      toNext_one: string;
      toNext_other: string;
      allCollected: string;
    };
    entryCount_one: string;
    entryCount_other: string;
    writingLocked: string;
    composer: {
      anotherPrompt: string;
    };
    quote: {
      another: string;
    };
    iconNames: {
      star: string;
      flame: string;
      crown: string;
    };
    streakDaysUnit_one: string;
    streakDaysUnit_other: string;
    streakMoment: {
      overline: string;
      days_one: string;
      days_other: string;
    };
    title: string;
    empty: {
      title: string;
      body: string;
    };
    bonusGratitude: string;
    currentStreak: string;
    longestStreak: string;
    frozenStreak: string;
    history: string;
    statistics: string;
    progress: {
      bonusAmazing: string;
      waitsForFlame: string;
      dailyComplete: string;
      entriesNeeded_one: string;
      entriesNeeded_other: string;
      ofDay: string;
    };
    // --- BONUS MILESTONE SYSTEM ---
    // Bonus count milestones: 1st, 5th, 10th bonus entries
    bonusMilestone1_title: string;
    bonusMilestone1_text: string;
    bonusMilestone5_title: string;
    bonusMilestone5_text: string;
    bonusMilestone10_title: string;
    bonusMilestone10_text: string;
    // Pro hlavní 'SelfRise Streak'
    streakMilestone_generic_title: string;
    streakMilestone_generic_text: string;
    streakMilestone7_title: string;
    streakMilestone7_text: string;
    streakMilestone14_title: string;
    streakMilestone14_text: string;
    streakMilestone21_title: string;
    streakMilestone21_text: string;
    streakMilestone30_title: string;
    streakMilestone30_text: string;
    streakMilestone100_title: string;
    streakMilestone100_text: string;
    streakMilestone365_title: string;
    streakMilestone365_text: string;
    streakMilestone1000_title: string;
    streakMilestone1000_text: string;
    errors: {
      deleteFailed: string;
    };
    searchPlaceholder: string;
    editPlaceholder: string;
    historyTitle: string;
    today: string;
    searchResults_one: string;
    searchResults_other: string;
    noSearchResults: string;
    emptyHistory: string;
    deleteConfirm: {
      title: string;
      message: string;
      gratitude: string;
      selfPraise: string;
    };
    stats: {
      milestoneStar: string;
      milestoneFlame: string;
      milestoneCrown: string;
      lastDays_one: string;
      lastDays_other: string;
      chartAtGoal: string;
      chartAvg: string;
      chartHint: string;
      dailyGoal: string;
      title: string;
      totalEntries: string;
      allTime: string;
      activeDays: string;
      daysWithEntries_one: string;
      daysWithEntries_other: string;
      currentStreak: string;
      dailyAverage: string;
      entriesPerDay: string;
      milestoneBadges: string;
      startToday: string;
      personalBest: string;
      best_one: string;
      best_other: string;
      motivationTitle: string;
      motivationNoStreak: string;
      motivationDay1: string;
      motivationDays: string;
      entryTypes?: string;
    };
    input: {
      addGratitudeTitle: string;
      addSelfPraiseTitle: string;
      typeGratitude: string;
      typeSelfPraise: string;
      emptyError: string;
      minLengthError: string;
      gratitudePlaceholders: string[];
      selfPraisePlaceholders: string[];
      defaultPlaceholder: string;
      optional: string;
    };
    warmUp: {
      frozenMessage_zero: string;
      title: string;
      frozenMessage_one: string;
      frozenMessage_other: string;
      adsProgress: string;
      warmUpComplete: string;
      warmUpButton: string;
      startFresh: {
        title: string;
        message: string;
      };
    };
    rescue: {
      resetFailed: {
        message: string;
      };
      adDismissed: {
        message: string;
      };
      adLoadFailed: {
        message: string;
      };
      adError: {
        message: string;
      };
    };
  };
  
  // Goals screen
  goals: {
    kind: {
      count: string;
      countHint: string;
      measure: string;
      measureHint: string;
    };
    composer: {
      start: string;
      now: string;
      title: string;
      create: string;
      previewTitle: string;
      paceHint: string;
      ideas: string;
      deadline: string;
      presetMonths_one: string;
      presetMonths_other: string;
      presetYear: string;
      presetPick: string;
      inDays_zero: string;
      inDays_one: string;
      inDays_other: string;
    };
    detail: {
      neededPerWeek: string;
      yourPerWeek: string;
      finish: string;
      paceTitle: string;
      plan: string;
      you: string;
      chartHint: string;
      milestones: string;
      reached: string;
      bonusFrom: string;
    };
    errors: {
      entryDeleteFailed: string;
      saveFailed: string;
      logFailed: string;
      undoFailed: string;
      deleteFailed: string;
      reorderFailed: string;
    };
    subline: string;
    pace: {
      onPace: string;
      ahead_one: string;
      ahead_other: string;
      behind_one: string;
      behind_other: string;
      overdue: string;
      daysLeft_zero: string;
      daysLeft_one: string;
      daysLeft_other: string;
    };
    card: {
      by: string;
      noDeadline: string;
      other: string;
    };
    log: {
      logReading: string;
      reading: string;
      readingRequired: string;
      otherDate: string;
      undo: string;
      logged: string;
      milestone25: string;
      milestone50: string;
      milestone75: string;
      noXpLeft: string;
    };
    deadlines: {
      next_zero: string;
      next_one: string;
      next_other: string;
    };
    title: string;
    addGoal: string;
    editGoal: string;
    deleteGoal: string;
    noGoals: string;
    noGoalsHint: string;
    error: string;
    deleteMessage: string;
    delete: string;
    stats: {
      overview: string;
    };
    form: {
      title: string;
      description: string;
      unit: string;
      targetValue: string;
      category: string;
      placeholders: {
        title: string;
        description: string;
      };
      errors: {
        startRequired: string;
        targetRequiredMeasure: string;
        titleRequired: string;
        titleTooShort: string;
        titleTooLong: string;
        unitRequired: string;
        unitTooLong: string;
        targetValueRequired: string;
        targetValueTooLarge: string;
        descriptionTooLong: string;
      };
    };
    progress: {
      addProgress: string;
      setTo: string;
      progressHistory: string;
      noProgress: string;
      confirmDelete: string;
      deleteMessage: string;
      form: {
        note: string;
        date: string;
        submit: string;
        placeholders: {
          note: string;
          date: string;
        };
        types: {
          add: string;
          subtract: string;
          set: string;
        };
        errors: {
          valueRequired: string;
          valueTooLarge: string;
          noteTooLong: string;
          invalidDate: string;
          futureDate: string;
          submitFailed: string;
        };
      };
    };
    category: {
      health: string;
      financial: string;
      learning: string;
      career: string;
      personal: string;
      other: string;
    };
    templates: {
      loseWeight: string;
      loseWeightDescription: string;
      saveMoney: string;
      saveMoneyDescription: string;
      payDebt: string;
      payDebtDescription: string;
      readBooks: string;
      readBooksDescription: string;
      learnLanguage: string;
      learnLanguageDescription: string;
      onlineCourse: string;
      onlineCourseDescription: string;
      jobApplications: string;
      jobApplicationsDescription: string;
      networking: string;
      networkingDescription: string;
      meditation: string;
      meditationDescription: string;
      artProjects: string;
      artProjectsDescription: string;
      cookingRecipes: string;
      cookingRecipesDescription: string;
    };
    units: {
      kg: string;
      currency: string;
      books: string;
      hours: string;
      lessons: string;
      applications: string;
      connections: string;
      minutes: string;
      projects: string;
      recipes: string;
    };
    dashboard: {
      activeGoals: string;
      completedGoals: string;
      onTrack: string;
      deadlines: string;
      active: string;
      completed: string;
      complete: string;
    };
    sections: {
      activeGoals: string;
      completedGoals: string;
    };
    actions: {
      reorder: string;
      done: string;
    };
    detailsCard: {
      target: string;
    };
    completion: {
      doneIn_one: string;
      doneIn_other: string;
      steps_one: string;
      steps_other: string;
      continue: string;
      title: string;
      statusComplete: string;
      statusCompleted: string;
      message1: string;
      message2: string;
      noBonusYoung: string;
      noBonusLimit: string;
    };
  };

  // Monthly Challenge
  monthlyChallenge: {
    // Section title
    title: string;

    card: {
      fullEntries: string;
      overline: string;
      count: string;
      day: string;
      done: string;
      loadingLabel: string;
      preparingTitle: string;
      preparingText: string;
      errorTitle: string;
      errorText: string;
      retry: string;
      retrying: string;
      measuring: string;
    };
    moments: {
      milestoneNote: string;
      milestonesTwo: string;
      milestonesThree: string;
      congratulations: string;
      yourStone: string;
      warmUpDone: string;
      total: string;
      warmUpStepDown_one: string;
      warmUpStepDown_other: string;
      recapTitle: string;
      starKept_one: string;
      starKept_other: string;
      starLost_one: string;
      starLost_other: string;
      streakReset: string;
      newChallenge: string;
      recapButton: string;
    };
    detail: {
      daysLeft_one: string;
      daysLeft_other: string;
      done: string;
      pace: {
        done: string;
        onTrack_one: string;
        onTrack_other: string;
        behind_one: string;
        behind_other: string;
        out_one: string;
        out_other: string;
        outSafe: string;
        outFar: string;
        inARow_one: string;
        inARow_other: string;
        level: string;
        measuring_one: string;
        measuring_other: string;
      };
      requirements: string;
      measuring: string;
      milestone: string;
      reached: string;
      calendar: string;
      less: string;
      more: string;
      reward: string;
      earned: string;
      starChallenge_one: string;
      starChallenge_other: string;
      streak_one: string;
      streak_other: string;
      streakHint: string;
      levelRises_one: string;
      levelRises_other: string;
      topLevel: string;
      warmUp: string;
      starUp: string;
      levels: string;
      categoryName: {
        habits: string;
        journal: string;
        goals: string;
        consistency: string;
      };
    };

    // Actions

    // Labels

    // Warm-Up Challenge
    warmUpPrefix: string;
    starsLabel: string;

    // Categories
    categories: {
      habits: string;
      journal: string;
      goals: string;
      consistency: string;
      mastery: string;
      special: string;
    };

    // Requirement tooltips for complex tracking keys

    // Calendar

    // Progress

    // Completion

    // Star level names
    starLevels: {
      novice: string;
      explorer: string;
      challenger: string;
      expert: string;
      master: string;
    };
  };

  // Achievements screen
  achievements: {
    // The Trophy Room (E19)
    room: {
      subline: string;
      unlocked: string;
      xpEarned: string;
      recent: string;
      recentEmpty: string;
      months: string;
      monthsFirst: string;
      monthDone: string;
      monthRunning: string;
      monthUnfinished: string;
      monthsSubline: string;
      monthsAll: string;
      monthNow: string;
      monthAhead: string;
      stoneCount_one: string;
      stoneCount_other: string;
      fullYear: string;
      stones: Record<StoneName, string>;
      comingUp: string;
      collections: string;
      collectionCount: string;
      collectionReward: string;
      collectionComplete: string;
      collectionNote: string;
      loyalty: string;
      activeDays_one: string;
      activeDays_other: string;
      nextLoyalty_one: string;
      nextLoyalty_other: string;
      nextLoyaltySecret: string;
      loyaltyAllDone: string;
      wall: string;
      shown: string;
      search: string;
      filter: string;
      unlockedOnly: string;
      rarity: string;
      allRarities: string;
      sortBy: string;
      sortCategory: string;
      sortRarity: string;
      sortRecent: string;
      sortName: string;
      noResults: string;
      noResultsHint: string;
      clearFilters: string;
      clearSearch: string;
      secret: string;
      secretHint: string;
      progress: string;
      percent: string;
      whenToday: string;
      whenYesterday: string;
      whenDays_one: string;
      whenDays_other: string;
      whenWeeks_one: string;
      whenWeeks_other: string;
      whenDate: string;
      whenUnknown: string;
      shortToday: string;
      shortYesterday: string;
      shortDays_one: string;
      shortDays_other: string;
      shortWeeks_one: string;
      shortWeeks_other: string;
      a11yLocked: string;
      a11yUnlocked: string;
      a11ySecret: string;
      loadError: string;
      retry: string;
    };
    title: string;
    categories: {
      all: string;
      habits: string;
      journal: string;
      goals: string;
      consistency: string;
      mastery: string;
      social: string;
      special: string;
    };
    celebration: {
      announcement: string;
      continue_button: string;
      rarity_common: string;
      rarity_rare: string;
      rarity_epic: string;
      rarity_legendary: string;
      alsoUnlocked: string;
      trophiesUnlocked_one: string;
      trophiesUnlocked_other: string;
      opensTrophyRoom: string;
      xp_earned: string;
    };
    card: {
      xpReward: string;
    };



    // Individual achievement translations (78 achievements - 156 keys)
    // Each achievement has nameKey and descriptionKey
    [achievementId: string]: {
      name: string;
      description: string;
    } | any; // Allow other properties for backward compatibility
  };
  
  // Settings screen
  settings: {
    title: string;
    subline: string;
    appearance: string;
    lightMode: string;
    darkMode: string;
    systemAuto: string;
    language: string;
    languageEnglish: string;
    languageGerman: string;
    languageSpanish: string;
    feedback: string;
    hapticFeedback: string;
    hapticFeedbackDescription: string;
    sounds: string;
    soundsDescription: string;
    checkSound: string;
    checkSoundDescription: string;
    notifications: string;
    reminders: {
      changeTime: string;
      loadFailed: string;
      permissionTitle: string;
      permissionMessage: string;
      openSettings: string;
      notNow: string;
      askFailed: string;
      openSettingsFailed: string;
      afternoonFailed: string;
      eveningFailed: string;
      timeFailed: string;
    };
    version: string;
    privacyPolicy: string;
    privacy: string;
    privacyPolicyDescription: string;
    privacySettings: string;
    privacySettingsDescription: string;
    tutorial: string;
    tutorialReset: string;
    tutorialResetDescription: string;
    howItWorks: string;
    howItWorksDescription: string;
    tutorialResetConfirmTitle: string;
    tutorialResetConfirmMessage: string;
    tutorialResetFailed: string;
    reset: string;
  };
  
  
  // Common
  common: {
    locale?: string;
    /** The user's own words in the quotation marks of the language. */
    quoted: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    error: string;
    ok: string;
    close: string;
    back: string;
    startFresh: string;
    tryAgain?: string;
    dates?: {
      today: string;
      yesterday: string;
      tomorrow: string;
      nextDay: string;
      lastDay: string;
    };
    errors: {
      goals: {
        failedToSave: string;
      };
      habits: {
        failedToSave: string;
      };
      gratitude: {
        failedToSave: string;
      };
    };
  };

  // Global errors
  errors: {
    notFound: {
      title: string;
      text: string;
      button: string;
    };
    database: {
      title: string;
      message: string;
      retry: string;
      hint: string;
    };
  };

  // Onboarding — 3-screen flow replacing the 25-step tutorial.
  // Screen 0 (language/theme/notifications) stays under `tutorial.*`.
  onboarding: {
    skip: string;
    welcome: {
      title: string;
      tagline: string;
      promise: string;
      cta: string;
    };
    progressA11y: string;
    /** E21: the "Your first day" header and its five slots. */
    day: string;
    slots: {
      start: string;
      habit: string;
      goal: string;
      gratitude: string;
      check: string;
    };
    /** Opens colour / icon / days under a picked habit tile. */
    customize: string;
    /** Which language / look the welcome preselected (screen reader on the quiet chips). */
    languageA11y: string;
    themeA11y: string;
    habit: {
      title: string;
      subtitle: string;
      customTile: string;
      nameLabel: string;
      namePlaceholder: string;
      daysLabel: string;
      colorLabel: string;
      iconLabel: string;
      cta: string;
    };
    habitPresets: {
      water: string;
      exercise: string;
      read: string;
      meditate: string;
      sleep: string;
      eatHealthy: string;
    };
    goal: {
      title: string;
      subtitle: string;
      customTile: string;
      nameLabel: string;
      namePlaceholder: string;
      targetLabel: string;
      unitLabel: string;
      cta: string;
    };
    gratitude: {
      hint: string;
      private: string;
    };
    done: {
      title: string;
      body: string;
      askTitleNamed: string;
      askBodyNamed: string;
      later: string;
      dayOneTitle: string;
      dayOneBody: string;
      laterTitle: string;
      laterBodyNamed: string;
      laterBody: string;
      laterReminder: string;
      statLevel: string;
      crystalLine: string;
      /** The ending when the habit step was skipped: nothing to tick yet. */
      noHabitBody: string;
      cta: string;
      learnMore: string;
    };
  };

  // Notifications
  notifications: {
    // First-launch pre-permission ("priming") screen, shown as the last step of the
    // onboarding gate before the OS prompt.
    priming: {
      thenPage: string;
      title: string;
      message: string;
      /** Instead of the message when the two times are shown under it. */
      change: string;
      afternoon: string;
      evening: string;
      allow: string;
      later: string;
    };
    disabled: string;
    enablePrompt: string;
    settingsPrompt: string;
    afternoonReminder: string;
    afternoonDescription: string;
    eveningReminder: string;
    eveningDescription: string;
    // Android notification channels
    channels?: {
      reminders: {
        name: string;
        description: string;
      };
    };
    reminders: {
      afternoon: {
        variant1: { title: string; body: string };
        variant2: { title: string; body: string };
        variant3: { title: string; body: string };
        variant4: { title: string; body: string };
      };
      evening: {
        incomplete_habits: {
          title: string;
          body_one: string;
          body_other: string;
        };
        missing_journal: {
          title: string;
          body_one: string;
          body_other: string;
        };
        bonus_opportunity: {
          title: string;
          body: string;
        };
        goal_progress: {
          title: string;
          body: string;
        };
        fallback: {
          title: string;
          body: string;
        };
        generic: {
          variant1: { title: string; body: string };
          variant2: { title: string; body: string };
          variant3: { title: string; body: string };
          variant4: { title: string; body: string };
        };
      };
    };
  };

  // Gamification System
  gamification: {
    chapter: {
      overline: string;
      line: string;
    };
    levelPanel: {
      inLevel: string;
      total: string;
      reasonHarmony: string;
      reasonCombo: string;
      reasonChallenge: string;
      reasonComeback: string;
      close: string;
      allLevels: string;
      multiplier: string;
      timeLeftHours_one: string;
      timeLeftHours_other: string;
      timeLeftMinutes_one: string;
      timeLeftMinutes_other: string;
      harmonyDays: string;
      harmonyNext_one: string;
      harmonyNext_other: string;
      partHabits: string;
      partJournal: string;
      partGoals: string;
      partDone: string;
      partOpen: string;
      harmonyHint: string;
      switchOn: string;
      readyTitle: string;
      noteAction: string;
    };
    badge: {
      levelWithMark: string;
      markRunning: string;
      markReady: string;
      levelUpTag: string;
      levelUpLabel: string;
    };
    // Level label (used in level up modals)
    level: string;

    xp: {
      amount: string;
      amountLost: string;
    };
    progress: {
      xpToLevel: string;
    };
    levels: {
      rank: {
        novice: string;
        beginner: string;
        learner: string;
        apprentice: string;
        adept: string;
        seeker: string;
        adventurer: string;
        practitioner: string;
        pathfinder: string;
        specialist: string;
        veteran: string;
        expert: string;
        guardian: string;
        warden: string;
        challenger: string;
        master: string;
        elite: string;
        champion: string;
        grandmaster: string;
        mythic: string;
      };
      journey: {
        title: string;
        ofTotal: string;
        range: string;
        reached_one: string;
        reached_other: string;
        allReached: string;
        ahead: string;
        here: string;
        milestone: string;
        milestoneTrophy: string;
        toGo_one: string;
        toGo_other: string;
        nextMilestone: string;
        back: string;
        top: string;
      };
      overview: {
        rarity: {
          mythic: string;
          legendary: string;
          epic: string;
          rare: string;
          growing: string;
          beginner: string;
        };
      };
    };
    multiplier: {
      activatedLine: string;
      harmonyOverline_one: string;
      harmonyOverline_other: string;
      boostTitle_one: string;
      boostTitle_other: string;
      welcomeBack: string;
      boostLine_one: string;
      boostLine_other: string;
      factorTag: string;
      continue: string;
      harmonyActivated: string;
      achievementUnlocked: string;
      harmonyStreakLabel: string;
      bonusXP: string;
      duration: string;
      activated: string;

      // XP Multiplier Indicator
      harmonyStreak: string;
      multiplierValue: string;
      multiplierActivatedMessage: string;

      // Modal Content
      achievementDescription: string;
      shareButton: string;
      shareAccessibility: string;

      // Service-level messages
      errors?: Record<string, string>;
      descriptions?: Record<string, string>;
      notifications?: Record<string, string>;
    };
    // Level tier descriptions
    levelTiers?: Record<string, string>;
    // XP Source descriptions
    xpSources?: Record<string, string>;
    // Validation messages
    validation?: {
      xpMustBePositive: string;
      xpSubtractMustBePositive: string;
    };
  };

  // Help system
  help: {
    topics: {
      pace: string;
      journalDay: string;
      frozen: string;
      multiplier: string;
      makeUp: string;
      stars: string;
    };
    rules: {
      pace: {
        title: string;
        text: string;
      };
      three: {
        title: string;
        text: string;
      };
      bonus: {
        title: string;
        text: string;
      };
      frozen: {
        title: string;
        text: string;
      };
      harmony: {
        title: string;
        text: string;
      };
      makeUp: { title: string; text: string; };
      stars: { title: string; text: string };
      warmUp: { title: string; text: string };
      habitXp: { title: string; text: string };
      long: { title: string; text: string };
      goalXp: { title: string; text: string };
      goalMilestones: { title: string; text: string };
      badge: { title: string; text: string };
      crystal: { title: string; text: string };
      combo: { title: string; text: string };
      made: { title: string; text: string };
      challengeXp: { title: string; text: string };
      rarity: { title: string; text: string };
    };
    allRules: string;
    page: {
      title: string;
      intro: string;
      footer: string;
      and: string;
      sections: {
        habits: string;
        journal: string;
        goals: string;
        levels: string;
        multiplier: string;
        challenge: string;
        trophies: string;
      };
    };
    achievements: {
    };
    challenges: {
      templates?: any; // Challenge templates are dynamic
    };
  };

  // Social features
  social: {
    // Share feature
    share?: {
      achievementUnlockedTitle: string;
    };
    achievements_trophies: {
      habitMastery: string;
      journalMastery: string;
      goalMastery: string;
      legendaryCollector: string;
      epicCollector: string;
      universalBeginning: string;
      consistencyMaster: string;
    };
    trophy_combinations: {
      collections: {
        'habits-master': string;
        'journal-sage': string;
        'goal-champion': string;
        'legendary-collector': string;
        'epic-hunter': string;
        'first-steps': string;
        'consistency-king': string;
      };
    };
    loyalty_progress: {
      level: string;
      levels: {
        newcomer: {
          name: string;
          description: string;
        };
        explorer: {
          name: string;
          description: string;
        };
        veteran: {
          name: string;
          description: string;
        };
        legend: {
          name: string;
          description: string;
        };
        master: {
          name: string;
          description: string;
        };
      };
    };
  };

  // Challenges
  challenges: {
    guidance?: Record<string, string>;
  };

  // Gratitude/Journal
  gratitude: {
    edit: {
      title: string;
    };
    bonus: {
      label: string;
    };
  };


  // Accessibility labels
  accessibility: {
    continueWithMultiplier: string;
    multiplierCelebration: string;
  };

}

// Extend i18next module for TypeScript support
declare module 'react-i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: TranslationKeys;
    };
  }
}
