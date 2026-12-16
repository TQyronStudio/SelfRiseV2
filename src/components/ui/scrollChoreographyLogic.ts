/** Pure numbers of the scroll choreography (scrollChoreography.tsx), testable without native modules. */

/**
 * How a card recedes at the top: its smallest scale and the shift that keeps its
 * bottom edge where it was (scale shrinks around the centre, the shift moves it back
 * down by exactly what the bottom lost). More shift = the card slides under the next
 * section and shows through anything that is not a solid card (E31d).
 */
export function recedeEnd(height: number, hero: boolean): { scale: number; shift: number } {
  const scale = hero ? 0.9 : 0.94;
  return { scale, shift: (height * (1 - scale)) / 2 };
}
