import test from 'node:test';
import assert from 'node:assert/strict';
import { Atom, BookOpen } from 'lucide-react';
import { topicIcon } from '../src/lib/topicIcons.js';

test('topicIcon only returns allowlisted components', () => {
  assert.equal(topicIcon('Atom'), Atom);
  assert.equal(topicIcon('__proto__'), BookOpen);
  assert.equal(topicIcon('constructor'), BookOpen);
  assert.equal(topicIcon('not-an-icon'), BookOpen);
});
