import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { updateTutorialRpc } from '../services/gameApi';
import { TUTORIAL_STEPS, getTutorialStepIndex } from '../data/tutorialSteps';
import { TutorialContext } from './useTutorial';
import { useGame } from './useGame';

export function TutorialProvider({ initialTutorial, children }) {
  const {
    state,
    setActiveMode,
    setKitchenSubView,
    setAlchemySubView,
    toggleCustomize,
    pushToast,
    applyTutorialBonus,
    prepareTutorialGardenPlot,
  } = useGame();

  const [completed, setCompleted] = useState(() =>
    initialTutorial ? Boolean(initialTutorial.tutorial_completed) : true
  );
  const [stepIndex, setStepIndex] = useState(() =>
    getTutorialStepIndex(initialTutorial?.tutorial_step || 'welcome_macro')
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dynamicTargetState, setDynamicTargetState] = useState(null);

  const advancingRef = useRef(false);

  const isActive = !completed && stepIndex >= 0 && stepIndex < TUTORIAL_STEPS.length;
  const currentStep = isActive ? TUTORIAL_STEPS[stepIndex] : null;
  const currentStepId = currentStep?.id || null;

  const setDynamicTarget = useCallback(
    (override) => {
      if (!override || !currentStepId) {
        setDynamicTargetState(null);
      } else {
        setDynamicTargetState({ ...override, stepId: currentStepId });
      }
    },
    [currentStepId]
  );

  const dynamicTarget =
    isActive && dynamicTargetState && dynamicTargetState.stepId === currentStepId
      ? dynamicTargetState
      : null;

  // Ensure the tutorial garden plot (10, 9) is ready to plant when entering garden_plant_water
  useEffect(() => {
    if (isActive && currentStep?.id === 'garden_plant_water') {
      prepareTutorialGardenPlot?.();
    }
  }, [isActive, currentStep?.id, prepareTutorialGardenPlot]);

  // If on final step and Customize drawer is open, close it so Pantry HUD is visible
  useEffect(() => {
    if (isActive && currentStep?.id === 'pantry_mail_finish' && state.customizeOpen) {
      toggleCustomize(false);
    }
  }, [isActive, currentStep?.id, state.customizeOpen, toggleCustomize]);

  const persistCompletion = useCallback(
    async (action) => {
      if (advancingRef.current) return;
      advancingRef.current = true;
      setIsSubmitting(true);
      try {
        const res = await updateTutorialRpc(action);
        setCompleted(true);
        if (res?.bonus_awarded) {
          applyTutorialBonus?.(res.gold, res.bonus_gold || 150);
          pushToast(
            action === 'skip_all'
              ? `Tutorial skipped! +${res.bonus_gold || 150}G starter bonus added.`
              : `Tutorial complete! +${res.bonus_gold || 150}G welcome bonus claimed!`,
            'amber'
          );
        } else if (action === 'skip_all') {
          pushToast('Tutorial skipped. Enjoy Pocket Pantry!', 'emerald');
        }
      } catch (err) {
        pushToast(err?.message || 'Could not save tutorial completion.', 'rose');
      } finally {
        setIsSubmitting(false);
        advancingRef.current = false;
      }
    },
    [applyTutorialBonus, pushToast]
  );

  const persistStep = useCallback(
    async (action, targetIndex) => {
      if (targetIndex >= TUTORIAL_STEPS.length) {
        await persistCompletion('complete');
        return;
      }
      const nextStepObj = TUTORIAL_STEPS[targetIndex];
      setStepIndex(targetIndex);
      try {
        await updateTutorialRpc(action, nextStepObj.id);
      } catch {
        // Optimistic progression; next transition or reload will resync
      }
    },
    [persistCompletion]
  );

  const nextStep = useCallback(() => {
    if (!isActive || advancingRef.current) return;
    if (stepIndex >= TUTORIAL_STEPS.length - 1) {
      persistCompletion('complete');
      return;
    }
    persistStep('advance', stepIndex + 1);
  }, [isActive, stepIndex, persistCompletion, persistStep]);

  const skipStep = useCallback(() => {
    if (!isActive || advancingRef.current) return;
    if (stepIndex >= TUTORIAL_STEPS.length - 1) {
      persistCompletion('complete');
      return;
    }
    persistStep('skip_step', stepIndex + 1);
  }, [isActive, stepIndex, persistCompletion, persistStep]);

  const skipTutorial = useCallback(() => {
    if (!isActive) return;
    persistCompletion('skip_all');
  }, [isActive, persistCompletion]);

  const restartTutorial = useCallback(async () => {
    if (advancingRef.current) return;
    advancingRef.current = true;
    setIsSubmitting(true);
    try {
      await updateTutorialRpc('restart');
      if (state.customizeOpen) toggleCustomize(false);
      setActiveMode('Cafe');
      setDynamicTargetState(null);
      setStepIndex(0);
      setCompleted(false);
    } catch (err) {
      pushToast(err?.message || 'Could not restart tutorial.', 'rose');
    } finally {
      setIsSubmitting(false);
      advancingRef.current = false;
    }
  }, [pushToast, setActiveMode, state.customizeOpen, toggleCustomize]);

  const notifyAction = useCallback(
    (eventName) => {
      if (!isActive || !currentStep || currentStep.type !== 'action') return;
      if (currentStep.expectedEvent === eventName) {
        nextStep();
      }
    },
    [isActive, currentStep, nextStep]
  );

  const goToRequiredMode = useCallback(() => {
    if (!currentStep) return;
    // Steps 9-11 preview level-locked stations (Cook Lv.5, Brew Lv.3, Rune
    // Lv.7). "Take Me There" can never enter them for a new player, so count
    // the attempt as the visit instead of soft-locking the tutorial.
    const level = state.player?.level || 1;
    const lockedPreview =
      !state.devUnlocksActive &&
      ((currentStep.id === 'visit_cook' && level < 5) ||
        (currentStep.id === 'nav_cauldron' && level < 3) ||
        (currentStep.id === 'visit_runes' && level < 7));
    if (lockedPreview && currentStep.expectedEvent) {
      notifyAction(currentStep.expectedEvent);
      return;
    }
    if (state.customizeOpen && currentStep.id !== 'cafe_customize') {
      toggleCustomize(false);
    }
    if (currentStep.requiredMode && state.activeMode !== currentStep.requiredMode) {
      setActiveMode(currentStep.requiredMode);
    }
    if (currentStep.requiredSubView) {
      if (currentStep.requiredSubView.wing === 'kitchen') {
        setKitchenSubView(currentStep.requiredSubView.value);
      } else if (currentStep.requiredSubView.wing === 'alchemy') {
        setAlchemySubView(currentStep.requiredSubView.value);
      }
    }
  }, [
    currentStep,
    notifyAction,
    state.activeMode,
    state.customizeOpen,
    state.devUnlocksActive,
    state.player?.level,
    setActiveMode,
    setKitchenSubView,
    setAlchemySubView,
    toggleCustomize,
  ]);

  // Determine whether the player is currently on a different mode/subview than the step expects
  const isWrongMode = useMemo(() => {
    if (!isActive || !currentStep) return false;
    if (currentStep.requiredMode && state.activeMode !== currentStep.requiredMode) {
      return true;
    }
    if (currentStep.requiredSubView) {
      if (
        currentStep.requiredSubView.wing === 'kitchen' &&
        state.kitchenSubView !== currentStep.requiredSubView.value
      ) {
        return true;
      }
      if (
        currentStep.requiredSubView.wing === 'alchemy' &&
        state.alchemySubView !== currentStep.requiredSubView.value
      ) {
        return true;
      }
    }
    return false;
  }, [isActive, currentStep, state.activeMode, state.kitchenSubView, state.alchemySubView]);

  const value = useMemo(
    () => ({
      isActive,
      currentStep,
      stepIndex,
      totalSteps: TUTORIAL_STEPS.length,
      isSubmitting,
      isWrongMode,
      dynamicTarget,
      setDynamicTarget,
      nextStep,
      skipStep,
      skipTutorial,
      restartTutorial,
      notifyAction,
      goToRequiredMode,
    }),
    [
      isActive,
      currentStep,
      stepIndex,
      isSubmitting,
      isWrongMode,
      dynamicTarget,
      setDynamicTarget,
      nextStep,
      skipStep,
      skipTutorial,
      restartTutorial,
      notifyAction,
      goToRequiredMode,
    ]
  );

  return <TutorialContext.Provider value={value}>{children}</TutorialContext.Provider>;
}
