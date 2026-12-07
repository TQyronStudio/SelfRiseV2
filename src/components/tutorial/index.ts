// What survives of the tutorial system: the context that owns onboarding state
// and its storage flags. The first-launch preferences gate (an RN <Modal>) went
// in E21 — the welcome preselects language and look itself.
//
// Deleted with the tour: TutorialOverlay, TutorialModal, SpotlightEffect and
// TutorialTargetHelper — the machinery that measured where UI elements sat on
// screen and dimmed everything else. Two of the three findings from the Android
// device test lived in there.
export {
  TutorialProvider,
  useTutorial,
  type TutorialState,
  type TutorialContextType,
} from '@/src/contexts/TutorialContext';
