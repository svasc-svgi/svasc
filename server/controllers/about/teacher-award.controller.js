const teacherAwardService = require('../../services/about/teacher-award.service');

exports.getAwardsVisibility = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const visibility = await teacherAwardService.getTeacherAwardsVisibility();
        res.status(200).json({ success: true, data: visibility });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateAwardsVisibility = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        if (typeof req.body?.isVisible !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'isVisible boolean field is required.',
            });
        }
        const visibility = await teacherAwardService.updateTeacherAwardsVisibility(req.body.isVisible);
        res.status(200).json({
            success: true,
            data: visibility,
            message: visibility.isVisible
                ? 'Awards Received by Teachers section is now visible.'
                : 'Awards Received by Teachers section is now hidden.',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getGroupedAwards = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const [grouped, visibility] = await Promise.all([
            teacherAwardService.getGroupedTeacherAwards(),
            teacherAwardService.getTeacherAwardsVisibility(),
        ]);
        res.status(200).json({ success: true, data: grouped, isVisible: visibility.isVisible });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAllAwards = async (req, res) => {
    try {
        res.set('Cache-Control', 'no-store');
        const [awards, visibility] = await Promise.all([
            teacherAwardService.getAllTeacherAwards(),
            teacherAwardService.getTeacherAwardsVisibility(),
        ]);
        res.status(200).json({ success: true, data: awards, isVisible: visibility.isVisible });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createAward = async (req, res) => {
    try {
        const award = await teacherAwardService.createTeacherAward(req.body);
        res.status(201).json({ success: true, data: award, message: 'Award created successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateAward = async (req, res) => {
    try {
        const award = await teacherAwardService.updateTeacherAward(req.params.id, req.body);
        if (!award) return res.status(404).json({ success: false, message: 'Award not found' });
        res.status(200).json({ success: true, data: award, message: 'Award updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteAward = async (req, res) => {
    try {
        const award = await teacherAwardService.deleteTeacherAward(req.params.id);
        if (!award) return res.status(404).json({ success: false, message: 'Award not found' });
        res.status(200).json({ success: true, message: 'Award deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
