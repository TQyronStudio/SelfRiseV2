// TypeScript definitions for i18n
export interface TranslationKeys {
  // Navigation
  tabs: {
    home: string;
    habits: string;
    journal: string;
    goals: string;
    achievements: string;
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
      lowerThanWeek_one: string;
      lowerThanWeek_other: string;
      sameAsDays: string;
      betterThanDays_one: string;
      betterThanDays_other: string;
      lowerThanDays_one: string;
      lowerThanDays_other: string;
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
      arcHint: string;
      markerDone: string;
      markerOpen: string;
      xpToday: string;
      xpTodayLost: string;
      nothingPlanned: string;
    };
    subline: string;
    greeting: {
      morning: string;
      afternoon: string;
      evening: string;
    };
    title: string;
    journalStreak: string;
    habitStatistics: string;
    weeklyProgress: string;
    monthlyProgress: string;
    dayDetail: string;
    // Streak display
    day: string;
    days: string;
    frozen: string;
    streakActive: string;
    startToday: string;
    bestStreak: string;
    canRecover: string;
    streakFrozen: string;
    streakFrozenTap_one: string;
    streakFrozenTap_other: string;
    // Streak visualization  
    recentActivity: string;
    completed: string;
    bonus: string;
    today: string;
    // Streak history graph
    journalHistory: string;
    last30Days: string;
    todayCount: string;
    peakDay: string;
    completeDays: string;
    bonusDays: string;
    // Habit Statistics Dashboard
    habitStats: {
      weeklyChart: string;
      monthlyOverview: string;
      performanceIndicators: string;
      trendAnalysis: string;
      totalHabits: string;
      activeHabits: string;
      completedToday: string;
      weeklyAverage: string;
      monthlyAverage: string;
      bestDay: string;
      improvingTrend: string;
      decliningTrend: string;
      steadyProgress: string;
      noData: string;
      chartToggle: string;
      week: string;
      month: string;
    };
    // Habit Performance Indicators
    habitPerformance: {
      noHabitsDescription: string;
      vsLastWeek: string;
      thisWeek: string;
      buildingHabit: string;
      monthlyFocus: string;
    };
    // Habit Trend Analysis
    habitTrends: {
      noDataDescription: string;
      overallProgress: string;
      improvedByPercent: string;
      needsAttention: string;
      droppedByPercent: string;
      steadyProgress: string;
      consistencyStable: string;
      buildingNewHabits: string;
      newHabitsProgress: string;
      newHabitsCompletions_one: string;
      newHabitsCompletions_other: string;
      newHabitsCount_one: string;
      newHabitsCount_other: string;
      earlyMomentum: string;
      earlyMomentumDescription: string;
      starPerformer: string;
      streakChampions: string;
      streakChampionsDescription_one: string;
      streakChampionsDescription_other: string;
      excellentWeek: string;
      excellentWeekDescription: string;
      last4Weeks: string;
    };
    // Monthly Habit Overview
    monthlyOverview: {
      title: string;
      activeDays: string;
      perActiveDay: string;
      dailyProgress: string;
      topPerformer: string;
      needsFocus: string;
      greatMonth: string;
      reviewHabits: string;
      noDataDescription: string;
    };
    // XP Multiplier Section
    xpMultiplier: {
      sectionTitle: string;
      activeTitle: string;
      harmonyReward: string;
      multiplierActive: string;
      activeDescription: string;
      harmonyStreak: string;
      readyToActivate: string;
      moreDays_one: string;
      moreDays_other: string;
      activateButton: string;
      timeRemaining: {
        hoursMinutes: string;
        hoursOnly: string;
        minutesOnly: string;
        secondsOnly: string;
      };
    };
    // Monthly 30 Day Chart
    monthly30Day: {
      title30: string;
      titleCustom: string;
      completionRate: string;
      bonus: string;
      completed: string;
      missed: string;
      bonusLabel: string;
    };
    // Weekly Habit Chart
    weeklyChart: {
      title7: string;
      titleCustom: string;
      completionRate: string;
      bonus: string;
      completed: string;
      missed: string;
      bonusLabel: string;
    };
    // Quick Actions (nested)
    quickActionsTitle: string;
    quickActions: {
      addHabit: string;
      gratitude: string;
      selfPraise: string;
      addGoal: string;
    };
    // Yearly Habit Overview
    yearlyOverview: {
      title365: string;
      titleCustom: string;
      activeDays: string;
      yearlyAverage: string;
      dailyAverage: string;
      perActiveDay: string;
      excellentYear: string;
      excellentYearDescription: string;
      roomForImprovement: string;
      noDataDescription: string;
      loading: string;
    };
    // Habit Stats Dashboard
    habitStatsDashboard: {
      week: string;
      month: string;
      year: string;
    };
    // Premium Trophy Icon
    premiumTrophy: {
      label: string;
    };
    // Streak sharing
    shareStreak: string;
    shareSubtitle: string;
    sharePreview: string;
    copyText: string;
    shareNow: string;
    sharing: string;
    shareTitle: string;
    shareStreakText: string;
    shareBestStreak: string;
    shareBadges: string;
    shareAppPromo: string;
    copiedToClipboard: string;
    shareError: string;
    copyError: string;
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
    // Personalized Recommendations
    recommendations: string;
    noRecommendations: string;
    journalPrompt: string;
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
    customization: {
      hint: string;
      title: string;
      components: string;
      componentsDescription: string;
      order: string;
      actions: string;
      resetToDefaults: string;
      resetTitle: string;
      resetMessage: string;
      errors: {
        visibilityFailed: string;
      };
      componentNames: {
        xpProgressBar: string;
        xpMultiplier: string;
        journalStreak: string;
        quickActions: string;
        recommendations: string;
        streakHistory: string;
        habitStats: string;
        habitPerformance: string;
        habitTrends: string;
        monthlyChallenges: string;
      };
    };
    // Today's Habits
    todayHabits: string;
    // Level Progress
    yourProgress: string;
    currentLevelSummary: string;
    keepEarningXp: string;
    // Screen labels
    streakHistoryLoading: string;
    // Habit Feedback Messages
    habitFeedback?: {
      buildingMomentum: { title: string; description: string; };
      excellentEarlyProgress: { title: string; description: string; };
      goodEarlyPattern: { title: string; description: string; };
      earlyLearningPhase: { title: string; description: string; };
      exceptionalPerformance: { title: string; description: string; };
      outstandingPerformance: { title: string; description: string; };
      strongConsistency: { title: string; description: string; };
      steadyProgress: { title: string; description: string; };
      focusOpportunity: { title: string; description: string; };
      progressTracking: { title: string; description: string; };
    };
  };

  // Levels & Navigation screens
  screens: {
    levelOverview: string;
    levelsLoading: string;
    goBack: string;
    howItWorks: string;
    backNavigation: string;
    habitStats: {
      activeHabits: string;
      inactiveHabits: string;
      noHabitsFound: string;
      noHabitsSubtext: string;
    };
    goalStats: {
      loading: string;
    };
    trophyRoom: {
      title: string;
    };
  };

  // UI Labels
  ui: {
    dismiss: string;
    retrying: string;
    continue: string;
    next: string;
    edit: string;
    delete: string;
    retry: string;
    dragToReorder: string;
    // Tutorial Completion
  };

  // Habits screen
  habits: {
    list: {
      subline: string;
      week: string;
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
    title: string;
    addHabit: string;
    editHabit: string;
    deleteHabit: string;
    activeHabits: string;
    inactiveHabits: string;
    addNewHabit: string;
    done: string;
    reorder: string;
    bonus: string;
    scheduled: string;
    habitName: string;
    habitNamePlaceholder: string;
    selectColor: string;
    selectIcon: string;
    scheduledDays: string;
    markCompleted: string;
    accessibility: {
      markComplete: string;
      markIncomplete: string;
    };
    viewCalendar: string;
    confirmDelete: string;
    deleteMessage: string;
    cancel: string;
    delete: string;
    save: string;
    form: {
      name: string;
      namePlaceholder: string;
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
    emptyStateTracker: {
      title: string;
      subtitle: string;
    };
    stats: {
      activeHabits: string;
    };
    calendar: {
      legendScheduled: string;
      legendCompleted: string;
      legendMissed: string;
      legendPaused: string;
      legendMakeup: string;
      bonus?: string;
    };
    // Habit list summary
    days: string;
    // Error messages
    errors: {
      failedToSave: string;
      failedToDelete: string;
      failedToUpdate: string;
      failedToReorder: string;
      failedToToggle: string;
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
    addGratitude: string;
    addGratitudeButton: string;
    addSelfPraiseButton: string;
    gratitudePlaceholder: string;
    minimumRequired: string;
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
      title: string;
      complete: string;
      bonusAmazing: string;
      dailyComplete: string;
      entriesNeeded_one: string;
      entriesNeeded_other: string;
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
    streakLost: {
      title: string;
      message: string;
      reset: string;
      recover: string;
    };
    celebration: {
      daily_complete_announcement: string;
      streak_milestone_announcement: string;
      bonus_milestone_announcement: string;
      epic_crown_announcement: string;
      daily_complete_modal: string;
      streak_milestone_modal: string;
      bonus_milestone_modal: string;
      epic_crown_modal: string;
      streak_badge_accessibility: string;
      bonus_badge_accessibility: string;
      daily_complete_title: string;
      daily_complete_message: string;
      level_up_title: string;
      level_up_message: string;
      default_title: string;
      default_message: string;
      xp_earned: string;
      rewards_title: string;
      milestone_suffix: string;
      unlocked_prefix: string;
      milestone_first: string;
      milestone_fifth: string;
      milestone_tenth: string;
    };
    export: {
      title: string;
      truncated: string;
      error: string;
      modalTitle: string;
      description: string;
      textFormat: string;
      textFormatDescription: string;
      jsonFormat: string;
      jsonFormatDescription: string;
      exporting: string;
      formatText?: string;
      formatJson?: string;
      content?: {
        title: string;
        generatedOn: string;
        statistics: string;
        totalEntries: string;
        activeDays: string;
        averagePerDay: string;
        currentStreak: string;
        longestStreak: string;
        journalEntries: string;
        bonus: string;
      };
    };
    errors: {
      searchFailed: string;
      deleteFailed: string;
    };
    searchPlaceholder: string;
    editPlaceholder: string;
    historyTitle: string;
    today: string;
    searchResults_one: string;
    searchResults_other: string;
    noSearchResults: string;
    emptySearch: string;
    emptyHistory: string;
    loadingStats: string;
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
      bestStreak_one: string;
      bestStreak_other: string;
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
      frozenStreakError_one: string;
      frozenStreakError_other: string;
      gratitudePlaceholders: string[];
      selfPraisePlaceholders: string[];
      defaultPlaceholder: string;
      optional: string;
    };
    warmUp: {
      frozenMessage_zero: string;
      title: string;
      frozenDays: string;
      frozenMessage_one: string;
      frozenMessage_other: string;
      streakWarmedUp: string;
      warmingUp: string;
      warmingProgress: string;
      adsProgress: string;
      loadingAd: string;
      warmUpComplete: string;
      warmUpButton: string;
      infoText: string;
      adFailed: {
        title: string;
        message: string;
        ok: string;
      };
      error: {
        title: string;
        message: string;
        ok: string;
      };
      confirmation: {
        title: string;
        message: string;
        cancel: string;
        confirm: string;
      };
      startFresh: {
        title: string;
        message: string;
      };
      modals: {
        success: {
          title: string;
          message: string;
          button: string;
        };
        error: {
          title: string;
          message: string;
          button: string;
        };
        confirmation: {
          title: string;
          message: string;
          cancel: string;
          confirm: string;
        };
        issue: {
          title: string;
          message: string;
          primaryAction: string;
          secondaryAction: string;
        };
        quickWarmUp: {
          title: string;
          message: string;
          cancel: string;
          confirm: string;
        };
      };
    };
    rescue: {
      congratulations: {
        title: string;
        message: string;
        continue: string;
      };
      autoFixed: {
        title: string;
        message: string;
      };
      issueResolved: {
        title: string;
        message: string;
      };
      noDebt: {
        title: string;
        message: string;
      };
      technicalIssue: {
        title: string;
        message: string;
      };
      technicalIssueRetry: {
        title: string;
        message: string;
      };
      criticalError: {
        title: string;
        message: string;
      };
      resetFailed: {
        title: string;
        message: string;
      };
      adDismissed: {
        title: string;
        message: string;
      };
      adLoadFailed: {
        title: string;
        message: string;
      };
      adError: {
        title: string;
        message: string;
      };
    };
    fallback: {
      success: string;
      operationComplete: string;
      error: string;
      errorMessage: string;
      congratulations: string;
      debtCleared: string;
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
      milestone: string;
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
    goalNotFound: string;
    goalTitleLabel: string;
    goalTitlePlaceholder: string;
    unitLabel: string;
    unitPlaceholder: string;
    targetValueLabel: string;
    addProgressButton: string;
    progressValue: string;
    progressNote: string;
    progressNotePlaceholder: string;
    completed: string;
    progressLabel: string;
    confirmDelete: string;
    deleteMessage: string;
    cancel: string;
    delete: string;
    save: string;
    selectTargetDate: string;
    useTemplate: string;
    stats: {
      overview: string;
      trends: string;
      predictions: string;
      sectionStatistics: string;
      labelEntries: string;
      labelDaysActive: string;
      labelAvgDaily: string;
      labelTimelineStatus: string;
      sectionPredictions: string;
      labelEstimatedCompletion: string;
    };
    form: {
      title: string;
      description: string;
      unit: string;
      targetValue: string;
      category: string;
      targetDate: string;
      targetDateHint: string;
      targetDatePlaceholder: string;
      placeholders: {
        title: string;
        description: string;
        unit: string;
        targetValue: string;
        targetDate: string;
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
        submitFailed: string;
        pastDate: string;
      };
    };
    progress: {
      addProgress: string;
      progressHistory: string;
      noProgress: string;
      confirmDelete: string;
      deleteMessage: string;
      form: {
        progressType: string;
        value: string;
        note: string;
        date: string;
        preview: string;
        submit: string;
        placeholders: {
          value: string;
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
    details: {
      predictions: string;
    };
    categories: {
      personal: string;
      health: string;
      learning: string;
      career: string;
      financial: string;
      other: string;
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
      title: string;
      searchPlaceholder: string;
      footerText: string;
      all: string;
      target: string;
      noTemplates: string;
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
      overview: string;
      activeGoals: string;
      completedGoals: string;
      completionRate: string;
      onTrack: string;
      deadlines: string;
      overdue: string;
      dueThisWeek: string;
      dueThisMonth: string;
      behindSchedule: string;
      categories: string;
      active: string;
      completed: string;
      completion: string;
      quickActions: string;
      complete: string;
      wayAhead: string;
      ahead: string;
      behind: string;
      wayBehind: string;
    };
    sections: {
      activeGoals: string;
      completedGoals: string;
      otherGoals: string;
    };
    actions: {
      reorder: string;
      done: string;
    };
    status: {
      active: string;
      paused: string;
      archived: string;
    };
    detailsCard: {
      title: string;
      status: string;
      progress: string;
      category: string;
      targetDate: string;
      target: string;
      completion: string;
    };
    analysis: {
      progressTrend: string;
      progressChart: string;
      statistics: string;
      insights: string;
      totalEntries: string;
      currentProgress: string;
      avgDaily: string;
      noData: string;
      recentProgress: string;
      positiveProgress: string;
      negativeProgress: string;
      upwardTrend: string;
      downwardTrend: string;
      completionPrediction: string;
    };
    predictions: {
      title: string;
      methods: string;
      insights: string;
      estimatedDate: string;
      daysRemaining: string;
      confidence: string;
      high: string;
      medium: string;
      low: string;
      basicMethod: string;
      linearMethod: string;
      trendMethod: string;
      targetMethod: string;
      acceleratedMethod: string;
      noDataTitle: string;
      noDataDescription: string;
      highConfidenceTitle: string;
      highConfidenceDescription: string;
      inconsistentTitle: string;
      inconsistentDescription: string;
      behindScheduleTitle: string;
      behindScheduleDescription: string;
      aheadScheduleTitle: string;
      aheadScheduleDescription: string;
      increaseRateTitle: string;
      increaseRateDescription: string;
    };
    sharing: {
      title: string;
      shareOptions: string;
      copyOptions: string;
      quickSummary: string;
      quickSummaryDescription: string;
      detailedReport: string;
      detailedReportDescription: string;
      dataExport: string;
      dataExportDescription: string;
      copyToClipboard: string;
      copyToClipboardDescription: string;
      copyDetailed: string;
      copyDetailedDescription: string;
      copyJson: string;
      copyJsonDescription: string;
      footerText: string;
      complete: string;
      summary: string;
      progressEntry: string;
      noNote: string;
      onTrack: string;
      estimatedCompletion: string;
      noRecentProgress: string;
      noInsights: string;
      detailedReportTemplate: string;
      summaryTitle: string;
      detailedTitle: string;
      jsonTitle: string;
      exportError: string;
      copied: string;
      copyError: string;
    };
    completion: {
      doneIn_one: string;
      doneIn_other: string;
      continue: string;
      title: string;
      bonus: string;
      statusComplete: string;
      statusCompleted: string;
      message1: string;
      message2: string;
      message3: string;
      message4: string;
      message5: string;
    };

    // Target Date Confirmation Modal
    targetDateConfirmation: {
      title: string;
      message: string;
      addDate: string;
      continueWithout: string;
    };

    // No progress data messages
    noProgressStats: string;
    noProgressPredictions: string;

    // Step-by-step date selection
    selectYear: string;
    selectMonth: string;
    selectDay: string;
  };

  // Monthly Challenge
  monthlyChallenge: {
    // Section title
    title: string;

    card: {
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
      };
      requirements: string;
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

    // States
    loading: string;
    preparing: string;
    noActiveChallenge: string;
    challengePreparing: string;
    errorLoading: string;
    failedToLoad: string;
    retry: string;

    // Actions
    view: string;
    close: string;
    awesome: string;
    continueJourney: string;

    // Labels
    complete: string;
    completePercentage: string;
    daysLeft: string;
    daysLeftCompact: string;
    level: string;
    difficulty: string;
    difficultyLabel: string;
    activeDays: string;
    maxXP: string;
    milestones: string;
    requirements: string;

    // Milestone celebration modal
    milestone: {
      title: string;
      xpBonus: string;
      motivation_25: string;
      motivation_50: string;
      motivation_75: string;
      accessibility: string;
    };

    // Warm-Up Challenge
    warmUpPrefix: string;
    warmUpDescription: string;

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
    requirementTooltips: {
      balance_score: string;
    };

    // Calendar
    calendar: {
      title: string;
      dailyProgress: string;
      weeklyBreakdown: string;
      week: string;
      noActivity: string;
      someActivity: string;
      goodProgress: string;
      perfectDay: string;
      weekDays: {
        mon: string;
        tue: string;
        wed: string;
        thu: string;
        fri: string;
        sat: string;
        sun: string;
      };
      active: string;
      some: string;
      good: string;
      perfect: string;
    };

    // Progress
    monthlyProgress: string;
    monthStreak: string;
    yourChallengeLevels: string;

    // Completion
    monthComplete: string;
    completed: string;
    endsDate: string;

    // Fallback challenge
    fallback: {
      titlePrefix: string;
      descriptionSuffix: string;
    };

    // Star rarity labels
    rarity: {
      common: string;
      rare: string;
      epic: string;
      legendary: string;
      master: string;
      unknown: string;
    };

    // Star level names
    starLevels: {
      novice: string;
      explorer: string;
      challenger: string;
      expert: string;
      master: string;
    };

    // Star level change modal
    starChange: {
      promotionTitle: string;
      demotionTitle: string;
      promotionMotivation: string;
      demotionMotivation: string;
      buttonPromotion: string;
      buttonDemotion: string;
      reason: {
        doubleFail: string;
        warmupPenalty: string;
        default: string;
      };
      accessibility: {
        promotion: string;
        demotion: string;
      };
    };

    // Completion Modal
    completionModal: {
      subtitle: string;
      finalResults: string;

      titles: {
        perfect: string;
        outstanding: string;
        great: string;
        completed: string;
        progress: string;
      };

      messages: {
        perfect: string;
        outstanding: string;
        great: string;
        completed: string;
        progress: string;
      };

      progressStats: {
        requirements: string;
        activeDays: string;
        milestones: string;
      };

      rewards: {
        title: string;
        baseXP: string;
        streakBonus: string;
        totalEarned: string;
      };

      starProgression: {
        title: string;
        previous: string;
        newLevel: string;
        description: string;
      };

      streak: {
        title: string;
        month_one: string;
        month_other: string;
        description: string;
      };

      nextMonth: {
        title: string;
        description: string;
        descriptionWithLevel: string;
        continue: string;
      };
    };

    // Failure Modal (month ended without completion)
    failureModal: {
      title: string;
      subtitle: string;

      messages: {
        partial: string;    // 70-99%
        failure: string;    // <70%
      };

      progressStats: {
        completion: string;
        requirements: string;
        activeDays: string;
      };

      starImpact: {
        title: string;
        noChange: string;
        warning: string;
        demotion: string;
      };

      streakReset: {
        title: string;
        description: string;
      };

      motivation: {
        title: string;
        message: string;
      };

      button: string;
    };

    // Detail Modal
    detailModal: {
      strategyDescription: string;
      strategyDescriptionAdvance: string;
      strategyStarSystem: string;
      strategyWarmUp: string;
      rewardTitle: string;
      streakBonus: string;

      tips: {
        habits: string[];
        journal: string[];
        goals: string[];
        consistency: string[];
        default: string[];
      };
    };

    // Star Progress Indicator
    starProgress: {
      title: string;
      categoryProgress: string;
      loadingProgress: string;

      // Empty state
      emptyState: {
        noChallengeHistory: string;
        noCategoryHistory: string;
        completeToSeeProgress: string;
      };

      // Performance Analysis
      performanceAnalysis: {
        title: string;
        overallRating: string;
        trend: string;
        successRate: string;
        strongest: string;
      };

      // Trend labels
      trends: {
        improving: string;
        declining: string;
        stable: string;
      };

      // Progress display
      percentageCompleted: string;
    };
  };

  // Achievements screen
  achievements: {
    title: string;
    subtitle: string;
    viewModeTrophyRoom: string;
    viewModeBrowseAll: string;
    loadingTitle: string;
    loadingText: string;
    overview: {
      unlockedCount: string;
      totalCount: string;
      completionRate: string;
      totalXP: string;
      recentUnlocks: string;
      nextToUnlock: string;
      noAchievements: string;
      getStarted: string;
      accessibilityLabel?: string;
    };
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
    rarity: {
      common: string;
      rare: string;
      epic: string;
      legendary: string;
    };
    celebration: {
      announcement: string;
      continue_button: string;
      continue_hint: string;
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
    detail: {
      unlockedYesterday: string;
      unlockedDaysAgo: string;
      unlockedWeeksAgo: string;
      unlockedRecently: string;
      recentlyUnlocked: string;
      titleUnlocked: string;
      titleDetails: string;
      detailsSection: string;
      categoryLabel: string;
      rarityLabel: string;
      xpRewardLabel: string;
      xpPointsUnit: string;
      progressToUnlock: string;
      progressLoading: string;
      progressPercent: string;
      howToUnlock: string;
      estimatedDays: string;
      lockedMessage: string;
      requirementFallback: string;
      actionHint: string;
      closeButton: string;
      shareButton: string;
      rarityCommon: string;
      rarityRare: string;
      rarityEpic: string;
      rarityLegendary: string;
      accessibilityUnlocked: string;
      accessibilityLocked: string;
    };
    preview?: {
      recentlyUnlocked: string;
      justNow: string;
      daysAgo_one: string;
      daysAgo_other: string;
      hoursAgo_one: string;
      hoursAgo_other: string;
      minutesAgo_one: string;
      minutesAgo_other: string;
      achievedThroughDedication: string;
      achievedInDays_one: string;
      achievedInDays_other: string;
      achievedInWeeks_one: string;
      achievedInWeeks_other: string;
      achievedInMonths_one: string;
      achievedInMonths_other: string;
      difficultyEasy: string;
      difficultyMedium: string;
      difficultyHard: string;
      difficultyLegendary: string;
      difficultyUnknown: string;
      tips: {
        habits: { starting: string; building: string; advancing: string; nearly_there: string; };
        journal: { starting: string; building: string; advancing: string; nearly_there: string; };
        goals: { starting: string; building: string; advancing: string; nearly_there: string; };
        consistency: { starting: string; building: string; advancing: string; nearly_there: string; };
        mastery: { starting: string; building: string; advancing: string; nearly_there: string; };
        special: { starting: string; building: string; advancing: string; nearly_there: string; };
      };
      motivation: { starting: string; building: string; advancing: string; nearly_there: string; };
      advice: { habits: string; journal: string; goals: string; consistency: string; mastery: string; special: string; };
      effort: { almostThere: string; fewMoreDays: string; oneToTwoWeeks: string; twoToFourWeeks: string; severalWeeks: string; };
      default: { progress: string; action: string; };
    };
    history: {
      justNow: string;
      today: string;
      yesterday: string;
      thisWeek: string;
      lastWeek: string;
      thisMonth: string;
      aWhileAgo: string;
    };
    filter: {
      showAll: string;
      unlockedOnly: string;
      lockedOnly: string;
      byCategory: string;
      byRarity: string;
      searchPlaceholder: string;
      noResults: string;
      noResultsSubtitle: string;
      clearFilters: string;
    };
    sort: {
      byName: string;
      byUnlockDate: string;
      byRarity: string;
      byCategory: string;
      byProgress: string;
      ascending: string;
      descending: string;
    };
    card: {
      locked: string;
      unlocked: string;
      unlockedOn: string;
      progress: string;
      xpReward: string;
      viewDetails: string;
      almostThere: string;
      keepGoing: string;
      accessibility_label: string;
      accessibility_hint: string;
    };
    details: {
      title: string;
      description: string;
      category: string;
      rarity: string;
      xpReward: string;
      unlockCondition: string;
      progress: string;
      unlockedDate: string;
      timeToUnlock: string;
      tips: string;
      close: string;
      shareAchievement: string;
    };
    interactive: {
      celebrationHistory: string;
      achievementSpotlight: string;
      featuredAchievement: string;
      dailyChallenge: string;
      progressPreview: string;
      upcomingRewards: string;
    };
    stats: {
      title: string;
      breakdown: string;
      rarityDistribution: string;
      unlockTimeline: string;
      averageTimeToUnlock: string;
      totalXPEarned: string;
      achievementRate: string;
      consistencyScore: string;
      nextMilestone: string;
      daysActive: string;
      thisWeek: string;
      thisMonth: string;
      allTime: string;
    };
    empty: {
      noAchievements: string;
      noAchievementsSubtitle: string;
      noSearchResults: string;
      noSearchResultsSubtitle: string;
      noCategory: string;
      noCategorySubtitle: string;
    };
    spotlight: {
      title: string;
      titleWithEmoji: string;
      subtitle: string;
      emptyTitle: string;
      emptySubtitle: string;
      featuredAchievement: string;
      rotationText: string;
      stories: {
        common1: string;
        common2: string;
        common3: string;
        rare1: string;
        rare2: string;
        rare3: string;
        epic1: string;
        epic2: string;
        epic3: string;
        legendary1: string;
        legendary2: string;
        legendary3: string;
      };
    };
    names: {
      firstSteps: string;
      habitBuilder: string;
      streakMaster: string;
      deepThinker: string;
      goalGetter: string;
      consistent: string;
      dedicated: string;
      perfectMonth: string;
    };
    descriptions: {
      firstSteps: string;
      habitBuilder: string;
      streakMaster: string;
      deepThinker: string;
      goalGetter: string;
      consistent: string;
      dedicated: string;
      perfectMonth: string;
    };
    sharing: {
      shareTitle: string;
      shareText: string;
      shareError: string;
      copySuccess: string;
      copyError: string;
    };
    accessibility: {
      achievementCard: string;
      lockedAchievement: string;
      unlockedAchievement: string;
      progressBar: string;
      categoryFilter: string;
      rarityBadge: string;
      searchInput: string;
      sortButton: string;
      filterButton: string;
      viewDetails: string;
    };

    trophyRoom: {
      totalTrophies: string;
      collected: string;
      completionRate: string;
      overallProgress: string;
      showingResults: string;
    };

    // Achievement names (78 achievements)
    achievementNames: {
      'loyalty-first-week': string;
      'loyalty-two-weeks-strong': string;
      'loyalty-three-weeks-committed': string;
      'loyalty-month-explorer': string;
      'loyalty-two-month-veteran': string;
      'loyalty-century-user': string;
      'loyalty-half-year-hero': string;
      'loyalty-year-legend': string;
      'loyalty-ultimate-veteran': string;
      'loyalty-master': string;
    };

    // Achievement requirements/descriptions (78 achievements)
    achievementRequirements: {
      'first-habit': string;
      'habit-builder': string;
      'century-club': string;
      'consistency-king': string;
      'century-streak': string;
      'streak-champion': string;
      'multi-tasker': string;
      'habit-legend': string;
      'first-journal': string;
      'deep-thinker': string;
      'journal-enthusiast': string;
      'grateful-heart': string;
      'gratitude-guru': string;
      'eternal-gratitude': string;
      'journal-streaker': string;
      'bonus-seeker': string;
      'first-star': string;
      'five-stars': string;
      'flame-achiever': string;
      'bonus-week': string;
      'crown-royalty': string;
      'golden-bonus-streak': string;
      'bonus-century': string;
      'star-beginner': string;
      'star-collector': string;
      'star-master': string;
      'star-champion': string;
      'star-legend': string;
      'flame-starter': string;
      'flame-accumulator': string;
      'flame-master': string;
      'flame-champion': string;
      'flame-legend': string;
      'crown-achiever': string;
      'crown-collector': string;
      'crown-master': string;
      'crown-champion': string;
      'crown-emperor': string;
      'first-goal': string;
      'goal-getter': string;
      'ambitious': string;
      'goal-champion': string;
      'progress-tracker': string;
      'mega-dreamer': string;
      'achievement-unlocked': string;
      'million-achiever': string;
      'weekly-warrior': string;
      'monthly-master': string;
      'hundred-days': string;
      'daily-visitor': string;
      'dedicated-user': string;
      'perfect-month': string;
      'triple-crown': string;
      'goal-achiever': string;
      'level-up': string;
      'selfrise-expert': string;
      'selfrise-master': string;
      'ultimate-selfrise-legend': string;
      'balance-master': string;
      'trophy-collector-basic': string;
      'trophy-collector-master': string;
      'lightning-start': string;
      'seven-wonder': string;
      'persistence-pays': string;
      'legendary-master': string;
      'loyalty-first-week': string;
      'loyalty-two-weeks-strong': string;
      'loyalty-three-weeks-committed': string;
      'loyalty-month-explorer': string;
      'loyalty-two-month-veteran': string;
      'loyalty-century-user': string;
      'loyalty-half-year-hero': string;
      'loyalty-year-legend': string;
      'loyalty-ultimate-veteran': string;
      'loyalty-master': string;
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
    appearance: string;
    theme: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    themeDescription: string;
    themeSystemDescription: string;
    lightMode: string;
    darkMode: string;
    systemAuto: string;
    systemAutoDescription: string;
    language: string;
    languageDescription: string;
    languageEnglish: string;
    languageGerman: string;
    languageSpanish: string;
    feedback: string;
    hapticFeedback: string;
    hapticFeedbackDescription: string;
    notifications: string;
    morningNotification: string;
    eveningNotification: string;
    notificationSettings: {
      errors: {
        loadFailed: string;
        permissionsTitle: string;
        permissionsMessage: string;
        permissionsFailed: string;
        settingsFailed: string;
        afternoonUpdateFailed: string;
        eveningUpdateFailed: string;
        afternoonTimeFailed: string;
        eveningTimeFailed: string;
      };
      buttons: {
        openSettings: string;
      };
    };
    habitAnalytics: string;
    individualHabitStats: string;
    account: string;
    login: string;
    register: string;
    logout: string;
    about: string;
    version: string;
    privacyPolicy: string;
    termsOfService: string;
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
    cancel: string;
    reset: string;
    success: string;
    errorTitle: string;
    resetting: string;
  };
  
  
  // Common
  common: {
    locale?: string;
    save: string;
    saving: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    create: string;
    update: string;
    confirm: string;
    confirmAction: string;
    loading: string | { default: string; levels: string; habits: string; progress: string; };
    error: string;
    success: string;
    retry: string;
    ok: string;
    done: string;
    back: string;
    next: string;
    skip: string;
    close: string;
    continue: string;
    yes: string;
    no: string;
    copy: string;
    share: string;
    startFresh: string;
    help: string;
    helpNotAvailable: string;
    tryAgain?: string;
    level?: string;
    totalXP?: string;
    achievements?: string;
    category?: string;
    rarity?: string;
    xpReward?: string;
    completed?: string;
    // Uppercase labels for celebration badges
    dayUppercase?: string;
    daysUppercase?: string;
    bonusUppercase?: string;
    bonusesUppercase?: string;
    levelUppercase?: string;
    createdLabel?: string;
    daysCount?: string;
    dates?: {
      today: string;
      yesterday: string;
      tomorrow: string;
      nextDay: string;
      lastDay: string;
    };
    modals: {
      errorTitle: string;
      confirmTitle: string;
      confirm: string;
      closeButton: string;
    };
    errors: {
      goals: {
        failedToSave: string;
        failedToDelete: string;
        failedToReorder: string;
        failedToAddProgress: string;
        failedToDeleteProgress: string;
        noProgressData: string;
      };
      habits: {
        failedToSave: string;
        failedToDelete: string;
        failedToUpdate: string;
        failedToReorder: string;
        failedToToggleCompletion: string;
        loadingHabits: string;
        activeHabits: string;
        inactiveHabits: string;
        noHabitsFound: string;
        createHabitsFirst: string;
      };
      gratitude: {
        failedToSave: string;
      };
      social: {
        failedToLoadHeroes: string;
      };
    };
    celebration: {
      general_announcement: string;
      modal: string;
      default_title: string;
      default_message: string;
    };
  };

  // Days of week
  days: {
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
    short: {
      monday: string;
      tuesday: string;
      wednesday: string;
      thursday: string;
      friday: string;
      saturday: string;
      sunday: string;
    };
    shortest: {
      monday: string;
      tuesday: string;
      wednesday: string;
      thursday: string;
      friday: string;
      saturday: string;
      sunday: string;
    };
  };

  // Global errors
  errors: {
    notFound: {
      title: string;
      message: string;
      goHome: string;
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
    done: {
      title: string;
      body: string;
      askTitleNamed: string;
      askBodyNamed: string;
      later: string;
      dayOneTitle: string;
      dayOneBodyReminders: string;
      dayOneBodyNoReminders: string;
      laterTitle: string;
      laterBodyNamed: string;
      laterBody: string;
      laterReminder: string;
      statXp: string;
      statLevel: string;
      statStreak: string;
      cta: string;
      learnMore: string;
    };
  };

  // Notifications
  notifications: {
    // First-launch pre-permission ("priming") screen, shown as the last step of the
    // onboarding gate before the OS prompt.
    priming: {
      title: string;
      message: string;
      allow: string;
      later: string;
    };
    disabled: string;
    enableTap: string;
    enablePrompt: string;
    settingsTap: string;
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
      label: string;
      short: string;
      gained: string;
      lost: string;
      total: string;
      loading: string;
      sources: {
        habit_completion: string;
        habit_bonus: string;
        journal_entry: string;
        journal_bonus: string;
        journal_bonus_milestone: string;
        goal_progress: string;
        goal_completion: string;
        goal_milestone: string;
        habit_streak_milestone: string;
        journal_streak_milestone: string;
        achievement_unlock: string;
        general_activity: string;
        daily_engagement: string;
        monthly_challenge: string;
        xp_multiplier_bonus: string;
        loyalty_milestone: string;
        daily_activity: string;
        inactive_user_return: string;
      };
      popup: {
        gained: string;
        lost: string;
        amount_label: string;
      };

      // XP Notification Component - Source Names (plural forms for display)
      xpNotification: {
        sources: {
          habits: string;
          journalEntries: string;
          journalMilestones: string;
          goals: string;
          goalProgress: string;
          goalMilestones: string;
          streaks: string;
          achievements: string;
          monthlyChallenges: string;
          multiplierBonuses: string;
          recommendations: string;
          activities: string;
        };
        sources_one: {
          habits: string;
          journalEntries: string;
          journalMilestones: string;
          goals: string;
          goalProgress: string;
          goalMilestones: string;
          streaks: string;
          achievements: string;
          monthlyChallenges: string;
          multiplierBonuses: string;
          recommendations: string;
          activities: string;
        };
        summaries: {
          habits: { one: string; other: string };
          journalEntries: { one: string; other: string };
          journalMilestones: { one: string; other: string };
          goalProgress: { one: string; other: string };
          goals: { one: string; other: string };
          goalMilestones: { one: string; other: string };
          streaks: { one: string; other: string };
          achievements: { one: string; other: string };
          monthlyChallenges: { one: string; other: string };
          multiplierBonuses: { one: string; other: string };
          activities: { one: string; other: string };
        };
        messages: {
          completed: string;
          balanced: string;
          reversed: string;
          updated: string;
          and: string;
        };
        announcements: {
          balanced: string;
          decreased: string;
          single: string;
          multipleSame: string;
          multipleMixed: string;
        };
        accessibility: {
          notification: string;
          amount: string;
          typeGained: string;
          typeLost: string;
          typeBalanced: string;
        };
        unit: string;
      };
    };
    progress: {
      xpToLevel: string;
      level: string;
      progress: string;
      to_next_level: string;
      xp_remaining: string;
      loading: string;
      levelProgressFull?: string;
      xpProgressText?: string;
      levelProgressCompact?: string;
      accessibility: {
        label: string;
        hint: string;
      };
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
        nextMilestone_one: string;
        nextMilestone_other: string;
        top: string;
      };
      current: string;
      next: string;
      milestone: string;
      rewards: string;
      title: string;
      description: string;
      overview: {
        currentBadge: string;
        xpRequiredSuffix: string;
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
    celebration: {
      level_up_announcement: string;
      level_up_modal: string;
      level_up_section_accessibility: string;
      level_badge_accessibility: string;
      level_title_accessibility: string;
      continue_button_accessibility: string;
      continue_button_hint: string;
      emoji: {
        daily_complete: string;
        streak_milestone: string;
        bonus_milestone: string;
        level_up: string;
      };
    };
    sources: {
      habit_completion: {
        icon_description: string;
      };
      habit_bonus: {
        icon_description: string;
      };
      journal_entry: {
        icon_description: string;
      };
      journal_bonus: {
        icon_description: string;
      };
      journal_bonus_milestone: {
        icon_description: string;
      };
      goal_progress: {
        icon_description: string;
      };
      goal_completion: {
        icon_description: string;
      };
      goal_milestone: {
        icon_description: string;
      };
      habit_streak_milestone: {
        icon_description: string;
      };
      journal_streak_milestone: {
        icon_description: string;
      };
      achievement_unlock: {
        icon_description: string;
      };
      weekly_challenge: {
        icon_description: string;
      };
      monthly_challenge: {
        icon_description: string;
      };
      general_activity: {
        icon_description: string;
      };
      xp_multiplier_bonus: {
        icon_description: string;
      };
      loyalty_milestone: {
        icon_description: string;
      };
      daily_activity: {
        icon_description: string;
      };
      inactive_user_return: {
        icon_description: string;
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
      activateButton: string;
      duration24h: string;

      // XP Multiplier Indicator
      harmonyStreak: string;
      harmonyStreakProgress: string;
      activeMultiplier: string;
      multiplierValue: string;
      progressSubtext: string;
      noMultiplier: string;

      // Activation Messages
      activatingMultiplier: string;
      multiplierActivatedMessage: string;
      activationFailed: string;
      unknownError: string;

      // Accessibility Labels
      activateMultiplierAccessibility: string;
      activateMultiplierHint: string;
      harmonyProgressAccessibility: string;

      // Modal Content
      achievementDescription: string;
      shareButton: string;
      shareAccessibility: string;


      // Countdown Timer
      timerAccessibility: string;
      noActiveMultiplier: string;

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

  // Tutorial System
  tutorial: {
    // Onboarding preferences gate (first launch: language, theme, notifications).
    // Everything else that lived here belonged to the 25-step tour and went with it.
    languageSetup: {
      title: string;
      subtitle: string;
      confirm: string;
    };
    themeSetup: {
      title: string;
      subtitle: string;
      light: string;
      dark: string;
      confirm: string;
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
    };
    allRules: string;
    howItWorksIntro: string;
    sections: {
      habits: string;
      journal: string;
      goals: string;
      progress: string;
    };
    habits: {
      scheduling: { title: string; content: string; };
      bonusConversion: { title: string; content: string; };
      makeupFunction: { title: string; content: string; };
    };
    journal: {
      selfRiseStreak: { title: string; content: string; };
      debtRecovery: { title: string; content: string; };
    };
    goals: {
      overview: { title: string; content: string; };
      predictions: { title: string; content: string; };
    };
    home: {
      recommendations: { title: string; content: string; };
      quickActions: { title: string; content: string; };
      xpSystem: { title: string; content: string; };
    };
    achievements: {
      // Removed standard gaming concepts - achievements are intuitive
    };
    challenges: {
      templates?: any; // Challenge templates are dynamic
      detail: {
        tabOverview: string;
        tabCalendar: string;
        tabTips: string;
        sectionDescription: string;
        sectionTimeline: string;
        labelDaysRemaining: string;
        labelActiveDays: string;
        labelTotalDays: string;
        sectionRequirements: string;
        sectionTips: string;
        sectionStrategy: string;
        sectionRewards: string;
        rewardDescription: string;
        completed: string;
      };
      starDifficulty: { title: string; content: string; };
    };
  };

  // Social features
  social: {
    // Share feature
    share?: {
      achievementUnlockedTitle: string;
    };
    // Phase 7: DailyHeroesSection
    dailyHeroes: {
      title: string;
      subtitle: string;
      loading: string;
      tryAgain: string;
      noHeroes: string;
      noHeroesSubtitle: string;
      footer: string;
      inspiring: string;
      daysActive: string;
      heroLevel?: string;
      today: string;
      yesterday: string;
      recent: string;
      heroAccessibilityLabel: string;
      loadError: string;
    };
    // Phase 8: LoyaltyCard
    loyalty: {
      loadingData: string;
      unavailableData: string;
      journeyTitle: string;
      activeDays: string;
      daysRemaining: string;
      maxReached: string;
      daysOfDedication: string;
      currentStreak: string;
      longestStreak: string;
      level: string;
    };
    quote: {
      title: string;
      copiedTitle: string;
      copiedMessage: string;
      copyError: string;
      copy: string;
      share: string;
      dailyInspiration: string;
      personalizedJourney: string;
      sharedFrom?: string;
    };
    achievements: {
      shareSuccessTitle: string;
      shareSuccessMessage: string;
      shareError: string;
      copiedTitle: string;
      copiedMessage: string;
      shareAchievementTitle: string;
      shareAchievementDescription: string;
      copyClipboardTitle: string;
      copyClipboardDescription: string;
    };
    achievements_filters: {
      allCategories: string;
      habitsCategory: string;
      journalCategory: string;
      goalsCategory: string;
      consistencyCategory: string;
      masteryCategory: string;
      specialCategory: string;
      categoryLabel: string;
      rarityLabel: string;
      recentLabel: string;
      alphabeticalLabel: string;
      sortByLabel: string;
      unlockedOnlyLabel: string;
      allRarities: string;
      commonRarity: string;
      rareRarity: string;
      epicRarity: string;
      legendaryRarity: string;
    };
    // Achievement Filters
    filterLabels: {
      category: string;
      rarity: string;
      sortBy: string;
    };
    // Trophy combinations
    combinations: {
      collections: string;
      completed: string;
      earned: string;
      collection: string;
      rate: string;
    };
    // Achievement states
    states: {
      new: string;
      keepGrowing: string;
      level: string;
    };
    // Achievement History
    history: {
      newBadge: string;
      emptyTitle: string;
      recentVictories: string;
      latestAchievements_one: string;
      latestAchievements_other: string;
      moreAchievements: string;
    };
    // Achievement Tooltip
    tooltip: {
      completed: string;
      progressAndRequirements: string;
      requirement: string;
      currentProgress: string;
      nextSteps: string;
      smartTips: string;
    };
    // Achievement Detail Modal
    detail: {
      category: string;
      rarity: string;
      xpReward: string;
    };
    // Trophy Room
    trophyRoom: {
      title: string;
      subtitle: string;
      qualitySection: string;
      categoryProgress: string;
    };
    // Share Achievement Modal
    shareModal: {
      title: string;
      subtitle: string;
      preparing: string;
      messagePreview: string;
      sharingOptions: string;
      privacyProtected: string;
      privacyDescription: string;
      loadError: string;
    };
    achievements_trophies: {
      habitMastery: string;
      journalMastery: string;
      goalMastery: string;
      legendaryCollector: string;
      epicCollector: string;
      universalBeginning: string;
      consistencyMaster: string;
      timeMaster: string;
    };
    trophy_combinations: {
      title: string;
      subtitle: string;
      collectionsCompleted: string;
      bonusXPEarned: string;
      collectionRate: string;
      collectionComplete: string;
      completedProgress: string;
      moreToUnlock: string;
      collections: {
        'habits-master': string;
        'journal-sage': string;
        'goal-champion': string;
        'legendary-collector': string;
        'epic-hunter': string;
        'first-steps': string;
        'consistency-king': string;
        'time-master': string;
      };
    };
    loyalty_progress: {
      keepGrowing: string;
      level: string;
      loadingData: string;
      unavailableData: string;
      journeyTitle: string;
      activeDays: string;
      progressNext: string;
      daysRemaining: string;
      maximumReached: string;
      daysOfDedication: string;
      currentStreak: string;
      longestStreak: string;
      motivation: {
        oneDay: string;
        fewDays: string;
        withinReach: string;
        building: string;
        continuing: string;
      };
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
    days: {
      monday: string;
      tuesday: string;
      wednesday: string;
      thursday: string;
      friday: string;
      saturday: string;
      sunday: string;
    };
  };

  // Challenges
  challenges: {
    guidance?: Record<string, string>;
  };

  // Gratitude/Journal
  gratitude: {
    daily: {
      title: string;
    };
    export: {
      title: string;
      textFormat: string;
      jsonFormat: string;
      exporting: string;
    };
    edit: {
      title: string;
    };
    bonus: {
      label: string;
    };
  };


  // Accessibility labels
  accessibility: {
    activateMultiplier: string;
    achievementGrid: string;
    closeAchievementDetails: string;
    shareAchievement: string;
    shareYourAchievement: string;
    continueWithMultiplier: string;
    multiplierCelebration: string;
    getNewQuote: string;
    copyQuoteToClipboard: string;
    shareQuote: string;
    viewAllLevels: string;
    refreshDailyHeroes: string;
    closeSharingModal: string;
    closeHelp: string;
    particleEffects?: string;
    hints: {
      openLevelOverview: string;
      doubleTapShowHelp: string;
      tapForInspiration: string;
    };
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
