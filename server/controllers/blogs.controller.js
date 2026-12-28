const mongoose = require('mongoose');
const BlogsService = require('../services/blogs.service');
const HomeBlog = require('../models/home/blog.model');
const { uploadToCloudinary } = require('../middlewares/uploadMiddleware');
const { parseDateParts } = require('../utils/dateUtils');

// Helper to automatically sync blog updates to the dedicated HomeBlog ('homeblogs') collection
const syncToHomeBlog = async (blogDoc) => {
    try {
        if (!blogDoc) return;
        const authoritativeDate = (blogDoc.publishedDate || blogDoc.date || (blogDoc.publishedAt ? blogDoc.publishedAt.toISOString() : '') || '').trim();
        const parsed = parseDateParts(authoritativeDate);
        const plainDesc = (blogDoc.description || '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 180);

        const img = blogDoc.image || blogDoc.bannerImage || '';
        if (!img) return;

        const blogTitle = blogDoc.title || blogDoc.category || 'Insightful Blog';

        await HomeBlog.findOneAndUpdate(
            { $or: [{ sourceBlogId: blogDoc._id }, { title: blogTitle }] },
            {
                sourceBlogId: blogDoc._id,
                title: blogTitle,
                category: blogDoc.category || '',
                description: plainDesc || 'Discover insightful articles and updates from SVASC.',
                image: img,
                date: parsed ? parsed.display : authoritativeDate,
                day: parsed ? parsed.day : null,
                month: parsed ? parsed.monthShort : '',
                year: parsed ? parsed.year : null,
            },
            { upsert: true, new: true }
        );
    } catch (e) {
        console.warn('Sync to home blog notice:', e.message);
    }
};

const toUtcDateOrNull = (parsed) => {
    if (!parsed || !parsed.year) return null;
    return new Date(Date.UTC(parsed.year, parsed.monthIndex, parsed.day));
};

const serializeBlog = (doc) => {
    if (!doc) return doc;
    const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    const authRaw = plain.publishedDate || (plain.publishedAt instanceof Date ? plain.publishedAt.toISOString() : plain.publishedAt) || plain.date || '';
    const parsed = parseDateParts(authRaw);
    return {
        ...plain,
        date: parsed ? parsed.display : (typeof plain.date === 'string' ? plain.date.trim() : ''),
        publishedDate: parsed ? parsed.display : (typeof plain.publishedDate === 'string' ? plain.publishedDate.trim() : ''),
        day: parsed ? parsed.day : null,
        month: parsed ? parsed.monthShort : '',
        year: parsed ? parsed.year : null,
    };
};

const getAllBlogs = async (req, res) => {
    try {
        // Auto-seed all independent cards if DB has fewer than 34 cards
        const count = await BlogsService.getBlogCount();
        if (count < 34) {
            await BlogsService.seedDefaultBlogs(false);
        }

        const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
        if (hasPagination) {
            const { items, pagination } = await BlogsService.getPaginatedBlogs(req.query);
            return res.status(200).json({
                success: true,
                data: items.map(serializeBlog),
                pagination,
                message: "Blogs fetched successfully"
            });
        }

        const blogs = await BlogsService.getAllBlogs();
        res.status(200).json({
            success: true,
            data: blogs.map(serializeBlog),
            message: "Blogs fetched successfully"
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getBlogById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid blog ID format" });
        }
        const blog = await BlogsService.getBlogById(id);
        if (!blog) {
            return res.status(404).json({ success: false, message: "Blog not found" });
        }
        res.status(200).json({ success: true, data: blog, message: "Blog fetched successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const seedDefaultBlogs = async (req, res) => {
    try {
        const force = req.body?.force === true;
        const seeded = await BlogsService.seedDefaultBlogs(force);

        // Sync first 6 to Home Blogs
        for (const blog of seeded.slice(0, 6)) {
            await syncToHomeBlog(blog);
        }

        res.status(200).json({
            success: true,
            data: seeded,
            message: `Successfully seeded/synced ${seeded.length} independent blog cards`
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const createBlog = async (req, res) => {
    try {
        const {
            category,
            title,
            description,
            author,
            date,
            readTime,
            order,
            image: textImage,
            bannerImage: textBanner
        } = req.body;

        if (!title && !category) {
            return res.status(400).json({ success: false, message: "Title or Category is required" });
        }

        // Handle Image
        let imageUrl = textImage || textBanner || req.body.image || req.body.bannerImage || '';
        
        if (req.files) {
            const fileObj = (req.files.image && req.files.image[0]) || (req.files.bannerImage && req.files.bannerImage[0]);
            if (fileObj) {
                const uploadResult = await uploadToCloudinary(fileObj.buffer, 'svasc/blogs', 'image');
                imageUrl = uploadResult.secure_url;
            }
        } else if (req.file) {
            const uploadResult = await uploadToCloudinary(req.file.buffer, 'svasc/blogs', 'image');
            imageUrl = uploadResult.secure_url;
        }

        const rawPubDate = req.body.publishedDate !== undefined
            ? req.body.publishedDate
            : (req.body.publishedAt !== undefined ? req.body.publishedAt : date);
        const normalizedDate = typeof rawPubDate === 'string' ? rawPubDate.trim() : (rawPubDate instanceof Date ? rawPubDate.toISOString() : '');
        const parsedDate = normalizedDate ? parseDateParts(normalizedDate) : null;
        if (normalizedDate && !parsedDate) {
            return res.status(400).json({
                success: false,
                message: `Invalid publication date "${normalizedDate}". Use a format like "25 May 2026" or "2026-05-25".`
            });
        }

        const currentCount = await BlogsService.getBlogCount();

        const blog = await BlogsService.createBlog({
            category: category || 'SVASC News',
            title: title || category,
            description: description || '',
            image: imageUrl,
            bannerImage: imageUrl,
            author: author || 'SVASC Editorial',
            date: parsedDate ? parsedDate.display : '',
            publishedDate: parsedDate ? parsedDate.display : '',
            publishedAt: toUtcDateOrNull(parsedDate),
            readTime: readTime || '4 min read',
            order: order !== undefined ? Number(order) : currentCount
        });

        // Automatically sync to Home Page "SVASC Insightful Blogs"
        await syncToHomeBlog(blog);

        res.status(201).json({ success: true, data: serializeBlog(blog), message: "Blog card created successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const updateBlog = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid blog ID format" });
        }

        const {
            category,
            title,
            description,
            author,
            date,
            readTime,
            order,
            image: textImage,
            bannerImage: textBanner
        } = req.body;

        let updateData = {};
        if (category !== undefined) updateData.category = category;
        if (title !== undefined) updateData.title = title;
        if (description !== undefined) updateData.description = description;
        if (author !== undefined) updateData.author = author;
        if (date !== undefined || req.body.publishedDate !== undefined || req.body.publishedAt !== undefined) {
            const rawPubDate = req.body.publishedDate !== undefined
                ? req.body.publishedDate
                : (req.body.publishedAt !== undefined ? req.body.publishedAt : date);
            const normalizedDate = typeof rawPubDate === 'string' ? rawPubDate.trim() : (rawPubDate instanceof Date ? rawPubDate.toISOString() : '');
            const parsedDate = normalizedDate ? parseDateParts(normalizedDate) : null;
            if (normalizedDate && !parsedDate) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid publication date "${normalizedDate}". Use a format like "25 May 2026" or "2026-05-25".`
                });
            }
            updateData.date = parsedDate ? parsedDate.display : '';
            updateData.publishedDate = parsedDate ? parsedDate.display : '';
            updateData.publishedAt = toUtcDateOrNull(parsedDate);
        }
        if (readTime !== undefined) updateData.readTime = readTime;
        if (order !== undefined) updateData.order = Number(order);

        // Handle uploaded image file
        if (req.files) {
            const fileObj = (req.files.image && req.files.image[0]) || (req.files.bannerImage && req.files.bannerImage[0]);
            if (fileObj) {
                const uploadResult = await uploadToCloudinary(fileObj.buffer, 'svasc/blogs', 'image');
                updateData.image = uploadResult.secure_url;
                updateData.bannerImage = uploadResult.secure_url;
            }
        } else if (req.file) {
            const uploadResult = await uploadToCloudinary(req.file.buffer, 'svasc/blogs', 'image');
            updateData.image = uploadResult.secure_url;
            updateData.bannerImage = uploadResult.secure_url;
        }

        // If direct image URL provided via form body
        if (textImage !== undefined && textImage !== '') {
            updateData.image = textImage;
            updateData.bannerImage = textImage;
        } else if (textBanner !== undefined && textBanner !== '') {
            updateData.image = textBanner;
            updateData.bannerImage = textBanner;
        }

        const updatedBlog = await BlogsService.updateBlog(id, updateData);

        if (!updatedBlog) {
            return res.status(404).json({ success: false, message: "Blog card not found" });
        }

        // Sync update to Home Blog
        await syncToHomeBlog(updatedBlog);

        res.status(200).json({ success: true, data: updatedBlog, message: "Blog card updated successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const deleteBlog = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid blog ID format" });
        }
        const deletedBlog = await BlogsService.deleteBlog(id);
        if (!deletedBlog) {
            return res.status(404).json({ success: false, message: "Blog card not found" });
        }
        await HomeBlog.deleteMany({
            $or: [{ sourceBlogId: deletedBlog._id }, { title: deletedBlog.title }]
        });
        res.status(200).json({ success: true, message: "Blog card deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    getAllBlogs,
    getBlogById,
    seedDefaultBlogs,
    createBlog,
    updateBlog,
    deleteBlog
};
