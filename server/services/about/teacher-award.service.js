const TeacherAward = require('../../models/about/teacher-award.model');
const AboutSettings = require('../../models/about/about-settings.model');

const VISIBILITY_KEY = 'teacher-awards-visibility';

const getTeacherAwardsVisibility = async () => {
    let setting = await AboutSettings.findOne({ key: VISIBILITY_KEY }).lean();
    if (!setting) {
        setting = await AboutSettings.findOneAndUpdate(
            { key: VISIBILITY_KEY },
            { $setOnInsert: { key: VISIBILITY_KEY, isVisible: false } },
            { upsert: true, new: true }
        ).lean();
    }
    return { isVisible: setting.isVisible === true };
};

const updateTeacherAwardsVisibility = async (isVisible) => {
    const nextVisible = Boolean(isVisible);
    const updated = await AboutSettings.findOneAndUpdate(
        { key: VISIBILITY_KEY },
        { $set: { isVisible: nextVisible }, $setOnInsert: { key: VISIBILITY_KEY } },
        { upsert: true, new: true }
    ).lean();
    return { isVisible: updated.isVisible === true };
};

const getAllTeacherAwards = async () => {
    return await TeacherAward.find().sort({ year: -1, createdAt: -1 }).lean();
};

const getGroupedTeacherAwards = async () => {
    const awards = await TeacherAward.find().sort({ year: -1 }).lean();
    const grouped = {};

    awards.forEach(award => {
        if (!grouped[award.year]) {
            grouped[award.year] = [];
        }
        grouped[award.year].push([award.awardName, award.facultyName, award._id]);
    });

    return grouped;
};

const createTeacherAward = async (data) => {
    const award = new TeacherAward(data);
    return await award.save();
};

const updateTeacherAward = async (id, data) => {
    return await TeacherAward.findByIdAndUpdate(id, data, { new: true });
};

const deleteTeacherAward = async (id) => {
    return await TeacherAward.findByIdAndDelete(id);
};

module.exports = {
    VISIBILITY_KEY,
    getTeacherAwardsVisibility,
    updateTeacherAwardsVisibility,
    getAllTeacherAwards,
    getGroupedTeacherAwards,
    createTeacherAward,
    updateTeacherAward,
    deleteTeacherAward
};
