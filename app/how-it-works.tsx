import React from 'react';
import { HowItWorksScreen } from '@/src/screens/help/HowItWorksScreen';

/**
 * "How SelfRise works" (E22): the page on the canvas, so the root status bar
 * (which follows the mode) is right — no own StatusBar. `?section=<id>` opens it
 * at that section.
 */
export default function HowItWorksRoute() {
  return <HowItWorksScreen />;
}
