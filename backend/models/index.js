const sequelize = require('../config/database');
const User = require('./User');
const Resume = require('./Resume');
const Analysis = require('./Analysis');
const Skill = require('./Skill');
const JobRecommendation = require('./JobRecommendation');

// Associations
User.hasMany(Resume, { foreignKey: 'userId', onDelete: 'CASCADE' });
Resume.belongsTo(User, { foreignKey: 'userId' });

Resume.hasMany(Analysis, { foreignKey: 'resumeId', onDelete: 'CASCADE' });
Analysis.belongsTo(Resume, { foreignKey: 'resumeId' });

Analysis.hasMany(Skill, { foreignKey: 'analysisId', onDelete: 'CASCADE' });
Skill.belongsTo(Analysis, { foreignKey: 'analysisId' });

Analysis.hasMany(JobRecommendation, { foreignKey: 'analysisId', onDelete: 'CASCADE' });
JobRecommendation.belongsTo(Analysis, { foreignKey: 'analysisId' });

module.exports = {
  sequelize,
  User,
  Resume,
  Analysis,
  Skill,
  JobRecommendation
};
