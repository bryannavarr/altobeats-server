const mysql = require("mysql2");

let _db = null;


function connect() {
 
  const pool = mysql.createPool({
    host: "127.0.0.1",
    user: "root",
    database: "altodb",
    password: process.env.DBPASS,
    port: '3306'
  });

  _db = pool;
  if (_db !== null) {
    return Promise.resolve(_db);
  }
}

module.exports = {
  connect,
  connection: { db: () => _db },
};
