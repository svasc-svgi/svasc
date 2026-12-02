const visionMissionService = require('../../services/about/vision-mission.service');

exports.getVisionMission = async (req, res) => {
    try {
        const data = await visionMissionService.getVisionMission();
        res.status(200).json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateVisionMission = async (req, res) => {
    try {
        const { vision, mission, visionTitle } = req.body;
        if (!vision || !vision.trim() || !mission || !mission.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Both vision and mission content are required.',
            });
        }
        const updated = await visionMissionService.updateVisionMission({
            vision,
            mission,
            visionTitle,
        });
        res.status(200).json({
            success: true,
            data: updated,
            message: 'Vision & Mission updated successfully',
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
