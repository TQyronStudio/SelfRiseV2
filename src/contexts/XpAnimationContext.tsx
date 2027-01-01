import React, { useEffect, useRef } from 'react';
import { DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useModalQueue, ModalPriority } from './ModalQueueContext';
import { tierEntered } from '../services/moments/momentRules';
import { CHAPTER_WAIT_MS, claimChapter } from '../services/moments/chapterShown';

// Tutorial storage keys — shared, dependency-free module (no circular import with
// TutorialContext). Duplicating these literals silently broke level-up modal
// suppression on rename → iOS dual-modal freeze (super audit N-8.1).
import { TUTORIAL_STORAGE_KEYS } from '../constants/tutorialStorageKeys';

const TUTORIAL_COMPLETED_KEY = TUTORIAL_STORAGE_KEYS.COMPLETED;
const TUTORIAL_SKIPPED_KEY = TUTORIAL_STORAGE_KEYS.SKIPPED;

interface XpAnimationProviderProps {
  children: React.ReactNode;
}

/**
 * Opens the "new chapter" window when a level-up starts a new tier.
 *
 * E7 (R-10) replaced the XP popups and the summary bar with the level badge and its
 * sparks (src/components/xp/XpDisplay.tsx); E26 removed their code from here. What
 * stays is the one live job: listening for `levelUp` and queueing the window.
 */
export const XpAnimationProvider: React.FC<XpAnimationProviderProps> = ({ children }) => {
  const { enqueue: enqueueModal } = useModalQueue();
  const enqueueModalRef = useRef(enqueueModal);
  enqueueModalRef.current = enqueueModal;
  /** The last level heard of: a month's reward jumps over several, with an event for each. */
  const reached = useRef(0);

  useEffect(() => {
    const handleLevelUp = async (eventData: any) => {
      try {
        if (eventData && eventData.newLevel && eventData.levelTitle) {
          reached.current = eventData.newLevel;
          // Suppress level-up modal during tutorial — XP and level are already saved
          // NOTE: Direct AsyncStorage check to avoid circular dependency with TutorialContext
          const tutorialCompleted = await AsyncStorage.getItem(TUTORIAL_COMPLETED_KEY);
          const tutorialSkipped = await AsyncStorage.getItem(TUTORIAL_SKIPPED_KEY);
          const tutorialActive = tutorialCompleted !== 'true' && tutorialSkipped !== 'true';

          if (tutorialActive) {
            console.log(`🎓 [TUTORIAL] Suppressing level-up modal (Level ${eventData.newLevel}) - tutorial is active`);
            return;
          }

          // E10 (R-39): a window only when a NEW TIER begins (11/21/41/61/81) —
          // every other level-up is the badge's own burst and LEVEL UP tag.
          const level: number = eventData.newLevel;
          const tier = tierEntered(eventData.previousLevel ?? level - 1, level);
          if (!tier) return;
          // The trophies of the same action may show this chapter WITH them (their
          // XP opened it — AchievementContext): give them time; whoever comes
          // first claims it, the other steps back (chapterShown).
          setTimeout(() => {
            if (!claimChapter(level)) return;
            // The window names the level the badge comes to, not only the chapter's first one.
            const now = reached.current;
            const inside = now > level && tierEntered(level, now) === null;
            enqueueModalRef.current({
              type: 'level_up',
              priority: ModalPriority.LEVEL_UP,
              props: { level: inside ? now : level, tier },
            });
          }, CHAPTER_WAIT_MS);
        } else {
          console.warn(`⚠️ Invalid level-up event data received:`, eventData);
        }
      } catch (error) {
        console.error('🚨 Level-up modal enqueue failed:', error instanceof Error ? error.message : String(error));
      }
    };

    const levelUpSubscription = DeviceEventEmitter.addListener('levelUp', handleLevelUp);
    return () => {
      levelUpSubscription?.remove();
    };
  }, []);

  return <>{children}</>;
};
