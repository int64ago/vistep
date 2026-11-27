import type { ReactNode } from 'react';

export type Pair = [zh: string, en: string];

export interface SceneChapter {
  title: Pair;
  caption: Pair;
  speech: Pair;
  from: number;
  to: number;
}

export interface Study {
  slug: string;
  title: Pair;
  question: Pair;
  summary: Pair;
  control: Pair;
  unit?: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  age: 8 | 10 | 12 | 14;
  aliases: [string[], string[]];
  related: string[];
  sources: { title: string; url: string }[];
  chapters: SceneChapter[];
  article: { understand: Pair; try: Pair; deeper: Pair };
}

export interface Frame {
  value: number;
  chapter: number;
  progress: number;
  en: boolean;
  narrow: boolean;
  cover?: boolean;
}

export type Drawing = (frame: Frame) => ReactNode;
