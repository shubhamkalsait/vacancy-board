const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Job title is required'],
        trim: true,
        maxlength: [100, 'Job title cannot exceed 100 characters'],
    },
    company: {
        type: String,
        required: [true, 'Company name is required'],
        trim: true,
        maxlength: [50, 'Company name cannot exceed 50 characters'],
    },
    location: {
        type: String,
        required: [true, 'Location is required'],
        trim: true,
        maxlength: [50, 'Location cannot exceed 50 characters'],
    },
    jobType: {
        type: String,
        required: [true, 'Job type is required'],
        enum: {
            values: ['Full-time', 'Part-time', 'Contract'],
            message: 'Job type must be Full-time, Part-time, or Contract',
        },
    },
    visibility: {
        type: String,
        enum: {
            values: ['External', 'Internal'],
            message: 'Visibility must be External or Internal',
        },
        default: 'External',
        required: true,
        trim: true,
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: {
            values: ['DevOps', 'Full Stack Development', 'Data Science', 'Other'],
            message: 'Category must be DevOps, Full Stack Development, Data Science, or Other',
        },
        default: 'Other',
        trim: true,
    },
    experience: {
        type: String,
        required: [true, 'Experience level is required'],
        trim: true,
        maxlength: [50, 'Experience cannot exceed 50 characters'],
    },
    salary: {
        type: String,
        trim: true,
        maxlength: [50, 'Salary cannot exceed 50 characters'],
    },
    fullDescription: {
        type: String,
        required: [true, 'Full description is required'],
        trim: true,
        maxlength: [2000, 'Full description cannot exceed 2000 characters'],
    },
    applyLink: {
        type: String,
        required: [true, 'Apply link is required'],
        trim: true,
        validate: {
            validator(v) {
                return /^https?:\/\/.+/.test(v);
            },
            message: 'Apply link must be a valid URL starting with http:// or https://',
        },
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true,
});

jobSchema.index({ title: 'text', company: 'text', location: 'text', fullDescription: 'text' });

module.exports = mongoose.models.Job || mongoose.model('Job', jobSchema);

