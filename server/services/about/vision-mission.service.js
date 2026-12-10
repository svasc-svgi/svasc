const VisionMission = require('../../models/about/vision-mission.model');

const DEFAULT_VISION_MISSION = {
    visionTitle: 'Our Aspiration',
    vision:
        'To emerge as a centre of academic excellence by providing inclusive quality and value based education, empowering rural youth to become responsible citizens and contribute to societal development.',
    mission: [
        'To make higher education accessible to every aspiring rural student',
        'To foster employability, entrepreneurship and research oriented thinking',
        'To bridge the rural urban educational divide through technology enabled teaching and learning',
        'To create a learner centred environment that promoted academic excellence',
    ].join('\n'),
};

const getVisionMission = async () => {
    let doc = await VisionMission.findOne({ key: 'vision-mission' }).lean();
    if (!doc) {
        doc = await VisionMission.findOneAndUpdate(
            { key: 'vision-mission' },
            { $setOnInsert: { key: 'vision-mission', ...DEFAULT_VISION_MISSION } },
            { upsert: true, new: true }
        ).lean();
    }
    return doc;
};

const updateVisionMission = async (data) => {
    const updateFields = {
        vision: (data.vision || '').trim(),
        mission: (data.mission || '').trim(),
    };
    if (data.visionTitle !== undefined) {
        updateFields.visionTitle = (data.visionTitle || 'Our Aspiration').trim();
    }
    return await VisionMission.findOneAndUpdate(
        { key: 'vision-mission' },
        { $set: updateFields, $setOnInsert: { key: 'vision-mission' } },
        { upsert: true, new: true }
    ).lean();
};

module.exports = {
    DEFAULT_VISION_MISSION,
    getVisionMission,
    updateVisionMission,
};
