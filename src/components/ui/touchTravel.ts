/**
 * `...TOUCH_TRAVEL` — for an animated style that MOVES something the user presses.
 *
 * On iOS Reanimated puts purely drawn changes (transform, opacity, colours) straight
 * on the view and leaves React Native's own tree alone (`package.json` →
 * IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS). That is what keeps a tick smooth: no frame
 * re-lays-out every mounted tab. But a `Pressable` asks the TREE where it stands, and
 * drops a press whose finger moves outside that place — so a button in a sheet that
 * travelled 600 pt would be looked for 600 pt away.
 *
 * Reanimated decides per view: one property outside its "drawn" list sends the whole
 * style through the tree, as before the switch. `outlineOffset: 0` is such a property
 * and draws nothing (there is no outline). Use it on sheets, windows, bars above the
 * keyboard and page entrances; never on a decoration (a glow, a spark, a tick).
 */
export const TOUCH_TRAVEL = { outlineOffset: 0 } as const;
