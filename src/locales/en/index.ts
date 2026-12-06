import { TranslationKeys } from '../../types/i18n';

const en: TranslationKeys = {
  // Navigation
  tabs: {
    home: 'Home',
    habits: 'Habits',
    journal: 'My Journal',
    goals: 'Goals',
    achievements: 'Achievements',
    settings: 'Settings',
  },
  
  // Home screen
  home: {
    forYou: {
      title: 'For you',
      write: 'Write it down',
      another: 'Another suggestion',
      position: '{{index}} of {{count}}',
    },
    insights: {
      title: 'Insights',
      period_one: 'Last week',
      period_other: 'Last {{count}} weeks',
      trendUp_one: 'Up {{count}} point',
      trendUp_other: 'Up {{count}} points',
      trendUpText: 'You complete more of what you plan than in the two weeks before.',
      strongest: 'Strongest habit',
      strongestText: '{{name}} — {{rate}} % of what you planned.',
      focus: 'Worth a look',
      focusText: '{{name}} is at {{rate}} %. A lighter schedule might help.',
    },
    stats: {
      title: 'Your habits',
      periodDays_one: '{{count}} day',
      periodDays_other: '{{count}} days',
      periodYear: 'Year',
      sameAsWeek: 'Same as the week before',
      betterThanWeek_one: '{{count}} point better than the week before',
      betterThanWeek_other: '{{count}} points better than the week before',
      lowerThanWeek_one: '{{count}} point lower than the week before',
      lowerThanWeek_other: '{{count}} points lower than the week before',
      sameAsDays: 'Same as the {{days}} days before',
      betterThanDays_one: '{{count}} point better than the {{days}} days before',
      betterThanDays_other: '{{count}} points better than the {{days}} days before',
      lowerThanDays_one: '{{count}} point lower than the {{days}} days before',
      lowerThanDays_other: '{{count}} points lower than the {{days}} days before',
      completed: 'Completed',
      ofPlanned: '{{done}} of {{planned}}',
      bonusCount_one: '{{count}} bonus',
      bonusCount_other: '{{count}} bonus',
      restDay: 'Nothing planned',
      activeDays_one: '{{active}} of {{count}} day active',
      activeDays_other: '{{active}} of {{count}} days active',
      less: 'Less',
      more: 'More',
    },
    journalCard: {
      frozen: 'Streak frozen',
      warming: 'Warming up…',
      entriesToday: '{{count}} of {{goal}} entries today',
      writeEntry: 'Write an entry',
    },
    hero: {
      encouragement: {
        allDone: 'All done for today. Be proud of yourself.',
        freshStart: 'A fresh start. Pick one small step.',
        remaining_one: 'One more to go. You’ve got this.',
        remaining_other: '{{count}} more to go. You’ve got this.',
      },
      habitsDone_one: '{{done}} of {{count}} habit done',
      habitsDone_other: '{{done}} of {{count}} habits done',
      arcHint: 'Tap or slide along the arc',
      markerDone: 'Done today',
      markerOpen: 'Still to do',
      xpToday: '+{{xp}} XP today',
      xpTodayLost: '−{{xp}} XP today',
      nothingPlanned: 'Nothing planned today. Enjoy the free day.',
    },
    subline: 'One small step a day.',
    greeting: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
    },
    title: 'Welcome Back!',
    journalStreak: 'My Journal Streak',
    habitStatistics: 'Habit Statistics',
    weeklyProgress: 'Weekly Progress',
    monthlyProgress: 'Monthly Progress',
    dayDetail: 'Day Detail',
    // Streak display
    day: 'day',
    days: 'days',
    frozen: 'frozen',
    streakActive: 'Streak active',
    startToday: 'Start today',
    bestStreak: 'Best',
    canRecover: 'Recover with ad',
    streakFrozen: 'Streak Frozen - Warm Up to Continue ❄️🔥',
    streakFrozenTap_one: '❄️ Streak Frozen: {{count}} day - Tap to warm up',
    streakFrozenTap_other: '❄️ Streak Frozen: {{count}} days - Tap to warm up',
    // Streak visualization  
    recentActivity: 'Recent Activity',
    completed: 'Completed',
    bonus: 'Bonus',
    today: 'Today',
    // Streak history graph
    journalHistory: 'My Journal History',
    last30Days: 'Last 30 days - entries per day',
    todayCount: 'Today',
    peakDay: 'Peak Day',
    completeDays: 'Complete',
    bonusDays: 'Bonus',
    // Habit Statistics Dashboard
    habitStats: {
      weeklyChart: 'Weekly Habit Completion',
      monthlyOverview: 'Monthly Overview',
      performanceIndicators: 'Performance',
      trendAnalysis: 'Trends - Habits',
      totalHabits: 'Total Habits',
      activeHabits: 'Active Habits',
      completedToday: 'Completed Today',
      weeklyAverage: 'Weekly Average',
      monthlyAverage: 'Monthly Average',
      bestDay: 'Best day',
      improvingTrend: 'Improving trend',
      decliningTrend: 'Declining trend',
      steadyProgress: 'Steady progress',
      noData: 'No habit data available',
      chartToggle: 'View',
      week: 'Week',
      month: 'Month',
    },
    // Habit Performance Indicators
    habitPerformance: {
      noHabitsDescription: 'Add habits to see performance indicators',
      vsLastWeek: 'vs. {{percent}}% last week',
      thisWeek: 'This Week',
      buildingHabit: '{{name}} (building)',
      monthlyFocus: '{{month}} Focus',
    },
    // Habit Trend Analysis
    habitTrends: {
      noDataDescription: 'Complete habits for a few weeks to see trend analysis',
      overallProgress: '🚀 Overall Progress',
      improvedByPercent: 'Improved by {{percent}}% over 4 weeks. Keep it up!',
      needsAttention: '⚠️ Needs Attention',
      droppedByPercent: 'Dropped by {{percent}}% recently. Review your routine.',
      steadyProgress: '📈 Steady Progress',
      consistencyStable: 'Consistency stable at {{percent}}% average.',
      buildingNewHabits: '🌱 Building New Habits',
      newHabitsProgress: '{{completions}} across {{habits}}! Great start!',
      newHabitsCompletions_one: '{{count}} completion',
      newHabitsCompletions_other: '{{count}} completions',
      newHabitsCount_one: '{{count}} new habit',
      newHabitsCount_other: '{{count}} new habits',
      earlyMomentum: '🚀 Early Momentum',
      earlyMomentumDescription: '{{percent}}% average completion rate in building habits. You\'re establishing strong patterns!',
      starPerformer: '🏆 Star Performer',
      streakChampions: '🔥 Streak Champions',
      streakChampionsDescription_one: '{{count}} habit with 7+ day streaks!',
      streakChampionsDescription_other: '{{count}} habits with 7+ day streaks!',
      excellentWeek: '🎯 Excellent Week',
      excellentWeekDescription: '{{percent}}% completion this week. Amazing!',
      last4Weeks: 'Last 4 weeks',
    },
    // Monthly Habit Overview
    monthlyOverview: {
      title: 'Past 30 Days',
      activeDays: '{{active}}/{{total}} active days',
      perActiveDay: 'per active day',
      dailyProgress: 'Daily Progress (Past 30 Days)',
      topPerformer: '🏆 Top Performer',
      needsFocus: '💪 Needs Focus',
      greatMonth: 'Great month! Keep up the excellent work.',
      reviewHabits: 'Consider reviewing your habits and goals.',
      noDataDescription: 'Add some habits to see your monthly overview',
    },
    // XP Multiplier Section
    xpMultiplier: {
      sectionTitle: '⚡ XP Multiplier',
      activeTitle: '{{multiplier}}x XP Active! {{time}}',
      harmonyReward: 'Harmony Streak Reward',
      multiplierActive: 'Multiplier Active',
      activeDescription: 'All XP gains are multiplied by {{multiplier}} while this multiplier is active',
      harmonyStreak: 'Harmony Streak: {{current}}/7',
      readyToActivate: 'Ready to activate 2x XP!',
      moreDays_one: '{{count}} more day for 2x XP',
      moreDays_other: '{{count}} more days for 2x XP',
      activateButton: 'Activate 2x XP',
      timeRemaining: {
        hoursMinutes: '({{hours}}h {{minutes}}m remaining)',
        hoursOnly: '({{hours}}h remaining)',
        minutesOnly: '({{minutes}}m remaining)',
        secondsOnly: '({{seconds}}s remaining)',
      },
    },
    // Monthly 30 Day Chart
    monthly30Day: {
      title30: 'Past 30 Days Completion',
      titleCustom: 'Past {{days}} Days Completion',
      completionRate: '{{completed}}/{{total}} ({{percent}}%)',
      bonus: '{{count}} bonus',
      completed: 'Completed',
      missed: 'Missed',
      bonusLabel: 'Bonus',
    },
    // Weekly Habit Chart
    weeklyChart: {
      title7: 'Past 7 Days Completion',
      titleCustom: 'Past {{days}} Days Completion',
      completionRate: '{{completed}}/{{total}} ({{percent}}%)',
      bonus: '{{count}} bonus',
      completed: 'Completed',
      missed: 'Missed',
      bonusLabel: 'Bonus',
    },
    // Quick Actions
    quickActionsTitle: 'Quick Actions',
    quickActions: {
      addHabit: 'Add habit',
      gratitude: 'Gratitude',
      selfPraise: 'Self-praise',
      addGoal: 'Add goal',
    },
    // Yearly Habit Overview
    yearlyOverview: {
      title365: 'Past 365 Days Overview',
      titleCustom: 'Past {{days}} Days Overview',
      activeDays: '{{active}}/{{total}} active days',
      yearlyAverage: 'Yearly Average',
      dailyAverage: 'Daily Average',
      perActiveDay: 'per active day',
      excellentYear: '🔥 Excellent Year',
      excellentYearDescription: 'Outstanding yearly performance! Keep it up.',
      roomForImprovement: '📈 Room for Improvement',
      noDataDescription: 'Add some habits to see your yearly overview',
      loading: 'Loading yearly statistics...',
    },
    // Habit Stats Dashboard
    habitStatsDashboard: {
      week: 'Week',
      month: 'Month',
      year: 'Year',
    },
    // Premium Trophy Icon
    premiumTrophy: {
      label: 'Trophies',
    },
    // Streak sharing
    shareStreak: 'Share My Streak',
    shareSubtitle: 'Show off your journal journey!',
    sharePreview: 'Message Preview',
    copyText: 'Copy Text',
    shareNow: 'Share Now',
    sharing: 'Sharing...',
    shareTitle: 'My Journal Streak',
    shareStreakText: 'I\'m on a {{current}}-day journaling streak! 🔥',
    shareBestStreak: 'My best streak: {{best}} days',
    shareBadges: 'Achievements',
    shareAppPromo: '#Journaling #SelfRise #PersonalGrowth',
    copiedToClipboard: 'Copied to clipboard!',
    shareError: 'Failed to share. Please try again.',
    copyError: 'Failed to copy. Please try again.',
    // Daily Quote
    dailyQuote: 'Daily inspiration',
    quoteCategories: {
      motivation: 'Motivation',
      gratitude: 'Gratitude',
      habits: 'Habits',
      goals: 'Goals',
      achievement: 'Achievement',
      level: 'Level',
      streak: 'Streak',
      consistency: 'Consistency',
      growth: 'Growth',
    },
    // Personalized Recommendations
    recommendations: 'For You',
    noRecommendations: 'Great job! You\'re on track with everything.',
    journalPrompt: 'Try this prompt',
    // Recommendation Card Content
    recommendationCards: {
      habits: {
        adjustSchedule: {
          title: 'Adjust schedule',
          description: '{{habitName}} showing {{completionRate}}% completion. Consider reducing frequency.',
          action: 'Adjust schedule',
        },
        levelUp: {
          title: 'Level up',
          description: 'You\'re crushing {{habitName}} at {{completionRate}}%! Ready for a new challenge?',
          action: 'Add a challenge',
        },
        addNewHabit: {
          title: 'Add a new habit',
          description: 'You\'re doing great with existing habits! {{successfulDays}} are your strongest days.',
          action: 'Create habit',
        },
      },
      journal: {
        buildStreak: {
          title: 'Build your streak',
          description: 'Regular journaling builds mindfulness. Start with just 3 entries today.',
          prompt: 'What made you smile today?',
        },
        onFire: {
          title: 'You’re on fire!',
          description: 'Your journaling consistency is impressive. Keep the momentum!',
          prompt: 'Reflect on how journaling has impacted your mindset this week.',
        },
        trySelfPraise: {
          title: 'Try self-praise',
          description: 'Balance gratitude with self-recognition. What did you do well today?',
          prompt: 'What personal quality helped you succeed today?',
        },
      },
      goals: {
        startProgress: {
          title: 'Start making progress',
          description: '{{goalTitle}} needs attention. Start making some progress!',
          action: 'Log progress',
        },
        almostThere: {
          title: 'Almost there!',
          description: '{{goalTitle}} is {{progressPercent}}% complete. Push to finish!',
          action: 'Final push',
        },
        timelineCheck: {
          title: 'Timeline check',
          description_one: '{{goalTitle}} may need timeline adjustment. {{count}} day remaining.',
          description_other: '{{goalTitle}} may need timeline adjustment. {{count}} days remaining.',
          action: 'Adjust timeline',
        },
        setNewGoal: {
          title: 'Set a new goal',
          description: 'Goals provide direction and motivation. What would you like to achieve?',
          action: 'Create goal',
        },
      },
    },
    // Home Customization
    customization: {
      hint: 'Drag to change the order. Your day always stays on top.',
      title: 'Customize Home',
      components: 'Home Components',
      componentsDescription: 'Choose which sections to show on your home screen',
      order: 'Position {{order}}',
      actions: 'Actions',
      resetToDefaults: 'Reset to defaults',
      resetTitle: 'Reset Home Layout',
      resetMessage: 'This will restore the default home screen layout. Are you sure?',
      errors: {
        visibilityFailed: 'Your change to Home wasn’t saved.',
      },
      componentNames: {
        xpProgressBar: 'XP Progress',
        xpMultiplier: 'XP Multiplier',
        journalStreak: 'Journal streak',
        quickActions: 'Quick actions',
        recommendations: 'Recommendations',
        streakHistory: 'Streak History',
        habitStats: 'Habit Statistics',
        habitPerformance: 'Performance',
        habitTrends: 'Trends',
        monthlyChallenges: 'Monthly challenge',
      },
    },
    // Today's Habits
    todayHabits: 'Today’s habits',
    // Screen labels
    streakHistoryLoading: 'Loading...',
    // Level Progress
    yourProgress: 'Your Progress',
    currentLevelSummary: 'You\'re currently level {{currentLevel}} out of 100 levels',
    keepEarningXp: 'Keep earning XP to unlock higher levels!',
    // Habit Feedback Messages (from habitCalculations.ts)
    habitFeedback: {
      buildingMomentum: {
        title: '🌱 Building Momentum',
        description: 'Great start with {{habitName}}! Keep going to establish the pattern.',
      },
      excellentEarlyProgress: {
        title: '🚀 Excellent Early Progress',
        description: '{{completionRate}}% completion! You\'re building a strong foundation.',
      },
      goodEarlyPattern: {
        title: '📈 Good Early Pattern',
        description: '{{completionRate}}% completion. You\'re on the right track!',
      },
      earlyLearningPhase: {
        title: '💪 Early Learning Phase',
        description: '{{completionRate}}% completion. Every step counts in building habits!',
      },
      exceptionalPerformance: {
        title: '⭐ Exceptional Performance',
        description: '{{completionRate}}% completion rate! Your dedication to {{habitName}} is extraordinary.',
      },
      outstandingPerformance: {
        title: '🏆 Outstanding Performance',
        description: '{{completionRate}}% completion with bonus effort. Excellent consistency!',
      },
      strongConsistency: {
        title: '✅ Strong Consistency',
        description: '{{completionRate}}% completion rate. Well done maintaining {{habitName}}!',
      },
      steadyProgress: {
        title: '📊 Steady Progress',
        description: '{{completionRate}}% completion. Consider small adjustments to improve consistency.',
      },
      focusOpportunity: {
        title: '💪 Focus Opportunity',
        description: '{{completionRate}}% completion for {{habitName}}. Try breaking it into smaller steps.',
      },
      progressTracking: {
        title: '📈 Progress Tracking',
        description: '{{completionRate}}% completion rate.',
      },
    },
  },

  // Levels & Navigation screens
  screens: {
    levelOverview: 'Level Overview',
    levelsLoading: 'Loading levels...',
    goBack: 'Go back',
    howItWorks: 'How SelfRise Works',
    backNavigation: 'Home',
    habitStats: {
      activeHabits: 'Active Habits',
      inactiveHabits: 'Inactive Habits',
      noHabitsFound: 'No habits found',
      noHabitsSubtext: 'Create some habits first to view their statistics',
    },
    goalStats: {
      loading: 'Loading...',
    },
    trophyRoom: {
      title: 'Trophy Room',
    },
  },

  // Common labels
  common: {
    locale: 'en-US',
    ok: 'OK',
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving...',
    edit: 'Edit',
    delete: 'Delete',
    retry: 'Retry',
    tryAgain: 'Try again',
    add: 'Add',
    create: 'Create',
    update: 'Update',
    confirm: 'Confirm',
    confirmAction: 'Confirm action',
    error: 'Error',
    success: 'Success',
    done: 'Done',
    back: 'Back',
    next: 'Next',
    skip: 'Skip',
    close: 'Close',
    continue: 'Continue',
    yes: 'Yes',
    no: 'No',
    copy: 'Copy',
    share: 'Share',
    startFresh: 'Start fresh',
    level: 'Level',
    totalXP: 'Total XP',
    achievements: 'Achievements',
    category: 'Category',
    rarity: 'Rarity',
    xpReward: 'XP Reward',
    // Uppercase labels for celebration badges
    dayUppercase: 'DAY',
    daysUppercase: 'DAYS',
    bonusUppercase: 'BONUS',
    bonusesUppercase: 'BONUSES',
    levelUppercase: 'LEVEL',
    createdLabel: 'Created',
    daysCount: '{{count}} days',
    completed: '{{completed}} of {{total}} completed',
    loading: {
      default: 'Loading...',
      levels: 'Loading levels...',
      habits: 'Loading habits...',
      progress: 'Loading progress...',
    },
    dates: {
      today: 'Today',
      yesterday: 'Yesterday',
      tomorrow: 'Tomorrow',
      nextDay: 'Next {{dayName}}',
      lastDay: 'Last {{dayName}}',
    },
    modals: {
      errorTitle: 'Error',
      confirmTitle: 'Confirm Action',
      confirm: 'Confirm',
      closeButton: 'Close',
    },
    errors: {
      goals: {
        failedToSave: 'Failed to save goal',
        failedToDelete: 'Failed to delete goal',
        failedToReorder: 'Failed to reorder goals',
        failedToAddProgress: 'Failed to add progress',
        failedToDeleteProgress: 'Failed to delete progress',
        noProgressData: 'No progress data yet. Add some progress to see statistics.',
      },
      habits: {
        failedToSave: 'Failed to save habit',
        failedToDelete: 'Failed to delete habit',
        failedToUpdate: 'Failed to update habit',
        failedToReorder: 'Failed to reorder habits',
        failedToToggleCompletion: 'Failed to toggle completion',
        loadingHabits: 'Loading habits...',
        activeHabits: 'Active Habits',
        inactiveHabits: 'Inactive Habits',
        noHabitsFound: 'No habits found',
        createHabitsFirst: 'Create some habits first to view their statistics',
      },
      gratitude: {
        failedToSave: 'Your entry wasn’t saved. What you wrote is still there.',
      },
      social: {
        failedToLoadHeroes: 'Failed to load daily heroes',
      },
    },
    celebration: {
      general_announcement: 'Congratulations on your achievement!',
      modal: 'Achievement celebration',
      default_title: 'Congratulations!',
      default_message: 'Great job!',
    },
    help: 'Help',
    helpNotAvailable: 'Help information not available for this feature.',
  },

  // Global errors
  errors: {
    notFound: {
      title: 'Oops!',
      message: 'This screen does not exist.',
      goHome: 'Go to home screen!',
    },
    database: {
      title: 'Something went wrong',
      message: 'SelfRise couldn\'t open its local database. Your data is safe on this device — the app just needs another try to load it.',
      retry: 'Try again',
      hint: 'If this keeps happening, restart the app or free up storage space on your device.',
    },
  },

  // UI Labels
  ui: {
    dismiss: 'Dismiss',
    retrying: 'Trying again…',
    continue: 'Continue',
    next: 'Next',
    edit: 'Edit',
    delete: 'Delete',
    retry: 'Retry',
    dragToReorder: 'Drag to reorder',
    // Tutorial Completion
  },

  // Habits screen
  habits: {
    // New look (migration E5)
    list: {
      subline: 'Small steps, kept.',
      week: 'This week',
      doneOf_one: '{{count}} of {{total}} done',
      doneOf_other: '{{count}} of {{total}} done',
      bonusSection: 'Bonus — not on today’s plan',
      bonusHint: 'Check one for bonus XP — or to make up a missed day this week.',
      pausedFor_zero: 'Paused today — never counted as missed',
      pausedFor_one: 'Paused for {{count}} day — never counted as missed',
      pausedFor_other: 'Paused for {{count}} days — never counted as missed',
      resume: 'Resume',
      makeupCovers: 'Make-up · covers {{day}}',
      more: 'More',
    },
    schedule: {
      everyDay: 'Every day',
      weekdays: 'Weekdays',
      weekends: 'Weekends',
    },
    actions: {
      calendarStats: 'Calendar & stats',
      pause: 'Pause',
    },
    // New look (migration E6)
    detail: {
      currentStreak: 'Current streak',
      bestStreak: 'Best streak',
      rate: 'Completion',
      previousMonth: 'Previous month',
      nextMonth: 'Next month',
      tapHint: 'Tap a day to see what happened',
    },
    dayStatus: {
      done: 'Done',
      makeup: 'Make-up — covers {{day}}',
      covered: 'Missed — made up on {{day}}',
      bonus: 'Bonus — an extra day',
      paused: 'Paused — never counted as missed',
      planned: 'Scheduled',
      todayOpen: 'Today — still open',
      none: 'Not planned',
    },
    composer: {
      title: 'New habit',
      editTitle: 'Edit habit',
      placeholder: 'What will you do?',
      previewName: 'Your new habit',
      ideas: 'Start from an idea',
      create: 'Create habit',
    },
    reorderMode: {
      hint: 'Hold a handle and drag. The new order shows on every screen.',
    },
    colors: {
      red: 'Red',
      blue: 'Blue',
      green: 'Green',
      yellow: 'Yellow',
      purple: 'Purple',
      orange: 'Orange',
      pink: 'Pink',
      teal: 'Teal',
    },
    title: 'My Habits',
    addHabit: 'Add Habit',
    editHabit: 'Edit Habit',
    deleteHabit: 'Delete Habit',
    activeHabits: 'Active Habits',
    inactiveHabits: 'Inactive Habits',
    addNewHabit: 'Add New Habit',
    done: 'Done',
    reorder: 'Reorder',
    bonus: 'Bonus',
    scheduled: 'Scheduled',
    habitName: 'Habit Name',
    habitNamePlaceholder: 'Enter habit name...',
    selectColor: 'Select Color',
    selectIcon: 'Select Icon',
    scheduledDays: 'Scheduled Days',
    markCompleted: 'Mark as Completed',
    accessibility: {
      markComplete: 'Mark habit as complete',
      markIncomplete: 'Mark habit as incomplete',
    },
    viewCalendar: 'View Calendar',
    confirmDelete: 'Confirm Delete',
    deleteMessage: 'Are you sure you want to delete this habit? This action cannot be undone.',
    cancel: 'Cancel',
    delete: 'Delete',
    save: 'Save',
    form: {
      name: 'Habit Name',
      namePlaceholder: 'Enter habit name...',
      color: 'Select Color',
      icon: 'Select Icon',
      scheduledDays: 'Scheduled Days',
      description: 'Description (Optional)',
      descriptionPlaceholder: 'Add a description for your habit...',
      errors: {
        nameRequired: 'Habit name is required',
        nameTooShort: 'Habit name must be at least 2 characters',
        nameTooLong: 'Habit name must be less than 50 characters',
        daysRequired: 'Please select at least one day',
        descriptionTooLong: 'Description must be less than 200 characters',
        submitFailed: 'Failed to save habit. Please try again.',
      },
    },
    emptyStateWithCompletion: {
      title: 'No habits created yet',
      subtitle: 'Tap + to add your first habit.',
    },
    emptyStateTracker: {
      title: 'No active habits',
      subtitle: 'Create your first habit to start tracking!',
    },
    stats: {
      activeHabits: 'Active Habits',
    },
    calendar: {
      legendScheduled: 'Scheduled',
      legendCompleted: 'Completed',
      legendMissed: 'Missed',
      legendMakeup: 'Makeup',
      bonus: 'Bonus',
      legendPaused: 'Paused',
    },
    // Habit list summary
    days: 'Days',
    // Error messages
    errors: {
      failedToSave: 'Failed to save habit',
      failedToDelete: 'Failed to delete habit',
      failedToUpdate: 'Failed to update habit',
      failedToReorder: 'Failed to reorder habits',
      failedToToggle: 'Failed to toggle completion',
    },
  },

  // Journal screen
  journal: {
    calendar: {
      legendComplete: '{{goal}}+ entries',
      legendBonus: 'Bonus day',
      legendPartial: 'Started',
      legendPaid: 'Saved with an ad',
      paidDay: 'Frozen day — saved with an ad, the streak went on',
    },
    historyPage: {
      previousDay: 'Previous day',
      nextDay: 'Next day',
      clearSearch: 'Clear search',
    },
    subline: 'Three good things a day.',
    write: {
      gratitudeHint: 'Something good today',
      selfPraiseHint: 'Something you did well',
    },
    bonusRoad: {
      title: 'Bonus road',
      toNext_one: '{{count}} more to',
      toNext_other: '{{count}} more to',
      allCollected: 'Every milestone of the day collected.',
    },
    entryCount_one: '{{count}} entry',
    entryCount_other: '{{count}} entries',
    writingLocked: 'Writing opens again once your streak is warm.',
    composer: {
      anotherPrompt: 'Another prompt',
    },
    quote: {
      another: 'Another quote',
    },
    iconNames: {
      star: 'star',
      flame: 'flame',
      crown: 'crown',
    },
    streakDaysUnit_one: 'day',
    streakDaysUnit_other: 'days',
    streakMoment: {
      overline: 'Journal streak',
      days_one: '{{count}} day in a row',
      days_other: '{{count}} days in a row',
    },
    title: 'My Journal',
    addGratitude: 'Add Gratitude',
    addGratitudeButton: '+ Add Gratitude',
    addSelfPraiseButton: '+ Add Self-Praise',
    gratitudePlaceholder: 'What are you grateful for today?',
    minimumRequired: 'Write at least 3 entries to maintain your streak',
    // Empty state — this is where the journal now teaches itself. The retired
    // tutorial spent two steps explaining this screen; nothing else does.
    // A rule ("write at least 3") means nothing to someone who does not yet
    // know what the screen is for, so lead with the invitation.
    empty: {
      title: 'What went well today?',
      body: 'Write down three small things you are grateful for, or something you did well. It takes a minute — and three a day keeps your streak alive.',
    },
    bonusGratitude: 'Bonus entry',
    currentStreak: 'Current streak',
    longestStreak: 'Longest streak',
    frozenStreak: 'Frozen streak',
    history: 'History',
    statistics: 'Statistics',
    // Daily Progress Display
    progress: {
      title: 'Today\'s Journal Progress',
      complete: 'Complete ✓',
      bonusAmazing: 'Every extra entry is a bonus.',
      dailyComplete: 'Today’s three are done — your streak grows.',
      entriesNeeded_one: '{{count}} more entry needed',
      entriesNeeded_other: '{{count}} more entries needed',
    },
    // --- BONUS MILESTONE SYSTEM ---
    // Bonus count milestones: 1st, 5th, 10th bonus entries
    bonusMilestone1_title: 'First Bonus Entry!',
    bonusMilestone1_text: 'Amazing! You\'ve written your first bonus entry today! Keep going!',
    bonusMilestone5_title: 'Fifth Bonus Entry!',
    bonusMilestone5_text: 'Incredible! You\'ve written 5 bonus entries today. You\'re on fire!',
    bonusMilestone10_title: 'Tenth Bonus Entry!',
    bonusMilestone10_text: 'Legendary! You\'ve written 10 bonus entries today. You are a journaling champion!',
    // Pro hlavní 'SelfRise Streak'
    streakMilestone_generic_title: 'Another Milestone!',
    streakMilestone_generic_text: 'Congratulations on reaching {{days}} days in a row!',
    streakMilestone7_title: 'One Week Strong!',
    streakMilestone7_text: '7 days in a row! You\'re building momentum and forming a powerful habit. Keep it going!',
    streakMilestone14_title: 'Two Weeks Strong!',
    streakMilestone14_text: '14 days of dedication! You\'re proving to yourself that consistency is possible. Keep the momentum going!',
    streakMilestone21_title: 'A Habit is Forming!',
    streakMilestone21_text: '21 days in a row! You\'re building a strong habit of positive self-reflection. Keep going!',
    streakMilestone30_title: 'One Month Strong!',
    streakMilestone30_text: '30 days in a row! A whole month of noticing the good in your life. That is real commitment.',
    streakMilestone100_title: 'Welcome to the 100 Club!',
    streakMilestone100_text: 'One hundred days of consistency. This is a lifestyle now. You are a huge inspiration!',
    streakMilestone365_title: 'One Year of Self-Growth!',
    streakMilestone365_text: 'Incredible. A whole year of discipline and positive thinking. Look back at the huge journey you\'ve traveled.',
    streakMilestone1000_title: 'LEGENDARY!',
    streakMilestone1000_text: '1000 days. You have reached a goal that proves incredible willpower. You are a SelfRise legend.',
    streakLost: {
      title: 'Streak Lost',
      message: 'Your streak has been broken. What would you like to do?',
      reset: 'Reset Streak',
      recover: 'Recover with Ad',
    },
    
    // Celebration announcements for accessibility
    celebration: {
      daily_complete_announcement: 'Congratulations! You have completed your daily journal practice!',
      streak_milestone_announcement: 'Amazing! You have reached a {{days}} day streak milestone!',
      bonus_milestone_announcement: 'Excellent! You have completed {{count}} bonus journal entries!',
      epic_crown_announcement: 'Legendary achievement! You have reached the ultimate 10th bonus milestone with royal crown celebration!',
      daily_complete_modal: 'Daily journal completion celebration',
      streak_milestone_modal: '{{days}} day streak milestone celebration',
      bonus_milestone_modal: '{{count}} bonus entries celebration',
      epic_crown_modal: 'Epic royal crown celebration for 10th bonus milestone achievement',
      streak_badge_accessibility: '{{days}} day streak achievement badge',
      bonus_badge_accessibility: '{{count}} bonus {{#eq count 1}}entry{{else}}entries{{/eq}} achievement badge',
      // Fallback strings for CelebrationModal (when i18n keys are missing)
      daily_complete_title: 'Congratulations! 🎉',
      daily_complete_message: 'You\'ve completed your daily journal practice!',
      level_up_title: 'Level Up! 🎉',
      level_up_message: 'Congratulations on reaching a new level!',
      default_title: 'Congratulations!',
      default_message: 'Great job!',
      xp_earned: 'XP Earned',
      rewards_title: 'New Rewards:',
      milestone_suffix: ' Milestone!',
      unlocked_prefix: 'You\'ve unlocked',
      milestone_first: 'First',
      milestone_fifth: 'Fifth',
      milestone_tenth: 'Tenth',
    },

    // Export functionality
    export: {
      title: 'Journal Export - {{format}} Format',
      truncated: '[Content truncated for display]',
      error: 'Failed to export journal data',
      modalTitle: 'Export Journal',
      description: 'Export your journal entries and statistics. The data will be displayed in a popup for you to copy and save.',
      textFormat: 'Text Format',
      textFormatDescription: 'Human-readable format perfect for sharing and reading',
      jsonFormat: 'JSON Format',
      jsonFormatDescription: 'Structured data format for backup or technical use',
      exporting: 'Exporting your journal...',
      formatText: 'Text',
      formatJson: 'JSON',
      content: {
        title: 'My Journal Export',
        generatedOn: 'Generated on',
        statistics: 'STATISTICS',
        totalEntries: 'Total entries',
        activeDays: 'Active days',
        averagePerDay: 'Average per day',
        currentStreak: 'Current streak',
        longestStreak: 'Longest streak',
        journalEntries: 'JOURNAL ENTRIES',
        bonus: 'BONUS',
      },
    },

    // Error messages
    errors: {
      searchFailed: 'Search didn’t work this time.',
      deleteFailed: 'The entry wasn’t deleted. It’s still in your journal.',
    },

    // Journal UI text
    searchPlaceholder: 'Search journal entries...',
    editPlaceholder: 'Edit your journal entry...',
    historyTitle: 'Journal history',
    today: 'Today',
    searchResults_one: 'Found {{count}} result for "{{term}}"',
    searchResults_other: 'Found {{count}} results for "{{term}}"',
    noSearchResults: 'No results found for "{{term}}"',
    emptySearch: 'No journal entries match your search.',
    emptyHistory: 'No journal entries for {{date}}.',
    loadingStats: 'Loading statistics...',

    // Delete confirmation
    deleteConfirm: {
      title: 'Delete journal entry',
      message: 'Are you sure you want to delete this {{type}} entry? This action cannot be undone.',
      gratitude: 'gratitude',
      selfPraise: 'self-praise',
    },

    // Journal stats
    stats: {
      milestoneStar: '4th entry of a day',
      milestoneFlame: '8th entry of a day',
      milestoneCrown: '13th entry of a day',
      lastDays_one: 'Last {{count}} day',
      lastDays_other: 'Last {{count}} days',
      chartAtGoal: 'of {{total}} days at the daily goal',
      chartAvg: '{{avg}} entries a day on average',
      chartHint: 'Tap or slide across the bars',
      dailyGoal: 'Daily goal',
      title: 'Journal statistics',
      totalEntries: 'Total entries',
      allTime: 'All time',
      activeDays: 'Active days',
      daysWithEntries_one: '{{count}} day with entries',
      daysWithEntries_other: '{{count}} days with entries',
      currentStreak: 'Current streak',
      dailyAverage: 'Daily average',
      entriesPerDay: 'entries per active day',
      milestoneBadges: 'Milestone badges',
      bestStreak_one: 'Best streak: {{count}} day',
      bestStreak_other: 'Best streak: {{count}} days',
      startToday: 'Start your streak today!',
      personalBest: 'Personal best!',
      best_one: 'Best: {{count}} day',
      best_other: 'Best: {{count}} days',
      motivationTitle: 'Keep going!',
      motivationNoStreak: "Every journey begins with a single step. Start your journaling streak today!",
      motivationDay1: "Great start! One day down, many more to go. Keep up the momentum!",
      motivationDays: "Amazing {{days}}-day streak! You're building a powerful habit.",
      entryTypes: 'Entry types',
    },

    // Gratitude Input Component
    input: {
      // Header titles
      addGratitudeTitle: 'Add gratitude',
      addSelfPraiseTitle: 'Add self-praise',

      // Entry type labels (used in list and edit modal)
      typeGratitude: 'Gratitude',
      typeSelfPraise: 'Self-praise',

      // Error messages
      emptyError: 'Write a few words first.',
      minLengthError: 'Write at least {{min}} characters.',
      frozenStreakError_one: 'Your streak is frozen for {{count}} day. Warm it up on the Home screen first, then continue journaling! 🔥',
      frozenStreakError_other: 'Your streak is frozen for {{count}} days. Warm it up on the Home screen first, then continue journaling! 🔥',

      // Fallback placeholder
      defaultPlaceholder: 'What are you grateful for today?',
      // Optional suffix for bonus entries
      optional: '(optional)',

      // Gratitude placeholders (rotating)
      gratitudePlaceholders: [
        'What made you smile today?',
        'Who are you thankful for right now?',
        'What small thing brought you joy?',
        'What beautiful thing did you see today?',
        'What skill are you grateful to have?',
        'What part of your day are you most thankful for?',
        'What is something you\'re looking forward to?',
        'What food are you grateful for today?',
        'What song made your day better?',
        'What simple pleasure did you enjoy?',
      ],

      // Self-praise placeholders (rotating)
      selfPraisePlaceholders: [
        'What challenge did you overcome today?',
        'What\'s one thing you did well today?',
        'What did you do today that you\'re proud of?',
        'How did you take a step towards your goals?',
        'What good decision did you make?',
        'When were you disciplined today?',
        'How did you show kindness to yourself?',
        'What did you learn today?',
        'What effort are you proud of, regardless of the outcome?',
        'What did you do today that was just for you?',
      ],
    },

    // Warm-up modals
    warmUp: {
      frozenMessage_zero: 'All ads watched — your streak is warming up.',
      title: 'Warm up your streak',
      frozenDays: 'Frozen Days',
      frozenMessage_one: 'Your streak is frozen. One short ad warms it up again.',
      frozenMessage_other: 'Your streak is frozen. {{count}} short ads — one for each missed day — warm it up again.',
      streakWarmedUp: 'Streak warmed up! Go to Journal and continue your journey! ✨',
      warmingUp: 'Warming up: {{current}}/{{total}} 🔥',
      warmingProgress: 'Warming Progress',
      adsProgress: '{{watched}}/{{total}} ads',
      loadingAd: 'Loading Ad...',
      warmUpComplete: 'Warm-up complete',
      warmUpButton: 'Warm up ({{current}}/{{total}})',
      infoText: 'First warm up your frozen streak by watching ads. After your streak is warmed up, you can write journal entries normally without watching more ads.',

      adFailed: {
        title: 'Ad Failed',
        message: 'Failed to load ad. Please try again.',
        ok: 'OK',
      },

      error: {
        title: 'Error',
        message: 'Something went wrong. Please try again.',
        ok: 'OK',
      },

      confirmation: {
        title: 'Watch Ad to Warm Up Streak',
        message: 'This would show a real advertisement. Continue with ad simulation?',
        cancel: 'Cancel',
        confirm: 'Watch Ad',
      },

      startFresh: {
        title: 'Start fresh?',
        message: 'This will permanently reset your current streak to 0. You can start fresh without warming up your frozen streak. This action cannot be undone.',
      },

      modals: {
        success: {
          title: 'Success!',
          message: 'Operation completed successfully.',
          button: 'OK',
        },
        error: {
          title: 'Error',
          message: 'Something went wrong. Please try again.',
          button: 'OK',
        },
        confirmation: {
          title: 'Confirmation',
          message: 'Are you sure you want to continue?',
          confirm: 'Confirm',
          cancel: 'Cancel',
        },
        issue: {
          title: 'Issue Detected',
          message: 'There seems to be an issue. Choose how to proceed.',
          primaryAction: 'Try Again',
          secondaryAction: 'Quick Warm Up',
        },
        quickWarmUp: {
          title: 'Quick Warm Up',
          message: 'This will warm up your frozen streak without watching ads. Your streak will continue normally. Continue?',
          confirm: 'Warm Up',
          cancel: 'Cancel',
        },
      },
    },

    // Streak rescue modals
    rescue: {
      congratulations: {
        title: '🎉 Streak Rescued!',
        message: 'Congratulations! Your streak has been successfully rescued. You can now write journal entries normally.',
        continue: 'Continue',
      },
      autoFixed: {
        title: 'Streak Rescued!',
        message: 'Your streak has been successfully rescued! There was a technical issue but we fixed it automatically.',
      },
      issueResolved: {
        title: 'Issue Resolved',
        message: 'We apologize for the technical issue. Your streak has been successfully rescued and you can now continue writing entries normally.',
      },
      noDebt: {
        title: 'No Debt',
        message: 'Your streak appears to be already rescued. Refreshing your streak data...',
      },
      technicalIssue: {
        title: 'Technical Issue',
        message: 'You watched all required ads but we encountered a technical issue. Your streak rescue is complete, please restart the app if needed.',
      },
      technicalIssueRetry: {
        title: 'Technical Issue',
        message: 'We encountered a technical issue while completing your streak rescue (attempt {{attempt}}/2). Please try again.',
      },
      criticalError: {
        title: 'Critical Error',
        message: 'We encountered a critical technical issue. Please restart the app. Your data is safe.',
      },
      resetFailed: {
        title: 'Reset Failed',
        message: 'Your streak wasn’t reset. Nothing has changed.',
      },
      adDismissed: {
        title: 'Ad Not Completed',
        message: 'The ad didn’t finish, so this day is still frozen.',
      },
      adLoadFailed: {
        title: 'Ad Not Available',
        message: 'No ad is available right now. Your streak stays frozen and safe.',
      },
      adError: {
        title: 'Ad Error',
        message: 'Something stopped the ad. Your streak stays frozen and safe.',
      },
    },

    // Fallback messages
    fallback: {
      success: 'Success!',
      operationComplete: 'Operation completed successfully.',
      error: 'Error',
      errorMessage: 'Something went wrong. Please try again.',
      congratulations: '🎉 Congratulations!',
      debtCleared: 'Your debt has been cleared successfully!',
    },
  },
  
  // Goals screen
  goals: {
    kind: {
      count: 'Count up',
      countHint: 'Add as you go — books, money, hours',
      measure: 'Measure',
      measureHint: 'Log a reading — weight, balance, time',
    },
    composer: {
      start: 'Start',
      now: 'Now',
      title: 'New goal',
      create: 'Create goal',
      previewTitle: 'Your new goal',
      paceHint: 'That’s about {{amount}} {{unit}} a week',
      ideas: 'Start from an idea',
      deadline: 'Deadline',
      presetMonths_one: '{{count}} month',
      presetMonths_other: '{{count}} months',
      presetYear: 'End of year',
      presetPick: 'Pick a date',
      inDays_zero: 'today',
      inDays_one: 'tomorrow',
      inDays_other: 'in {{count}} days',
    },
    detail: {
      neededPerWeek: '{{amount}} a week needed',
      yourPerWeek: '{{amount}} a week so far',
      finish: 'At this pace: {{date}}',
      paceTitle: 'You vs. the plan',
      plan: 'Plan',
      you: 'You',
      chartHint: 'Tap or slide along the line',
      milestones: 'Milestones',
      reached: 'reached {{date}}',
    },
    errors: {
      entryDeleteFailed: 'The entry wasn’t deleted. It’s still in the goal’s history.',
      saveFailed: 'The goal wasn’t saved. Try again.',
      logFailed: 'The progress wasn’t saved. The goal stays as it was.',
      undoFailed: 'The entry couldn’t be undone. It stays in the goal’s history.',
      deleteFailed: 'The goal wasn’t deleted. Nothing was lost.',
      reorderFailed: 'The new order wasn’t saved.',
    },
    subline: 'Big things, one step at a time.',
    pace: {
      onPace: 'On pace',
      ahead_one: '{{count}} day ahead',
      ahead_other: '{{count}} days ahead',
      behind_one: '{{count}} day behind',
      behind_other: '{{count}} days behind',
      overdue: 'Deadline passed',
      daysLeft_zero: 'Due today',
      daysLeft_one: '{{count}} day left',
      daysLeft_other: '{{count}} days left',
    },
    card: {
      by: 'by {{date}}',
      noDeadline: 'No deadline',
      other: 'Other',
    },
    log: {
      logReading: 'Log a reading',
      reading: 'Today’s reading',
      readingRequired: 'Enter today’s reading.',
      otherDate: 'Other date',
      undo: 'Undo',
      logged: '{{amount}} logged',
      milestone: '{{percent}} % — milestone reached',
      noXpLeft: 'Saved. XP for this goal returns tomorrow.',
    },
    deadlines: {
      next_zero: 'Next: {{title}} today',
      next_one: 'Next: {{title}} tomorrow',
      next_other: 'Next: {{title}} in {{count}} days',
    },
    title: 'My goals',
    addGoal: 'Add goal',
    editGoal: 'Edit goal',
    deleteGoal: 'Delete goal',
    noGoals: 'No goals yet. Start by creating your first goal!',
    // Shown when every goal is gone — after onboarding this is a rare state,
    // so it points at the templates rather than repeating the obvious.
    noGoalsHint: 'Tap + to pick a ready-made goal, or write your own.',

    // Error states
    error: 'Error',
    goalNotFound: 'Goal not found',
    goalTitleLabel: 'Goal Title',
    goalTitlePlaceholder: 'Enter your goal...',
    unitLabel: 'Unit',
    unitPlaceholder: 'e.g., $, kg, hours...',
    targetValueLabel: 'Target Value',
    addProgressButton: 'Add Progress',
    progressValue: 'Progress Value',
    progressNote: 'Note',
    progressNotePlaceholder: 'Add a note about your progress...',
    completed: 'Completed',
    progressLabel: 'Progress',
    confirmDelete: 'Confirm Delete',
    deleteMessage: 'Are you sure you want to delete this goal? This action cannot be undone.',
    cancel: 'Cancel',
    delete: 'Delete',
    save: 'Save',
    selectTargetDate: 'Select Target Date',
    
    // Step-by-step date selection
    selectYear: 'Select Year',
    selectMonth: 'Select Month', 
    selectDay: 'Select Day',
    
    // Goal Analytics
    useTemplate: 'Use Template',
    stats: {
      overview: 'Overview',
      trends: 'Trends',
      predictions: 'Predictions',
      sectionStatistics: 'Statistics',
      labelEntries: 'Entries',
      labelDaysActive: 'Days Active',
      labelAvgDaily: 'Avg Daily',
      labelTimelineStatus: 'Timeline Status',
      sectionPredictions: 'Predictions',
      labelEstimatedCompletion: 'Estimated Completion:',
    },
    
    form: {
      title: 'Goal Title',
      description: 'Description (optional)',
      unit: 'Unit',
      targetValue: 'Target value',
      category: 'Category',
      targetDate: 'Target Date (Recommended)',
      targetDateHint: 'Tap to open step-by-step date selector',
      targetDatePlaceholder: 'Select target date (optional)',
      placeholders: {
        title: 'Enter your goal title...',
        description: 'Describe your goal in more detail...',
        unit: 'e.g., $, kg, hours, books...',
        targetValue: '100',
        targetDate: 'YYYY-MM-DD',
      },
      errors: {
        startRequired: 'Enter where you are now — it has to differ from the target.',
        targetRequiredMeasure: 'Enter the value you want to reach (0 is fine).',
        titleRequired: 'Goal title is required',
        titleTooShort: 'Goal title must be at least 2 characters',
        titleTooLong: 'Goal title must be less than 100 characters',
        unitRequired: 'Unit is required',
        unitTooLong: 'Unit must be less than 20 characters',
        targetValueRequired: 'Target value must be greater than 0',
        targetValueTooLarge: 'This number is too large',
        descriptionTooLong: 'Description must be less than 300 characters',
        submitFailed: 'Failed to save goal. Please try again.',
        pastDate: 'Selected date cannot be in the past',
      },
    },
    
    progress: {
      addProgress: 'Add progress',
      progressHistory: 'Progress history',
      noProgress: 'No progress entries yet',
      confirmDelete: 'Delete progress entry',
      deleteMessage: 'Are you sure you want to delete this progress entry? This action cannot be undone.',
      form: {
        progressType: 'Progress Type',
        value: 'Value',
        note: 'Note (Optional)',
        date: 'Date',
        preview: 'Preview',
        submit: 'Add progress',
        placeholders: {
          value: '0',
          note: 'Add a note about your progress...',
          date: 'YYYY-MM-DD',
        },
        types: {
          add: 'Add',
          subtract: 'Subtract',
          set: 'Set to',
        },
        errors: {
          valueRequired: 'Value must be greater than 0',
          valueTooLarge: 'This number is too large',
          noteTooLong: 'Note must be less than 200 characters',
          invalidDate: 'Enter the date as YYYY-MM-DD',
          futureDate: 'The date can’t be in the future',
          submitFailed: 'Failed to add progress. Please try again.',
        },
      },
    },

    details: {
      predictions: 'Completion Predictions',
    },

    categories: {
      personal: 'Personal',
      health: 'Health',
      learning: 'Learning',
      career: 'Career',
      financial: 'Financial',
      other: 'Other',
    },
    
    // Goal Categories
    category: {
      health: 'Health',
      financial: 'Financial',
      learning: 'Learning',
      career: 'Career',
      personal: 'Personal',
      other: 'Other',
    },
    
    // Goal Templates
    templates: {
      title: 'Goal Templates',
      searchPlaceholder: 'Search templates...',
      footerText: 'Select a template to get started quickly with pre-filled goal details.',
      all: 'All',
      target: 'Target',
      noTemplates: 'No templates found matching your search.',
      
      // Health Templates
      loseWeight: 'Lose Weight',
      loseWeightDescription: 'Set a target weight loss goal with healthy progress tracking.',
      
      // Financial Templates
      saveMoney: 'Save Money',
      saveMoneyDescription: 'Build your savings with a specific target amount.',
      payDebt: 'Pay Off Debt',
      payDebtDescription: 'Track progress toward eliminating debt completely.',
      
      // Learning Templates
      readBooks: 'Read Books',
      readBooksDescription: 'Set a goal to read a specific number of books this year.',
      learnLanguage: 'Learn Language',
      learnLanguageDescription: 'Track hours spent learning a new language.',
      onlineCourse: 'Complete Online Course',
      onlineCourseDescription: 'Finish lessons or modules in an online course.',
      
      // Career Templates
      jobApplications: 'Job Applications',
      jobApplicationsDescription: 'Track the number of job applications submitted.',
      networking: 'Professional Networking',
      networkingDescription: 'Build your professional network with new connections.',
      
      // Personal Templates
      meditation: 'Daily Meditation',
      meditationDescription: 'Track minutes spent in daily meditation practice.',
      
      // Other Templates
      artProjects: 'Art Projects',
      artProjectsDescription: 'Complete creative art projects throughout the year.',
      cookingRecipes: 'Try New Recipes',
      cookingRecipesDescription: 'Expand your cooking skills by trying new recipes.',
    },

    // Measurement units used by goal templates.
    // These are WRITTEN INTO the goal when it is created, so they must be in the
    // user's language — they used to be hardcoded English in GoalTemplatesModal,
    // which gave German users "12 books" and savings goals in dollars.
    // `currency` is the only locale-dependent symbol; `kg` is metric everywhere.
    units: {
      kg: 'kg',
      currency: '$',
      books: 'books',
      hours: 'hours',
      lessons: 'lessons',
      applications: 'applications',
      connections: 'connections',
      minutes: 'minutes',
      projects: 'projects',
      recipes: 'recipes',
    },

    // Goal Dashboard
    dashboard: {
      overview: 'Overview',
      activeGoals: 'Active goals',
      completedGoals: 'Completed goals',
      completionRate: 'Completion Rate',
      onTrack: 'On pace',
      deadlines: 'Deadlines',
      overdue: 'Overdue',
      dueThisWeek: 'Due This Week',
      dueThisMonth: 'Due This Month',
      behindSchedule: 'Behind Schedule',
      categories: 'Categories',
      active: 'Active',
      completed: 'Completed',
      completion: 'Completion',
      quickActions: 'Quick Actions',
      complete: 'Complete',
      // Timeline Status
      wayAhead: 'Way Ahead',
      ahead: 'Ahead',
      behind: 'Behind',
      wayBehind: 'Way Behind',
    },

    // Goal Sections
    sections: {
      activeGoals: 'Active goals',
      completedGoals: 'Completed goals',
      otherGoals: 'Other Goals',
    },

    // Goal Screen Actions
    actions: {
      reorder: 'Reorder',
      done: 'Done',
    },

    // Goal Status
    status: {
      active: 'Active',
      paused: 'Paused',
      archived: 'Archived',
    },

    // Goal Details
    detailsCard: {
      title: 'Goal Details',
      status: 'Status:',
      progress: 'Progress:',
      category: 'Category:',
      targetDate: 'Target Date:',
      target: 'Target',
      completion: 'Completion',
    },

    // Goal Analytics
    analysis: {
      progressTrend: 'Progress Trend',
      progressChart: 'Progress Chart',
      statistics: 'Statistics',
      insights: 'Insights',
      totalEntries: 'Total Entries',
      currentProgress: 'Current Progress',
      avgDaily: 'Avg Daily',
      noData: 'No progress data available for analysis.',
      recentProgress: 'Recent Progress',
      positiveProgress: 'Great progress! Average daily increase of {{rate}}%.',
      negativeProgress: 'Progress has declined by {{rate}}% daily. Consider reviewing your approach.',
      upwardTrend: 'Your recent progress shows an upward trend. Keep it up!',
      downwardTrend: 'Recent progress is declining. Time to refocus on your goal.',
      completionPrediction: 'At this rate, you\'ll complete your goal in {{days}} days.',
    },
    
    // Goal Predictions
    predictions: {
      title: 'Goal Completion Predictions',
      methods: 'Prediction Methods',
      insights: 'Insights',
      estimatedDate: 'Estimated Date',
      daysRemaining: 'Days Remaining',
      confidence: 'Confidence',
      high: 'High',
      medium: 'Medium',
      low: 'Low',
      basicMethod: 'Basic Estimate',
      linearMethod: 'Linear Progression',
      trendMethod: 'Recent Trend',
      targetMethod: 'Target Date',
      acceleratedMethod: 'Accelerated Progress',
      noDataTitle: 'Insufficient Data',
      noDataDescription: 'Add more progress entries to get accurate predictions.',
      highConfidenceTitle: 'High Confidence Prediction',
      highConfidenceDescription: 'Based on {{method}}, you\'ll complete your goal on {{date}} with {{confidence}}% confidence.',
      inconsistentTitle: 'Inconsistent Predictions',
      inconsistentDescription: 'Predictions vary by {{difference}} days. Consider adding more progress data.',
      behindScheduleTitle: 'Behind Schedule',
      behindScheduleDescription: 'You\'re {{days}} days behind your target date. Consider increasing your progress rate.',
      aheadScheduleTitle: 'Ahead of Schedule',
      aheadScheduleDescription: 'Great job! You\'re {{days}} days ahead of your target date.',
      increaseRateTitle: 'Increase Progress Rate',
      increaseRateDescription: 'You need {{required}} {{unit}} daily vs. your current {{current}} {{unit}} daily to meet your target.',
    },
    
    // Goal Sharing
    sharing: {
      title: 'Share Goal',
      shareOptions: 'Share Options',
      copyOptions: 'Copy Options',
      quickSummary: 'Quick Summary',
      quickSummaryDescription: 'Share a brief overview of your goal progress.',
      detailedReport: 'Detailed Report',
      detailedReportDescription: 'Share comprehensive progress details and insights.',
      dataExport: 'Data Export',
      dataExportDescription: 'Export goal data in JSON format for backup or analysis.',
      copyToClipboard: 'Copy Summary',
      copyToClipboardDescription: 'Copy goal summary to your clipboard.',
      copyDetailed: 'Copy Detailed',
      copyDetailedDescription: 'Copy detailed progress report to clipboard.',
      copyJson: 'Copy JSON',
      copyJsonDescription: 'Copy goal data in JSON format to clipboard.',
      footerText: 'Share your progress with others or export your data for backup.',
      complete: 'Complete',
      summary: 'Goal: {{title}}\nProgress: {{completion}}% ({{current}}/{{target}} {{unit}})\nDays Active: {{daysActive}}\nAverage Daily: {{averageDaily}} {{unit}}',
      progressEntry: '{{date}}: {{type}} {{value}} {{unit}} - {{note}}',
      noNote: 'No note',
      onTrack: '✅ On track to meet target date',
      estimatedCompletion: '📅 Estimated completion: {{date}}',
      noRecentProgress: 'No recent progress entries.',
      noInsights: 'No insights available.',
      detailedReportTemplate: 'GOAL PROGRESS REPORT\n\n{{summary}}\n\nRECENT PROGRESS:\n{{recentProgress}}\n\nINSIGHTS:\n{{insights}}',
      summaryTitle: 'Goal Summary: {{title}}',
      detailedTitle: 'Goal Report: {{title}}',
      jsonTitle: 'Goal Data: {{title}}',
      exportError: 'Failed to export goal data. Please try again.',
      copied: 'Content copied to clipboard!',
      copyError: 'Failed to copy content. Please try again.',
    },

    // Goal Completion Modal
    completion: {
      doneIn_one: 'reached in {{count}} day',
      doneIn_other: 'reached in {{count}} days',
      continue: 'Continue',
      title: 'Goal Completed!',
      bonus: 'Goal Completion Bonus',
      statusComplete: 'Complete',
      statusCompleted: 'Completed',
      message1: 'Congratulations! You\'ve achieved your goal!',
      message2: 'Amazing work! Goal completed successfully!',
      message3: 'Fantastic! You\'ve reached your target!',
      message4: 'Well done! Your dedication paid off!',
      message5: 'Excellent! Another goal conquered!',
    },

    // Target Date Confirmation Modal
    targetDateConfirmation: {
      title: 'Add Target Date?',
      message: 'A goal without a date is just a dream. Setting a target date will help you stay motivated and on track.',
      addDate: 'Add Date',
      continueWithout: 'Continue Without Date',
    },

    // No progress data messages
    noProgressStats: 'No progress data yet. Add some progress to see statistics.',
    noProgressPredictions: 'No progress data yet. Add some progress to see predictions.',
  },

  // Monthly Challenge
  monthlyChallenge: {
    // Section title
    title: 'Monthly Challenge',

    // The Home card (E17, new look) — the card's states before its challenge (L-7)
    card: {
      overline: '{{month}} challenge',
      count: '{{done}} of {{target}}',
      day: 'Day {{day}} of {{days}}',
      done: 'Done',
      loadingLabel: 'Loading this month’s challenge',
      preparingTitle: 'Your challenge is on its way',
      preparingText: 'It’s being put together from your recent activity and shows up here by itself.',
      errorTitle: 'This month’s challenge didn’t load',
      errorText: 'Your progress is safe. Try again in a moment.',
      retry: 'Try again',
      retrying: 'Loading…',
    },
    // The detail — one page grown out of the card (E17, R-36)
    detail: {
      daysLeft_one: 'Last day',
      daysLeft_other: '{{count}} days left',
      done: 'Done',
      pace: {
        done: 'Done. The rest of the month is yours.',
        onTrack_one: 'You’re on track. {{left}} more in {{count}} day.',
        onTrack_other: 'You’re on track. {{left}} more in {{count}} days.',
        behind_one: 'A little behind. {{left}} more in {{count}} day — about {{perDay}} a day gets you there.',
        behind_other: 'A little behind. {{left}} more in {{count}} days — about {{perDay}} a day gets you there.',
        out_one: 'The full challenge is out of reach this month. {{toKeep}} more in {{count}} day keeps your star level.',
        out_other: 'The full challenge is out of reach this month. {{toKeep}} more in {{count}} days keeps your star level.',
        outSafe: 'The full challenge is out of reach this month, but your star level is safe.',
        outFar: 'The full challenge is out of reach this month. Every day you add still counts.',
        inARow_one: 'Keep it going: {{count}} more day in a row.',
        inARow_other: 'Keep it going: {{count}} more days in a row.',
        level: 'Now {{now}}. The goal is {{target}}.',
      },
      requirements: 'What it takes',
      milestone: '{{percent}} % · +{{xp}} XP',
      reached: 'reached',
      calendar: 'Your month',
      less: 'Less',
      more: 'More',
      reward: 'What you earn',
      earned: 'What you earned',
      starChallenge_one: '{{count}}-star challenge',
      starChallenge_other: '{{count}}-star challenge',
      streak_one: '{{count}} month in a row · +{{percent}} %',
      streak_other: '{{count}} months in a row · +{{percent}} %',
      streakHint: 'Finish two months in a row for a bonus.',
      levelRises_one: 'Finish it and your {{category}} level rises to {{count}} star.',
      levelRises_other: 'Finish it and your {{category}} level rises to {{count}} stars.',
      topLevel: 'You are at the top level. Hold it.',
      warmUp: 'A warm-up challenge, made easy on purpose. It does not raise your star level.',
      starUp: 'Your {{category}} level: {{stars}}-star · {{name}}',
      levels: 'Your challenge levels',
      categoryName: {
        habits: 'Habits',
        journal: 'Journal',
        goals: 'Goals',
        consistency: 'Consistency',
      },
    },

    // States
    loading: 'Loading challenge...',
    preparing: '🗓️ Preparing your monthly challenge...',
    noActiveChallenge: 'No active challenge',
    challengePreparing: '⏳ Challenge preparing',
    errorLoading: 'Error loading challenge',
    failedToLoad: 'Failed to load monthly challenge',
    retry: 'Retry',

    // Actions
    view: 'View',
    close: 'Close',
    awesome: 'Awesome!',
    continueJourney: 'Continue Journey',

    // Labels
    complete: 'complete',
    completePercentage: 'Complete',
    daysLeft: 'Days Left',
    daysLeftCompact: 'd left',
    level: 'Level',
    difficulty: 'Difficulty',
    difficultyLabel: 'Difficulty',
    activeDays: 'Active Days',
    maxXP: 'Max XP',
    milestones: 'Milestones',
    requirements: 'Requirements',

    // Milestone celebration modal
    milestone: {
      title: '{{milestone}}% Milestone Reached!',
      xpBonus: 'Milestone Bonus',
      motivation_25: 'Great start! You\'ve completed a quarter of your challenge. Keep building momentum!',
      motivation_50: 'Halfway there! You\'re showing real dedication. The finish line is in sight!',
      motivation_75: 'Almost there! Just a little more effort and you\'ll complete the entire challenge!',
      accessibility: '{{milestone}} percent milestone reached for {{title}}',
    },

    // Warm-Up Challenge (for users with < 14 days of activity)
    warmUpPrefix: 'Warm-Up',
    warmUpDescription: 'This is your introduction to monthly challenges! We\'ve made it extra achievable to help you build confidence.',

    // Categories
    categories: {
      habits: 'HABITS',
      journal: 'JOURNAL',
      goals: 'GOALS',
      consistency: 'CONSISTENCY',
      mastery: 'MASTERY',
      special: 'SPECIAL',
    },

    // Requirement tooltips for complex tracking keys
    requirementTooltips: {
      balance_score: 'Measures how evenly you use all app features (habits, journal, goals). Use all features regularly to increase your score.',
    },

    // Calendar
    calendar: {
      title: 'Monthly Progress Calendar',
      dailyProgress: 'Daily Progress',
      weeklyBreakdown: 'Weekly Breakdown',
      week: 'Week {{number}}',
      noActivity: 'No Activity (<10%)',
      someActivity: 'Some Activity (10-50%)',
      goodProgress: 'Good Progress (51-90%)',
      perfectDay: 'Perfect Day (91%+)',
      weekDays: {
        mon: 'Mon',
        tue: 'Tue',
        wed: 'Wed',
        thu: 'Thu',
        fri: 'Fri',
        sat: 'Sat',
        sun: 'Sun',
      },
      active: 'active',
      some: 'some',
      good: 'good',
      perfect: 'perfect',
    },

    // Progress
    monthlyProgress: 'Monthly Progress',
    monthStreak: 'Month Streak',
    yourChallengeLevels: 'Your Challenge Levels',

    // Completion
    monthComplete: '✓ Month Complete',
    completed: 'Monthly Challenge Completed! 🎉',
    endsDate: 'Ends: {{date}}',

    // Fallback challenge (shown when generation has issues)
    fallback: {
      titlePrefix: '🔧 Fallback',
      descriptionSuffix: '⚠️ This is a simplified challenge due to generation issues.',
    },

    // Star rarity
    rarity: {
      common: 'Common',
      rare: 'Rare',
      epic: 'Epic',
      legendary: 'Legendary',
      master: 'Master',
      unknown: 'Unknown',
    },

    // Star level names
    starLevels: {
      novice: 'Novice',
      explorer: 'Explorer',
      challenger: 'Challenger',
      expert: 'Expert',
      master: 'Master',
    },

    // Star level change modal
    starChange: {
      promotionTitle: 'Star Level Up!',
      demotionTitle: 'Star Level Changed',
      promotionMotivation: 'Your dedication paid off! Higher stars mean tougher challenges and bigger rewards next month.',
      demotionMotivation: 'Don\'t worry! Next month is a fresh start. Focus on consistency and you\'ll climb back up.',
      buttonPromotion: 'Awesome!',
      buttonDemotion: 'Let\'s go!',
      reason: {
        doubleFail: 'Two consecutive challenges below 70% completion.',
        warmupPenalty: 'Three consecutive warm-up challenges triggered a star adjustment.',
        default: 'Your star level has been adjusted based on recent performance.',
      },
      accessibility: {
        promotion: 'Star level increased to {{stars}} stars, {{level}} rank, in {{category}} category',
        demotion: 'Star level decreased to {{stars}} stars, {{level}} rank, in {{category}} category',
      },
    },

    // Completion modal
    completionModal: {
      subtitle: 'Monthly Challenge',
      finalResults: 'Final Results',

      titles: {
        perfect: 'Perfect Completion!',
        outstanding: 'Outstanding Achievement!',
        great: 'Great Progress!',
        completed: 'Challenge Completed!',
        progress: 'Month Progress!',
      },

      messages: {
        perfect: 'Incredible! You\'ve achieved perfect completion on this {{rarity}} {{category}} challenge. Your dedication is truly inspiring!',
        outstanding: 'Amazing work! You\'ve nearly mastered this {{rarity}} {{category}} challenge with outstanding consistency.',
        great: 'Excellent progress! You\'ve shown great commitment to this {{rarity}} {{category}} challenge this month.',
        completed: 'Well done! You\'ve successfully completed this {{rarity}} {{category}} challenge and earned your rewards.',
        progress: 'Good effort! You\'ve made meaningful progress on this {{rarity}} {{category}} challenge this month.',
      },

      progressStats: {
        requirements: 'Requirements',
        activeDays: 'Active Days',
        milestones: 'Milestones',
      },

      rewards: {
        title: 'XP Rewards Earned',
        baseXP: 'Base Challenge XP',
        streakBonus: 'Monthly Streak Bonus 🔥',
        totalEarned: 'Total XP Earned',
      },

      starProgression: {
        title: 'Star Level Progression! 🌟',
        previous: 'Previous',
        newLevel: 'New Level',
        description: 'Your next monthly challenge will be more challenging with higher XP rewards!',
      },

      streak: {
        title: 'Monthly Streak 🔥',
        month_one: 'Month',
        month_other: 'Months',
        description: 'Keep up the momentum! Each consecutive month increases your streak bonuses.',
      },

      nextMonth: {
        title: 'Ready for Next Month?',
        description: 'Your next challenge will be generated automatically on the 1st.',
        descriptionWithLevel: 'Your next challenge will be generated automatically on the 1st. With your new star level, expect a greater challenge and bigger rewards!',
        continue: 'Continue',
      },
    },

    // Failure modal (month ended without completion)
    failureModal: {
      title: 'Challenge Ended',
      subtitle: 'Monthly Challenge',

      messages: {
        partial: 'You reached {{percentage}}% on this {{category}} challenge. Almost there — keep pushing next month!',
        failure: 'You reached {{percentage}}% on this {{category}} challenge. Don\'t give up — every month is a fresh start!',
      },

      progressStats: {
        completion: 'Completion',
        requirements: 'Requirements Met',
        activeDays: 'Active Days',
      },

      starImpact: {
        title: 'Star Impact',
        noChange: 'Your star level stays at {{stars}}★. No penalty for partial completion.',
        warning: 'First incomplete challenge. One more failure will reduce your star level.',
        demotion: 'Your star level dropped from {{oldStars}}★ to {{newStars}}★ due to consecutive incomplete challenges.',
      },

      streakReset: {
        title: 'Streak Reset',
        description: 'Your {{previousStreak}}-month streak has been reset. Start building a new one!',
      },

      motivation: {
        title: 'Next Month Awaits',
        message: 'A new challenge is ready for you. Use what you learned this month to come back stronger!',
      },

      button: 'Continue',
    },

    // Detail modal
    detailModal: {
      strategyDescription: 'This is a {{rarity}} ({{stars}}★) difficulty challenge designed to help you grow consistently.',
      strategyDescriptionAdvance: 'Complete this challenge to advance to the next star level and unlock higher XP rewards!',
      strategyStarSystem: '⭐ Star System: 100% completion = +1 star. Two consecutive failures (<100%) in same category = -1 star.',
      strategyWarmUp: '🔥 Full challenges unlock after 20+ active days. Warm-up challenges help you prepare, but 3 consecutive warm-ups = -1 star penalty.',
      rewardTitle: '{{xp}} Experience Points',
      streakBonus: '🔥 Streak Bonus: +{{bonus}} XP for {{count}} month streak',

      tips: {
        habits: [
          'Focus on building sustainable habits that align with your lifestyle.',
          'Start with easier habits and gradually increase difficulty.',
          'Track your habits daily to maintain accountability.',
          'Celebrate small wins to stay motivated throughout the month.',
          'Use habit stacking to link new habits to existing routines.',
        ],
        journal: [
          'Set aside dedicated time each day for journaling.',
          'Write authentically about your experiences and feelings.',
          'Use journal prompts when you feel stuck.',
          'Review past entries to track your growth.',
          'Experiment with different journaling styles to find what works.',
        ],
        goals: [
          'Break large goals into smaller, actionable milestones.',
          'Review and adjust your goals weekly.',
          'Focus on progress, not perfection.',
          'Document lessons learned along the way.',
          'Celebrate milestone achievements to maintain momentum.',
        ],
        consistency: [
          'Show up every day, even if progress feels small.',
          'Build routines that support your consistency goals.',
          'Track your daily activities to identify patterns.',
          'Use reminders and accountability tools.',
          'Remember that consistency compounds over time.',
        ],
        default: [
          'Stay focused on your goals throughout the month.',
          'Track your progress daily to maintain momentum.',
          'Celebrate milestones along the way.',
          'Adjust your approach if needed, but keep moving forward.',
          'Remember why you started when challenges arise.',
        ],
      },
    },

    // Star Progress Indicator
    starProgress: {
      title: 'Star Progression',
      categoryProgress: '{{category}} Progress',
      loadingProgress: 'Loading progress...',

      // Empty state
      emptyState: {
        noChallengeHistory: 'No challenge history yet',
        noCategoryHistory: 'No {{category}} challenge history yet',
        completeToSeeProgress: 'Complete monthly challenges to see your progress',
      },

      // Performance Analysis
      performanceAnalysis: {
        title: 'Performance Analysis',
        overallRating: 'Overall Rating',
        trend: 'Trend',
        successRate: 'Success Rate',
        strongest: 'Strongest',
      },

      // Trend labels
      trends: {
        improving: 'improving',
        declining: 'declining',
        stable: 'stable',
      },

      // Progress display
      percentageCompleted: '{{percentage}}% completed',
    },
  },

  // Achievements screen
  achievements: {
    title: 'Trophy Room',
    subtitle: 'Your personal hall of fame',

    // View mode toggle
    viewModeTrophyRoom: '🏠 Trophy Room',
    viewModeBrowseAll: '🏆 Browse All',

    // Loading states
    loadingTitle: 'Loading Trophy Room',
    loadingText: 'Polishing your achievements...',

    // Overview Statistics
    overview: {
      unlockedCount: 'Unlocked',
      totalCount: 'Total',
      completionRate: 'Progress',
      totalXP: 'Total XP',
      recentUnlocks: 'Recent',
      nextToUnlock: 'Coming Up',
      noAchievements: 'No achievements unlocked yet',
      getStarted: 'Start completing habits, writing in your journal, and achieving goals to unlock your first achievement!',
      accessibilityLabel: 'Achievement overview: {{unlocked}} of {{total}} achievements unlocked, {{percent}}% complete, {{xp}} total XP earned',
    },
    
    // Categories
    categories: {
      all: 'All',
      habits: 'Habits',
      journal: 'Journal',
      goals: 'Goals',
      consistency: 'Consistency',
      mastery: 'Mastery',
      social: 'Social',
      special: 'Special',
    },
    
    // Rarity levels
    rarity: {
      common: 'Common',
      rare: 'Rare',
      epic: 'Epic',
      legendary: 'Legendary',
    },

    // Category metadata (for constants)
    categoryMeta: {
      habits: {
        name: 'Habits',
        description: 'Build consistent daily routines',
      },
      journal: {
        name: 'Journal',
        description: 'Reflect and express gratitude',
      },
      goals: {
        name: 'Goals',
        description: 'Achieve your dreams',
      },
      consistency: {
        name: 'Consistency',
        description: 'Show up every day',
      },
      mastery: {
        name: 'Mastery',
        description: 'Become the best version of yourself',
      },
      special: {
        name: 'Special',
        description: 'Limited time and unique achievements',
      },
    },

    // Rarity metadata (for constants)
    rarityMeta: {
      common: 'Common',
      rare: 'Rare',
      epic: 'Epic',
      legendary: 'Legendary',
    },

    // Filtering and Search
    filter: {
      showAll: 'Show All',
      unlockedOnly: 'Unlocked Only',
      lockedOnly: 'Locked Only',
      byCategory: 'By Category',
      byRarity: 'By Rarity',
      searchPlaceholder: 'Search achievements...',
      noResults: 'No achievements found',
      noResultsSubtitle: 'Try adjusting your filters or search criteria',
      clearFilters: 'Clear Filters',
    },

    // Trophy Room Stats
    trophyRoom: {
      totalTrophies: 'Total Trophies',
      collected: 'Collected',
      completionRate: 'Completion Rate',
      overallProgress: 'Overall Progress',
      showingResults: 'Showing {{filtered}} of {{total}} Achievements',
    },
    
    // Sorting
    sort: {
      byName: 'Name',
      byUnlockDate: 'Unlock Date',
      byRarity: 'Rarity',
      byCategory: 'Category',
      byProgress: 'Progress',
      ascending: 'A-Z',
      descending: 'Z-A',
    },

    // Achievement Card
    card: {
      locked: 'Locked',
      unlocked: 'Unlocked',
      unlockedOn: 'Unlocked on {{date}}',
      progress: 'Progress: {{current}}/{{target}}',
      xpReward: '+{{xp}} XP',
      viewDetails: 'View Details',
      almostThere: 'Almost there!',
      keepGoing: 'Keep going!',
      accessibility_label: '{{name}}, {{rarity}} rarity achievement. Status: {{status}}. {{description}}',
      accessibility_hint: 'Tap to view more details about this achievement',
    },

    // Achievement Details Modal
    details: {
      title: 'Achievement Details',
      description: 'Description',
      category: 'Category',
      rarity: 'Rarity',
      xpReward: 'XP Reward',
      unlockCondition: 'How to Unlock',
      progress: 'Your Progress',
      unlockedDate: 'Unlocked Date',
      timeToUnlock: 'Time to Unlock',
      tips: 'Tips',
      close: 'Close',
      shareAchievement: 'Share Achievement',
    },
    
    // Interactive Features
    interactive: {
      celebrationHistory: 'Recent Celebrations',
      achievementSpotlight: 'Achievement Spotlight',
      featuredAchievement: 'Featured Achievement',
      dailyChallenge: 'Today\'s Challenge',
      progressPreview: 'Progress Preview',
      upcomingRewards: 'Upcoming Rewards',
    },
    
    // Statistics Panel
    stats: {
      title: 'Achievement Statistics',
      breakdown: 'Category Breakdown',
      rarityDistribution: 'Rarity Distribution',
      unlockTimeline: 'Unlock Timeline',
      averageTimeToUnlock: 'Avg. Time to Unlock',
      totalXPEarned: 'Total XP from Achievements',
      achievementRate: 'Achievement Rate',
      consistencyScore: 'Consistency Score',
      nextMilestone: 'Next Milestone',
      daysActive: '{{days}} days active',
      thisWeek: 'This Week',
      thisMonth: 'This Month',
      allTime: 'All Time',
    },
    
    // Empty States
    empty: {
      noAchievements: 'No Achievements Yet',
      noAchievementsSubtitle: 'Complete your first habit, journal entry, or goal to start earning achievements!',
      noSearchResults: 'No Results Found',
      noSearchResultsSubtitle: 'Try adjusting your search terms or filters.',
      noCategory: 'No achievements in this category yet.',
      noCategorySubtitle: 'Keep using the app and achievements will appear here!',
    },

    // Achievement Spotlight
    spotlight: {
      title: 'Achievement Spotlight',
      titleWithEmoji: '🌟 Achievement Spotlight',
      subtitle: 'Celebrating Your Success',
      emptyTitle: 'Achievement Spotlight',
      emptySubtitle: 'Unlock achievements to see them featured here with inspiring stories!',
      featuredAchievement: '✨ Featured Achievement ✨',
      rotationText: 'Rotates every 30 seconds',

      // Inspirational stories by rarity
      stories: {
        common1: 'Every great journey begins with a single step. This achievement marks the start of your transformation.',
        common2: 'Small victories lead to great triumphs. You\'ve taken an important first step.',
        common3: 'The foundation of success is built one achievement at a time. Well done!',

        rare1: 'Dedication and consistency have brought you here. This achievement reflects your growing commitment.',
        rare2: 'You\'re developing the habits of a champion. This rare achievement proves your determination.',
        rare3: 'Excellence is not an act, but a habit. This achievement shows you\'re building that habit.',

        epic1: 'Extraordinary achievements require extraordinary effort. You\'ve proven you have what it takes.',
        epic2: 'This epic achievement places you among the dedicated few who push beyond their limits.',
        epic3: 'Greatness is not given, it\'s earned. This achievement is proof of your exceptional commitment.',

        legendary1: 'Legends are not born, they are forged through relentless pursuit of excellence. You are legendary.',
        legendary2: 'This achievement represents the pinnacle of dedication. You\'ve joined the ranks of the extraordinary.',
        legendary3: 'History will remember those who dared to be great. This legendary achievement is your mark on eternity.',
      },
    },

    // Achievement Names (will be used for individual achievements)
    names: {
      firstSteps: 'First Steps',
      habitBuilder: 'Habit Builder',
      streakMaster: 'Streak Master',
      deepThinker: 'Deep Thinker',
      goalGetter: 'Goal Getter',
      consistent: 'Consistent',
      dedicated: 'Dedicated',
      perfectMonth: 'Perfect Month',
    },
    
    // Achievement Descriptions (will be used for individual achievements)
    descriptions: {
      firstSteps: 'Created your first habit, journal entry, or goal.',
      habitBuilder: 'Created 5 different habits.',
      streakMaster: 'Maintained a 30-day streak.',
      deepThinker: 'Wrote a journal entry with more than 200 characters.',
      goalGetter: 'Completed your first goal.',
      consistent: 'Used the app for 7 consecutive days.',
      dedicated: 'Used the app for 30 consecutive days.',
      perfectMonth: 'Completed all activities for 30 days.',
    },
    
    // Sharing
    sharing: {
      shareTitle: 'I just unlocked an achievement!',
      shareText: 'Just unlocked "{{name}}" in SelfRise! 🏆 {{description}}',
      shareError: 'Failed to share achievement. Please try again.',
      copySuccess: 'Achievement details copied to clipboard!',
      copyError: 'Failed to copy achievement details.',
    },
    
    // Celebration Modal
    celebration: {
      announcement: '{{rarity}} achievement unlocked: {{name}}! You earned {{xp}} experience points.',
      continue_button: 'Continue',
      continue_hint: 'Close achievement celebration and return to app',
      rarity_common: 'Trophy unlocked!',
      rarity_rare: 'Rare trophy!',
      rarity_epic: 'Epic trophy!',
      rarity_legendary: 'Legendary trophy!',
      // One action, one moment (migration E8)
      alsoUnlocked: 'Also unlocked',
      trophiesUnlocked_one: '{{count}} trophy unlocked',
      trophiesUnlocked_other: '{{count}} trophies unlocked',
      opensTrophyRoom: 'Opens the Trophy Room',
      xp_earned: 'XP Earned',
    },

    // Achievement Detail Modal
    detail: {
      unlockedYesterday: 'Unlocked yesterday',
      unlockedDaysAgo: 'Unlocked {{days}} days ago',
      unlockedWeeksAgo: 'Unlocked {{weeks}} weeks ago',
      unlockedRecently: 'Unlocked recently',
      recentlyUnlocked: 'Recently unlocked',
      titleUnlocked: 'Achievement Unlocked',
      titleDetails: 'Achievement Details',
      detailsSection: 'Achievement Details',
      categoryLabel: 'Category:',
      rarityLabel: 'Rarity:',
      xpRewardLabel: 'XP Reward:',
      xpPointsUnit: 'points',
      progressToUnlock: 'Progress to Unlock',
      progressLoading: 'Progress loading...',
      progressPercent: '{{percent}}% complete',
      howToUnlock: 'How to Unlock',
      estimatedDays: 'Estimated: {{days}} days remaining',
      lockedMessage: 'This achievement is locked. Keep using the app to unlock it!',
      requirementFallback: 'Achievement requirement',
      actionHint: 'Keep working towards this goal!',
      closeButton: 'Close achievement details',
      shareButton: 'Share achievement',
      rarityCommon: 'COMMON',
      rarityRare: 'RARE',
      rarityEpic: 'EPIC',
      rarityLegendary: 'LEGENDARY',
      // Accessibility announcements
      accessibilityUnlocked: 'Achievement details: {{name}}. This {{rarity}} achievement is unlocked.',
      accessibilityLocked: 'Achievement details: {{name}}. This {{rarity}} achievement is locked. Progress information available.',
    },

    // Achievement Preview System
    preview: {
      // Completion date formatting
      recentlyUnlocked: 'Recently unlocked',
      justNow: 'Just now',
      daysAgo_one: '{{count}} day ago',
      daysAgo_other: '{{count}} days ago',
      hoursAgo_one: '{{count}} hour ago',
      hoursAgo_other: '{{count}} hours ago',
      minutesAgo_one: '{{count}} minute ago',
      minutesAgo_other: '{{count}} minutes ago',

      // Time to complete
      achievedThroughDedication: 'Achieved through dedication',
      achievedInDays_one: 'Achieved in {{count}} day',
      achievedInDays_other: 'Achieved in {{count}} days',
      achievedInWeeks_one: 'Achieved in {{count}} week',
      achievedInWeeks_other: 'Achieved in {{count}} weeks',
      achievedInMonths_one: 'Achieved in {{count}} month',
      achievedInMonths_other: 'Achieved in {{count}} months',

      // Difficulty levels
      difficultyEasy: 'Easy',
      difficultyMedium: 'Medium',
      difficultyHard: 'Hard',
      difficultyLegendary: 'Legendary',
      difficultyUnknown: 'Unknown',

      // Progress tips by category and level
      tips: {
        habits: {
          starting: 'Start by creating and completing habits daily',
          building: 'Focus on consistency with your existing habits',
          advancing: "You're building great habit momentum!",
          nearly_there: 'So close to this habit achievement!',
        },
        journal: {
          starting: 'Begin with daily gratitude entries',
          building: 'Keep up your journal writing practice',
          advancing: 'Your gratitude practice is growing strong!',
          nearly_there: 'Almost unlocked this journal achievement!',
        },
        goals: {
          starting: 'Start by setting and working on your goals',
          building: 'Keep making progress on your goals',
          advancing: 'Excellent goal progress!',
          nearly_there: 'Almost completed this goal achievement!',
        },
        consistency: {
          starting: 'Focus on building daily consistency',
          building: 'Your consistency is improving!',
          advancing: 'Great consistency streak building!',
          nearly_there: 'So close to mastering consistency!',
        },
        mastery: {
          starting: 'Explore all features to gain mastery',
          building: "You're learning the app well!",
          advancing: 'Becoming a true SelfRise expert!',
          nearly_there: 'Almost achieved mastery level!',
        },
        special: {
          starting: 'Explore special app features',
          building: 'Making good use of special features!',
          advancing: 'Unlocking special capabilities!',
          nearly_there: 'Almost earned this special achievement!',
        },
      },

      // Motivational messages
      motivation: {
        starting: 'Every journey begins with a single step!',
        building: "You're building great momentum!",
        advancing: 'Excellent progress - keep it up!',
        nearly_there: 'So close to unlocking this achievement!',
      },

      // Action advice
      advice: {
        habits: 'Complete habits daily to make progress',
        journal: 'Write journal entries regularly',
        goals: 'Set and work towards your goals',
        consistency: 'Maintain daily streaks',
        mastery: 'Earn XP and level up',
        special: 'Explore all app features',
      },

      // Effort estimates
      effort: {
        almostThere: 'Almost there!',
        fewMoreDays: 'A few more days',
        oneToTwoWeeks: '~1-2 weeks',
        twoToFourWeeks: '~2-4 weeks',
        severalWeeks: 'Several weeks of effort',
      },

      // Default fallbacks
      default: {
        progress: 'Progress tracking...',
        action: 'Keep working towards this goal!',
      },
    },
    history: {
      justNow: 'Just now',
      today: 'Today',
      yesterday: 'Yesterday',
      thisWeek: 'This week',
      lastWeek: 'Last week',
      thisMonth: 'This month',
      aWhileAgo: 'A while ago',
    },

    // Accessibility
    accessibility: {
      achievementCard: 'Achievement card for {{name}}',
      lockedAchievement: 'Locked achievement: {{name}}',
      unlockedAchievement: 'Unlocked achievement: {{name}}, earned on {{date}}',
      progressBar: 'Progress: {{progress}} percent complete',
      categoryFilter: 'Filter by {{category}} category',
      rarityBadge: '{{rarity}} rarity achievement',
      searchInput: 'Search achievements by name or description',
      sortButton: 'Sort achievements by {{criteria}}',
      filterButton: 'Filter achievements',
      viewDetails: 'View details for {{name}} achievement',
    },

    // Achievement Names (78 achievements)
    achievementNames: {
      'loyalty-first-week': 'First Week',
      'loyalty-two-weeks-strong': 'Two Weeks Strong',
      'loyalty-three-weeks-committed': 'Three Weeks Committed',
      'loyalty-month-explorer': 'Month Explorer',
      'loyalty-two-month-veteran': 'Two Month Veteran',
      'loyalty-century-user': 'Century User',
      'loyalty-half-year-hero': 'Half Year Hero',
      'loyalty-year-legend': 'Year Legend',
      'loyalty-ultimate-veteran': 'Ultimate Veteran',
      'loyalty-master': 'Loyalty Master',
    },

    // Achievement Requirements (78 achievements)
    achievementRequirements: {
      'first-habit': 'Create your first habit',
      'habit-builder': 'Create 5 different habits',
      'century-club': 'Complete 100 habit tasks',
      'consistency-king': 'Complete 1000 habit tasks',
      'century-streak': 'Maintain a 75-day streak with any habit',
      'streak-champion': 'Achieve a 21-day streak with any habit',
      'multi-tasker': 'Complete 5 different habits in one day',
      'habit-legend': 'Reach Level 50 "Specialist V" with XP primarily from habit activities',
      'first-journal': 'Write your first gratitude journal entry',
      'deep-thinker': 'Write a journal entry with at least 200 characters',
      'journal-enthusiast': 'Write 100 journal entries',
      'grateful-heart': 'Maintain a 7-day journal writing streak',
      'gratitude-guru': 'Achieve a 30-day journal writing streak',
      'eternal-gratitude': 'Maintain a 100-day journal streak',
      'journal-streaker': 'Achieve a 21-day journal writing streak',
      'bonus-seeker': 'Write 50 bonus journal entries',
      'first-star': 'Earn a star (first bonus entry of the day)',
      'five-stars': 'Earn a star 5 times total',
      'flame-achiever': 'Earn a flame (5 bonuses in one day) for the first time',
      'bonus-week': 'At least 1 bonus every day for 7 days in a row',
      'crown-royalty': 'Earn a crown (10 bonuses in one day) for the first time',
      'golden-bonus-streak': 'At least 3 bonuses every day for 7 days in a row',
      'bonus-century': 'Write 200 bonus entries total',
      'star-beginner': 'Earn a star 10 times total',
      'star-collector': 'Earn a star 25 times total',
      'star-master': 'Earn a star 50 times total',
      'star-champion': 'Earn a star 100 times total',
      'star-legend': 'Earn a star 200 times total',
      'flame-starter': 'Earn a flame 5 times total',
      'flame-accumulator': 'Earn a flame 10 times total',
      'flame-master': 'Earn a flame 25 times total',
      'flame-champion': 'Earn a flame 50 times total',
      'flame-legend': 'Earn a flame 100 times total',
      'crown-achiever': 'Earn a crown 3 times total',
      'crown-collector': 'Earn a crown 5 times total',
      'crown-master': 'Earn a crown 10 times total',
      'crown-champion': 'Earn a crown 25 times total',
      'crown-emperor': 'Earn a crown 50 times total',
      'first-goal': 'Set your first goal',
      'goal-getter': 'Complete your first goal',
      'ambitious': 'Set a goal with value 1000 or more',
      'goal-champion': 'Complete 5 goals',
      'progress-tracker': 'Make progress on goals for 7 consecutive days',
      'mega-dreamer': 'Set a goal with value 1,000,000 or more',
      'achievement-unlocked': 'Complete 10 goals',
      'million-achiever': 'Complete a goal with value 1,000,000 or more',
      'weekly-warrior': 'Maintain a 7-day streak in any habit',
      'monthly-master': 'Achieve a 30-day streak',
      'hundred-days': 'Maintain a 100-day habit completion streak',
      'daily-visitor': 'Use the app for 7 consecutive days',
      'dedicated-user': 'Use the app for 30 consecutive days',
      'perfect-month': 'Complete activities in all 3 areas on 28+ days in a month',
      'triple-crown': 'Maintain 7+ day streaks in habits, journal, and goals simultaneously',
      'goal-achiever': 'Complete 3 goals',
      'level-up': 'Reach level 10 "Beginner V"',
      'selfrise-expert': 'Reach level 25 "Adept V"',
      'selfrise-master': 'Reach level 50 "Specialist V"',
      'ultimate-selfrise-legend': 'Reach level 100 "Mythic V"',
      'balance-master': 'Use all 3 features in one day 10 times',
      'trophy-collector-basic': 'Unlock 10 achievements',
      'trophy-collector-master': 'Unlock 25 achievements',
      'lightning-start': 'Create and complete a habit on the same day 3 times',
      'seven-wonder': 'Have 7 or more active habits simultaneously',
      'persistence-pays': 'Return after a 3+ day break and complete 7 activities',
      'legendary-master': 'Achieve elite status across 3 major categories',
      'loyalty-first-week': '7 active days total',
      'loyalty-two-weeks-strong': '14 active days total',
      'loyalty-three-weeks-committed': '21 active days total',
      'loyalty-month-explorer': '30 active days total',
      'loyalty-two-month-veteran': '60 active days total',
      'loyalty-century-user': '100 active days total',
      'loyalty-half-year-hero': '183 active days total',
      'loyalty-year-legend': '365 active days total',
      'loyalty-ultimate-veteran': '500 active days total',
      'loyalty-master': '1000 active days total',
    },

    // Individual achievement translations (78 achievements - 156 keys)
    // HABITS ACHIEVEMENTS (8 achievements)
    first_habit: {
      name: 'First Steps',
      description: 'Create your very first habit and begin your journey to self-improvement'
    },
    habit_builder: {
      name: 'Habit Builder',
      description: 'Create 5 different habits to diversify your personal development journey'
    },
    century_club: {
      name: 'Century Club',
      description: 'Complete 100 habit tasks - join the elite ranks of consistent achievers'
    },
    consistency_king: {
      name: 'Consistency King',
      description: 'Complete 1000 habit tasks - you are the master of consistency'
    },
    streak_champion: {
      name: 'Habit Streak Champion',
      description: 'Achieve a 21-day streak with any single habit - building lasting change'
    },
    century_streak: {
      name: 'Century Streak',
      description: 'Maintain a 75-day streak with any habit - approaching legendary status'
    },
    multi_tasker: {
      name: 'Multi-Tasker',
      description: 'Complete 5 different habits in a single day - showing diverse commitment'
    },
    habit_legend: {
      name: 'Habit Legend',
      description: 'Reach Level 50 "Specialist V" with XP earned primarily from habit activities - true mastery'
    },

    // JOURNAL ACHIEVEMENTS (33 achievements)
    first_journal: {
      name: 'First Reflection',
      description: 'Write your first gratitude journal entry and start practicing mindfulness'
    },
    deep_thinker: {
      name: 'Deep Thinker',
      description: 'Write a journal entry with at least 200 characters - show your thoughtfulness'
    },
    journal_enthusiast: {
      name: 'Journal Enthusiast',
      description: 'Write 100 journal entries - you are building a beautiful habit of reflection'
    },
    gratitude_guru: {
      name: 'Gratitude Guru',
      description: 'Achieve a 30-day journal writing streak - you are a master of daily reflection'
    },
    eternal_gratitude: {
      name: 'Eternal Gratitude',
      description: 'Maintain a 100-day journal streak - your gratitude practice is legendary'
    },
    bonus_seeker: {
      name: 'Bonus Seeker',
      description: 'Write 50 bonus journal entries - you go above and beyond in your gratitude practice'
    },
    journal_streaker: {
      name: 'Gratitude Guardian',
      description: 'Write in your journal for 21 consecutive days'
    },
    triple_crown: {
      name: 'Triple Crown',
      description: 'Maintain 7+ day streaks in habits, journal, and goals simultaneously'
    },
    lightning_start: {
      name: 'Lightning Start',
      description: 'Create and complete a habit on the same day 3 times - instant action taker'
    },
    first_star: {
      name: 'First Star',
      description: 'Get your first star (first bonus entry of the day) - discovering expanded gratitude'
    },
    five_stars: {
      name: 'Five Stars',
      description: 'Get a star 5 times total - regular expansion of gratitude practice'
    },
    flame_achiever: {
      name: 'Flame Achiever',
      description: 'Get your first flame (5 bonuses in one day) - a day of intensive gratitude and reflection'
    },
    bonus_week: {
      name: 'Bonus Week',
      description: 'At least 1 bonus every day for 7 days in a row - a week of consistent expanded practice'
    },
    crown_royalty: {
      name: 'Crown Royalty',
      description: 'Get your first crown (10 bonuses in one day) - pinnacle day of reflection with royal status'
    },
    golden_bonus_streak: {
      name: 'Golden Bonus Streak',
      description: 'At least 3 bonuses every day for 7 days in a row - a week of deep and expanded reflection'
    },
    bonus_century: {
      name: 'Bonus Century',
      description: 'Write 200 bonus entries total - ultimate master of expanded gratitude practice'
    },
    star_beginner: {
      name: 'Star Beginner',
      description: 'Get stars 10 times total - beginning collector of bonus experiences'
    },
    star_collector: {
      name: 'Star Collector',
      description: 'Get stars 25 times total - regular expander of gratitude practice'
    },
    star_master: {
      name: 'Star Master',
      description: 'Get stars 50 times total - master of expanded daily reflection'
    },
    star_champion: {
      name: 'Star Champion',
      description: 'Get stars 100 times total - champion of long-term expanded practice'
    },
    star_legend: {
      name: 'Star Legend',
      description: 'Get stars 200 times total - legendary master of bonus experiences'
    },
    flame_starter: {
      name: 'Flame Starter',
      description: 'Get flames 5 times total - beginning master of intensive days'
    },
    flame_accumulator: {
      name: 'Flame Accumulator',
      description: 'Get flames 10 times total - collector of exceptional gratitude days'
    },
    flame_master: {
      name: 'Flame Master',
      description: 'Get flames 25 times total - master of systematic intensive days'
    },
    flame_champion: {
      name: 'Flame Champion',
      description: 'Get flames 50 times total - champion of deep daily reflection'
    },
    flame_legend: {
      name: 'Flame Legend',
      description: 'Get flames 100 times total - legendary master of intensive gratitude practice'
    },
    crown_achiever: {
      name: 'Crown Achiever',
      description: 'Get crowns 3 times total - achieve royal reflection days'
    },
    crown_collector: {
      name: 'Crown Collector',
      description: 'Get crowns 5 times total - collector of royal gratitude experiences'
    },
    crown_master: {
      name: 'Crown Master',
      description: 'Get crowns 10 times total - master of royal-level reflection'
    },
    crown_champion: {
      name: 'Crown Champion',
      description: 'Get crowns 25 times total - champion of royal gratitude days'
    },
    crown_emperor: {
      name: 'Crown Emperor',
      description: 'Get crowns 50 times total - imperial status in deep reflection practice'
    },

    // GOALS ACHIEVEMENTS (8 achievements)
    first_goal: {
      name: 'First Vision',
      description: 'Set your first goal and define where you want your journey to lead'
    },
    goal_getter: {
      name: 'Goal Getter',
      description: 'Complete your first goal - you turn dreams into reality'
    },
    goal_champion: {
      name: 'Goal Champion',
      description: 'Complete 5 goals - you are becoming a master of achievement'
    },
    ambitious: {
      name: 'Ambitious',
      description: 'Set a goal with target value of 1000 or more - you dream big'
    },
    progress_tracker: {
      name: 'Progress Tracker',
      description: 'Make progress on goals for 7 consecutive days - consistency leads to success'
    },
    mega_dreamer: {
      name: 'Mega Dreamer',
      description: 'Set a goal with target value of 1,000,000 or more - you dream in millions'
    },
    million_achiever: {
      name: 'Million Achiever',
      description: 'Complete a goal with target value of 1,000,000 or more - you turn massive dreams into reality'
    },
    goal_achiever: {
      name: 'Dream Fulfiller',
      description: 'Complete 3 goals - you turn dreams into reality'
    },

    // CONSISTENCY ACHIEVEMENTS (6 achievements)
    weekly_warrior: {
      name: 'Weekly Warrior',
      description: 'Maintain a 7-day streak in any habit - prove your dedication'
    },
    monthly_master: {
      name: 'Monthly Master',
      description: 'Achieve a 30-day streak - you are truly building lasting habits'
    },
    hundred_days: {
      name: 'Centurion',
      description: 'Reach 100 days of consistency - join the elite ranks of habit masters'
    },
    daily_visitor: {
      name: 'Daily Visitor',
      description: 'Use the app for 7 consecutive days - building a healthy habit'
    },
    dedicated_user: {
      name: 'Dedicated User',
      description: 'Use the app for 30 consecutive days - your commitment is inspiring'
    },
    perfect_month: {
      name: 'Perfect Month',
      description: 'Complete activities in all 3 areas (habits, journal, goals) for 28+ days in any month'
    },

    // MASTERY ACHIEVEMENTS (9 achievements)
    level_up: {
      name: 'Level Up',
      description: 'Reach level 10 "Beginner V" - you are growing stronger'
    },
    selfrise_expert: {
      name: 'SelfRise Expert',
      description: 'Reach level 25 "Adept V" - you have mastered the fundamentals'
    },
    selfrise_master: {
      name: 'SelfRise Master',
      description: 'Reach level 50 "Specialist V" - you are a true master of self-improvement'
    },
    balance_master: {
      name: 'Balance Master',
      description: 'Use all 3 features (habits, journal, goals) in a single day 10 times'
    },
    trophy_collector_basic: {
      name: 'Trophy Collector',
      description: 'Unlock 10 achievements - you are building an impressive collection'
    },
    trophy_collector_master: {
      name: 'Trophy Master',
      description: 'Unlock 25 achievements - your trophy room is legendary'
    },
    ultimate_selfrise_legend: {
      name: 'Ultimate SelfRise Legend',
      description: 'Reach level 100 "Mythic V" - you have achieved the ultimate mastery of self-improvement'
    },
    loyalty_ultimate_veteran: {
      name: 'Ultimate Veteran',
      description: '500 active days total - your dedication is unmatched'
    },

    // SPECIAL ACHIEVEMENTS (14 achievements)
    grateful_heart: {
      name: 'Grateful Heart',
      description: 'Maintain a 7-day journal writing streak - consistency builds gratitude'
    },
    achievement_unlocked: {
      name: 'Achievement Unlocked',
      description: 'Complete 10 goals - you are a legendary goal achiever'
    },
    seven_wonder: {
      name: 'Seven Wonder',
      description: 'Have 7 or more active habits at the same time - master of organization'
    },
    persistence_pays: {
      name: 'Persistence Pays',
      description: 'Resume activity after a 3+ day break and complete 7 activities - comeback champion'
    },
    legendary_master: {
      name: 'SelfRise Legend',
      description: 'Achieve mastery in all areas: 10 goals completed, 500 habits done, 365 journal entries'
    },
    loyalty_first_week: {
      name: 'First Week',
      description: '7 active days total - beginning of your loyalty journey'
    },
    loyalty_two_weeks_strong: {
      name: 'Two Weeks Strong',
      description: '14 active days total - your dedication grows'
    },
    loyalty_three_weeks_committed: {
      name: 'Three Weeks Committed',
      description: '21 active days total - committed to your growth'
    },
    loyalty_month_explorer: {
      name: 'Month Explorer',
      description: '30 active days total - exploring your potential'
    },
    loyalty_two_month_veteran: {
      name: 'Two Month Veteran',
      description: '60 active days total - experienced in personal growth'
    },
    loyalty_century_user: {
      name: 'Century User',
      description: '100 active days total - among the elite users'
    },
    loyalty_half_year_hero: {
      name: 'Half Year Hero',
      description: '183 active days total - your commitment is legendary'
    },
    loyalty_year_legend: {
      name: 'Year Legend',
      description: '365 active days total - you have reached legendary status'
    },
    loyalty_master: {
      name: 'Loyalty Master',
      description: '1000 active days total - you have achieved ultimate loyalty'
    },

    // Achievement Progress Hints (245+ keys for progress tracking)
    progressHints: {
      // Default fallback
      default: {
        progress: 'Progress towards this achievement',
        action: 'Use the app features to unlock this achievement!'
      },

      // HABITS ACHIEVEMENTS (8 achievements = 24 keys)
      first_habit: {
        progress_incomplete: 'Create your first habit to begin!',
        progress_complete: '✅ First habit created!',
        requirement: 'Create your very first habit',
        action: 'Go to Habits tab and create your first habit!'
      },
      habit_builder: {
        progress: 'Create 5 habits ({{current}}/{{target}})',
        requirement: 'Create 5 different habits to diversify development',
        action: 'Create more habits to diversify your growth!'
      },
      century_club: {
        progress: 'Complete 100 habits ({{current}}/{{target}})',
        requirement: 'Complete 100 habit tasks total',
        action: 'Keep completing your daily habits!'
      },
      consistency_king: {
        progress: 'Complete 1000 habits ({{current}}/{{target}})',
        requirement: 'Complete 1000 habit tasks total',
        action: 'You\'re building amazing consistency!'
      },
      streak_champion: {
        progress: 'Achieve 21-day streak (best: {{current}} days)',
        requirement: 'Achieve a 21-day streak with any single habit',
        action: 'Focus on consistency with one habit!'
      },
      century_streak: {
        progress: 'Achieve 75-day streak (best: {{current}} days)',
        requirement: 'Maintain a 75-day streak with any habit',
        action: 'Incredible dedication! Keep the streak alive!'
      },
      multi_tasker: {
        progress: 'Complete 5 habits in one day (best: {{current}})',
        requirement: 'Complete 5 different habits in a single day',
        action: 'Challenge yourself with multiple habits today!'
      },
      habit_legend: {
        progress: 'Reach Level 50 with 50%+ XP from habits (Level {{level}}, {{xpPercent}}% habit XP)',
        requirement: 'Reach Level 50 with 50%+ XP from habit activities',
        action: 'Focus on habit activities to boost your XP ratio!'
      },

      // JOURNAL ACHIEVEMENTS - Basic (8 achievements = 24 keys)
      first_journal: {
        progress_incomplete: 'Write your first gratitude entry!',
        progress_complete: '✅ First reflection completed!',
        requirement: 'Write your first gratitude journal entry',
        action: 'Go to Journal tab and write your first entry!'
      },
      deep_thinker: {
        progress_checking: 'Checking your thoughtful entries...',
        progress_complete_one: '✅ {{count}} deep entry written!',
        progress_complete_other: '✅ {{count}} deep entries written!',
        progress_incomplete: 'Longest entry so far: {{longest}}/200 characters',
        requirement: 'Write a journal entry with at least 200 characters',
        action: 'Express yourself fully in your next journal entry!',
        action_complete: 'Keep writing deeply — your reflections are getting richer!',
        action_incomplete: 'Just {{needed}} more characters in a single entry!'
      },
      journal_enthusiast: {
        progress: 'Write 100 journal entries ({{current}}/{{target}})',
        requirement: 'Write 100 journal entries total',
        action: 'Keep expressing gratitude daily!'
      },
      grateful_heart: {
        progress: 'Maintain 7-day streak (current: {{current}} days)',
        requirement: 'Maintain a 7-day journal writing streak',
        action: 'Keep your streak alive with daily entries!'
      },
      journal_streaker: {
        progress: 'Achieve 21-day streak (best: {{current}} days)',
        requirement: 'Write in your journal for 21 consecutive days',
        action: 'Building a strong gratitude habit!'
      },
      gratitude_guru: {
        progress: 'Achieve 30-day streak (best: {{current}} days)',
        requirement: 'Achieve a 30-day journal writing streak',
        action: 'You\'re becoming a gratitude master!'
      },
      eternal_gratitude: {
        progress: 'Achieve 100-day streak (best: {{current}} days)',
        requirement: 'Maintain a 100-day journal streak',
        action: 'Incredible dedication to gratitude!'
      },
      bonus_seeker: {
        progress: 'Write 50 bonus entries ({{current}}/{{target}})',
        requirement: 'Write 50 bonus journal entries',
        action: 'Go beyond the daily minimum with bonus entries!'
      },

      // JOURNAL BONUS ACHIEVEMENTS - Basic (9 achievements = 27 keys)
      first_star: {
        progress_incomplete: 'Get your first ⭐ bonus milestone!',
        progress_complete: '✅ First star earned!',
        requirement: 'Write your first bonus journal entry to get a star',
        action: 'Write 4+ journal entries today to earn your first ⭐!'
      },
      five_stars: {
        progress: 'Earn 5 stars total ({{current}}/{{target}})',
        requirement: 'Earn ⭐ milestone 5 times total',
        action: 'Keep writing bonus entries to earn more stars!'
      },
      flame_achiever: {
        progress_incomplete: 'Get your first 🔥 flame milestone!',
        progress_complete: '✅ First flame earned!',
        requirement: 'Write 5+ bonus entries in one day to earn a flame',
        action: 'Challenge yourself with 8+ journal entries in one day!'
      },
      bonus_week: {
        progress: 'Bonus streak 7 days ({{current}}/{{target}})',
        requirement: 'Write at least 1 bonus entry for 7 consecutive days',
        action: 'Write 4+ entries daily to maintain your bonus streak!'
      },
      crown_royalty: {
        progress_incomplete: 'Get your first 👑 crown milestone!',
        progress_complete: '✅ First crown earned!',
        requirement: 'Write 10+ bonus entries in one day to earn a crown',
        action: 'Go for royal status with 13+ journal entries in one day!'
      },
      golden_bonus_streak: {
        progress: 'Golden bonus streak 7 days ({{current}}/{{target}})',
        requirement: 'Write 3+ bonus entries daily for 7 consecutive days',
        action: 'Write 6+ entries daily for the ultimate bonus streak!'
      },
      bonus_century: {
        progress: 'Write 200 bonus entries ({{current}}/{{target}})',
        requirement: 'Write 200 bonus journal entries total',
        action: 'Ultimate bonus mastery - keep writing beyond the minimum!'
      },

      // JOURNAL BONUS - Star Milestones (5 achievements = 15 keys)
      star_beginner: {
        progress: 'Earn 10 stars total ({{current}}/{{target}})',
        requirement: 'Earn ⭐ milestone 10 times total',
        action: 'Build your collection of bonus days!'
      },
      star_collector: {
        progress: 'Earn 25 stars total ({{current}}/{{target}})',
        requirement: 'Earn ⭐ milestone 25 times total',
        action: 'You\'re becoming a star collector!'
      },
      star_master: {
        progress: 'Earn 50 stars total ({{current}}/{{target}})',
        requirement: 'Earn ⭐ milestone 50 times total',
        action: 'Star mastery in sight - keep earning bonus milestones!'
      },
      star_champion: {
        progress: 'Earn 75 stars total ({{current}}/{{target}})',
        requirement: 'Earn ⭐ milestone 75 times total',
        action: 'You\'re a true star champion!'
      },
      star_legend: {
        progress: 'Earn 100 stars total ({{current}}/{{target}})',
        requirement: 'Earn ⭐ milestone 100 times total',
        action: 'Legendary star collector status - you\'re unstoppable!'
      },

      // JOURNAL BONUS - Flame Milestones (5 achievements = 15 keys)
      flame_starter: {
        progress: 'Earn 10 flames total ({{current}}/{{target}})',
        requirement: 'Earn 🔥 milestone 10 times total',
        action: 'Keep having those intense journaling days!'
      },
      flame_accumulator: {
        progress: 'Earn 20 flames total ({{current}}/{{target}})',
        requirement: 'Earn 🔥 milestone 20 times total',
        action: 'Your flame collection is growing!'
      },
      flame_master: {
        progress: 'Earn 35 flames total ({{current}}/{{target}})',
        requirement: 'Earn 🔥 milestone 35 times total',
        action: 'Master of intense gratitude sessions!'
      },
      flame_champion: {
        progress: 'Earn 50 flames total ({{current}}/{{target}})',
        requirement: 'Earn 🔥 milestone 50 times total',
        action: 'You\'re a flame champion!'
      },
      flame_legend: {
        progress: 'Earn 75 flames total ({{current}}/{{target}})',
        requirement: 'Earn 🔥 milestone 75 times total',
        action: 'Legendary flame status - your dedication is inspiring!'
      },

      // JOURNAL BONUS - Crown Milestones (5 achievements = 15 keys)
      crown_achiever: {
        progress: 'Earn 5 crowns total ({{current}}/{{target}})',
        requirement: 'Earn 👑 milestone 5 times total',
        action: 'You\'re achieving royal gratitude status!'
      },
      crown_collector: {
        progress: 'Earn 10 crowns total ({{current}}/{{target}})',
        requirement: 'Earn 👑 milestone 10 times total',
        action: 'Building your crown collection!'
      },
      crown_master: {
        progress: 'Earn 15 crowns total ({{current}}/{{target}})',
        requirement: 'Earn 👑 milestone 15 times total',
        action: 'Master of royal journaling days!'
      },
      crown_champion: {
        progress: 'Earn 25 crowns total ({{current}}/{{target}})',
        requirement: 'Earn 👑 milestone 25 times total',
        action: 'You\'re a crown champion!'
      },
      crown_emperor: {
        progress: 'Earn 40 crowns total ({{current}}/{{target}})',
        requirement: 'Earn 👑 milestone 40 times total',
        action: 'Imperial status achieved - you are gratitude royalty!'
      },

      // GOALS ACHIEVEMENTS (8 achievements = 24 keys)
      first_goal: {
        progress_incomplete: 'Create your first goal to start!',
        progress_complete: '✅ First goal created!',
        requirement: 'Create your very first goal',
        action: 'Go to Goals tab and set your first goal!'
      },
      goal_getter: {
        progress_incomplete: 'Complete your first goal (0/1)',
        progress_complete: '✅ First goal completed!',
        requirement: 'Complete your first goal',
        action: 'Finish one of your goals to earn this trophy!'
      },
      goal_achiever: {
        progress: 'Complete 5 goals ({{current}}/{{target}})',
        requirement: 'Complete 5 goals total',
        action: 'Keep completing your goals!'
      },
      goal_champion: {
        progress: 'Complete 20 goals ({{current}}/{{target}})',
        requirement: 'Complete 20 goals total',
        action: 'You\'re a goal-achieving champion!'
      },
      achievement_unlocked: {
        progress: 'Complete 10 goals ({{current}}/{{target}})',
        progress_incomplete: 'Complete your first goal!',
        progress_complete: '✅ First goal completed!',
        requirement: 'Complete your first goal',
        action: 'Make progress on your active goals!'
      },
      ambitious: {
        progress_incomplete: 'Create a goal with 1000+ target value!',
        progress_complete: '✅ Large goal created!',
        requirement: 'Create a goal with target value of 1000 or more',
        action: 'Think big and set an ambitious goal!'
      },
      progress_tracker: {
        progress: 'Update goal progress for 10 days ({{current}}/{{target}})',
        requirement: 'Update goal progress for 10 consecutive days',
        action: 'Keep tracking your daily goal progress!'
      },
      goal_explorer: {
        progress: 'Create goals in 3 categories ({{current}}/{{target}})',
        requirement: 'Create goals in 3 different categories',
        action: 'Diversify your goals across categories!'
      },

      // CONSISTENCY ACHIEVEMENTS (8 achievements = 24 keys)
      weekly_warrior: {
        progress: 'Use app for 7 days ({{current}}/{{target}})',
        requirement: 'Use the app for 7 consecutive days',
        action: 'Keep your daily streak alive!'
      },
      monthly_master: {
        progress: 'Use app for 30 days ({{current}}/{{target}})',
        requirement: 'Use the app for 30 consecutive days',
        action: 'You\'re building incredible consistency!'
      },
      hundred_days: {
        progress: 'Use app for 100 days ({{current}}/{{target}})',
        requirement: 'Use the app for 100 consecutive days',
        action: 'Legendary consistency - keep going!'
      },
      daily_visitor: {
        progress: 'Open app {{current}} times',
        requirement: 'Open the app regularly for {{target}} days total',
        action: 'Make the app part of your daily routine!'
      },
      dedicated_user: {
        progress: '{{current}} total active days',
        requirement: 'Be active for {{target}} total days (not consecutive)',
        action: 'Keep coming back and growing!'
      },
      perfect_month: {
        progress: 'Perfect days this month: {{current}}/{{target}}',
        requirement: 'Complete all three activity types every day for 30 days',
        action: 'Complete habits, journal, and goals daily!'
      },
      triple_crown: {
        progress_incomplete: 'Complete habits, journal, and goals today!',
        progress_complete: '✅ Triple crown earned!',
        requirement: 'Complete at least one habit, journal entry, and goal progress in one day',
        action: 'Do all three activity types today for the crown!'
      },
      balance_master: {
        progress: 'Balanced days: {{current}}/{{target}}',
        requirement: 'Use all three features (habits, journal, goals) in one day, {{target}} times total',
        action: 'Keep balancing all areas of growth!'
      },

      // MASTERY ACHIEVEMENTS (9 achievements = 27 keys)
      level_up: {
        progress: 'Reach Level 10 (current: Level {{current}})',
        requirement: 'Reach Level 10',
        action: 'Keep earning XP through activities!'
      },
      selfrise_expert: {
        progress: 'Reach Level 25 (current: Level {{current}})',
        requirement: 'Reach Level 25',
        action: 'You\'re becoming a SelfRise expert!'
      },
      selfrise_master: {
        progress: 'Reach Level 50 (current: Level {{current}})',
        requirement: 'Reach Level 50',
        action: 'Master level approaching - keep growing!'
      },
      ultimate_selfrise_legend: {
        progress: 'Reach Level 100 (current: Level {{current}})',
        requirement: 'Reach the maximum Level 100',
        action: 'The ultimate achievement - legendary status awaits!'
      },
      trophy_collector_basic: {
        progress: 'Unlock 10 achievements ({{current}}/{{target}})',
        requirement: 'Unlock 10 achievements total',
        action: 'Keep unlocking achievements across all categories!'
      },
      trophy_collector_master: {
        progress: 'Unlock 30 achievements ({{current}}/{{target}})',
        requirement: 'Unlock 30 achievements total',
        action: 'Master collector status - find all achievements!'
      },
      balance_master_alt: {
        progress: 'Balanced days: {{current}}/{{target}}',
        requirement: 'Use habits, journal, and goals in one day for {{target}} days',
        action: 'Keep using all three features daily!'
      },
      harmony_streak: {
        progress: 'Current harmony streak: {{current}} days',
        requirement: 'Maintain harmony (all features) for {{target}} consecutive days',
        action: 'Complete habits, journal, and goals every day!'
      },

      // SPECIAL ACHIEVEMENTS (14 achievements = 42 keys)
      lightning_start: {
        progress: 'Quick starts: {{current}}/{{target}}',
        requirement: 'Create and complete a habit on the same day ({{target}} times)',
        action: 'Create a habit and complete it today!'
      },
      seven_wonder: {
        progress: 'Active habits: {{current}}/{{target}}',
        requirement: 'Have {{target}} active habits simultaneously',
        action: 'Create more habits to reach {{target}} active habits!'
      },
      persistence_pays: {
        progress: 'Comebacks: {{current}}/{{target}}',
        requirement: 'Return to the app after 7+ days of inactivity ({{target}} times)',
        action: 'Even if you take a break, coming back is what matters!'
      },
      legendary_master: {
        progress: '{{current}}% towards legendary status',
        requirement: 'Complete all major milestones across all categories',
        action: 'Master every aspect of SelfRise to achieve legendary status!'
      },

      // Loyalty Achievements (10 achievements = 30 keys)
      loyalty_first_week: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '7 active days total',
        action: 'Keep using the app daily!'
      },
      loyalty_two_weeks_strong: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '14 active days total',
        action: 'Your commitment is growing!'
      },
      loyalty_three_weeks_committed: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '21 active days total',
        action: 'Three weeks of dedication!'
      },
      loyalty_month_explorer: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '30 active days total',
        action: 'Exploring your potential!'
      },
      loyalty_two_month_veteran: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '60 active days total',
        action: 'Experienced in personal growth!'
      },
      loyalty_century_user: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '100 active days total',
        action: 'Elite user status approaching!'
      },
      loyalty_half_year_hero: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '183 active days total',
        action: 'Your commitment is legendary!'
      },
      loyalty_year_legend: {
        progress: 'Active days: {{current}}/{{target}})',
        requirement: '365 active days total',
        action: 'Legendary status within reach!'
      },
      loyalty_ultimate_veteran: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '500 active days total',
        action: 'Ultimate dedication!'
      },
      loyalty_master: {
        progress: 'Active days: {{current}}/{{target}}',
        requirement: '1000 active days total',
        action: 'Master of loyalty - you are unstoppable!'
      },
    },
  },

  // Settings screen
  settings: {
    title: 'Settings',

    // Appearance
    appearance: 'Appearance',
    theme: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System Auto',
    themeDescription: 'Choose your preferred color scheme',
    themeSystemDescription: 'Matches your device settings',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    systemAuto: 'System Auto',
    systemAutoDescription: 'Matches your device settings',

    // Language
    language: 'Language',
    languageDescription: 'Select your preferred language',
    languageEnglish: 'English',
    languageGerman: 'Deutsch',
    languageSpanish: 'Español',

    // Feedback (haptics, sound, etc.)
    feedback: 'Feedback',
    hapticFeedback: 'Haptic Feedback',
    hapticFeedbackDescription: 'Vibration when tapping habits, completing challenges and other interactions',

    // Notifications
    notifications: 'Notifications',
    morningNotification: 'Morning Notification',
    eveningNotification: 'Evening Notification',
    notificationSettings: {
      errors: {
        loadFailed: 'Failed to load notification settings',
        permissionsTitle: 'Permissions Required',
        permissionsMessage: 'Notification permissions are needed to send you reminders. You can enable them in system settings.',
        permissionsFailed: 'Failed to request notification permissions',
        settingsFailed: 'Failed to open system settings',
        afternoonUpdateFailed: 'Failed to update afternoon reminder',
        eveningUpdateFailed: 'Failed to update evening reminder',
        afternoonTimeFailed: 'Failed to update afternoon reminder time',
        eveningTimeFailed: 'Failed to update evening reminder time',
      },
      buttons: {
        openSettings: 'Open Settings',
      },
    },

    // Analytics
    habitAnalytics: 'Habit Analytics',
    individualHabitStats: 'Individual Habit Stats',

    // Account
    account: 'Account',
    login: 'Login',
    register: 'Register',
    logout: 'Logout',

    // About
    about: 'About',
    version: 'Version',
    privacyPolicy: 'Privacy Policy',
    termsOfService: 'Terms of Service',

    // Privacy
    privacy: 'Privacy',
    privacyPolicyDescription: 'How SelfRise handles your data',
    privacySettings: 'Privacy Settings',
    privacySettingsDescription: 'Change your consent for ads and data',

    // Tutorial & Onboarding
    tutorial: 'Tutorial',
    tutorialReset: 'Restart Tutorial',
    tutorialResetDescription: 'Restart the tutorial from the beginning',
    howItWorks: 'How SelfRise Works',
    howItWorksDescription: 'The things that are not obvious at a glance',
    tutorialResetConfirmTitle: 'Restart Tutorial?',
    tutorialResetConfirmMessage: 'This will restart the tutorial from the beginning and guide you through the app again. This action cannot be undone.',

    // Common
    cancel: 'Cancel',
    reset: 'Restart',
    success: 'Success',
    errorTitle: 'Error',
    resetting: 'Resetting...',
  },
  

  // Gamification System
  gamification: {
    chapter: {
      overline: 'New chapter',
      line: 'Levels {{from}}–{{to}} lie ahead of you.',
    },
    levelPanel: {
      close: 'Close level details',
      allLevels: 'All levels',
      multiplier: '{{factor}} XP multiplier',
      timeLeftHours_one: '{{count}} h left',
      timeLeftHours_other: '{{count}} h left',
      timeLeftMinutes_one: '{{count}} min left',
      timeLeftMinutes_other: '{{count}} min left',
      harmonyDays: '{{done}} of {{required}} days',
      harmonyNext_one: 'Next one tomorrow',
      harmonyNext_other: 'Next one in {{count}} days',
      partHabits: 'Habits',
      partJournal: 'Journal',
      partGoals: 'Goals',
      partDone: '{{part}}: done today',
      partOpen: '{{part}}: not yet today',
      harmonyHint: 'A day counts with one habit done, three journal entries and one goal step.',
      switchOn: 'Switch on {{factor}} XP for {{hours}} h',
      readyTitle: '{{factor}} XP is ready',
      noteAction: 'Switch on',
    },
    // The level badge (migration E7)
    badge: {
      levelWithMark: 'Level {{level}}. {{mark}}',
      markRunning: '{{factor}} XP is on',
      markReady: '{{factor}} XP is ready to switch on',
      levelUpTag: 'LEVEL UP · {{level}}',
      levelUpLabel: 'Level up. Level {{level}}',
    },
    // Level label (used in level up modals)
    level: 'Level',

    // XP System
    xp: {
      amount: '{{xp}} XP',
      amountLost: '−{{xp}} XP',
      label: 'Experience Points',
      short: 'XP',
      gained: 'XP Gained',
      lost: 'XP Lost',
      total: 'Total XP',
      loading: 'Loading XP...',
      
      // Sources
      sources: {
        habit_completion: 'Habit Completion',
        habit_bonus: 'Habit Bonus',
        journal_entry: 'Journal Entry',
        journal_bonus: 'Journal Bonus',
        journal_bonus_milestone: 'Journal Bonus Milestone',
        goal_progress: 'Goal Progress',
        goal_completion: 'Goal Completion',
        goal_milestone: 'Goal Milestone',
        habit_streak_milestone: 'Habit Streak Milestone',
        journal_streak_milestone: 'Journal Streak Milestone',
        achievement_unlock: 'Achievement Unlock',
        general_activity: 'Activity',
        daily_engagement: 'Daily Engagement',
        monthly_challenge: 'Monthly Challenge',
        xp_multiplier_bonus: 'Multiplier Bonus',
        loyalty_milestone: 'Loyalty Milestone',
        daily_activity: 'Daily Activity',
        inactive_user_return: 'Comeback Bonus',
      },
      
      
      
      // Popup animations
      popup: {
        gained: 'Gained {{amount}} experience points from {{source}}',
        lost: 'Lost {{amount}} experience points from {{source}}',
        amount_label: '{{sign}} {{amount}} experience points',
      },


      // XP Notification Component - Source Names (plural forms for display)
      xpNotification: {
        sources: {
          habits: 'habits',
          journalEntries: 'journal entries',
          journalMilestones: 'journal milestones',
          goals: 'goals',
          goalProgress: 'goal updates',
          goalMilestones: 'goal milestones',
          streaks: 'streaks',
          achievements: 'achievements',
          monthlyChallenges: 'monthly challenges',
          multiplierBonuses: 'multiplier bonuses',
          recommendations: 'recommendations',
          activities: 'activities',
        },
        sources_one: {
          habits: 'habit',
          journalEntries: 'journal entry',
          journalMilestones: 'journal milestone',
          goals: 'goal',
          goalProgress: 'goal update',
          goalMilestones: 'goal milestone',
          streaks: 'streak',
          achievements: 'achievement',
          monthlyChallenges: 'monthly challenge',
          multiplierBonuses: 'multiplier bonus',
          recommendations: 'recommendation',
          activities: 'activity',
        },
        // Full sentences, not noun + a global "completed" — the old build said
        // "3 journal entries completed" and "streaks completed". Each language
        // needs its own verb (and in Spanish its own gender agreement), so the
        // whole phrase lives here.
        summaries: {
          habits: { one: 'Habit completed', other: '{{count}} habits completed' },
          journalEntries: { one: 'Journal entry written', other: '{{count}} journal entries written' },
          journalMilestones: { one: 'Journal milestone reached', other: '{{count}} journal milestones reached' },
          goalProgress: { one: 'Goal updated', other: '{{count}} goal updates logged' },
          goals: { one: 'Goal completed', other: '{{count}} goals completed' },
          goalMilestones: { one: 'Goal milestone reached', other: '{{count}} goal milestones reached' },
          streaks: { one: 'Streak milestone reached', other: '{{count}} streak milestones reached' },
          achievements: { one: 'Achievement unlocked', other: '{{count}} achievements unlocked' },
          monthlyChallenges: { one: 'Monthly challenge completed', other: '{{count}} monthly challenges completed' },
          multiplierBonuses: { one: 'Multiplier bonus earned', other: '{{count}} multiplier bonuses earned' },
          activities: { one: 'Activity completed', other: '{{count}} activities completed' },
        },
        messages: {
          completed: 'completed',
          balanced: 'Activities balanced (no net progress)',
          reversed: 'Progress reversed',
          updated: 'Activities updated',
          and: 'and',
        },
        announcements: {
          balanced: 'No net experience points gained or lost from recent activities',
          decreased: 'Lost {{xp}} experience points from recent activities',
          single: 'Gained {{xp}} experience points from completing {{count}} {{source}}',
          multipleSame: 'Gained {{xp}} experience points from completing {{count}} {{source}}',
          multipleMixed: 'Gained {{xp}} experience points from completing multiple activities',
        },
        accessibility: {
          notification: 'Experience points notification: {{message}}',
          amount: 'Experience points {{type}}: {{amount}}',
          typeGained: 'gained',
          typeLost: 'lost',
          typeBalanced: 'balanced',
        },
        unit: 'XP',
      },
    },

    // Progress and Levels
    progress: {
      xpToLevel: '{{xp}} XP to Level {{level}}',
      level: 'Level',
      progress: 'Progress',
      to_next_level: 'to Level {{level}}',
      xp_remaining: '{{xp}} XP remaining',
      loading: 'Loading XP...',
      levelProgressFull: 'Level {{currentLevel}}: {{progress}}% to Level {{nextLevel}}',
      xpProgressText: '{{current}}/{{total}} XP',
      levelProgressCompact: 'Level {{level}}: {{progress}}%',
      
      accessibility: {
        label: 'Experience level {{currentLevel}}, {{levelTitle}}. {{progress}} percent progress to level {{nextLevel}}. {{xpRemaining}} experience points remaining.{{#isMilestone}} This is a milestone level.{{/isMilestone}}',
        hint: 'Your current experience level and progress toward the next level.{{#isMilestone}} You have reached a special milestone level.{{/isMilestone}}',
      },
      
      
      
    },

    // Level System
    levels: {
      rank: {
        novice: 'Novice',
        beginner: 'Beginner',
        learner: 'Learner',
        apprentice: 'Apprentice',
        adept: 'Adept',
        seeker: 'Seeker',
        adventurer: 'Adventurer',
        practitioner: 'Practitioner',
        pathfinder: 'Pathfinder',
        specialist: 'Specialist',
        veteran: 'Veteran',
        expert: 'Expert',
        guardian: 'Guardian',
        warden: 'Warden',
        challenger: 'Challenger',
        master: 'Master',
        elite: 'Elite',
        champion: 'Champion',
        grandmaster: 'Grandmaster',
        mythic: 'Mythic',
      },
      journey: {
        title: 'Your journey',
        ofTotal: 'of {{total}}',
        range: 'Levels {{from}}–{{to}}',
        reached_one: '{{count}} of {{size}} reached',
        reached_other: '{{count}} of {{size}} reached',
        allReached: 'All reached',
        ahead: 'Still ahead',
        here: 'You are here',
        milestone: 'Milestone · Level {{level}}',
        milestoneTrophy: 'Milestone · trophy “{{name}}”',
        nextMilestone_one: 'Next milestone: Level {{level}} · {{count}} level to go',
        nextMilestone_other: 'Next milestone: Level {{level}} · {{count}} levels to go',
        top: 'You have reached the top.',
      },
      current: 'Current Level',
      next: 'Next Level',
      milestone: 'Milestone Level',
      rewards: 'Level Rewards',
      title: 'Level Title',
      description: 'Level Description',

      // Level Overview Screen
      overview: {
        currentBadge: 'Current',
        xpRequiredSuffix: 'XP required',
        rarity: {
          mythic: 'Mythic',
          legendary: 'Legendary',
          epic: 'Epic',
          rare: 'Rare',
          growing: 'Growing',
          beginner: 'Beginner',
        },
      },
    },


    // Celebration Modals
    celebration: {
      level_up_announcement: 'Congratulations! You have reached level {{level}}{{#isMilestone}}, a milestone level{{/isMilestone}}!',
      level_up_modal: 'Level {{level}} achievement{{#isMilestone}} milestone{{/isMilestone}} celebration',
      level_up_section_accessibility: 'Level {{level}} achievement{{#isMilestone}} milestone{{/isMilestone}} details',
      level_badge_accessibility: 'Level {{level}}{{#isMilestone}} milestone{{/isMilestone}} badge',
      level_title_accessibility: 'Level title: {{title}}',
      continue_button_accessibility: 'Continue and close celebration',
      continue_button_hint: 'Tap to close this celebration and return to the app',
      
      emoji: {
        daily_complete: 'Party celebration emoji',
        streak_milestone: 'Trophy celebration emoji',
        bonus_milestone: 'Star celebration emoji',
        level_up: 'Level up celebration emoji',
      },
    },

    // XP Multiplier
    multiplier: {
      activatedLine: 'You used habits, journal and goals every day. Everything you earn now counts {{factor}}.',
      harmonyOverline_one: 'Harmony streak · {{count}} day',
      harmonyOverline_other: 'Harmony streak · {{count}} days',
      boostTitle_one: '{{factor}}× XP for {{count}} hour',
      boostTitle_other: '{{factor}}× XP for {{count}} hours',
      welcomeBack: 'Welcome back',
      boostLine_one: '{{factor}}× XP for the next {{count}} hour',
      boostLine_other: '{{factor}}× XP for the next {{count}} hours',
      factorTag: '{{factor}}× XP',
      continue: 'Continue',
      harmonyActivated: 'Harmony Streak Activated!',
      achievementUnlocked: '🎯 Achievement Unlocked!',
      harmonyStreakLabel: 'Day Harmony Streak',
      bonusXP: 'Bonus XP',
      duration: 'Multiplier Duration',
      activated: '🚀 MULTIPLIER ACTIVATED!',
      activateButton: 'Activate 2x XP',
      duration24h: '24 hours',

      // XP Multiplier Indicator
      harmonyStreak: 'Harmony streak',
      harmonyStreakProgress: 'Harmony Streak: {{current}}/7',
      activeMultiplier: 'Active XP multiplier: {{multiplier}}x, {{time}} remaining',
      multiplierValue: '{{multiplier}}x XP',
      progressSubtext: 'Use all 3 features daily to unlock 2x XP',
      noMultiplier: 'No Multiplier',

      // Activation Messages
      activatingMultiplier: 'Activating harmony streak multiplier',
      multiplierActivatedMessage: 'Multiplier activated! {{multiplier}}x XP for {{hours}} hours',
      activationFailed: 'Activation failed: {{error}}',
      unknownError: 'Unknown error',

      // Accessibility Labels
      activateMultiplierAccessibility: 'Activate 2x XP multiplier for 24 hours. Current harmony streak: {{streak}} days',
      activateMultiplierHint: 'Double tap to activate multiplier',
      harmonyProgressAccessibility: 'Harmony streak progress: {{current}} of 7 days needed',

      // Modal Content
      achievementDescription: 'You\'ve used all three features (Habits, Journal, Goals) daily for {{days}} consecutive days! Enjoy double XP rewards for the next 24 hours.',
      shareButton: '🎉 Share',
      shareAccessibility: 'Share your achievement',


      // Countdown Timer
      timerAccessibility: 'XP Multiplier: {{multiplier}}x, {{time}} remaining',
      noActiveMultiplier: 'No active XP multiplier',

      // Service-level messages
      errors: {
        alreadyActive: 'Multiplier already active',
        alreadyRunning: '{{source}} multiplier is already running',
        needHarmonyStreak: 'Need {{days}} day harmony streak (current: {{current}})',
        onCooldown: 'Harmony multiplier is on cooldown',
        cannotActivate: 'Cannot activate harmony multiplier',
        cannotActivateInactive: 'Cannot activate inactive user boost',
        userInactiveButActive: 'User is inactive but multiplier already active',
        userNotInactive: 'User is not inactive ({{days}} days since last activity, need 4+)',
        challengeCooldownActive: 'Challenge multiplier on cooldown, try again later',
      },
      descriptions: {
        harmonyStreak: 'Harmony Streak: {{multiplier}}x XP ({{hours}}h remaining)',
        challengeReward: 'Challenge Reward: {{multiplier}}x XP ({{hours}}h remaining)',
        achievementBonus: 'Achievement Bonus: {{multiplier}}x XP ({{hours}}h remaining)',
        specialEvent: 'Special Event: {{multiplier}}x XP ({{hours}}h remaining)',
        welcomeBack: 'Welcome Back! {{multiplier}}x XP ({{hours}}h remaining)',
        default: '{{multiplier}}x XP Multiplier ({{hours}}h remaining)',
        harmonyActivated: 'Harmony Streak activated! {{hours}}h of 2x XP',
        welcomeBackBoost: 'Welcome back! 2x XP for {{hours}} hours',
        xpFor: '2x XP for {{hours}} hours',
        comebackBonus: 'Comeback bonus: {{days}} days away',
        achievementComboActivated: 'Achievement Combo! {{count}} achievements unlocked - {{hours}}h of {{multiplier}}x XP',
        achievementCombo: 'Achievement Combo: {{multiplier}}x XP ({{hours}}h remaining)',
        challengeCompletedActivated: 'Monthly Challenge Complete! {{stars}}★ - {{hours}}h of 1.5x XP',
      },
      notifications: {
        oneMoreDay: 'One more day of balanced activity to unlock 2x XP Multiplier!',
        moreDays: '{{days}} more days of balanced activity to unlock 2x XP Multiplier!',
      },
    },


    // Level tier descriptions
    levelTiers: {
      common: 'Common tier - Building the foundation of your personal growth journey.',
      rare: 'Rare tier - Developing consistency and deeper understanding of your habits.',
      epic: 'Epic tier - Mastering the art of self-improvement with advanced techniques.',
      legendary: 'Legendary tier - Achieving extraordinary growth and inspiring others.',
      mythic: 'Mythic tier - Transcending ordinary limits and becoming a true master.',
      default: 'Continuing your journey of personal growth and self-improvement.',
    },


    // XP Source descriptions
    xpSources: {
      habitCompletion: 'Completed scheduled habit',
      habitBonus: 'Completed habit on non-scheduled day',
      habitStreakMilestone: 'Reached habit streak milestone',
      journalEntry: 'Created journal entry',
      journalBonus: 'Created bonus journal entry',
      journalBonusMilestone: 'Reached journal bonus milestone',
      journalStreakMilestone: 'Reached journal streak milestone',
      goalProgress: 'Added progress to goal',
      goalCompletion: 'Completed a goal',
      goalMilestone: 'Reached goal milestone',
      achievementUnlock: 'Unlocked an achievement',
      monthlyChallenge: 'Completed monthly challenge',
      xpMultiplierBonus: 'XP multiplier bonus applied',
    },


    // Sources with icon descriptions for accessibility
    sources: {
      habit_completion: {
        icon_description: 'Running person icon representing habit completion',
      },
      habit_bonus: {
        icon_description: 'Running person icon representing habit bonus',
      },
      journal_entry: {
        icon_description: 'Writing icon representing journal entry',
      },
      journal_bonus: {
        icon_description: 'Writing icon representing journal bonus',
      },
      journal_bonus_milestone: {
        icon_description: 'Star icon representing journal bonus milestone achievement',
      },
      goal_progress: {
        icon_description: 'Target icon representing goal progress',
      },
      goal_completion: {
        icon_description: 'Target icon representing goal completion',
      },
      goal_milestone: {
        icon_description: 'Star icon representing goal milestone',
      },
      habit_streak_milestone: {
        icon_description: 'Fire icon representing habit streak milestone',
      },
      journal_streak_milestone: {
        icon_description: 'Fire icon representing journal streak milestone',
      },
      achievement_unlock: {
        icon_description: 'Trophy icon representing achievement unlock',
      },
      weekly_challenge: {
        icon_description: 'Trophy icon representing weekly challenge completion',
      },
      general_activity: {
        icon_description: 'Sparkles icon representing general activity',
      },
      monthly_challenge: {
        icon_description: 'Calendar icon representing monthly challenge progress',
      },
      xp_multiplier_bonus: {
        icon_description: 'Lightning bolt icon representing comeback bonus multiplier',
      },
      loyalty_milestone: {
        icon_description: 'Medal icon representing loyalty milestone',
      },
      daily_activity: {
        icon_description: 'Sparkles icon representing daily activity',
      },
      inactive_user_return: {
        icon_description: 'Lightning bolt icon representing comeback bonus',
      },
    },

    // Validation messages
    validation: {
      xpMustBePositive: 'XP amount must be positive',
      xpSubtractMustBePositive: 'XP amount to subtract must be positive',
    },
  },

  // Days of week
  days: {
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday',
    sunday: 'Sunday',
    short: {
      monday: 'Mon',
      tuesday: 'Tue',
      wednesday: 'Wed',
      thursday: 'Thu',
      friday: 'Fri',
      saturday: 'Sat',
      sunday: 'Sun',
    },
    shortest: {
      monday: 'Mo',
      tuesday: 'Tu',
      wednesday: 'We',
      thursday: 'Th',
      friday: 'Fr',
      saturday: 'Sa',
      sunday: 'Su',
    },
  },

  // Help system
  help: {
    // Help rules of the new look (migration E6, 7.10) — one source for the sheet and the rules page
    topics: {
      pace: 'How the pace is worked out',
      journalDay: 'How the journal day works',
      frozen: 'How a frozen streak works',
      multiplier: 'How the XP multiplier works',
      makeUp: 'How missed days are made up',
      stars: 'How challenge stars work',
    },
    rules: {
      pace: {
        title: 'Your pace, in plain words',
        text: 'A goal with a deadline compares your pace with the straight line to it and tells you whether you’ll make it.',
      },
      three: {
        title: 'Three entries keep your streak',
        text: 'Write three a day and the streak grows by one. Each of the three earns {{perEntry}} XP.',
      },
      bonus: {
        title: 'Writing more pays a bonus',
        text: 'Entries 4, 8 and 13 of a day add +{{star}}, +{{flame}} and +{{crown}} XP. Entries 4 to 13 earn {{each}} XP each; after the 13th, nothing more.',
      },
      frozen: {
        title: 'A missed day freezes the streak',
        text: 'It doesn’t break. Watch one short ad for each missed day, up to {{maxDays}} days, and it carries on. Or start fresh. New entries wait until you decide.',
      },
      harmony: {
        title: '{{days}} days of all three = {{factor}} XP',
        text: 'A day counts with one habit done, three journal entries and one goal step. After {{days}} in a row, switch it on from the level badge: everything earns {{factor}} XP for {{hours}} hours. The next one is possible {{cooldownDays}} days later.',
      },
      makeUp: {
        title: 'An extra day makes up for a missed one',
        text: 'Did a habit on a day it wasn’t planned? It covers a planned day you missed in the same week, Monday to Sunday, one for one. The saved day shows as a ring, linked to the day that made it up.',
      },
      stars: {
        title: 'Stars per area',
        text: 'Each area has 1 to 5 stars, and more stars mean a bigger challenge and a bigger reward. Finishing adds a star to its area. Two months in a row without finishing take one away when the second ends under {{keepPercent}} %.',
      },
      warmUp: {
        title: 'Warm-ups first',
        text: 'With fewer than {{activeDays}} active days you get easy warm-ups. They don’t change your stars — but after {{inRow}} in a row, your highest area steps down by one so the next ones fit.',
      },
    },
    allRules: 'All the rules',
    howItWorksIntro: 'Everything below is something the app does for you that you cannot see on screen. The obvious parts are not here.',
    sections: {
      habits: 'Habits',
      journal: 'My Journal',
      goals: 'Goals',
      progress: 'XP and progress',
    },
    // Habits screen help
    habits: {
      scheduling: {
        title: 'Habit Scheduling',
        content: 'You\'re in control! Choose which days your habit should be active. Want daily motivation? Go for every day! Prefer weekdays only? You got it! Custom scheduling gives you the freedom to build habits that actually fit your life.'
      },
      bonusConversion: {
        title: 'Bonus Conversion',
        content: 'Going above and beyond? We love that energy! 🔥 When you complete more than your daily goal, those extra efforts turn into bonus XP. It\'s our way of celebrating your amazing dedication!'
      },
      makeupFunction: {
        title: 'Smart Make-up System',
        content: 'Life happens, and we\'ve got your back! ✨ When you miss a scheduled day, any bonus completions that you earn can automatically convert to "make-up" that day. Look for the golden checkmark ✓ in your calendar - it means you recovered a missed day with your extra effort!'
      }
    },

    // Journal screen help
    journal: {
      selfRiseStreak: {
        title: 'SelfRise Streak',
        content: 'This is your overall growth journey! 🌱 To keep your streak going, write at least 3 gratitude entries each day. This tracks your daily engagement across everything - habits, goals, and journal. It\'s the big picture of your awesome progress!'
      },
      debtRecovery: {
        title: 'Streak Recovery',
        content: 'Life happens, and that\'s totally okay! 💪 If you miss a day, watch a quick ad to bring it back — one ad per missed day, up to 3 days. We believe in second chances and getting you back on track!'
      }
    },

    // Goals screen help
    goals: {
      overview: {
        title: 'Create Any Goal',
        content: 'You can create absolutely any goal you want! 🎯 Just enter your custom units (books, miles, hours, pages, kilometers, etc.) and set your target amount. That\'s it - the app will track your progress!'
      },
      predictions: {
        title: 'Smart Goal Predictions',
        content: 'We\'re like your personal progress fortune teller! 🔮 Our smart system analyzes your patterns and gives you realistic timelines. No more guessing - you\'ll know exactly when you\'ll crush that goal!'
      },
    },

    // Home dashboard help
    home: {
      recommendations: {
        title: 'Your Personal Suggestions',
        content: 'These are made just for you! ⭐ Based on your unique patterns and progress, we suggest ways to stay motivated and discover exciting new opportunities. It\'s like having a personal coach!'
      },
      // Replaces the retired tutorial's dedicated "quick actions" step —
      // taught here, at the moment the user is looking at the buttons.
      quickActions: {
        title: 'Quick Actions',
        content: 'Shortcuts to the things you do most 🚀 Add a habit, jot down a gratitude or a self-praise, or set a new goal — without hunting through the tabs.'
      },
      xpSystem: {
        title: 'Your XP Journey',
        content: 'Level up your life! 🚀 Every habit, journal entry, and goal step earns you XP. Watch your progress bar fill up and celebrate each new level you reach. You\'re literally growing stronger every day!'
      },
    },

    // Achievements help - removed standard gaming concepts
    achievements: {
      // Removed standard achievement concepts as they're intuitive to users
    },

    // Monthly challenges help
    challenges: {
      templates: {
        // HABITS templates
        habits_consistency_master: {
          title: 'Consistency Master',
          description: 'Complete your scheduled habits consistently throughout the month',
          requirement: 'Complete scheduled habit tasks',
          bonus1: 'Perfect completion (+20% bonus)',
          bonus2: 'Monthly streak continuation (+100 XP per month)',
          bonus3: 'Weekend consistency bonus (+50 XP)'
        },
        habits_variety_champion: {
          title: 'Variety Champion',
          description: 'Explore different habits each week to build a diverse routine',
          requirement: 'Complete different habits each week',
          bonus1: 'New habit discovery (+25 XP per new habit)',
          bonus2: 'Weekly variety milestone (+30 XP per week)',
          bonus3: 'Category balance bonus (+100 XP)'
        },
        habits_streak_builder: {
          title: 'Streak Builder',
          description: 'Maintain consistent habit streaks throughout the month',
          requirement: 'Maintain habit streaks for consecutive days',
          bonus1: 'Streak milestone rewards (+50 XP per 7-day streak)',
          bonus2: 'Multiple habit streaks (+75 XP bonus)',
          bonus3: 'Perfect month streak (+200 XP)'
        },
        habits_bonus_hunter: {
          title: 'Bonus Hunter',
          description: 'Go beyond your scheduled habits with bonus completions',
          requirement: 'Complete bonus habits above your schedule',
          bonus1: 'Bonus completion rewards (+15 XP per bonus)',
          bonus2: 'Daily bonus champion (+50 XP for 5+ bonuses)',
          bonus3: 'Monthly bonus master (+200 XP)'
        },
        // JOURNAL templates
        journal_reflection_expert: {
          title: 'Reflection Expert',
          description: 'Write daily journal entries throughout the month',
          requirement: 'Write journal entries on target number of days',
          bonus1: 'Daily reflection reward (+15 XP per day)',
          bonus2: 'Weekly consistency (+60 XP per week)',
          bonus3: 'Perfect journaling month (+250 XP)'
        },
        journal_gratitude_guru: {
          title: 'Gratitude Guru',
          description: 'Focus on gratitude-themed journal entries',
          requirement: 'Write gratitude-focused journal entries',
          bonus1: 'Gratitude entry bonus (+20 XP per entry)',
          bonus2: 'Weekly gratitude streak (+75 XP)',
          bonus3: 'Monthly gratitude master (+250 XP)'
        },
        journal_consistency_writer: {
          title: 'Consistency Writer',
          description: 'Maintain daily journal writing streak',
          descriptionDynamic_one: 'Journal every single day with 1 entry per day to build an unbreakable habit',
          descriptionDynamic_other: 'Journal every single day with {{count}} entries per day to build an unbreakable habit',
          requirement: 'Write journal entries consecutively',
          bonus1: 'Daily streak reward (+25 XP per day)',
          bonus2: 'Weekly streak milestone (+100 XP)',
          bonus3: 'Unbroken month streak (+400 XP)'
        },
        journal_depth_explorer: {
          title: 'Depth Explorer',
          description: 'Write detailed, thoughtful journal entries',
          requirement: 'Write detailed entries (200+ characters)',
          bonus1: 'Detailed entry bonus (+30 XP per entry)',
          bonus2: 'Thoughtful reflection (+100 XP weekly)',
          bonus3: 'Master wordsmith (+350 XP monthly)'
        },
        // GOALS templates
        goals_progress_champion: {
          title: 'Progress Champion',
          description: 'Make consistent daily progress towards your goals',
          requirement: 'Make goal progress on target number of days',
          bonus1: 'Daily progress achievement (+20 XP per day)',
          bonus2: 'Weekly consistency (+50 XP per week)',
          bonus3: 'Perfect progress month (+200 XP)'
        },
        goals_completion_master: {
          title: 'Achievement Unlocked',
          description: 'Complete multiple goals throughout the month',
          requirement: 'Complete target number of goals',
          bonus1: 'Goal completion bonus (+100 XP per goal)',
          bonus2: 'Multi-goal achievement (+150 XP for 3+ goals)',
          bonus3: 'Big goal bonus (+200 XP for 1000+ value goals)'
        },
        // CONSISTENCY templates
        consistency_triple_master: {
          title: 'Triple Master',
          description: 'Use all three features (habits, journal, goals) every day',
          requirement: 'Use habits, journal, and goals daily',
          bonus1: 'Perfect triple day (+30 XP per day)',
          bonus2: 'Weekly triple achievement (+100 XP per week)',
          bonus3: 'Monthly triple master (+300 XP)'
        },
        consistency_perfect_month: {
          title: 'Perfect Month',
          description: 'Achieve daily minimums (1+ habits, 3+ journal entries) consistently',
          requirement: 'Meet daily minimum requirements consistently',
          bonus1: 'Perfect day achievement (+50 XP per day)',
          bonus2: 'Perfect week bonus (+200 XP per week)',
          bonus3: 'Flawless month (+500 XP for 100%)'
        },
        consistency_xp_champion: {
          title: 'XP Champion',
          description: 'Accumulate total XP through consistent monthly engagement',
          requirement: 'Accumulate XP through all app activities monthly',
          bonus1: 'Milestone achievements (+50 XP per milestone)',
          bonus2: 'Consistency bonuses (+100 XP per bonus)',
          bonus3: 'Perfect month completion (+500 XP for reaching 100%)'
        },
        consistency_balance_expert: {
          title: 'Balance Expert',
          description: 'Maintain balanced XP sources (no single source >60% of total)',
          requirement: 'Maintain balanced feature usage',
          bonus1: 'Perfect balance bonus (+100 XP per week)',
          bonus2: 'Variety champion (+150 XP monthly)',
          bonus3: 'Harmony achievement (+200 XP for exceptional balance)'
        }
      },
      detail: {
        tabOverview: 'Overview',
        tabCalendar: 'Calendar',
        tabTips: 'Tips',
        sectionDescription: 'Challenge Description',
        sectionTimeline: 'Timeline',
        labelDaysRemaining: 'Days Remaining',
        labelActiveDays: 'Active Days',
        labelTotalDays: 'Total Days',
        sectionRequirements: 'Requirements Progress',
        sectionTips: 'Tips for Success',
        sectionStrategy: 'Monthly Strategy',
        sectionRewards: 'Rewards',
        rewardDescription: 'Complete all requirements to earn this XP reward. Perfect completion (100%) earns bonus XP!',
        completed: '✓ Completed',
      },
      starDifficulty: {
        title: 'Challenge Star Rating',
        content: 'Ready for a challenge? ⭐ Pick your adventure level! 1-star challenges are perfect for getting started, while 5-star challenges are for the ultimate achievers. Higher stars mean bigger XP rewards and bragging rights!'
      },
    },

  },

  // Tutorial System
  tutorial: {
    // Onboarding preferences gate (first launch: language, theme, notifications).
    // Everything else that lived here belonged to the 25-step tour and went with it.
    languageSetup: {
      title: 'Choose Your Language 🌍',
      subtitle: 'Select your preferred language. You can change it anytime in Settings.',
      confirm: 'Confirm',
    },
    themeSetup: {
      title: 'Choose Your Look 🎨',
      subtitle: 'Pick a light or dark appearance. You can change it anytime in Settings.',
      light: 'Light',
      dark: 'Dark',
      confirm: 'Confirm',
    },
  },

  // Onboarding — the 3-screen flow replacing the 25-step tutorial.
  // Screen 0 (language / theme / notifications) still lives under `tutorial.*`
  // because OnboardingPreferencesModal is kept as-is.
  // Tiles use their visible label as the accessibility label (correct practice),
  // so only non-textual controls need their own a11y string here.
  onboarding: {
    skip: 'Skip',
    // A single welcome beat between the settings questions and the first real
    // ask. Three lines and one button — the old tutorial reached 25 steps by
    // letting screens like this multiply.
    welcome: {
      title: 'Welcome to SelfRise',
      // The brand slogan ("SelfRise, build a better life") — the same line the
      // marketing videos use, so a new user lands on what they were promised.
      tagline: 'Build a better life, one small step a day.',
      promise: 'In a moment we\'ll set up your first habit and your first goal. It takes a minute — and you can change anything later.',
      cta: 'Let\'s go',
    },
    progressA11y: 'Step {{current}} of {{total}}',

    habit: {
      title: 'What do you want to do regularly?',
      subtitle: 'Pick one to start with. You can change everything later.',
      customTile: 'Something else',
      nameLabel: 'Habit Name',
      namePlaceholder: 'e.g., Go for a walk',
      daysLabel: 'Which Days?',
      colorLabel: 'Select Color',
      iconLabel: 'Select Icon',
      cta: 'Create Habit',
    },

    habitPresets: {
      water: 'Drink water',
      exercise: 'Exercise',
      read: 'Read',
      meditate: 'Meditate',
      sleep: 'Go to bed on time',
      eatHealthy: 'Eat healthy',
    },

    goal: {
      title: 'What do you want to achieve?',
      subtitle: 'Pick a goal. The number is only a suggestion — change it freely.',
      customTile: 'Something else',
      nameLabel: 'Goal Name',
      namePlaceholder: 'e.g., Run a half marathon',
      targetLabel: 'Target',
      unitLabel: 'Unit',
      cta: 'Create Goal',
    },

    // Screen 3: the ask card (names the habit from screen 1; title/body are the
    // fallback when it is unknown), then a full-screen ending — "Day 1 done"
    // after a real check, or the honest "later" variant without rewards.
    done: {
      title: 'One last step',
      body: 'Tick off your habit and watch your XP grow.',
      askTitleNamed: 'Last step: tick off “{{habit}}”',
      askBodyNamed: "Tap the circle next to it once you've done it today.",
      later: "I'll do it later",
      dayOneTitle: 'Day 1 done 🔥',
      dayOneBodyReminders: "That's SelfRise: one small step a day. Come back tomorrow, we'll remind you in the afternoon.",
      dayOneBodyNoReminders: "That's SelfRise: one small step a day. Come back tomorrow and keep your streak growing.",
      laterTitle: 'Your journey starts today 🌱',
      laterBodyNamed: "Tick off “{{habit}}” once you've done it today. That's your Day 1.",
      laterBody: "Tick off your habit once you've done it today. That's your Day 1.",
      laterReminder: "We'll remind you.",
      statXp: '+{{xp}} XP today',
      statLevel: 'Level {{level}}',
      statStreak: '1-day streak',
      cta: "Let's do this",
      learnMore: 'How it all works →',
    },
  },

  // Notifications
  notifications: {
    priming: {
      title: 'Stay on Track 🔔',
      message: "We'll send you two gentle daily reminders — an afternoon nudge and an evening check-in — so your habits and journal never slip your mind. You can change the times or turn them off anytime in Settings.",
      allow: 'Yes, remind me',
      later: 'Not now',
    },
    disabled: 'Notifications Disabled',
    enableTap: 'Tap to enable notifications',
    enablePrompt: 'Enable notifications to receive reminders.',
    settingsTap: 'Tap to open system settings',
    settingsPrompt: 'Open system settings to enable notifications.',
    afternoonReminder: 'Afternoon Reminder',
    afternoonDescription: 'Motivational check-in',
    eveningReminder: 'Evening Reminder',
    eveningDescription: 'Smart task reminder',
    // Android notification channels
    channels: {
      reminders: {
        name: 'Daily Reminders',
        description: 'Notifications to help you stay on track with your habits and goals',
      },
    },
    // Daily reminder notifications
    reminders: {
      afternoon: {
        variant1: {
          title: 'SelfRise Check-in ☀️',
          body: "How's your day going? Don't forget your goals and habits! 🚀",
        },
        variant2: {
          title: 'Afternoon Motivation 💪',
          body: 'You still have time! Check your habits and goals 💪',
        },
        variant3: {
          title: 'Progress Time 🎯',
          body: 'Afternoon check-in: How are you doing with your goals? 🎯',
        },
        variant4: {
          title: 'Micro-win Moment ✨',
          body: 'Time for a micro-win! Can you complete one more habit? 🏃‍♂️',
        },
      },
      evening: {
        incomplete_habits: {
          title: 'You still have habits to complete! 🏃‍♂️',
          body_one: 'You have 1 habit left to complete. Let\'s do this!',
          body_other: 'You have {{count}} habits left to complete. Let\'s do this!',
        },
        missing_journal: {
          title: 'Evening reflection time 📝',
          body_one: 'Don\'t forget to write 1 more journal entry!',
          body_other: 'Don\'t forget to write {{count}} more journal entries!',
        },
        bonus_opportunity: {
          title: 'Bonus opportunity! ⭐',
          body: 'You still have time for bonus entries! (currently {{count}}/10)',
        },
        goal_progress: {
          title: 'Your goals are waiting 🎯',
          body: "You haven't added progress to any goal today. Take one small step!",
        },
        fallback: {
          title: 'Evening check-in 🌙',
          body: 'Time for evening reflection! What did you accomplish today? 📝',
        },
        // Generic messages for future days (no specific numbers - always truthful)
        generic: {
          variant1: {
            title: 'Evening Check-in 🌙',
            body: 'How did your day go? Check your habits and journal! 📝',
          },
          variant2: {
            title: 'Time for Reflection ✨',
            body: "Don't forget to review your habits and add a journal entry!",
          },
          variant3: {
            title: 'Daily Progress 🎯',
            body: 'Have you completed your habits today? Take a moment to reflect.',
          },
          variant4: {
            title: 'Evening Reminder 💫',
            body: 'Your habits and journal are waiting! End the day strong.',
          },
        },
      },
    },
  },

  // Social features
  social: {
    // Share feature
    share: {
      achievementUnlockedTitle: '🏆 Achievement Unlocked: {{name}}!',
    },
    // Phase 7: DailyHeroesSection
    dailyHeroes: {
      title: 'Daily Heroes 🦸‍♀️',
      subtitle: 'Anonymous achievements to inspire you',
      loading: 'Loading inspiring achievements...',
      tryAgain: 'Try Again',
      noHeroes: 'No heroes available right now',
      noHeroesSubtitle: 'Check back later for new inspiration!',
      footer: 'Every achievement shared here is from a real user journey. You\'re not alone! 💪',
      inspiring: 'Inspiring',
      daysActive: '{{days}} days active',
      heroLevel: 'Level {{level}}',
      today: '🟢 Today',
      yesterday: '🟡 Yesterday',
      recent: '🔵 Recent',
      heroAccessibilityLabel: 'Anonymous hero achieved {{achievement}}',
      loadError: 'Failed to load daily heroes',
    },
    // Phase 8: LoyaltyCard
    // NOTE (Fáze 12, N-12.2): a duplicate `notifications` block used to sit here.
    // NotificationSettings reads the top-level `notifications.*` keys, never
    // `social.notifications.*`, so this copy existed only in EN and was dead.
    loyalty: {
      loadingData: 'Loading loyalty data...',
      unavailableData: '⚠️ Loyalty data unavailable',
      journeyTitle: '🏆 Loyalty Journey',
      activeDays: 'Active Days',
      daysRemaining: 'days remaining',
      maxReached: 'You\'ve reached maximum loyalty!',
      daysOfDedication: 'days of dedication',
      currentStreak: 'Current Streak',
      longestStreak: 'Longest Streak',
      level: 'Level',
    },
    quote: {
      copy: 'Copy',
      share: 'Share',
      copiedTitle: '📋 Copied!',
      copiedMessage: 'Quote copied to clipboard.',
      copyError: 'Failed to copy quote. Please try again.',
      title: '✨ Motivational Quote',
      dailyInspiration: 'Daily inspiration',
      personalizedJourney: 'Personalized for your journey',
      sharedFrom: 'Shared from SelfRise - Your Personal Growth Journey',
    },
    achievements: {
      shareSuccessTitle: '🎉 Shared Successfully!',
      shareSuccessMessage: 'Your achievement has been shared. Keep up the great work!',
      shareError: 'Failed to share achievement. Please try again.',
      copiedTitle: '📋 Copied!',
      copiedMessage: 'Achievement details copied to clipboard. You can now paste it anywhere!',
      shareAchievementTitle: 'Share Achievement',
      shareAchievementDescription: 'Share using your device\'s built-in sharing options',
      copyClipboardTitle: 'Copy to Clipboard',
      copyClipboardDescription: 'Copy achievement details to your clipboard',
    },
    achievements_filters: {
      allCategories: 'All Categories',
      habitsCategory: 'Habits',
      journalCategory: 'Journal',
      goalsCategory: 'Goals',
      consistencyCategory: 'Consistency',
      masteryCategory: 'Mastery',
      specialCategory: 'Special',
      categoryLabel: 'Category',
      rarityLabel: 'Rarity',
      recentLabel: 'Recent',
      alphabeticalLabel: 'A-Z',
      sortByLabel: 'Sort By',
      unlockedOnlyLabel: 'Unlocked Only',
      allRarities: 'All Rarities',
      commonRarity: 'Common',
      rareRarity: 'Rare',
      epicRarity: 'Epic',
      legendaryRarity: 'Legendary',
    },
    achievements_trophies: {
      habitMastery: 'Complete all habit-related achievements',
      journalMastery: 'Master all aspects of reflective journaling',
      goalMastery: 'Achieve mastery in goal setting and completion',
      legendaryCollector: 'Collect all legendary achievements',
      epicCollector: 'Unlock all epic achievements',
      universalBeginning: 'Take your first steps in all areas',
      consistencyMaster: 'Master the art of consistency',
      timeMaster: 'Excel in time-based achievements',
    },
    trophy_combinations: {
      title: 'Trophy Collections',
      subtitle: 'Complete themed sets for bonus rewards',
      collectionsCompleted: 'Collections\nCompleted',
      bonusXPEarned: 'Bonus XP\nEarned',
      collectionRate: 'Collection\nRate',
      collectionComplete: '🎉 Collection Complete!',
      completedProgress: '{{completed}}/{{total}} completed',
      moreToUnlock: '{{count}} more to unlock',
      collections: {
        'habits-master': 'Habits Master',
        'journal-sage': 'Journal Sage',
        'goal-champion': 'Goal Champion',
        'legendary-collector': 'Legendary Collector',
        'epic-hunter': 'Epic Hunter',
        'first-steps': 'Foundation Builder',
        'consistency-king': 'Consistency King',
        'time-master': 'Time Master',
      },
    },
    loyalty_progress: {
      keepGrowing: 'Keep growing!',
      level: 'Level',
      loadingData: 'Loading loyalty data...',
      unavailableData: '⚠️ Loyalty data unavailable',
      journeyTitle: '🏆 Loyalty Journey',
      activeDays: 'Active Days',
      progressNext: 'Building toward {{name}}: {{days}} active days remaining',
      daysRemaining: 'days remaining',
      maximumReached: "You've reached maximum loyalty!",
      daysOfDedication: 'days of dedication',
      currentStreak: 'Current Streak',
      longestStreak: 'Longest Streak',
      // Motivation messages based on days remaining
      motivation: {
        oneDay: 'Just 1 more active day to unlock {{name}}!',
        fewDays: '{{days}} active days to {{name}} - so close!',
        withinReach: '{{name}} is within reach: {{days}} days to go!',
        building: 'Building toward {{name}}: {{days}} active days remaining',
        continuing: 'Your loyalty journey continues toward {{name}}',
      },
      levels: {
        newcomer: {
          name: 'Newcomer',
          description: 'Beginning your journey'
        },
        explorer: {
          name: 'Explorer',
          description: 'Discovering your potential'
        },
        veteran: {
          name: 'Veteran',
          description: 'Seasoned in growth'
        },
        legend: {
          name: 'Legend',
          description: 'Legendary commitment'
        },
        master: {
          name: 'Loyalty Master',
          description: 'Ultimate dedication'
        }
      }
    },
    days: {
      monday: 'Mo',
      tuesday: 'Tu',
      wednesday: 'We',
      thursday: 'Th',
      friday: 'Fr',
      saturday: 'Sa',
      sunday: 'Su',
    },
    // Filters - labels for header
    filterLabels: {
      category: 'Category',
      rarity: 'Rarity',
      sortBy: 'Sort By',
    },
    // Trophy combinations
    combinations: {
      collections: 'Collections',
      completed: 'Completed',
      earned: 'Earned',
      collection: 'Collection',
      rate: 'Rate',
    },
    // Achievement states
    states: {
      new: 'NEW',
      keepGrowing: 'Keep growing!',
      level: 'Level',
    },
    // Achievement History
    history: {
      newBadge: 'NEW',
      emptyTitle: 'No Trophies Yet',
      recentVictories: 'Recent Victories',
      latestAchievements_one: 'Your latest {{count}} achievement',
      latestAchievements_other: 'Your latest {{count}} achievements',
      moreAchievements: 'And {{count}} more in your collection...',
    },
    // Achievement Tooltip
    tooltip: {
      completed: '✅ Achievement Completed',
      progressAndRequirements: '📊 Progress & Requirements',
      requirement: 'Requirement:',
      currentProgress: 'Current Progress:',
      nextSteps: '💡 Next Steps:',
      smartTips: '💡 Smart Tips',
    },
    // Achievement Detail Modal
    detail: {
      category: 'Category:',
      rarity: 'Rarity:',
      xpReward: 'XP Reward:',
    },
    // Trophy Room
    trophyRoom: {
      title: '🏆 Trophy Room',
      subtitle: 'Your Personal Hall of Fame',
      qualitySection: 'Trophy Quality',
      categoryProgress: '{{unlocked}} of {{total}} unlocked',
    },
    // Share Achievement Modal
    shareModal: {
      title: 'Share Achievement',
      subtitle: 'Celebrate your progress! 🎉',
      preparing: 'Preparing your achievement... 🏆',
      messagePreview: 'Share Message Preview',
      sharingOptions: 'Sharing Options',
      privacyProtected: 'Privacy Protected',
      privacyDescription: 'Your personal information is never shared. Only achievement progress and motivational content are included in shares.',
      loadError: 'Unable to load achievement data',
    },
  },

  // Challenges
  challenges: {
    guidance: {
      habitsTarget: '🎯 Target: {{target}} habit completions this month (about {{daily}} per day)',
      habitsTip: '💡 Tip: Start with 1-2 habits and build consistency before adding more',
      journalTarget: '📝 Target: {{target}} journal entries this month (about {{daily}} per day)',
      journalTip: '💡 Tip: Even short entries count - focus on the habit of daily writing',
      goalsTarget: '🎯 Target: {{target}} days of goal progress this month',
      goalsTip: "💡 Tip: Make progress daily, even if it's just updating your goals",
      consistencyTarget: '⭐ Target: {{target}} consistent activity days this month',
      consistencyTip: '💡 Tip: Try to use multiple features each day for maximum consistency',
      checkProgress: '📊 Check your progress weekly to stay on track',
      buildHabit: '🎉 Remember: This first month is about building the habit, not perfection',
    },
  },

  // Gratitude/Journal
  gratitude: {
    daily: {
      title: 'Today\'s Journal Progress',
    },
    export: {
      title: 'Export Journal',
      textFormat: 'Text Format',
      jsonFormat: 'JSON Format',
      exporting: 'Exporting your journal...',
    },
    edit: {
      title: 'Edit journal entry',
    },
    bonus: {
      label: 'BONUS',
    },
  },


  // Accessibility labels
  accessibility: {
    activateMultiplier: 'Activate 2x XP multiplier',
    achievementGrid: 'Achievement grid',
    closeAchievementDetails: 'Close achievement details',
    shareAchievement: 'Share achievement',
    shareYourAchievement: 'Share your achievement',
    continueWithMultiplier: 'Continue using the app with multiplier active',
    multiplierCelebration: 'XP Multiplier activation celebration',
    getNewQuote: 'Get new quote',
    copyQuoteToClipboard: 'Copy quote to clipboard',
    shareQuote: 'Share quote',
    viewAllLevels: 'View all levels',
    refreshDailyHeroes: 'Refresh daily heroes',
    closeSharingModal: 'Close sharing modal',
    closeHelp: 'Close help',
    particleEffects: '{{type}} celebration with {{intensity}} intensity particle effects',
    hints: {
      openLevelOverview: 'Opens level overview screen',
      doubleTapShowHelp: 'Double tap to show help information',
      tapForInspiration: 'Tap to see more inspiration',
    },
  },


};

export default en;
