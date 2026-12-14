const crypto = require('crypto');
const Admission = require('../models/admission.model');
const { sanitizePlainText, validateIndianMobile } = require('../utils/svascSanitizer');

const ALLOWED_STATUSES = ['New', 'Contacted', 'Follow-up', 'Admitted', 'Converted', 'Closed', 'Archived'];

const generateEnquiryId = () => {
    const code = crypto.randomInt(100000, 999999);
    return `SVASC-${code}`;
};

const createUniqueEnquiryId = async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateEnquiryId();
        const existing = await Admission.exists({ enquiryId: candidate });
        if (!existing) return candidate;
    }
    return `SVASC-${Date.now().toString().slice(-6)}`;
};

const createAdmission = async (data) => {
    const source = data.source === 'chatbot' ? 'chatbot' : 'website';
    const studentName = sanitizePlainText(data.studentName || data.name, 120);
    const course = sanitizePlainText(data.course || data.preferredCourse, 180);
    const qualification = sanitizePlainText(data.qualification || data.academicLevel || 'Not Specified', 120);
    const academicLevel = sanitizePlainText(data.academicLevel || qualification, 120);
    const department = sanitizePlainText(data.department || '', 120);
    const city = sanitizePlainText(data.city || '', 120);
    const email = sanitizePlainText(data.email || '', 160).toLowerCase();
    const message = sanitizePlainText(data.message || '', 1000);

    if (!studentName || studentName.length < 2) {
        const err = new Error('Student name must be at least 2 characters.');
        err.statusCode = 400;
        throw err;
    }
    if (!course) {
        const err = new Error('Please select an interested course.');
        err.statusCode = 400;
        throw err;
    }

    const mobileCheck = validateIndianMobile(data.phone || data.mobile);
    if (!mobileCheck.valid && source === 'chatbot') {
        const err = new Error(mobileCheck.error);
        err.statusCode = 400;
        throw err;
    }

    const normalizedPhone = mobileCheck.valid
        ? mobileCheck.digits
        : sanitizePlainText(String(data.phone || ''), 20);

    if (!normalizedPhone) {
        const err = new Error('Valid mobile number is required.');
        err.statusCode = 400;
        throw err;
    }

    // Duplicate prevention window: same phone + course within 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const duplicate = await Admission.findOne({
        phone: normalizedPhone,
        course,
        createdAt: { $gte: fiveMinutesAgo }
    }).lean();

    if (duplicate) {
        return {
            record: duplicate,
            duplicatePrevented: true
        };
    }

    const enquiryId = await createUniqueEnquiryId();

    const admission = new Admission({
        enquiryId,
        studentName,
        countryCode: mobileCheck.valid ? mobileCheck.countryCode : '+91',
        phone: normalizedPhone,
        email,
        course,
        department,
        qualification,
        academicLevel,
        city,
        message,
        source,
        consentStatus: data.consentStatus !== false,
        chatSessionId: sanitizePlainText(data.chatSessionId || '', 100),
        isRead: false,
        status: 'New'
    });

    const saved = await admission.save();
    return {
        record: saved,
        duplicatePrevented: false
    };
};

const buildQueryFilter = ({ status, source, course, search, from, to } = {}) => {
    const query = {};
    if (status && status !== 'All' && ALLOWED_STATUSES.includes(status)) {
        query.status = status;
    }
    if (source && (source === 'website' || source === 'chatbot')) {
        query.source = source;
    }
    if (course && course !== 'All') {
        query.course = { $regex: course.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }
    if (from || to) {
        query.createdAt = {};
        if (from) query.createdAt.$gte = new Date(from);
        if (to) {
            const end = new Date(to);
            end.setHours(23, 59, 59, 999);
            query.createdAt.$lte = end;
        }
    }
    if (search && search.trim()) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        query.$or = [
            { enquiryId: { $regex: escaped, $options: 'i' } },
            { studentName: { $regex: escaped, $options: 'i' } },
            { phone: { $regex: escaped, $options: 'i' } },
            { email: { $regex: escaped, $options: 'i' } },
            { course: { $regex: escaped, $options: 'i' } },
            { city: { $regex: escaped, $options: 'i' } }
        ];
    }
    return query;
};

const getAllAdmissions = async (filters = {}) => {
    const query = buildQueryFilter(filters);
    const hasPagination = filters.page !== undefined || filters.limit !== undefined;
    if (hasPagination) {
        const page = Math.max(1, parseInt(filters.page, 10) || 1);
        const limit = Math.min(200, Math.max(1, parseInt(filters.limit, 10) || 25));
        const skip = (page - 1) * limit;
        const [items, total, unreadCount] = await Promise.all([
            Admission.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
            Admission.countDocuments(query),
            Admission.countDocuments({ isRead: false })
        ]);
        return {
            items,
            unreadCount,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit))
            }
        };
    }

    const [items, unreadCount] = await Promise.all([
        Admission.find(query).sort({ createdAt: -1 }).lean(),
        Admission.countDocuments({ isRead: false })
    ]);
    return { items, unreadCount };
};

const escapeCsvCell = (value) => {
    const str = String(value ?? '');
    // Defend against spreadsheet formula injection
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
};

const exportAdmissionsCsv = async (filters = {}) => {
    const { items } = await getAllAdmissions(filters);
    const headers = [
        'Enquiry ID',
        'Submitted At',
        'Student Name',
        'Country Code',
        'Mobile',
        'Email',
        'Course',
        'Department',
        'Qualification',
        'City',
        'Source',
        'Consent',
        'Status',
        'Message'
    ];
    const rows = items.map((item) => [
        item.enquiryId || item._id,
        item.createdAt ? new Date(item.createdAt).toISOString() : '',
        item.studentName,
        item.countryCode || '+91',
        item.phone,
        item.email || '',
        item.course,
        item.department || '',
        item.qualification || '',
        item.city || '',
        item.source || 'website',
        item.consentStatus !== false ? 'Consented' : 'No',
        item.status || 'New',
        item.message || ''
    ].map(escapeCsvCell).join(','));

    return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
};

const markAsRead = async (id) => {
    return await Admission.findByIdAndUpdate(
        id,
        { $set: { isRead: true } },
        { new: true }
    );
};

const markAllAsRead = async () => {
    return await Admission.updateMany(
        { isRead: false },
        { $set: { isRead: true } }
    );
};

const updateStatus = async (id, status) => {
    if (!ALLOWED_STATUSES.includes(status)) {
        const err = new Error(`Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}`);
        err.statusCode = 400;
        throw err;
    }
    return await Admission.findByIdAndUpdate(
        id,
        { $set: { status, isRead: true } },
        { new: true, runValidators: true }
    );
};

const deleteAdmission = async (id) => {
    return await Admission.findByIdAndDelete(id);
};

module.exports = {
    ALLOWED_STATUSES,
    generateEnquiryId,
    createAdmission,
    getAllAdmissions,
    exportAdmissionsCsv,
    markAsRead,
    markAllAsRead,
    updateStatus,
    deleteAdmission
};
