const { User, Resume, Analysis, sequelize } = require('../models');

exports.getUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']]
    });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Failed to retrieve users', error: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Prevent admin from deleting themselves
    if (id === req.user.id) {
      return res.status(400).json({ message: 'You cannot delete your own admin account.' });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await user.destroy();
    res.json({ message: 'User and all their resume history deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete user', error: error.message });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.role = role;
    await user.save();

    res.json({
      message: `User role updated successfully to ${role}`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update role', error: error.message });
  }
};

exports.getSystemStats = async (req, res) => {
  try {
    const [totalUsers, totalResumes, avgAtsRaw, recentUploads] = await Promise.all([
      User.count(),
      Resume.count(),
      Analysis.aggregate('atsScore', 'avg'),
      Resume.findAll({
        limit: 5,
        attributes: ['id', 'resumeName', 'createdAt'],
        include: [
          { model: User, attributes: ['name', 'email'] },
          { model: Analysis, attributes: ['atsScore', 'overallScore'] }
        ],
        order: [['createdAt', 'DESC']]
      })
    ]);
    const avgAts = avgAtsRaw || 0;

    res.json({
      stats: {
        totalUsers,
        totalResumes,
        averageAtsScore: Math.round(avgAts * 10) / 10,
        recentUploads: recentUploads.map(r => ({
          id: r.id,
          userName: r.User ? r.User.name : 'Unknown User',
          resumeName: r.resumeName,
          atsScore: r.Analyses && r.Analyses[0] ? r.Analyses[0].atsScore : null,
          overallScore: r.Analyses && r.Analyses[0] ? r.Analyses[0].overallScore : null,
          uploadedAt: r.createdAt
        }))
      }
    });
  } catch (error) {
    console.error('Error in getSystemStats:', error);
    res.status(500).json({ message: 'Failed to compile stats', error: error.message });
  }
};
