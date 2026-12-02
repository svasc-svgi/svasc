const VisionMission = require('../../models/about/vision-mission.model');

const DEFAULT_VISION_MISSION = {
    visionTitle: 'Our Aspiration',
    vision:
        'Shree Venkateshwara Arts and Science (Co-Education) College envisions emerging as a centre of academic excellence by providing inclusive, high-quality and value-based education. The institution is committed to empowering rural youth with knowledge, skills and sound values, enabling them to grow into responsible citizens who contribute meaningfully to the development of society.',
    mission:
        'The mission of the college is to make higher education accessible to every aspiring rural student and to support their holistic skill development. The institution strives to foster employability, entrepreneurship and research-oriented thinking among its learners, preparing them to meet the demands of a dynamic professional world. It works to bridge the rural\u2013urban educational divide through technology-enabled teaching and learning, and to provide a socially and environmentally conscious setting for students. Above all, the college is dedicated to creating a learner-centred environment that nurtures and promotes academic excellence.',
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
