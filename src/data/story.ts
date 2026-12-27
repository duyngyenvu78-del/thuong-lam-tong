import type { FtueStep, RelicId } from '../types/game'

export const PROLOGUE_SCENES = [
  { titleKey: 'story.s1.title', lines: ['story.s1.l1', 'story.s1.l2', 'story.s1.l3'] },
  { titleKey: 'story.s2.title', lines: ['story.s2.l1', 'story.s2.l2', 'story.s2.l3'] },
  { titleKey: 'story.s3.title', lines: ['story.s3.l1', 'story.s3.l2', 'story.s3.l3'] },
]

export const QUOTE_KEYS = ['quote.1', 'quote.2', 'quote.3', 'quote.4', 'quote.5', 'quote.6']

export const RELICS: RelicId[] = ['sword', 'cauldron', 'compass']

export const FTUE_STEPS: FtueStep[] = [
  {
    id: 1,
    titleKey: 'ftue.1.title',
    substeps: [
      { target: 'economy', textKey: 'ftue.1.a', advanceOn: 'next' },
      { target: 'upgrade-array', textKey: 'ftue.1.b', advanceOn: 'array:upgraded' },
    ],
  },
  {
    id: 2,
    titleKey: 'ftue.2.title',
    substeps: [
      { target: 'nav-lineage', textKey: 'ftue.2.a', advanceOn: 'tab:lineage' },
      { target: 'card-master', textKey: 'ftue.2.b', advanceOn: 'open:master' },
      { target: 'lifespan', textKey: 'ftue.2.c', advanceOn: 'next' },
      { target: 'card-tran', textKey: 'ftue.2.d', advanceOn: 'open:tran' },
      { target: 'train-tran', textKey: 'ftue.2.e', advanceOn: 'train:tran' },
    ],
  },
  {
    id: 3,
    titleKey: 'ftue.3.title',
    substeps: [
      { target: 'nav-realm', textKey: 'ftue.3.a', advanceOn: 'tab:realm' },
      { target: 'explore-purpleMist', textKey: 'ftue.3.b', advanceOn: 'explore:done' },
    ],
  },
  {
    id: 4,
    titleKey: 'ftue.4.title',
    substeps: [
      { target: 'nav-inventory', textKey: 'ftue.4.a', advanceOn: 'tab:inventory' },
      { target: 'equip-greenwoodSword', textKey: 'ftue.4.b', advanceOn: 'equip:done' },
    ],
  },
  {
    id: 5,
    titleKey: 'ftue.5.title',
    substeps: [
      { target: 'nav-sect', textKey: 'ftue.5.a', advanceOn: 'tab:sect' },
      { target: 'breakthrough', textKey: 'ftue.5.b', advanceOn: 'tribulation:done' },
    ],
  },
  {
    id: 6,
    titleKey: 'ftue.6.title',
    substeps: [
      { target: null, textKey: 'ftue.6.a', advanceOn: 'next' },
      { target: 'todo-card', textKey: 'ftue.6.b', advanceOn: 'next' },
    ],
  },
]
