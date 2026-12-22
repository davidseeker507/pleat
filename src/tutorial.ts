import type { Sheet } from './engine/fold';

export interface TutorialStep {
  sheet: Sheet;
  target: number[];
  par: number;
  text: string;
  peek: boolean;
  autoHint: boolean;
}

/** Hand-made lessons. tutorial.test.ts proves each one is solvable in `par` folds. */
export const TUTORIAL: TutorialStep[] = [
  {
    sheet: { w: 4, h: 2, front: [0, 0, 2, 2, 0, 0, 2, 2], back: [1, 1, 3, 3, 1, 1, 3, 3] },
    target: [1, 1, 1, 1],
    par: 1,
    text: 'This is your paper. Make it look like the little picture. Grab the <b>left half</b> and drag it over to the right.',
    peek: false,
    autoHint: true,
  },
  {
    sheet: { w: 3, h: 2, front: [0, 3, 1, 0, 3, 1], back: [2, 0, 3, 2, 0, 3] },
    target: [2, 1, 2, 1],
    par: 1,
    text: 'Every square has a <b>different colour on its back</b>, and a fold flips it over. Tap <b>Flip</b> to peek underneath, then fold to match.',
    peek: true,
    autoHint: false,
  },
  {
    sheet: { w: 3, h: 3, front: [2, 3, 0, 2, 0, 2, 2, 1, 3], back: [3, 2, 3, 0, 1, 0, 3, 0, 0] },
    target: [1, 0, 2, 3],
    par: 2,
    text: 'Now two folds, one across and one down. <b>Order matters.</b> Undo is free, but every fold you make counts toward your score.',
    peek: true,
    autoHint: false,
  },
];
