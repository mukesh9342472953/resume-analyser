const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Analysis = sequelize.define('Analysis', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  resumeId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'resume_id'
  },
  atsScore: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'ats_score'
  },
  grammarScore: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'grammar_score'
  },
  keywordScore: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'keyword_score'
  },
  overallScore: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    field: 'overall_score'
  },
  feedback: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  summary: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  weakAreas: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'weak_areas'
  },
  strongSkills: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'strong_skills'
  },
  suggestions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  recommendedCourses: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'recommended_courses'
  }
}, {
  timestamps: true,
  underscored: true
});

module.exports = Analysis;
