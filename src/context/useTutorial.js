import { createContext, useContext } from 'react';

export const TutorialContext = createContext(null);

export function useTutorial() {
  const ctx = useContext(TutorialContext);
  if (!ctx) {
    return {
      isActive: false,
      currentStep: null,
      stepIndex: 0,
      totalSteps: 0,
      isSubmitting: false,
      isWrongMode: false,
      dynamicTarget: null,
      setDynamicTarget: () => {},
      nextStep: () => {},
      skipStep: () => {},
      skipTutorial: () => {},
      restartTutorial: () => {},
      notifyAction: () => {},
      goToRequiredMode: () => {},
    };
  }
  return ctx;
}
