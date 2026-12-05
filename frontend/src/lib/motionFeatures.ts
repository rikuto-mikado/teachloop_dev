/**
 * motion's animation engine, split out of the first-load bundle (CLAUDE.md §8.6). `App`
 * hands this to `LazyMotion`, which fetches it right after the first paint; `m.*` elements
 * render their initial state until it arrives and animate from then on.
 */
import { domAnimation } from 'motion/react';

export default domAnimation;
