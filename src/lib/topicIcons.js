import {
  Atom,
  BookOpen,
  Brain,
  Calculator,
  Code,
  Coffee,
  Cpu,
  Flame,
  Globe,
  Languages,
  Music,
  Palette,
  SquareFunction,
  Target,
  Trophy,
} from 'lucide-react';

const ICONS = {
  Atom,
  BookOpen,
  Brain,
  Calculator,
  Code,
  Coffee,
  Cpu,
  Flame,
  Globe,
  Languages,
  Music,
  Palette,
  SquareFunction,
  Target,
  Trophy,
};

export function topicIcon(name) {
  return Object.hasOwn(ICONS, name) ? ICONS[name] : BookOpen;
}
