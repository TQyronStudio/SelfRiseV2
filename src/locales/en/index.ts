import { TranslationKeys } from '../../types/i18n';

const en: TranslationKeys = {
  // Navigation
  tabs: {
    home: 'Home',
    habits: 'Habits',
    journal: 'My Journal',
    goals: 'Goals',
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
      strongestText: '{{name}} — {{rate}}% of what you planned.',
      focus: 'Worth a look',
      focusText: '{{name}} is at {{rate}}%. A lighter schedule might help.',
    },
    stats: {
      title: 'Your habits',
      periodDays_one: '{{count}} day',
      periodDays_other: '{{count}} days',
      periodYear: 'Year',
      sameAsWeek: 'Same as the week before',
      betterThanWeek_one: '{{count}} point better than the week before',
      betterThanWeek_other: '{{count}} points better than the week before',
      lowerThanWeek: 'Lighter than the week before',
      sameAsDays: 'Same as the {{days}} days before',
      betterThanDays_one: '{{count}} point better than the {{days}} days before',
      betterThanDays_other: '{{count}} points better than the {{days}} days before',
      lowerThanDays: 'Lighter than the {{days}} days before',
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
      entriesTodayBonus_one: '{{goal}} of {{goal}} + {{count}} bonus',
      entriesTodayBonus_other: '{{goal}} of {{goal}} + {{count}} bonus',
      writeEntry: 'Write an entry',
    },
    hero: {
      encouragement: {
        allDone: 'All habits done today. Be proud of yourself.',
        freshStart: 'A fresh start. Pick one small step.',
        remaining_one: 'One more to go. You’ve got this.',
        remaining_other: '{{count}} more to go. You’ve got this.',
      },
      habitsDone_one: '{{done}} of {{count}} habit done',
      habitsDone_other: '{{done}} of {{count}} habits done',
      doneLabel_one: 'habit done',
      doneLabel_other: 'habits done',
      toLevel: '{{xp}} XP to Level {{level}}',
      arcHint: 'Slide along the arc, spin the crystal',
      markerDone: 'Done today',
      markerOpen: 'Still to do',
      xpToday: '+{{xp}} XP today',
      nothingPlanned: 'Nothing planned today. Enjoy the free day.',
    },
    sunrise: {
      habits: 'All habits done today.',
      journal: 'Today’s three are done.',
    },
    subline: 'One small step a day.',
    greeting: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
    },
    journalStreak: 'My journal streak',
    streakActive: 'Streak active',
    startToday: 'Start today',
    today: 'Today',
    // Habit Statistics Dashboard
    habitStats: {
      bestDay: 'Best day',
    },
    quickActions: {
      addHabit: 'Add habit',
      gratitude: 'Gratitude',
      selfPraise: 'Self-praise',
      addGoal: 'Add goal',
    },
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
          description: 'You’re crushing {{habitName}} at {{completionRate}}%! Ready for a new challenge?',
          action: 'Add a challenge',
        },
        addNewHabit: {
          title: 'Add a new habit',
          description: 'You’re doing great with existing habits! {{successfulDays}} are your strongest days.',
          action: 'Create habit',
        },
      },
      journal: {
        buildStreak: {
          title: 'Build your streak',
          description: 'Regular writing builds mindfulness. Three entries a day keep a streak going.',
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
    // One goal as a row under today's habits
    goalRow: 'Your goal',
    goalRowNoXp: 'XP is back tomorrow',
    customization: {
      hint: 'Drag to change the order. Your day always stays on top.',
      title: 'Customize Home',
      resetToDefaults: 'Reset to defaults',
      errors: {
        visibilityFailed: 'Your change to Home wasn’t saved.',
      },
      componentNames: {
        journalStreak: 'Journal streak',
        quickActions: 'Quick actions',
        monthlyChallenges: 'Monthly challenge',
      },
    },
    // Today's Habits
    todayHabits: 'Today’s habits',
  },

  // Levels & Navigation screens
  screens: {
    trophyRoom: {
      title: 'Trophy Room',
    },
  },

  // Common labels
  common: {
    locale: 'en-US',
    quoted: '“{{text}}”',
    ok: 'OK',
    cancel: 'Cancel',
    save: 'Save',
    edit: 'Edit',
    delete: 'Delete',
    tryAgain: 'Try again',
    add: 'Add',
    error: 'Error',
    close: 'Close',
    back: 'Back',
    startFresh: 'Start fresh',
    dates: {
      today: 'Today',
      yesterday: 'Yesterday',
      tomorrow: 'Tomorrow',
      nextDay: 'Next {{dayName}}',
      lastDay: 'Last {{dayName}}',
    },
    errors: {
      goals: {
        failedToSave: 'Failed to save goal',
      },
      habits: {
        failedToSave: 'Failed to save habit',
      },
      gratitude: {
        failedToSave: 'Your entry wasn’t saved. What you wrote is still there.',
      },
    },
  },

  // Global errors
  errors: {
    notFound: {
      title: 'This page isn’t here',
      text: 'The link may be out of date. Everything else is where you left it.',
      button: 'Back to today',
    },
    database: {
      title: 'Something went wrong',
      message: 'SelfRise couldn’t open its local database. Your data is safe on this device — the app just needs another try to load it.',
      retry: 'Try again',
      hint: 'If this keeps happening, restart the app or free up storage space on your device.',
    },
  },

  // UI Labels
  ui: {
    dismiss: 'Dismiss',
    retrying: 'Trying again…',
    /** The launch curtain (E23): one tap opens the app straight away. */
    skipIntro: 'Skip the intro',
    continue: 'Continue',
    retry: 'Retry',
    dragToReorder: 'Drag to reorder',
  },

  // Habits screen
  habits: {
    // New look (migration E5)
    list: {
      subline: 'Small steps, kept.',
      ofPlan: 'of {{total}}',
      left_one: '{{count}} to go today',
      left_other: '{{count}} to go today',
      onlyLeft: 'One left: {{habit}}',
      allDone: 'Every habit kept',
      freeDay: 'A free day',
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
    addHabit: 'Add habit',
    addNewHabit: 'Add new habit',
    done: 'Done',
    reorder: 'Reorder',
    bonus: 'Bonus',
    accessibility: {
      markComplete: 'Mark habit as complete',
      markIncomplete: 'Mark habit as incomplete',
    },
    confirmDelete: 'Delete habit',
    deleteMessage: 'Are you sure you want to delete this habit? This action cannot be undone.',
    delete: 'Delete',
    form: {
      name: 'Habit name',
      color: 'Select color',
      icon: 'Select icon',
      scheduledDays: 'Scheduled days',
      description: 'Description (optional)',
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
    calendar: {
      legendScheduled: 'Scheduled',
      legendCompleted: 'Completed',
      legendMissed: 'Missed',
      legendMakeup: 'Makeup',
      bonus: 'Bonus',
      legendPaused: 'Paused',
    },
    // Error messages
    errors: {
      // A calm note above the tab bar (ProblemNote) — never the raw error.
      deleteFailed: 'The habit wasn’t deleted. It’s still in your list.',
      updateFailed: 'The change wasn’t saved. The habit stays as it was.',
      reorderFailed: 'The new order wasn’t saved.',
      checkFailed: 'The check wasn’t saved. The day stays as it was.',
    },
  },

  // Journal screen
  journal: {
    calendar: {
      legendComplete: '{{goal}}+ entries',
      legendBonus: 'Bonus day',
      legendPartial: 'Started',
      legendPaid: 'Streak saved',
      paidDay: 'Frozen day — the streak was saved and went on',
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
      bonusAmazing: 'The rest is a bonus',
      waitsForFlame: 'Waiting for the flame',
      dailyComplete: 'Your streak grows',
      entriesNeeded_one: '{{count}} to go today',
      entriesNeeded_other: '{{count}} to go today',
      ofDay: '{{count}} of {{total}} today',
    },
    // --- BONUS MILESTONE SYSTEM ---
    // Bonus count milestones: 1st, 5th, 10th bonus entries
    bonusMilestone1_title: 'First bonus entry!',
    bonusMilestone1_text: 'A star for the fourth entry today. The flame waits at the eighth.',
    bonusMilestone5_title: 'Fifth bonus entry!',
    bonusMilestone5_text: 'A flame for the eighth entry today. The crown waits at the thirteenth.',
    bonusMilestone10_title: 'Tenth bonus entry!',
    bonusMilestone10_text: 'A crown for the thirteenth entry today. You have every milestone of the day.',
    // Pro hlavní 'SelfRise Streak'
    streakMilestone_generic_title: 'Another milestone!',
    streakMilestone_generic_text: 'Congratulations on reaching {{days}} days in a row!',
    streakMilestone7_title: 'One week strong!',
    streakMilestone7_text: '7 days in a row! You’re building momentum and forming a powerful habit. Keep it going!',
    streakMilestone14_title: 'Two weeks strong!',
    streakMilestone14_text: '14 days of dedication! You’re proving to yourself that consistency is possible. Keep the momentum going!',
    streakMilestone21_title: 'A habit is forming!',
    streakMilestone21_text: '21 days in a row! You’re building a strong habit of positive self-reflection. Keep going!',
    streakMilestone30_title: 'One month strong!',
    streakMilestone30_text: '30 days in a row! A whole month of noticing the good in your life. That is real commitment.',
    streakMilestone100_title: 'Welcome to the 100 Club!',
    streakMilestone100_text: 'One hundred days of consistency. This is a lifestyle now. You are a huge inspiration!',
    streakMilestone365_title: 'One year of self-growth!',
    streakMilestone365_text: 'Incredible. A whole year of discipline and positive thinking. Look back at the huge journey you’ve traveled.',
    streakMilestone1000_title: 'LEGENDARY!',
    streakMilestone1000_text: '1000 days. You have reached a goal that proves incredible willpower. You are a SelfRise legend.',

    // Error messages
    errors: {
      deleteFailed: 'The entry wasn’t deleted. It’s still in your journal.',
    },

    // Journal UI text
    searchPlaceholder: 'Search journal entries...',
    editPlaceholder: 'Edit your journal entry...',
    historyTitle: 'Journal history',
    today: 'Today',
    searchResults_one: 'Found {{count}} result for “{{term}}”',
    searchResults_other: 'Found {{count}} results for “{{term}}”',
    noSearchResults: 'No results found for “{{term}}”',
    emptyHistory: 'No journal entries for {{date}}.',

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
      startToday: 'Start your streak today!',
      personalBest: 'Personal best!',
      best_one: 'Best: {{count}} day',
      best_other: 'Best: {{count}} days',
      motivationTitle: 'Keep going!',
      motivationNoStreak: "Every journey begins with a single step. Start your journaling streak today!",
      motivationDay1: "Great start! One day down, many more to go. Keep up the momentum!",
      motivationDays: "Amazing {{days}}-day streak! You’re building a powerful habit.",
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
        'What is something you’re looking forward to?',
        'What food are you grateful for today?',
        'What song made your day better?',
        'What simple pleasure did you enjoy?',
      ],

      // Self-praise placeholders (rotating)
      selfPraisePlaceholders: [
        'What challenge did you overcome today?',
        'What’s one thing you did well today?',
        'What did you do today that you’re proud of?',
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
      frozenMessage_one: 'Your streak is frozen. One short ad warms it up again.',
      frozenMessage_other: 'Your streak is frozen. {{count}} short ads — one for each missed day — warm it up again.',
      adsProgress: '{{watched}}/{{total}} ads',
      warmUpComplete: 'Warm-up complete',
      warmUpButton: 'Warm up ({{current}}/{{total}})',

      startFresh: {
        title: 'Start fresh?',
        message: 'This will permanently reset your current streak to 0. You can start fresh without warming up your frozen streak. This action cannot be undone.',
      },
    },

    // Streak rescue modals
    rescue: {
      resetFailed: {
        message: 'Your streak wasn’t reset. Nothing has changed.',
      },
      adDismissed: {
        message: 'The ad didn’t finish, so this day is still frozen.',
      },
      adLoadFailed: {
        message: 'No ad is available right now. Your streak stays frozen and safe.',
      },
      adError: {
        message: 'Something stopped the ad. Your streak stays frozen and safe.',
      },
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
      paceHint: 'That’s about {{amount}} a week',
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
      bonusFrom: 'XP from {{date}}',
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
      milestone25: 'A quarter of the way',
      milestone50: 'Halfway there',
      milestone75: 'Three quarters done',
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
    deleteMessage: 'Are you sure you want to delete this goal? This action cannot be undone.',
    delete: 'Delete',
    stats: {
      overview: 'Overview',
    },
    
    form: {
      title: 'Goal title',
      description: 'Description (optional)',
      unit: 'Unit',
      targetValue: 'Target value',
      category: 'Category',
      placeholders: {
        title: 'What’s your goal?',
        description: 'Describe your goal in more detail...',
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
      },
    },
    
    progress: {
      addProgress: 'Add progress',
      setTo: 'Set to {{value}}',
      progressHistory: 'Progress history',
      noProgress: 'No progress entries yet',
      confirmDelete: 'Delete progress entry',
      deleteMessage: 'Are you sure you want to delete this progress entry? This action cannot be undone.',
      form: {
        note: 'Note (optional)',
        date: 'Date',
        submit: 'Add progress',
        placeholders: {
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
      
      // Health Templates
      loseWeight: 'Lose weight',
      loseWeightDescription: 'Set a target weight loss goal with healthy progress tracking.',
      
      // Financial Templates
      saveMoney: 'Save money',
      saveMoneyDescription: 'Build your savings with a specific target amount.',
      payDebt: 'Pay off debt',
      payDebtDescription: 'Track progress toward eliminating debt completely.',
      
      // Learning Templates
      readBooks: 'Read books',
      readBooksDescription: 'Set a goal to read a specific number of books this year.',
      learnLanguage: 'Learn a language',
      learnLanguageDescription: 'Track hours spent learning a new language.',
      onlineCourse: 'Finish a course',
      onlineCourseDescription: 'Finish lessons or modules in an online course.',
      
      // Career Templates
      jobApplications: 'Job applications',
      jobApplicationsDescription: 'Track the number of job applications submitted.',
      networking: 'Professional networking',
      networkingDescription: 'Build your professional network with new connections.',
      
      // Personal Templates
      meditation: 'Daily meditation',
      meditationDescription: 'Track minutes spent in daily meditation practice.',
      
      // Other Templates
      artProjects: 'Art projects',
      artProjectsDescription: 'Complete creative art projects throughout the year.',
      cookingRecipes: 'Try new recipes',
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
      activeGoals: 'Active goals',
      completedGoals: 'Completed goals',
      onTrack: 'On pace',
      deadlines: 'Deadlines',
      active: 'Active',
      completed: 'Completed',
      complete: 'Complete',
    },

    // Goal Sections
    sections: {
      activeGoals: 'Active goals',
      completedGoals: 'Completed goals',
    },

    // Goal Screen Actions
    actions: {
      reorder: 'Reorder',
      done: 'Done',
    },

    // Goal Details
    detailsCard: {
      target: 'Target',
    },

    // Goal Completion Modal
    completion: {
      doneIn_one: 'reached in {{count}} day',
      doneIn_other: 'reached in {{count}} days',
      steps_one: '{{count}} step, the first on {{date}}.',
      steps_other: '{{count}} steps, the first on {{date}}.',
      noBonusYoung: 'The completion bonus comes once a goal is a week old. Your progress XP stays yours.',
      noBonusLimit: 'Three completion bonuses a day are the most. This goal counts all the same.',
      continue: 'Continue',
      title: 'Goal completed!',
      statusComplete: 'Complete',
      statusCompleted: 'Completed',
      message1: 'You said you would, and you did.',
      message2: 'This one is yours for good.',
    },
  },

  // Monthly Challenge
  monthlyChallenge: {
    // Section title
    title: 'Monthly challenge',

    // The Home card (E17, new look) — the card's states before its challenge (L-7)
    card: {
      // The journal's "33+ characters" in words people count in; the detail has the exact rule.
      fullEntries: 'Write entries of about 7 words or more (the first 3 a day count)',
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
      measuring: 'Measuring your balance…',
    },
    // The detail — one page grown out of the card (E17, R-36)
    moments: {
      milestoneNote: '{{percent}}% of the way',
      milestonesTwo: '{{first}}% and {{second}}% of the way',
      milestonesThree: '{{first}}, {{second}} and {{third}}% of the way',
      congratulations: 'Congratulations!',
      yourStone: 'Your {{stone}} for {{month}}',
      warmUpDone: 'Warm-up done. Full challenges raise your stars.',
      total: 'Total',
      warmUpStepDown_one: 'Your third warm-up in a row, so your {{category}} challenges step down to {{count}}-star · {{name}}. The next ones will fit you better.',
      warmUpStepDown_other: 'Your third warm-up in a row, so your {{category}} challenges step down to {{count}}-star · {{name}}. The next ones will fit you better.',
      recapTitle: 'You made it {{percent}}% of the way.',
      starKept_one: 'Your {{category}} level stays: {{count}}-star · {{name}}.',
      starKept_other: 'Your {{category}} level stays: {{count}}-star · {{name}}.',
      starLost_one: 'Your {{category}} level drops to {{count}}-star · {{name}} for now. Two challenges in this area in a row fell short.',
      starLost_other: 'Your {{category}} level drops to {{count}}-star · {{name}} for now. Two challenges in this area in a row fell short.',
      streakReset: 'Your month streak starts again.',
      newChallenge: 'New · {{month}} challenge',
      recapButton: 'Start {{month}}',
    },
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
        measuring_one: 'Measuring your balance: {{count}} more active day and the score starts to count.',
        measuring_other: 'Measuring your balance: {{count}} more active days and the score starts to count.',
      },
      requirements: 'What it takes',
      measuring: 'Measuring',
      milestone: '{{percent}}% · +{{xp}} XP',
      reached: 'reached',
      calendar: 'Your month',
      less: 'Less',
      more: 'More',
      reward: 'What you earn',
      earned: 'What you earned',
      starChallenge_one: '{{count}}-star challenge',
      starChallenge_other: '{{count}}-star challenge',
      streak_one: '{{count}} month in a row · +{{percent}}%',
      streak_other: '{{count}} months in a row · +{{percent}}%',
      streakHint: 'Finish two months in a row for a bonus.',
      levelRises_one: 'Finish it and your {{category}} level rises to {{count}} star.',
      levelRises_other: 'Finish it and your {{category}} level rises to {{count}} stars.',
      topLevel: 'You are at the top level. Keep it up.',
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

    // Actions

    // Labels


    // Warm-Up Challenge (for users with < 14 days of activity)
    warmUpPrefix: 'Warm-Up',
    starsLabel: '{{count}} of 5 stars',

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

    // Calendar

    // Progress

    // Completion



    // Star level names
    starLevels: {
      novice: 'Novice',
      explorer: 'Explorer',
      challenger: 'Challenger',
      expert: 'Expert',
      master: 'Master',
    },
  },

  // Achievements screen
  achievements: {
    // The Trophy Room (E19) — one room, its own words
    room: {
      subline: 'Everything you have earned, in one room.',
      unlocked: 'Unlocked',
      xpEarned: '{{xp}} XP earned',
      recent: 'Recent',
      recentEmpty: 'Your first trophy is waiting. Every habit, entry and goal counts.',
      months: 'Your months',
      monthsFirst: 'Finish the {{month}} challenge and its {{stone}} lights up here.',
      monthDone: 'Completed',
      monthRunning: 'Finish it and this stone lights up.',
      monthUnfinished: 'This month stayed unfinished.',
      monthsSubline: 'Every month has its own stone. Finish its challenge and it lights up.',
      monthsAll: 'See all',
      monthNow: 'Now',
      monthAhead: 'Coming up',
      stoneCount_one: '{{count}} stone',
      stoneCount_other: '{{count}} stones',
      fullYear: 'Full year',
      stones: {
        garnet: 'Garnet',
        amethyst: 'Amethyst',
        aquamarine: 'Aquamarine',
        diamond: 'Diamond',
        emerald: 'Emerald',
        moonstone: 'Moonstone',
        ruby: 'Ruby',
        peridot: 'Peridot',
        sapphire: 'Sapphire',
        opal: 'Opal',
        topaz: 'Topaz',
        turquoise: 'Turquoise',
      },
      comingUp: 'Coming up',
      collections: 'Collections',
      collectionCount: '{{have}} of {{total}}',
      collectionReward: '+{{xp}} XP for the full set',
      collectionComplete: 'Set complete · +{{xp}} XP',
      collectionNote: 'Tap a trophy to see how to earn it.',
      loyalty: 'Your days with SelfRise',
      activeDays_one: 'active day',
      activeDays_other: 'active days',
      nextLoyalty_one: '1 more active day to {{name}}',
      nextLoyalty_other: '{{count}} more active days to {{name}}',
      nextLoyaltySecret: 'A secret trophy waits further along the road.',
      loyaltyAllDone: 'Every loyalty trophy is yours.',
      wall: 'All trophies',
      shown: '{{count}} shown',
      search: 'Search trophies',
      filter: 'Filters',
      unlockedOnly: 'Unlocked only',
      rarity: 'Rarity',
      allRarities: 'All',
      sortBy: 'Sort by',
      sortCategory: 'Category',
      sortRarity: 'Rarity',
      sortRecent: 'Newest',
      sortName: 'A–Z',
      noResults: 'No trophies match',
      noResultsHint: 'Try another word or fewer filters.',
      clearFilters: 'Clear filters',
      clearSearch: 'Clear search',
      secret: 'Secret trophy',
      secretHint: 'Some things are better discovered. Keep going.',
      progress: 'Progress',
      percent: '{{percent}}%',
      whenToday: 'Unlocked today',
      whenYesterday: 'Unlocked yesterday',
      whenDays_one: 'Unlocked {{count}} day ago',
      whenDays_other: 'Unlocked {{count}} days ago',
      whenWeeks_one: 'Unlocked a week ago',
      whenWeeks_other: 'Unlocked {{count}} weeks ago',
      whenDate: 'Unlocked on {{date}}',
      whenUnknown: 'Unlocked',
      shortToday: 'Today',
      shortYesterday: 'Yesterday',
      shortDays_one: '{{count}} day ago',
      shortDays_other: '{{count}} days ago',
      shortWeeks_one: '1 week ago',
      shortWeeks_other: '{{count}} weeks ago',
      a11yLocked: '{{name}}, locked',
      a11yUnlocked: '{{name}}, unlocked',
      a11ySecret: 'Secret trophy, locked',
      loadError: 'Your trophies didn’t load.',
      retry: 'Try again',
    },
    title: 'Trophy Room',
    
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

    

    // Achievement Card
    card: {
      xpReward: '+{{xp}} XP',
    },

    
    
    


    
    
    
    // Celebration Modal
    celebration: {
      announcement: '{{rarity}} achievement unlocked: {{name}}! You earned {{xp}} experience points.',
      continue_button: 'Continue',
      rarity_common: 'Trophy unlocked!',
      rarity_rare: 'Rare trophy!',
      rarity_epic: 'Epic trophy!',
      rarity_legendary: 'Legendary trophy!',
      // One action, one moment (migration E8)
      alsoUnlocked: 'Also unlocked',
      trophiesUnlocked_one: '{{count}} trophy unlocked',
      trophiesUnlocked_other: '{{count}} trophies unlocked',
      opensTrophyRoom: 'Opens the Trophy Room',
      xp_earned: 'XP earned',
    },



    // Individual achievement translations (51 trophies — E29)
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
      description: 'Complete 100 habit tasks — join the elite ranks of consistent achievers'
    },
    consistency_king: {
      name: 'Consistency King',
      description: 'Complete 1000 habit tasks — you are the master of consistency'
    },
    streak_champion: {
      name: 'Habit Streak Champion',
      description: 'Achieve a 21-day streak with any single habit — building lasting change'
    },

    // JOURNAL ACHIEVEMENTS (33 achievements)
    first_journal: {
      name: 'First Reflection',
      description: 'Write your first gratitude journal entry and start practicing mindfulness'
    },
    deep_thinker: {
      name: 'Deep Thinker',
      description: 'Write a journal entry with at least 200 characters — show your thoughtfulness'
    },
    journal_enthusiast: {
      name: 'Journal Enthusiast',
      description: 'Write 200 journal entries — you are building a beautiful habit of reflection'
    },
    gratitude_guru: {
      name: 'Gratitude Guru',
      description: 'Achieve a 45-day journal writing streak — you are a master of daily reflection'
    },
    eternal_gratitude: {
      name: 'Eternal Gratitude',
      description: 'Maintain a 150-day journal streak — your gratitude practice is legendary'
    },
    journal_streaker: {
      name: 'Gratitude Guardian',
      description: 'Write in your journal for 25 consecutive days'
    },
    triple_crown: {
      name: 'Triple Crown',
      description: 'Reach a 14-day streak in a habit, in your journal and in goal progress'
    },
    first_star: {
      name: 'First Star',
      description: 'Get your first star — a day with 4 or more journal entries'
    },
    flame_achiever: {
      name: 'Flame Achiever',
      description: 'Earn 3 flames (days with 8+ entries) — days of intense gratitude and reflection'
    },
    golden_bonus_streak: {
      name: 'Golden Bonus Streak',
      description: 'At least 3 bonus entries a day, 18 days in a row — weeks of deep reflection'
    },
    star_collector: {
      name: 'Star Collector',
      description: 'Collect 25 stars (days with 4+ entries) — going the extra mile is becoming a habit'
    },
    star_champion: {
      name: 'Star Champion',
      description: 'Collect 100 stars (days with 4+ entries) — extra gratitude is part of who you are'
    },
    star_legend: {
      name: 'Star Legend',
      description: 'Collect 200 stars (days with 4+ entries) — a legend of extra gratitude'
    },
    flame_accumulator: {
      name: 'Flame Accumulator',
      description: 'Collect 10 flames (days with 8+ entries) — exceptional days of gratitude'
    },
    flame_champion: {
      name: 'Flame Champion',
      description: 'Collect 50 flames (days with 8+ entries) — champion of deep reflection'
    },
    crown_achiever: {
      name: 'Crown Achiever',
      description: 'Earn 3 crowns (days with 13+ entries) — royal days of reflection'
    },
    crown_master: {
      name: 'Crown Master',
      description: 'Collect 10 crowns (days with 13+ entries) — master of royal reflection'
    },
    crown_champion: {
      name: 'Crown Champion',
      description: 'Collect 25 crowns (days with 13+ entries) — champion of royal gratitude days'
    },

    // GOALS ACHIEVEMENTS (8 achievements)
    first_goal: {
      name: 'First Vision',
      description: 'Set your first goal and define where you want your journey to lead'
    },
    goal_getter: {
      name: 'Goal Getter',
      description: 'Complete a goal that is at least a week old — your first big win'
    },
    goal_champion: {
      name: 'Goal Champion',
      description: 'Complete 5 goals, each at least a week old — you are becoming a master of achievement'
    },
    progress_tracker: {
      name: 'Progress Tracker',
      description: 'Make progress on goals for 12 consecutive days — consistency leads to success'
    },
    goal_achiever: {
      name: 'Dream Fulfiller',
      description: 'Complete 3 goals, each at least a week old — you turn dreams into reality'
    },

    // CONSISTENCY ACHIEVEMENTS (6 achievements)
    weekly_warrior: {
      name: 'Weekly Warrior',
      description: 'Maintain a 7-day streak in any habit — prove your dedication'
    },
    monthly_master: {
      name: 'Monthly Master',
      description: 'Reach a 30-day streak with any habit — you are truly building lasting habits'
    },
    hundred_days: {
      name: 'Centurion',
      description: 'Reach a 100-day streak with any habit — join the elite ranks of habit masters'
    },
    perfect_month: {
      name: 'Perfect Month',
      description: 'Check off a habit, write in your journal and log goal progress on the same day — on 28 days within one month'
    },

    // MASTERY ACHIEVEMENTS (9 achievements)
    level_up: {
      name: 'Level Up',
      description: 'Reach level 10 “Beginner V”'
    },
    selfrise_expert: {
      name: 'SelfRise Expert',
      description: 'Reach level 25 “Adept V” — you have mastered the fundamentals'
    },
    selfrise_master: {
      name: 'SelfRise Master',
      description: 'Reach level 50 “Specialist V” — you are a true master of self-improvement'
    },
    balance_master: {
      name: 'Balance Master',
      description: 'Check off a habit, write in your journal and log goal progress on the same day — on 9 different days'
    },
    trophy_collector_basic: {
      name: 'Trophy Collector',
      description: 'Unlock 15 trophies'
    },
    trophy_collector_master: {
      name: 'Trophy Master',
      description: 'Unlock 30 trophies — your trophy room is legendary'
    },
    ultimate_selfrise_legend: {
      name: 'Ultimate SelfRise Legend',
      description: 'Reach level 100 “Mythic V” — you have achieved the ultimate mastery of self-improvement'
    },

    // SPECIAL ACHIEVEMENTS (14 achievements)
    grateful_heart: {
      name: 'Grateful Heart',
      description: 'Maintain a 10-day journal writing streak — consistency builds gratitude'
    },
    achievement_unlocked: {
      name: 'Achievement Unlocked',
      description: 'Complete 10 goals, each at least a week old — you are a legendary goal achiever'
    },
    persistence_pays: {
      name: 'Persistence Pays',
      description: 'Come back after 3 or more days away and complete 7 activities — comeback champion'
    },
    legendary_master: {
      name: 'SelfRise Legend',
      description: 'Achieve mastery in all areas: 10 goals completed, 500 habits done, 365 journal entries'
    },
    loyalty_first_week: {
      name: 'First Week',
      description: '7 active days total — beginning of your loyalty journey'
    },
    loyalty_two_weeks_strong: {
      name: 'Two Weeks Strong',
      description: '14 active days total — your dedication grows'
    },
    loyalty_month_explorer: {
      name: 'Month Explorer',
      description: '30 active days total — exploring your potential'
    },
    loyalty_two_month_veteran: {
      name: 'Two Month Veteran',
      description: '60 active days total — experienced in personal growth'
    },
    loyalty_century_user: {
      name: 'Century User',
      description: '100 active days total — among the elite users'
    },
    loyalty_half_year_hero: {
      name: 'Half Year Hero',
      description: '183 active days total — your commitment is legendary'
    },
    loyalty_year_legend: {
      name: 'Year Legend',
      description: '365 active days total — you have reached legendary status'
    },
    loyalty_master: {
      name: 'Loyalty Master',
      description: '1000 active days total — you have achieved ultimate loyalty'
    },
  },

  // Settings screen
  settings: {
    title: 'Settings',
    subline: 'Make it yours.',

    // Appearance
    appearance: 'Appearance',
    lightMode: 'Light',
    darkMode: 'Dark',
    systemAuto: 'Automatic',

    // Language
    language: 'Language',
    languageEnglish: 'English',
    languageGerman: 'Deutsch',
    languageSpanish: 'Español',

    // Feedback (haptics, sound, etc.)
    feedback: 'Feedback',
    hapticFeedback: 'Haptic feedback',
    hapticFeedbackDescription: 'Vibration when tapping habits, completing challenges and other interactions',
    sounds: 'Sounds',
    soundsDescription: 'A soft sound at the big moments: a finished day, a new level, a trophy. Silent mode always wins.',
    checkSound: 'Check sound',
    checkSoundDescription: 'A very soft tick when you check off a habit. Needs Sounds to be on.',

    // Notifications
    notifications: 'Notifications',
    reminders: {
      changeTime: 'Change the time',
      loadFailed: 'Reminder settings didn’t load.',
      permissionTitle: 'Allow reminders in your settings',
      permissionMessage: 'Your phone is blocking notifications from SelfRise, so reminders can’t reach you. You can allow them in your phone’s settings.',
      openSettings: 'Open Settings',
      notNow: 'Not now',
      askFailed: 'Couldn’t ask for permission to send notifications. Your reminders stay as they were.',
      openSettingsFailed: 'Your phone’s settings didn’t open. You’ll find SelfRise there under Notifications.',
      afternoonFailed: 'The afternoon reminder didn’t change. It stays as it was.',
      eveningFailed: 'The evening reminder didn’t change. It stays as it was.',
      timeFailed: 'The time didn’t save. The reminder stays at {{time}}.',
    },

    // About
    version: 'Version',
    privacyPolicy: 'Privacy policy',

    // Privacy
    privacy: 'Privacy',
    privacyPolicyDescription: 'How SelfRise handles your data',
    privacySettings: 'Privacy Settings',
    privacySettingsDescription: 'Change your consent for ads and data',

    // Tutorial & Onboarding
    tutorial: 'Tutorial',
    tutorialReset: 'Restart tutorial',
    tutorialResetDescription: 'Restart the tutorial from the beginning',
    howItWorks: 'How SelfRise works',
    howItWorksDescription: 'The things that are not obvious at a glance',
    tutorialResetConfirmTitle: 'Restart tutorial?',
    tutorialResetConfirmMessage: 'You’ll go through the introduction once more. Nothing is deleted: your habits, journal, goals and trophies stay as they are.',
    tutorialResetFailed: 'The tutorial didn’t restart. Your habits and entries are untouched.',

    // Common
    reset: 'Restart',
  },
  

  // Gamification System
  gamification: {
    chapter: {
      overline: 'New chapter',
      line: 'Your crystal has a new shape.\nYour small steps grew it.',
    },
    levelPanel: {
      inLevel: '{{xp}} of {{size}} XP',
      total: 'In total',
      reasonHarmony: 'For {{count}} days of habits, journal and goals',
      reasonCombo: 'For {{count}} trophies within a day',
      reasonChallenge: 'For the monthly challenge you finished',
      reasonComeback: 'For coming back',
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
    },

    // Progress and Levels
    progress: {
      xpToLevel: '{{xp}} XP to Level {{level}}',
      
      
      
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
        toGo_one: '{{count}} level to go',
        toGo_other: '{{count}} levels to go',
        nextMilestone: 'Next milestone: Level {{level}}',
        back: 'Back to {{rank}}',
        top: 'You have reached the top.',
      },

      // Level Overview Screen
      overview: {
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
      harmonyActivated: 'Harmony streak activated!',
      achievementUnlocked: '🎯 Achievement unlocked!',
      harmonyStreakLabel: 'Day harmony streak',
      bonusXP: 'Bonus XP',
      duration: 'Multiplier duration',
      activated: '🚀 MULTIPLIER ACTIVATED!',

      // XP Multiplier Indicator
      harmonyStreak: 'Harmony streak',
      multiplierValue: '{{multiplier}}x XP',
      multiplierActivatedMessage: 'Multiplier activated! {{multiplier}}x XP for {{hours}} hours',

      // Modal Content
      achievementDescription: 'You’ve used all three features (Habits, Journal, Goals) daily for {{days}} consecutive days! Enjoy double XP rewards for the next 24 hours.',
      shareButton: '🎉 Share',
      shareAccessibility: 'Share your achievement',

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
        harmonyStreak: 'Harmony streak: {{multiplier}}x XP ({{hours}}h remaining)',
        challengeReward: 'Challenge reward: {{multiplier}}x XP ({{hours}}h remaining)',
        achievementBonus: 'Achievement bonus: {{multiplier}}x XP ({{hours}}h remaining)',
        specialEvent: 'Special event: {{multiplier}}x XP ({{hours}}h remaining)',
        welcomeBack: 'Welcome back! {{multiplier}}x XP ({{hours}}h remaining)',
        default: '{{multiplier}}x XP multiplier ({{hours}}h remaining)',
        welcomeBackBoost: 'Welcome back! 2x XP for {{hours}} hours',
        xpFor: '2x XP for {{hours}} hours',
        comebackBonus: 'Comeback bonus: {{days}} days away',
        achievementCombo: 'Achievement combo: {{multiplier}}x XP ({{hours}}h remaining)',
      },
      notifications: {
        oneMoreDay: 'One more day of balanced activity to unlock 2x XP multiplier!',
        moreDays: '{{days}} more days of balanced activity to unlock 2x XP multiplier!',
      },
    },


    // Level tier descriptions
    levelTiers: {
      common: 'Common tier — Building the foundation of your personal growth journey.',
      rare: 'Rare tier — Developing consistency and deeper understanding of your habits.',
      epic: 'Epic tier — Mastering the art of self-improvement with advanced techniques.',
      legendary: 'Legendary tier — Achieving extraordinary growth and inspiring others.',
      mythic: 'Mythic tier — Transcending ordinary limits and becoming a true master.',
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

    // Validation messages
    validation: {
      xpMustBePositive: 'XP amount must be positive',
      xpSubtractMustBePositive: 'XP amount to subtract must be positive',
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
        text: 'Entries 4, 8 and 13 of a day add +{{star}}, +{{flame}} and +{{crown}} XP. Entries 4 to 13 earn {{each}} XP each.',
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
        text: 'Each area has 1 to 5 stars. More stars mean a bigger challenge and a bigger reward. Finish one and its area gains a star. Leave two in a row unfinished and it loses one, unless you got to {{keepPercent}}% in the second.',
      },
      warmUp: {
        title: 'Warm-ups first',
        text: 'With fewer than {{activeDays}} active days you get easy warm-ups. They don’t change your stars — but after {{inRow}} in a row, your highest area steps down by one so the next ones fit.',
      },
      habitXp: {
        title: 'Every check earns XP',
        text: '{{planned}} XP for a planned day, {{extra}} XP for an extra one.',
      },
      long: {
        title: 'Long streaks pay XP',
        text: 'At {{days}} days in a row.',
      },
      goalXp: {
        title: 'Progress pays',
        text: 'Each log earns {{perLog}} XP. One goal pays XP up to {{perDay}} times a day, milestones included.',
      },
      goalMilestones: {
        title: 'Milestones pay more',
        text: 'Reaching 25, 50 and 75% adds {{m25}}, {{m50}} and {{m75}} XP. Finishing a goal adds at least {{done}} XP once the goal is a week old, for up to {{perDay}} goals a day.',
      },
      badge: {
        title: 'One badge, every screen',
        text: 'Your XP lands in the level badge at the top. Tap it to see your level, today’s XP and what is left to the next one.',
      },
      crystal: {
        title: 'Your crystal grows with your levels',
        text: 'Every level makes it a little bigger. At levels {{levels}} it takes on a new shape.',
      },
      combo: {
        title: '{{count}} trophies in a day = {{factor}} XP',
        text: 'Earn {{count}} trophies within 24 hours and everything pays {{factor}} XP for {{hours}} hours. It starts by itself, at most once in {{cooldownDays}} days.',
      },
      made: {
        title: 'One challenge a month, made for you',
        text: 'It comes from one area — habits, journal, goals or consistency — and is sized to how you did before.',
      },
      challengeXp: {
        title: 'Milestones and months in a row',
        text: '25, 50 and 75% pay {{m25}}, {{m50}} and {{m75}} XP. Finished months in a row raise the reward.',
      },
      rarity: {
        title: 'Four rarities',
        text: 'Common and rare trophies arrive quietly next to the badge; epic and legendary get the big moment. They pay {{common}}, {{rare}}, {{epic}} and {{legendary}} XP.',
      },
    },
    allRules: 'All the rules',
    // "How SelfRise works" (E22): the page around the rules above
    page: {
      title: 'How SelfRise works',
      intro: 'The rules behind your XP, streaks and stars — what happens out of sight.',
      footer: 'Everything you can see on screen works the way it looks.',
      and: 'and',
      sections: {
        habits: 'Habits',
        journal: 'Journal',
        goals: 'Goals',
        levels: 'XP and levels',
        multiplier: 'XP multiplier',
        challenge: 'Monthly challenge',
        trophies: 'Trophies',
      },
    },

    // Achievements help - removed standard gaming concepts
    achievements: {
    },

    // Monthly challenges help
    challenges: {
      templates: {
        // HABITS templates
        habits_consistency_master: {
          title: 'Consistency Master',
          description: 'Complete your scheduled habits consistently throughout the month',
          requirement: 'Complete scheduled habit tasks',
        },
        habits_variety_champion: {
          title: 'Variety Champion',
          description: 'Explore different habits each week to build a diverse routine',
          requirement: 'Complete different habits each week',
        },
        habits_streak_builder: {
          title: 'Streak Builder',
          description: 'Maintain consistent habit streaks throughout the month',
          requirement: 'Days in a row with a habit done',
        },
        habits_bonus_hunter: {
          title: 'Bonus Hunter',
          description: 'Go beyond your scheduled habits with bonus completions',
          requirement: 'Complete bonus habits above your schedule',
        },
        // JOURNAL templates
        journal_reflection_expert: {
          title: 'Reflection Expert',
          description: 'Write entries with a real thought behind them',
          requirement: 'Write entries of 33+ characters (the first 3 entries of a day count)',
        },
        journal_gratitude_guru: {
          title: 'Gratitude Guru',
          description: 'Write as many entries as you can, bonus entries included',
          requirement: 'Write journal entries, bonus ones count too',
        },
        journal_consistency_writer: {
          title: 'Consistency Writer',
          description: 'Keep a daily journal streak going',
          descriptionDynamic_one: 'Write at least 1 entry every day, without a gap',
          descriptionDynamic_other: 'Write at least {{count}} entries every day, without a gap',
          requirement: 'Days in a row with your daily entries',
        },
        journal_depth_explorer: {
          title: 'Depth Explorer',
          description: 'Write longer entries than you usually do',
          requirement: 'Write entries of {{length}}+ characters (up to 3 a day count)',
        },
        // GOALS templates
        goals_progress_champion: {
          title: 'Progress Champion',
          description: 'Make consistent daily progress towards your goals',
          requirement: 'Days with progress on a goal',
        },
        goals_completion_master: {
          title: 'Goal Finisher',
          description: 'Complete multiple goals throughout the month',
          requirement: 'Finish goals (a goal counts once it is a week old)',
        },
        // CONSISTENCY templates
        consistency_triple_master: {
          title: 'Triple Master',
          description: 'Use habits, journal and goals on the same day, on as many days as you can',
          requirement: 'Days with a habit, an entry and goal progress',
        },
        consistency_perfect_month: {
          title: 'Perfect Month',
          description: 'Collect days with 1+ habit and 3+ journal entries',
          requirement: 'Days with 1+ habit and 3+ journal entries',
        },
        consistency_xp_champion: {
          title: 'XP Champion',
          description: 'Earn XP with your habits, journal and goals all month',
          requirement: 'Earn XP from habits, journal and goals (rewards don’t count)',
        },
        consistency_balance_expert: {
          title: 'Balance Expert',
          description: 'Spread your XP so that no area brings more than half',
          requirement: 'Balance score of habits, journal and goals (out of 100)',
        }
      },
    },

  },

  // Onboarding — the short flow replacing the 25-step tutorial.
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
      promise: 'In a minute your first day is set: a habit, a goal and a few good words. You can change anything later.',
      cta: 'Let’s go',
    },
    progressA11y: 'Step {{current}} of {{total}}',
    // E21: "Your first day" — the header and its five slots.
    day: 'Your first day',
    slots: {
      start: 'Start',
      habit: 'Habit',
      goal: 'Goal',
      gratitude: 'Gratitude',
      check: 'Check off',
    },
    customize: 'Make it yours',
    languageA11y: 'Language: {{value}}. Tap to change.',
    themeA11y: 'Look: {{value}}. Tap to change.',

    habit: {
      title: 'What do you want to do regularly?',
      subtitle: 'Pick something small enough to do today. You can change it anytime.',
      customTile: 'Something else',
      nameLabel: 'Habit name',
      namePlaceholder: 'e.g., Go for a walk',
      daysLabel: 'Which days?',
      colorLabel: 'Select color',
      iconLabel: 'Select icon',
      cta: 'Create habit',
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
      subtitle: 'Pick a goal. The number is just a suggestion.',
      customTile: 'Something else',
      nameLabel: 'Goal name',
      namePlaceholder: 'e.g., Run a half marathon',
      targetLabel: 'Target',
      unitLabel: 'Unit',
      cta: 'Create goal',
    },

    // Screen 3: the ask card (names the habit from screen 1; title/body are the
    // fallback when it is unknown), then a full-screen ending — "Day 1 done"
    // after a real check, or the honest "later" variant without rewards.
    gratitude: {
      hint: 'A few words are enough.',
      private: 'Your words stay on your phone.',
    },

    done: {
      title: 'One last step',
      body: 'Check off your habit and watch your XP grow.',
      askTitleNamed: 'Last step: check off “{{habit}}”',
      askBodyNamed: "Tap the circle next to it once you’ve done it today.",
      later: "I’ll do it later",
      dayOneTitle: 'Day 1 done',
      dayOneBody: 'Every small step lights it up. See\u00A0you\u00A0tomorrow.',
      laterTitle: 'Your journey starts today',
      laterBodyNamed: "Check off “{{habit}}” once you’ve done it today. That’s your Day 1.",
      laterBody: "Check off your habit once you’ve done it today. That’s your Day 1.",
      laterReminder: "We’ll remind you.",
      statLevel: 'Level {{level}}',
      crystalLine: 'This is your crystal. It\u00A0grows\u00A0with\u00A0you.',
      noHabitBody: 'Add your first habit whenever you’re ready. That’s your Day 1.',
      cta: "Let’s do this",
      learnMore: 'How it all works →',
    },
  },

  // Notifications
  notifications: {
    priming: {
      title: 'Shall we remind you?',
      // Over the question, for who went on to "How it all works".
      thenPage: 'One quick question, then how it all works.',
      message: 'Once in the afternoon, once in the evening. Change or stop it anytime in Settings.',
      change: 'Change or stop it anytime in Settings.',
      afternoon: 'Afternoon',
      evening: 'Evening',
      allow: 'Yes, remind me',
      later: 'Not now',
    },
    disabled: 'Notifications disabled',
    enablePrompt: 'Enable notifications to receive reminders.',
    settingsPrompt: 'Open system settings to enable notifications.',
    afternoonReminder: 'Afternoon reminder',
    afternoonDescription: 'A short nudge halfway through the day',
    eveningReminder: 'Evening reminder',
    eveningDescription: 'What is still open today',
    // Android notification channels
    channels: {
      reminders: {
        name: 'Daily reminders',
        description: 'Notifications to help you stay on track with your habits and goals',
      },
    },
    // Daily reminder notifications
    reminders: {
      afternoon: {
        variant1: {
          title: 'SelfRise check-in ☀️',
          body: "How’s your day going? Don’t forget your goals and habits! 🚀",
        },
        variant2: {
          title: 'Afternoon motivation 💪',
          body: 'You still have time! Check your habits and goals 💪',
        },
        variant3: {
          title: 'Progress time 🎯',
          body: 'Afternoon check-in: How are you doing with your goals? 🎯',
        },
        variant4: {
          title: 'Micro-win moment ✨',
          body: 'Time for a micro-win! Can you complete one more habit? 🏃‍♂️',
        },
      },
      evening: {
        incomplete_habits: {
          title: 'You still have habits to complete! 🏃‍♂️',
          body_one: 'You have 1 habit left to complete. Let’s do this!',
          body_other: 'You have {{count}} habits left to complete. Let’s do this!',
        },
        missing_journal: {
          title: 'Evening reflection time 📝',
          body_one: 'Don’t forget to write 1 more journal entry!',
          body_other: 'Don’t forget to write {{count}} more journal entries!',
        },
        bonus_opportunity: {
          title: 'Bonus opportunity! ⭐',
          body: 'You still have time for bonus entries! (currently {{count}}/10)',
        },
        goal_progress: {
          title: 'Your goals are waiting 🎯',
          body: "You haven’t added progress to any goal today. Take one small step!",
        },
        fallback: {
          title: 'Evening check-in 🌙',
          body: 'Time for evening reflection! What did you accomplish today? 📝',
        },
        // Generic messages for future days (no specific numbers - always truthful)
        generic: {
          variant1: {
            title: 'Evening check-in 🌙',
            body: 'How did your day go? Check your habits and journal! 📝',
          },
          variant2: {
            title: 'Time for reflection ✨',
            body: "Don’t forget to review your habits and add a journal entry!",
          },
          variant3: {
            title: 'Daily progress 🎯',
            body: 'Have you completed your habits today? Take a moment to reflect.',
          },
          variant4: {
            title: 'Evening reminder 💫',
            body: 'Your habits and journal are waiting! End the day strong.',
          },
        },
      },
    },
  },

  // Social features
  social: {
    achievements_trophies: {
      habitMastery: 'Complete all habit-related achievements',
      journalMastery: 'Master all aspects of reflective journaling',
      goalMastery: 'Achieve mastery in goal setting and completion',
      legendaryCollector: 'Collect all legendary achievements',
      epicCollector: 'Unlock all epic achievements',
      universalBeginning: 'Take your first steps in all areas',
      consistencyMaster: 'Master the art of consistency',
    },
    trophy_combinations: {
      collections: {
        'habits-master': 'Habits Master',
        'journal-sage': 'Journal Sage',
        'goal-champion': 'Goal Champion',
        'legendary-collector': 'Legendary Collector',
        'epic-hunter': 'Epic Hunter',
        'first-steps': 'Foundation Builder',
        'consistency-king': 'Consistency King',
      },
    },
    loyalty_progress: {
      level: 'Level',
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
  },

  // Challenges
  challenges: {
    guidance: {
      habitsTarget: '🎯 Target: {{target}} habit completions this month (about {{daily}} per day)',
      habitsTip: '💡 Tip: Start with 1-2 habits and build consistency before adding more',
      journalTarget: '📝 Target: {{target}} journal entries this month (about {{daily}} per day)',
      journalTip: '💡 Tip: Even short entries count - focus on the habit of daily writing',
      goalsTarget: '🎯 Target: {{target}} days of goal progress this month',
      goalsTip: "💡 Tip: Make progress daily, even if it’s just updating your goals",
      consistencyTarget: '⭐ Target: {{target}} consistent activity days this month',
      consistencyTip: '💡 Tip: Try to use multiple features each day for maximum consistency',
      checkProgress: '📊 Check your progress weekly to stay on track',
      buildHabit: '🎉 Remember: This first month is about building the habit, not perfection',
    },
  },

  // Gratitude/Journal
  gratitude: {
    edit: {
      title: 'Edit journal entry',
    },
    bonus: {
      label: 'BONUS',
    },
  },


  // Accessibility labels
  accessibility: {
    continueWithMultiplier: 'Continue using the app with multiplier active',
    multiplierCelebration: 'XP multiplier activation celebration',
  },


};

export default en;
