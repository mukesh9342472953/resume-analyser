const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const JobRecommendation = sequelize.define('JobRecommendation', {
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
  jobRole: {
    type: DataTypes.STRING,
    allowNull: false,
    field: 'job_role'
  },
  matchPercentage: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'match_percentage'
  },
  salaryRange: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'salary_range'
  }
}, {
  timestamps: true,
  underscored: true
});

module.exports = JobRecommendation;
