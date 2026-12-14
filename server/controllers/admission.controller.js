const AdmissionService = require('../services/admission.service');

const createAdmission = async (req, res) => {
    try {
        const result = await AdmissionService.createAdmission(req.body);
        return res.status(201).json({
            success: true,
            message: result.duplicatePrevented
                ? 'Your recent enquiry is already recorded. Our admission team will contact you.'
                : 'Application submitted successfully.',
            duplicatePrevented: result.duplicatePrevented,
            data: result.record
        });
    } catch (error) {
        const statusCode = error.statusCode || 400;
        return res.status(statusCode).json({
            success: false,
            message: error.message || 'Failed to submit admission inquiry'
        });
    }
};

const getAllAdmissions = async (req, res) => {
    try {
        const { items, unreadCount, pagination } = await AdmissionService.getAllAdmissions(req.query);
        const response = {
            success: true,
            unreadCount,
            data: items
        };
        if (pagination) {
            response.pagination = pagination;
        }
        return res.status(200).json(response);
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch admission inquiries',
            error: error.message
        });
    }
};

const exportAdmissions = async (req, res) => {
    try {
        const csv = await AdmissionService.exportAdmissionsCsv(req.query);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="svasc-admissions-${Date.now()}.csv"`);
        return res.status(200).send(csv);
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to export admission inquiries',
            error: error.message
        });
    }
};

const markAsRead = async (req, res) => {
    try {
        const updated = await AdmissionService.markAsRead(req.params.id);
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Admission inquiry not found' });
        }
        return res.status(200).json({ success: true, data: updated });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const markAllAsRead = async (req, res) => {
    try {
        await AdmissionService.markAllAsRead();
        return res.status(200).json({ success: true, message: 'All inquiries marked as read' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const updateStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const updated = await AdmissionService.updateStatus(req.params.id, status);
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Admission inquiry not found' });
        }
        return res.status(200).json({ success: true, data: updated });
    } catch (error) {
        return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
};

const deleteAdmission = async (req, res) => {
    try {
        const deleted = await AdmissionService.deleteAdmission(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: 'Admission inquiry not found' });
        }
        return res.status(200).json({ success: true, message: 'Admission inquiry deleted' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    createAdmission,
    getAllAdmissions,
    exportAdmissions,
    markAsRead,
    markAllAsRead,
    updateStatus,
    deleteAdmission
};
