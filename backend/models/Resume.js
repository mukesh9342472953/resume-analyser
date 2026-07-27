const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Resume = sequelize.define('Resume', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'user_id'
  },
  resumeName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'resume_name'
  },
  resumePath: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'resume_path'
  }
}, {
  timestamps: true,
  underscored: true
});

module.exports = Resume;
