const sqlite3 = require('better-sqlite3'); const db = sqlite3('erp-dz.db'); console.log(db.prepare(SELECT sql FROM sqlite_master WHERE type='table' AND name='employees').get().sql);
