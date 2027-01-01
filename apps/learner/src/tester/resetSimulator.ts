// How a tester gets a simulator in which nothing has been done yet (S50): the
// answers in its situations go from the store of the account, and the films
// come by themselves again as they do the first time. Everything else that the
// account has done stays. No release contains this file.
import type { Database } from '@teoriproffs/local-store';

import { forgetSeen } from '../simulator/choices';
import { noteBehindPages } from '../sync/changes';

/** The store lets nobody delete an answer (SWR-APP-398), so this guard of it is away while they go. */
const guard = 'situation_answers_cannot_be_deleted';

export function resetSimulator(db: Database): void {
  const [made] = db.getAllSync<{ sql: string }>(
    "SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name = ?",
    [guard],
  );
  db.withTransactionSync(() => {
    db.execSync(`DROP TRIGGER IF EXISTS ${guard}; DELETE FROM situation_answers;`);
    if (made !== undefined) db.execSync(made.sql);
  });
  forgetSeen();
  noteBehindPages();
}
