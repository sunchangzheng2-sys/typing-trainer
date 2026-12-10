import Dexie, { type Table } from 'dexie';
import type { KeyStats, Mode } from './training';

export type HistoryEntry = {
  id: string;
  mode: Mode;
  lesson: number;
  title: string;
  at: number;
  wpm: number;
  accuracy: number;
  passed: boolean;
  keys: KeyStats;
};

const db = new Dexie('typing-trainer');
db.version(1).stores({ history: 'id, at' });
const history: Table<HistoryEntry, string> = db.table('history');

export function loadHistory() {
  return history.orderBy('at').reverse().toArray();
}

export function saveResult(entry: HistoryEntry) {
  return history.put(entry);
}
