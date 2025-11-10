const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { connectDB } = require('./config/db');
const Job = require('./models/Job');
const Admin = require('./models/Admin');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'development-secret';

if (!process.env.JWT_SECRET) {
    console.warn('⚠️  JWT_SECRET not set. Using insecure development secret. Set JWT_SECRET in your environment for production.');
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// MongoDB Connection
const mongoUri = process.env.MONGODB_URI || 'mongodb+srv://username:password@cluster.mongodb.net/cloudblitz-dashboard?retryWrites=true&w=majority';
console.log('Attempting to connect to MongoDB...');

async function startServer() {
    try {
        await connectDB(mongoUri);
        console.log('✅ Connected to MongoDB successfully!');

        app.listen(PORT, () => {
            console.log(`🚀 CloudBlitz Job Dashboard running on http://localhost:${PORT}`);
            console.log(`📊 API available at http://localhost:${PORT}/api/jobs`);
        });
    } catch (error) {
        console.error('❌ Failed to start server due to MongoDB connection error.');
        process.exit(1);
    }
}

startServer();

async function getAuthenticatedAdmin(req) {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
        return null;
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        return null;
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const admin = await Admin.findById(decoded.adminId);
        if (admin && admin.isActive) {
            return admin;
        }
    } catch (error) {
        return null;
    }

    return null;
}

// JWT Middleware
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ 
            error: 'Access denied',
            message: 'No token provided' 
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const admin = await Admin.findById(decoded.adminId);
        
        if (!admin || !admin.isActive) {
            return res.status(401).json({ 
                error: 'Access denied',
                message: 'Invalid or inactive admin account' 
            });
        }

        req.admin = admin;
        next();
    } catch (error) {
        return res.status(403).json({ 
            error: 'Access denied',
            message: 'Invalid token' 
        });
    }
};

// Routes

// GET /api/jobs - Get paginated job list with filters
app.get('/api/jobs', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 12;
        const search = req.query.search || '';
        const location = req.query.location || '';
        const type = req.query.type || '';
        const category = req.query.category || '';
        const visibility = req.query.visibility || '';
        const adminUser = await getAuthenticatedAdmin(req);
        const includeInternal = Boolean(adminUser);

        // Build query
        let query = {};
        
        if (search) {
            query.$text = { $search: search };
        }
        
        if (location) {
            query.location = { $regex: location, $options: 'i' };
        }
        
        if (type) {
            query.jobType = type;
        }
        
        if (category) {
            query.category = category;
        }

        if (includeInternal) {
            if (visibility) {
                query.visibility = visibility;
            }
        } else {
            query.visibility = 'External';
        }

        // Calculate skip value for pagination
        const skip = (page - 1) * pageSize;

        // Execute query
        const jobs = await Job.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(pageSize);

        // Get total count for pagination
        const total = await Job.countDocuments(query);
        const totalPages = Math.ceil(total / pageSize);

        res.json({
            jobs,
            pagination: {
                currentPage: page,
                totalPages,
                total,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        });

    } catch (error) {
        console.error('Error fetching jobs:', error);
        res.status(500).json({ 
            error: 'Failed to fetch jobs',
            message: error.message 
        });
    }
});



// GET /api/jobs/:id - Get single job details
app.get('/api/jobs/:id', async (req, res) => {
    try {
        const job = await Job.findById(req.params.id);
        
        if (!job) {
            return res.status(404).json({ 
                error: 'Job not found',
                message: 'The requested job posting does not exist'
            });
        }

        if (job.visibility === 'Internal') {
            const adminUser = await getAuthenticatedAdmin(req);
            if (!adminUser) {
                return res.status(404).json({ 
                    error: 'Job not found',
                    message: 'The requested job posting does not exist'
                });
            }
        }

        res.json(job);

    } catch (error) {
        console.error('Error fetching job:', error);
        res.status(500).json({ 
            error: 'Failed to fetch job',
            message: error.message 
        });
    }
});

// Admin Authentication Routes

// POST /api/admin/login - Admin login
app.post('/api/admin/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                error: 'Missing credentials',
                message: 'Username and password are required'
            });
        }

        // Find admin by username
        const admin = await Admin.findOne({ username, isActive: true });
        
        if (!admin) {
            return res.status(401).json({
                error: 'Authentication failed',
                message: 'Invalid username or password'
            });
        }

        // Check password
        const isPasswordValid = await admin.comparePassword(password);
        
        if (!isPasswordValid) {
            return res.status(401).json({
                error: 'Authentication failed',
                message: 'Invalid username or password'
            });
        }

        // Update last login
        admin.lastLogin = new Date();
        await admin.save();

        // Generate JWT token
        const token = jwt.sign(
            { adminId: admin._id, username: admin.username, role: admin.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login successful',
            token,
            admin: {
                id: admin._id,
                username: admin.username,
                name: admin.name,
                email: admin.email,
                role: admin.role
            }
        });

    } catch (error) {
        console.error('Error during login:', error);
        res.status(500).json({
            error: 'Login failed',
            message: error.message
        });
    }
});

// GET /api/admin/profile - Get admin profile
app.get('/api/admin/profile', authenticateToken, async (req, res) => {
    try {
        res.json({
            admin: {
                id: req.admin._id,
                username: req.admin.username,
                name: req.admin.name,
                email: req.admin.email,
                role: req.admin.role,
                lastLogin: req.admin.lastLogin
            }
        });
    } catch (error) {
        console.error('Error fetching admin profile:', error);
        res.status(500).json({
            error: 'Failed to fetch profile',
            message: error.message
        });
    }
});

// POST /api/jobs - Create a new job posting (Admin only)
app.post('/api/jobs', authenticateToken, async (req, res) => {
    try {
        const jobData = req.body;
        if (!jobData.visibility) {
            jobData.visibility = 'External';
        }

        // Validate required fields
        const requiredFields = ['title', 'company', 'location', 'jobType', 'category', 'visibility', 'experience', 'fullDescription', 'applyLink'];
        const missingFields = requiredFields.filter(field => !jobData[field]);

        if (missingFields.length > 0) {
            return res.status(400).json({
                error: 'Missing required fields',
                message: `The following fields are required: ${missingFields.join(', ')}`
            });
        }

        // Create new job
        const job = new Job(jobData);
        await job.save();

        res.status(201).json({
            message: 'Job posted successfully',
            job
        });

    } catch (error) {
        console.error('Error creating job:', error);
        
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                error: 'Validation error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({ 
            error: 'Failed to create job',
            message: error.message 
        });
    }
});

// DELETE /api/jobs/:id - Delete a job (Admin only)
app.delete('/api/jobs/:id', authenticateToken, async (req, res) => {
    try {
        const job = await Job.findByIdAndDelete(req.params.id);
        
        if (!job) {
            return res.status(404).json({ 
                error: 'Job not found',
                message: 'The requested job posting does not exist'
            });
        }

        res.json({
            message: 'Job deleted successfully',
            deletedJob: job
        });

    } catch (error) {
        console.error('Error deleting job:', error);
        res.status(500).json({ 
            error: 'Failed to delete job',
            message: error.message 
        });
    }
});

// PUT /api/jobs/:id - Update a job (Admin only)
app.put('/api/jobs/:id', authenticateToken, async (req, res) => {
    try {
        const jobData = req.body;
        const job = await Job.findByIdAndUpdate(req.params.id, jobData, { new: true, runValidators: true });
        
        if (!job) {
            return res.status(404).json({ 
                error: 'Job not found',
                message: 'The requested job posting does not exist'
            });
        }

        res.json({
            message: 'Job updated successfully',
            job
        });

    } catch (error) {
        console.error('Error updating job:', error);
        
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                error: 'Validation error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({ 
            error: 'Failed to update job',
            message: error.message 
        });
    }
});

// GET /api/admin/jobs/export - Export jobs as CSV (Admin only)
app.get('/api/admin/jobs/export', authenticateToken, async (req, res) => {
    try {
        const jobs = await Job.find().sort({ createdAt: -1 });
        
        // Create CSV content
        const csvHeader = 'Title,Company,Location,Job Type,Experience,Salary,Short Description,Apply Link,Created At\n';
        const csvRows = jobs.map(job => {
            return `"${job.title}","${job.company}","${job.location}","${job.jobType}","${job.experience}","${job.salary || ''}","${job.shortDescription}","${job.applyLink}","${job.createdAt.toISOString()}"`;
        }).join('\n');
        
        const csvContent = csvHeader + csvRows;
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="cloudblitz-jobs-export.csv"');
        res.send(csvContent);

    } catch (error) {
        console.error('Error exporting jobs:', error);
        res.status(500).json({ 
            error: 'Failed to export jobs',
            message: error.message 
        });
    }
});

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});