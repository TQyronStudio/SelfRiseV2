import React, { createContext, useContext, useReducer, useEffect, useMemo, ReactNode } from 'react';
import { Goal, GoalProgress, GoalStats, CreateGoalInput, UpdateGoalInput, AddGoalProgressInput, LoggedGoalProgress } from '../types/goal';
import { getGoalStorageImpl } from '../config/featureFlags';
import { today } from '../utils/date';
import { valueAfter } from '../utils/goalCalculations';
import { AchievementService } from '../services/achievementService';
import { isTutorialRestarted, isTutorialActive } from './TutorialContext';

const goalStorage = getGoalStorageImpl();

export interface GoalsState {
  goals: Goal[];
  progress: GoalProgress[];
  stats: GoalStats[];
  isLoading: boolean;
  error: string | null;
}

export interface GoalsContextType {
  state: GoalsState;
  actions: {
    loadGoals: () => Promise<void>;
    createGoal: (input: CreateGoalInput) => Promise<Goal>;
    updateGoal: (id: string, updates: UpdateGoalInput) => Promise<Goal>;
    deleteGoal: (id: string) => Promise<void>;
    addProgress: (input: AddGoalProgressInput) => Promise<LoggedGoalProgress>;
    deleteProgress: (id: string) => Promise<void>;
    getGoalStats: (goalId: string) => GoalStats | null;
    updateGoalOrder: (goalOrders: Array<{ id: string; order: number }>) => Promise<void>;
    refreshStats: () => Promise<void>;
    clearError: () => void;
  };
}

type GoalsAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_GOALS'; payload: Goal[] }
  | { type: 'SET_PROGRESS'; payload: GoalProgress[] }
  | { type: 'SET_STATS'; payload: GoalStats[] }
  | { type: 'ADD_GOAL'; payload: Goal }
  | { type: 'UPDATE_GOAL'; payload: Goal }
  | { type: 'DELETE_GOAL'; payload: string }
  | { type: 'LOG_AHEAD'; payload: AddGoalProgressInput }
  | { type: 'ADD_PROGRESS'; payload: GoalProgress }
  | { type: 'DELETE_PROGRESS'; payload: string }
  | { type: 'UPDATE_GOAL_STATS'; payload: GoalStats }
  | { type: 'BATCH_PROGRESS_UPDATE'; payload: { progress: GoalProgress; goal: Goal; stats: GoalStats } };

const initialState: GoalsState = {
  goals: [],
  progress: [],
  stats: [],
  isLoading: false,
  error: null,
};

const GoalsContext = createContext<GoalsContextType | undefined>(undefined);

function goalsReducer(state: GoalsState, action: GoalsAction): GoalsState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_GOALS':
      return { ...state, goals: action.payload };
    case 'SET_PROGRESS':
      return { ...state, progress: action.payload };
    case 'SET_STATS':
      return { ...state, stats: action.payload };
    case 'ADD_GOAL':
      return { ...state, goals: [...state.goals, action.payload] };
    case 'UPDATE_GOAL':
      return {
        ...state,
        goals: state.goals.map(goal =>
          goal.id === action.payload.id ? action.payload : goal
        ),
      };
    case 'DELETE_GOAL':
      return {
        ...state,
        goals: state.goals.filter(goal => goal.id !== action.payload),
        progress: state.progress.filter(progress => progress.goalId !== action.payload),
        stats: state.stats.filter(stat => stat.goalId !== action.payload),
      };
    case 'LOG_AHEAD': {
      // Only the value: whether it completes the goal is the storage's to say.
      const { goalId, progressType, value } = action.payload;
      return {
        ...state,
        goals: state.goals.map(goal =>
          goal.id === goalId
            ? { ...goal, currentValue: valueAfter(goal.currentValue, progressType, value) }
            : goal
        ),
      };
    }
    case 'ADD_PROGRESS':
      return { ...state, progress: [...state.progress, action.payload] };
    case 'DELETE_PROGRESS':
      return {
        ...state,
        progress: state.progress.filter(progress => progress.id !== action.payload),
      };
    case 'UPDATE_GOAL_STATS':
      return {
        ...state,
        stats: state.stats.map(stat =>
          stat.goalId === action.payload.goalId ? action.payload : stat
        ),
      };
    case 'BATCH_PROGRESS_UPDATE':
      return {
        ...state,
        progress: [...state.progress, action.payload.progress],
        goals: state.goals.map(goal =>
          goal.id === action.payload.goal.id ? action.payload.goal : goal
        ),
        stats: state.stats.map(stat =>
          stat.goalId === action.payload.stats.goalId ? action.payload.stats : stat
        ),
      };
    default:
      return state;
  }
}

export function GoalsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(goalsReducer, initialState);

  const setLoading = (loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  };

  const setError = (error: string | null) => {
    dispatch({ type: 'SET_ERROR', payload: error });
  };

  const loadGoals = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Clean up any invalid data first
      await goalStorage.cleanupInvalidData();
      
      const [goals, progress] = await Promise.all([
        goalStorage.getAll(),
        goalStorage.getAllProgress(),
      ]);
      
      dispatch({ type: 'SET_GOALS', payload: goals });
      dispatch({ type: 'SET_PROGRESS', payload: progress });

      // Load stats for all goals using the freshly loaded goals
      const statsPromises = goals.map((goal: { id: string }) => goalStorage.getGoalStats(goal.id));
      const stats = await Promise.all(statsPromises);
      dispatch({ type: 'SET_STATS', payload: stats });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to load goals');
    } finally {
      setLoading(false);
    }
  };

  const createGoal = async (input: CreateGoalInput): Promise<Goal> => {
    try {
      setLoading(true);
      setError(null);

      const newGoal = await goalStorage.create(input);
      dispatch({ type: 'ADD_GOAL', payload: newGoal });

      // 🎯 Enhanced Achievement Handling for Tutorial Restart
      // Run asynchronously to not block goal creation
      setTimeout(async () => {
        try {
          const isRestarted = await isTutorialRestarted();
          const isActive = await isTutorialActive();

          if (isActive && isRestarted) {
            // Tutorial is restarted - user already has first-goal achievement
            // Skip achievement modal to avoid redundancy
            console.log('✨ Tutorial restarted: Goal created successfully (achievement already earned)');
            // Achievement check will run but won't show modal for already-earned achievements
          } else {
            // Normal flow - first tutorial or manual goal creation
            console.log('🎯 Checking achievements after goal creation:', newGoal.title, 'targetValue:', newGoal.targetValue);
          }

          await AchievementService.runBatchAchievementCheck({ forceUpdate: true });
        } catch (achievementError) {
          console.error('Failed to check achievements after goal creation:', achievementError);
        }
      }, 100);

      return newGoal;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create goal';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const updateGoal = async (id: string, updates: UpdateGoalInput): Promise<Goal> => {
    try {
      setLoading(true);
      setError(null);
      
      const updatedGoal = await goalStorage.update(id, updates as Partial<Goal>);
      dispatch({ type: 'UPDATE_GOAL', payload: updatedGoal });
      
      return updatedGoal;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update goal';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const deleteGoal = async (id: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      await goalStorage.delete(id);
      dispatch({ type: 'DELETE_GOAL', payload: id });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete goal';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const addProgress = async (input: AddGoalProgressInput): Promise<LoggedGoalProgress> => {
    try {
      setLoading(true);
      setError(null);
      // Shown now, stored in a moment: the number, the bar and its light answer the tap, and the
      // XP come after what they are for. A log for an earlier day waits — a newer reading may
      // stand over it (the storage replays the entries by date).
      if (input.date === today()) dispatch({ type: 'LOG_AHEAD', payload: input });

      // The storage handles the goal's value, status, XP and milestones.
      const newProgress = await goalStorage.addProgress(input);
      // Before this resolves: the next log in the queue starts from the goal as it is stored,
      // and nothing older comes over it later. The entry IS stored — a failed read is no error.
      const storedGoal = await goalStorage.getById(input.goalId).catch(() => null);
      dispatch({ type: 'ADD_PROGRESS', payload: newProgress });
      if (storedGoal) dispatch({ type: 'UPDATE_GOAL', payload: storedGoal });

      // The stats in the background: nothing on the card waits for them.
      setTimeout(async () => {
        try {
          // Not read above: once more, or the card of a finished goal would never learn of it.
          const missed = storedGoal ? null : await goalStorage.getById(input.goalId);
          if (missed) dispatch({ type: 'UPDATE_GOAL', payload: missed });
          dispatch({ type: 'UPDATE_GOAL_STATS', payload: await goalStorage.getGoalStats(input.goalId) });
        } catch (error) {
          console.error('Failed to update goal stats after progress:', error);
        }
      }, 0);

      return newProgress;
    } catch (error) {
      // Not stored: what was shown ahead goes back.
      const goal =
        (await goalStorage.getById(input.goalId).catch(() => null)) ??
        state.goals.find(g => g.id === input.goalId);
      if (goal) dispatch({ type: 'UPDATE_GOAL', payload: goal });
      const errorMessage = error instanceof Error ? error.message : 'Failed to add progress';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const deleteProgress = async (id: string): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      // Find the progress item to get goalId before deleting
      const progressItem = state.progress.find(p => p.id === id);
      
      await goalStorage.deleteProgress(id);
      dispatch({ type: 'DELETE_PROGRESS', payload: id });
      
      // Refresh both goal and stats for the affected goal
      if (progressItem) {
        const [updatedGoal, updatedStats] = await Promise.all([
          goalStorage.getById(progressItem.goalId),
          goalStorage.getGoalStats(progressItem.goalId)
        ]);
        
        if (updatedGoal) {
          dispatch({ type: 'UPDATE_GOAL', payload: updatedGoal });
        }
        dispatch({ type: 'UPDATE_GOAL_STATS', payload: updatedStats });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete progress';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getGoalStats = (goalId: string): GoalStats | null => {
    return state.stats.find(stat => stat.goalId === goalId) || null;
  };

  const updateGoalOrder = async (goalOrders: Array<{ id: string; order: number }>): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      
      await goalStorage.updateGoalOrder(goalOrders);
      
      // Update local state
      const updatedGoals = state.goals.map(goal => {
        const newOrder = goalOrders.find(item => item.id === goal.id)?.order;
        return newOrder !== undefined ? { ...goal, order: newOrder } : goal;
      });
      
      dispatch({ type: 'SET_GOALS', payload: updatedGoals });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update goal order';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const refreshStats = async (): Promise<void> => {
    try {
      // Only refresh if we have goals to avoid unnecessary operations
      if (state.goals.length === 0) {
        dispatch({ type: 'SET_STATS', payload: [] });
        return;
      }
      
      const statsPromises = state.goals.map(goal => goalStorage.getGoalStats(goal.id));
      const stats = await Promise.all(statsPromises);
      dispatch({ type: 'SET_STATS', payload: stats });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to refresh stats');
    }
  };

  const clearError = () => {
    setError(null);
  };

  useEffect(() => {
    loadGoals();
  }, []);

  // 🚀 PERFORMANCE: Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    state,
    actions: {
      loadGoals,
      createGoal,
      updateGoal,
      deleteGoal,
      addProgress,
      deleteProgress,
      getGoalStats,
      updateGoalOrder,
      refreshStats,
      clearError,
    },
  }), [state]);

  return (
    <GoalsContext.Provider value={contextValue}>
      {children}
    </GoalsContext.Provider>
  );
}

export function useGoals() {
  const context = useContext(GoalsContext);
  if (context === undefined) {
    throw new Error('useGoals must be used within a GoalsProvider');
  }
  return context;
}