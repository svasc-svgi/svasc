const mongoose = require('mongoose');
const BlogService = require('../../services/home/blog.service');
const Blogs = require('../../models/blogs.model');
const { parseDateParts, sortByPublicationDateDesc } = require('../../utils/dateUtils');
const path = require('path');
const fs = require('fs');

const normalizeBlogRecord = (doc, source) => {
    const title = (doc.title || '').trim();
    const rawDate = (
        doc.publishedDate ||
        (doc.publishedAt instanceof Date ? doc.publishedAt.toISOString() : doc.publishedAt) ||
        (typeof doc.date === 'string' ? doc.date.trim() : '')
    ) || '';
    const parsedFromDate = parseDateParts(rawDate);

    // Never substitute createdAt or Date.now() for publication date.
    // Only use explicit day/month/year on dedicated homeblogs entries when `date` string is empty.
    let day = null;
    let month = '';
    let year = null;
    let publishedDate = '';

    if (parsedFromDate) {
        day = parsedFromDate.day;
        month = parsedFromDate.monthShort;
        year = parsedFromDate.year;
        publishedDate = parsedFromDate.display;
    } else if (source === 'home' && doc.day && doc.month) {
        day = Number(doc.day) || null;
        month = String(doc.month).trim();
        year = doc.year ? Number(doc.year) : null;
        publishedDate = [day, month, year].filter(Boolean).join(' ');
    }

    const plainDesc = (doc.description || doc.content || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180);

    return {
        _id: doc._id,
        sourceBlogId: doc.sourceBlogId || (source === 'main' ? doc._id : null),
        title: title || 'Insightful Blog',
        category: (doc.category || '').trim(),
        date: rawDate,
        publishedDate,
        day,
        month,
        year,
        order: doc.order,
        description: plainDesc || '',
        image: doc.image || doc.bannerImage || '',
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
    };
};

const getAllBlogs = async (req, res) => {
    try {
        const [homeBlogs, mainBlogs] = await Promise.all([
            BlogService.getAllBlogs(),
            Blogs.find().lean(),
        ]);

        const merged = [];
        const seenIds = new Set();
        const seenTitles = new Set();

        // 1. Authoritative main Blogs collection first (preserves real publication `date` and exact IDs)
        for (const mb of mainBlogs || []) {
            const titleNorm = (mb.title || '').trim().toLowerCase();
            if (!titleNorm) continue;
            const idKey = String(mb._id);
            if (seenIds.has(idKey) || seenTitles.has(titleNorm)) continue;
            const img = mb.image || mb.bannerImage || '';
            if (!img) continue;
            seenIds.add(idKey);
            seenTitles.add(titleNorm);
            merged.push(normalizeBlogRecord(mb, 'main'));
        }

        // 2. Include standalone entries created specifically in the dedicated `homeblogs` collection
        for (const hb of homeBlogs || []) {
            const titleNorm = (hb.title || '').trim().toLowerCase();
            if (!titleNorm) continue;
            const sourceId = hb.sourceBlogId ? String(hb.sourceBlogId) : String(hb._id);
            if (seenIds.has(sourceId) || seenTitles.has(titleNorm)) continue;
            seenIds.add(sourceId);
            seenTitles.add(titleNorm);
            merged.push(normalizeBlogRecord(hb, 'home'));
        }

        const sorted = sortByPublicationDateDesc(merged);

        res.status(200).json({
            success: true,
            data: sorted,
            message: 'Blogs fetched successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

const getBlogById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Invalid blog ID format' });
        }
        const blog = await BlogService.getBlogById(id);
        if (!blog) {
            return res.status(404).json({
                success: false,
                message: 'Blog not found',
            });
        }
        res.status(200).json({
            success: true,
            data: normalizeBlogRecord(blog, 'home'),
            message: 'Blog fetched successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

const buildWritePayload = (body, existing) => {
    const rawTitle = body.title !== undefined ? String(body.title).trim() : existing?.title;
    const rawCategory = body.category !== undefined ? String(body.category).trim() : (existing?.category || '');
    const rawDesc =
        body.description !== undefined
            ? String(body.description).trim()
            : body.content !== undefined
                ? String(body.content).trim()
                : existing?.description;
    const rawDate = body.date !== undefined ? String(body.date).trim() : (existing?.date || '');

    let day = body.day !== undefined && body.day !== '' ? Number(body.day) : (existing?.day ?? null);
    let month = body.month !== undefined ? String(body.month).trim() : (existing?.month || '');
    let year = body.year !== undefined && body.year !== '' ? Number(body.year) : (existing?.year ?? null);

    if (rawDate) {
        const parsed = parseDateParts(rawDate);
        if (!parsed) {
            return { error: `Invalid publication date "${rawDate}". Use a format like "25 May 2026" or "2026-05-25".` };
        }
        day = parsed.day;
        month = parsed.monthShort;
        year = parsed.year;
    }

    return {
        data: {
            title: rawTitle,
            category: rawCategory,
            description: rawDesc,
            date: rawDate,
            day,
            month,
            year,
        },
    };
};

const createBlog = async (req, res) => {
    try {
        const { data: writeData, error: dateError } = buildWritePayload(req.body || {});
        if (dateError) {
            return res.status(400).json({ success: false, message: dateError });
        }
        if (!writeData.title || !writeData.description) {
            return res.status(400).json({ success: false, message: 'Title and description are required.' });
        }

        const imagePath = req.file ? `/uploads/${req.file.filename}` : (req.body.image || null);
        if (!imagePath) {
            return res.status(400).json({ success: false, message: 'Blog image is required.' });
        }

        const blog = await BlogService.createBlog({ ...writeData, image: imagePath });
        res.status(201).json({
            success: true,
            data: normalizeBlogRecord(blog.toObject ? blog.toObject() : blog, 'home'),
            message: 'Blog created successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

const updateBlog = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Invalid blog ID format' });
        }

        const oldBlog = await BlogService.getBlogById(id);
        if (!oldBlog) {
            return res.status(404).json({
                success: false,
                message: 'Blog not found',
            });
        }

        const { data: updateData, error: dateError } = buildWritePayload(req.body || {}, oldBlog);
        if (dateError) {
            return res.status(400).json({ success: false, message: dateError });
        }

        if (req.file) {
            if (oldBlog.image && !oldBlog.image.startsWith('http')) {
                const oldFilePath = path.join(__dirname, '..', '..', 'uploads', path.basename(oldBlog.image));
                if (fs.existsSync(oldFilePath)) {
                    fs.unlinkSync(oldFilePath);
                }
            }
            updateData.image = `/uploads/${req.file.filename}`;
        } else if (req.body.image) {
            updateData.image = req.body.image;
        }

        const updatedBlog = await BlogService.updateBlog(id, updateData);
        res.status(200).json({
            success: true,
            data: normalizeBlogRecord(updatedBlog.toObject ? updatedBlog.toObject() : updatedBlog, 'home'),
            message: 'Blog updated successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

const deleteBlog = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Invalid blog ID format' });
        }
        const deletedBlog = await BlogService.deleteBlog(id);
        if (!deletedBlog) {
            return res.status(404).json({
                success: false,
                message: 'Blog not found',
            });
        }
        res.status(200).json({
            success: true,
            message: 'Blog deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = {
    getAllBlogs,
    getBlogById,
    createBlog,
    updateBlog,
    deleteBlog,
};
