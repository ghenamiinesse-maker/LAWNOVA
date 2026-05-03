import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

(async () => {
    const db = await open({
        filename: 'erp-dz.db',
        driver: sqlite3.Database
    });

    const userTable = await db.all("PRAGMA table_info(users)");
    console.log('USERS_COLS:', userTable.map(c => c.name).join(', '));
    await db.close();
})();
