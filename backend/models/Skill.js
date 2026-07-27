const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Skill = sequelize.define('Skill', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  analysisId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'analysis_id'
  },
  skillName: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'skill_name'
  },
  status: {
    type: DataTypes.ENUM('matched', 'missing'),
    allowNull: false
  }
}, {
  timestamps: true,
  underscored: true
});

module.exports = Skill;
