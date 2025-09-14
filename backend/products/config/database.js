const mysql = require('mysql2');

// База данных конфигурация
const dbConfig = {
  host: "localhost",
  user: "gua",
  password: "gua2390%",
  database: "gua",
};

// Создание подключения
const db = mysql.createConnection(dbConfig);
const promiseDb = db.promise();

// Promise əsaslı sorğu funksiyası
function queryAsync(sql, params) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) {
        return reject(err);
      }
      resolve(results);
    });
  });
}

module.exports = {
  db,
  promiseDb,
  queryAsync,
  dbConfig
};
