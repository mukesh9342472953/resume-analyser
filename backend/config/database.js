const { Sequelize } = require('sequelize');
require('dotenv').config();

let sequelize;

const useMySQL = process.env.DB_HOST && process.env.DB_USER;

if (useMySQL) {
  console.log('Attempting to connect to MySQL database...');
  sequelize = new Sequelize(
    process.env.DB_NAME || 'resume_analyzer',
    process.env.DB_USER,
    process.env.DB_PASS || '',
    {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 3306,
      dialect: 'mysql',
      logging: false,
      pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      }
    }
  );
} else {
  console.log('No MySQL credentials found. Falling back to local SQLite database...');
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './resume_analyzer.sqlite',
    logging: false
  });
}

module.exports = sequelize;
