import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

(async () => {
    const db = await open({
        filename: 'erp-dz.db',
        driver: sqlite3.Database
    });

    console.log('--- users table ---');
    const userTable = await db.all("PRAGMA table_info(users)");
    console.log(JSON.stringify(userTable, null, 2));

    console.log('--- connection_logs table ---');
    const logTable = await db.all("PRAGMA table_info(connection_logs)");
    console.log(JSON.stringify(logTable, null, 2));

    await db.close();
})();
